// V6: migration 002 aplicada sobre um banco no formato da V5.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { pasta } = require('./apoio');  // banco temporário: precisa vir antes do resto
const { obterBanco, fecharBanco } = require('../src/db/conexao');

const SQL = path.join(__dirname, '..', 'src', 'db');
const lerSql = (...partes) => fs.readFileSync(path.join(SQL, ...partes), 'utf8');

// Monta um banco como o da V5: só a migration 001, o seed e alguns pedidos fictícios.
function criarBancoV5(nome) {
    const caminho = path.join(pasta, nome, 'pizzaria.db');
    fs.mkdirSync(path.dirname(caminho));
    const banco = new DatabaseSync(caminho);
    banco.exec('CREATE TABLE migrations_aplicadas (nome TEXT PRIMARY KEY, aplicada_em TEXT NOT NULL)');
    banco.exec(lerSql('migrations', '001_criar_tabelas.sql'));
    banco.exec("INSERT INTO migrations_aplicadas VALUES ('001_criar_tabelas.sql', '2026-01-01T00:00:00.000Z')");
    banco.exec(lerSql('seeds', '001_cardapio.sql'));
    banco.exec(`
        UPDATE precos SET valor_centavos = 6100 WHERE sabor_id = 1 AND tamanho = 'G';
        UPDATE configuracoes SET valor = 700;
        INSERT INTO pedidos (id, nome, telefone, tipo, endereco, subtotal, taxa_entrega, total, status, criado_em)
        VALUES (1, 'Maria Ficticia', '5585900000001', 'entrega', 'Rua Inventada, 10', 5000, 500, 5500, 'pronto', '2026-11-30T10:00:00.000Z');
        INSERT INTO pedidos (id, tipo, subtotal, taxa_entrega, total, status, criado_em, anonimizado_em)
        VALUES (7, 'retirada', 7000, 0, 7000, 'retirado', '2026-01-01T10:00:00.000Z', '2026-05-01T00:00:00.000Z');
        INSERT INTO itens_pedido (id, pedido_id, sabor_id, tamanho, quantidade, preco_unitario)
        VALUES (1, 1, 1, 'G', 1, 5000), (2, 7, 2, 'M', 2, 3500);`);
    banco.close();
    return caminho;
}

const consultas = {
    pedidos: 'SELECT * FROM pedidos ORDER BY id',
    itens: 'SELECT id, pedido_id, sabor_id, tamanho, quantidade, preco_unitario FROM itens_pedido ORDER BY id',
    precos: 'SELECT * FROM precos ORDER BY sabor_id, tamanho',
    configuracoes: 'SELECT * FROM configuracoes',
};

function fotografar(banco) {
    return Object.fromEntries(Object.entries(consultas)
        .map(([nome, sql]) => [nome, banco.prepare(sql).all().map((linha) => ({ ...linha }))]));
}

function abrirSoLeitura(caminho, acao) {
    const banco = new DatabaseSync(caminho, { readOnly: true });
    try {
        return acao(banco);
    } finally {
        banco.close();
    }
}

const backups = (caminho) => {
    const destino = path.join(path.dirname(caminho), 'backups');
    return fs.existsSync(destino) ? fs.readdirSync(destino).map((nome) => path.join(destino, nome)) : [];
};
const colunas = (banco, tabela) => banco.prepare('PRAGMA table_info(' + tabela + ')').all().map((c) => c.name);

test('migra um banco da V5 sem perder pedidos, preços nem taxa, com backup antes', (t) => {
    t.mock.method(console, 'log', () => {});
    const caminho = criarBancoV5('v5');
    const antes = abrirSoLeitura(caminho, fotografar);
    process.env.CAMINHO_BANCO = caminho;

    const banco = obterBanco();
    assert.deepEqual(fotografar(banco), antes);
    assert.deepEqual(banco.prepare('SELECT nome_sabor FROM itens_pedido ORDER BY id').all().map((i) => i.nome_sabor),
        ['Calabresa', 'Mussarela']);
    assert.ok(banco.prepare('SELECT ativo FROM sabores').all().every((s) => s.ativo === 1));
    assert.deepEqual(banco.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(banco.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    // A numeração dos pedidos continua de onde parou.
    assert.equal(banco.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'pedidos'").get().seq, 7);
    fecharBanco();

    const [copia, ...outras] = backups(caminho);
    assert.equal(outras.length, 0);
    abrirSoLeitura(copia, (anterior) => {
        assert.deepEqual(fotografar(anterior), antes);
        assert.ok(!colunas(anterior, 'sabores').includes('ativo'));   // é o formato antigo
    });

    obterBanco();                                    // abrir de novo não repete nada
    fecharBanco();
    assert.equal(backups(caminho).length, 1);
});

test('se a migration falhar, o banco da V5 fica como estava', (t) => {
    t.mock.method(console, 'log', () => {});
    const caminho = criarBancoV5('falha');
    const banco = new DatabaseSync(caminho);
    banco.exec('CREATE TABLE itens_pedido_nova (x INTEGER)');   // provoca erro no meio da 002
    banco.close();
    const antes = abrirSoLeitura(caminho, fotografar);
    process.env.CAMINHO_BANCO = caminho;

    assert.throws(() => obterBanco(), /already exists/);

    abrirSoLeitura(caminho, (atual) => {
        assert.deepEqual(fotografar(atual), antes);
        assert.ok(!colunas(atual, 'sabores').includes('ativo'));      // rollback completo
        assert.equal(atual.prepare('SELECT COUNT(*) AS n FROM migrations_aplicadas').get().n, 1);
    });
    assert.equal(backups(caminho).length, 1);
});

test('banco novo não gera backup', (t) => {
    t.mock.method(console, 'log', () => {});
    const caminho = path.join(pasta, 'novo', 'pizzaria.db');
    process.env.CAMINHO_BANCO = caminho;
    obterBanco();
    fecharBanco();
    assert.equal(backups(caminho).length, 0);
});
