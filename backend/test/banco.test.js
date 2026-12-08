const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { caminho } = require('./apoio');  // banco temporário: precisa vir antes do resto
const app = require('../src/server');
const { obterBanco, fecharBanco } = require('../src/db/conexao');
const { buscarSabor, listarSabores } = require('../src/data/sabores');
const { listarResumo, salvarPedido, buscarPorTelefone, anonimizarPorTelefone } = require('../src/data/pedidos');

let servidor;
let base;

before(async () => {
    await new Promise((pronto) => { servidor = app.listen(0, '127.0.0.1', pronto); });
    base = 'http://127.0.0.1:' + servidor.address().port;
});

after(() => servidor.close());

beforeEach(() => {
    obterBanco().exec('DELETE FROM pedidos');  // os itens saem junto (ON DELETE CASCADE)
});

const item = (idSabor, tamanho = 'G', quantidade = 1) => ({ idSabor, tamanho, quantidade });

async function pedir(mudancas = {}) {
    const resposta = await fetch(base + '/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            nome: 'Maria Ficticia', telefone: '85900000001', tipo: 'entrega',
            endereco: 'Rua das Flores, 120', itens: [item(1)], ...mudancas,
        }),
    });
    return { status: resposta.status, dados: await resposta.json() };
}

const contar = (tabela) => obterBanco().prepare('SELECT COUNT(*) AS n FROM ' + tabela).get().n;

test('as cinco tabelas existem, com chaves estrangeiras ativas', () => {
    const banco = obterBanco();
    const tabelas = banco.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name);
    for (const nome of ['sabores', 'precos', 'pedidos', 'itens_pedido', 'configuracoes']) {
        assert.ok(tabelas.includes(nome), nome);
    }
    assert.equal(banco.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
    assert.throws(() => banco.prepare(
        'INSERT INTO itens_pedido (pedido_id, sabor_id, nome_sabor, tamanho, quantidade, preco_unitario) VALUES (?, ?, ?, ?, ?, ?)')
        .run(999, 1, 'Calabresa', 'G', 1, 5000), /FOREIGN KEY/);
});

test('o banco recusa valores incoerentes', () => {
    const banco = obterBanco();
    assert.throws(() => banco.prepare('UPDATE precos SET valor_centavos = ? WHERE sabor_id = 1').run(-1), /CHECK/);
    assert.throws(() => salvarPedido({
        nome: 'Ana', telefone: '5585900000003', tipo: 'entrega', endereco: null,
        subtotal: 5000, taxaEntrega: 500, total: 5500, itens: [],
    }), /CHECK/);
});

test('pedido é gravado nas duas tabelas', async () => {
    const { status, dados } = await pedir({ itens: [item(1, 'G', 2), item(2, 'M')] });
    assert.equal(status, 201);
    const [gravado] = listarResumo();
    assert.equal(gravado.id, dados.numero);
    assert.equal(gravado.total, 14000);
    assert.equal(gravado.status, 'novo');
    assert.equal(contar('itens_pedido'), 2);
});

test('rollback: falha no segundo item não deixa nada gravado', async (t) => {
    t.mock.method(console, 'error', () => {});  // o erro é esperado: não poluir a saída
    obterBanco().exec(`CREATE TRIGGER falha_proposital BEFORE INSERT ON itens_pedido
        WHEN NEW.sabor_id = 2 BEGIN SELECT RAISE(ABORT, 'falha proposital'); END`);
    try {
        const { status, dados } = await pedir({ itens: [item(1), item(2)] });
        assert.equal(status, 500);
        assert.equal(dados.erros[0].mensagem, 'Erro interno no servidor.');  // sem detalhes do banco
        assert.equal(contar('pedidos'), 0);
        assert.equal(contar('itens_pedido'), 0);
    } finally {
        obterBanco().exec('DROP TRIGGER falha_proposital');
    }
    assert.equal((await pedir({ itens: [item(1), item(2)] })).status, 201);  // a conexão continua boa
});

test('preço histórico preservado e preço novo valendo para novos pedidos', async () => {
    const antigo = (await pedir()).dados;
    const banco = obterBanco();
    const mudarPreco = banco.prepare('UPDATE precos SET valor_centavos = ? WHERE sabor_id = ? AND tamanho = ?');
    const mudarTaxa = banco.prepare('UPDATE configuracoes SET valor = ? WHERE chave = ?');
    mudarPreco.run(6000, 1, 'G');
    mudarTaxa.run(800, 'taxa_entrega');
    try {
        const novo = (await pedir()).dados;
        assert.equal(novo.total, 6800);

        const [primeiro, segundo] = listarResumo();
        assert.equal(primeiro.id, antigo.numero);
        assert.equal(primeiro.itens[0].preco_unitario, 5000);
        assert.equal(primeiro.total, 5500);
        assert.equal(segundo.itens[0].preco_unitario, 6000);
        assert.equal((await (await fetch(base + '/api/sabores')).json())[0].precos.G, 6000);
    } finally {
        mudarPreco.run(5000, 1, 'G');
        mudarTaxa.run(500, 'taxa_entrega');
    }
});

test('SQL Injection em nome e endereço é gravada como texto comum', async () => {
    const nome = "Robert'); DROP TABLE pedidos;--";
    const endereco = "' OR '1'='1'; DELETE FROM sabores;--";
    assert.equal((await pedir({ nome, endereco })).status, 201);

    const gravado = obterBanco().prepare('SELECT nome, endereco FROM pedidos').get();
    assert.equal(gravado.nome, nome);
    assert.equal(gravado.endereco, endereco);
    assert.equal(listarSabores().length, 4);
});

test('SQL Injection em itens, tipo e telefone é recusada', async () => {
    const ataques = [
        { itens: [{ idSabor: '1 OR 1=1', tamanho: 'G', quantidade: 1 }] },
        { itens: [{ idSabor: 1, tamanho: "G' OR '1'='1", quantidade: 1 }] },
        { itens: [{ idSabor: 1, tamanho: 'G', quantidade: '1; DROP TABLE precos' }] },
        { tipo: "retirada'; DROP TABLE pedidos;--" },
        { telefone: "85900000001' OR '1'='1" },
    ];
    for (const ataque of ataques) {
        assert.equal((await pedir(ataque)).status, 400, JSON.stringify(ataque));
    }
    assert.equal(contar('pedidos'), 0);
    assert.equal(contar('precos'), 12);
});

test('as consultas tratam o parâmetro como valor, nunca como SQL', async () => {
    await pedir();
    assert.equal(buscarSabor('1 OR 1=1'), undefined);
    assert.deepEqual(buscarPorTelefone("x' OR '1'='1"), []);
    assert.equal(anonimizarPorTelefone("x' OR '1'='1", new Date().toISOString()), 0);
});

test('titular: encontra e anonimiza somente os pedidos do telefone pedido', async () => {
    await pedir();
    await pedir({ nome: 'Carlos Ficticio', telefone: '85900000002' });
    assert.equal(buscarPorTelefone('5585900000001').length, 1);
    assert.equal(anonimizarPorTelefone('5585900000001', new Date().toISOString()), 1);
    assert.equal(buscarPorTelefone('5585900000001').length, 0);
    assert.equal(buscarPorTelefone('5585900000002').length, 1);
});

test('reabrir o banco não repete migrations nem desfaz preços (seeds não destrutivos)', () => {
    obterBanco().prepare('UPDATE precos SET valor_centavos = ? WHERE sabor_id = 2 AND tamanho = ?').run(3900, 'M');
    obterBanco().prepare('UPDATE sabores SET disponivel = ? WHERE id = ?').run(1, 4);
    fecharBanco();

    assert.equal(buscarSabor(2).precos.M, 3900);
    assert.equal(buscarSabor(4).disponivel, true);
    assert.equal(contar('migrations_aplicadas'), 2);
    assert.equal(contar('sabores'), 4);
    assert.equal(contar('precos'), 12);
    assert.ok(fs.existsSync(caminho));

    obterBanco().prepare('UPDATE precos SET valor_centavos = ? WHERE sabor_id = 2 AND tamanho = ?').run(3500, 'M');
    obterBanco().prepare('UPDATE sabores SET disponivel = ? WHERE id = ?').run(0, 4);
});
