// Comportamento do POST /api/pedidos, fixado antes da refatoração da V8.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
require('./apoio');  // banco temporário: precisa vir antes do resto
const app = require('../src/server');
const { obterBanco } = require('../src/db/conexao');

let servidor;
let base;

before(async () => {
    await new Promise((pronto) => { servidor = app.listen(0, '127.0.0.1', pronto); });
    base = 'http://127.0.0.1:' + servidor.address().port;
});

after(() => servidor.close());

const item = (idSabor, tamanho, quantidade = 1) => ({ idSabor, tamanho, quantidade });
const cliente = { nome: 'Maria Ficticia', telefone: '85900000001', tipo: 'entrega', endereco: 'Rua Inventada, 10' };

async function pedir(corpo) {
    const resposta = await fetch(base + '/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
    });
    return { status: resposta.status, dados: await resposta.json() };
}

// Conta feita à mão: 2 x R$ 50,00 + R$ 35,00 = R$ 135,00; com R$ 5,00 de taxa, R$ 140,00.
test('201: resposta completa, com linhas repetidas somadas', async () => {
    const { status, dados } = await pedir({
        ...cliente, itens: [item(1, 'G'), item(2, 'M'), item(1, 'G')],
    });
    assert.equal(status, 201);
    const { numero, ...resto } = dados;
    assert.ok(Number.isInteger(numero));
    assert.deepEqual(resto, {
        nome: 'Maria Ficticia',
        telefone: '5585900000001',
        tipo: 'entrega',
        endereco: 'Rua Inventada, 10',
        itens: [
            { idSabor: 1, nome: 'Calabresa', tamanho: 'G', quantidade: 2, precoUnitario: 5000, subtotal: 10000 },
            { idSabor: 2, nome: 'Mussarela', tamanho: 'M', quantidade: 1, precoUnitario: 3500, subtotal: 3500 },
        ],
        subtotal: 13500,
        taxaEntrega: 500,
        total: 14000,
    });
});

test('a taxa vem do banco e só vale na entrega', async () => {
    const mudarTaxa = obterBanco().prepare("UPDATE configuracoes SET valor = ? WHERE chave = 'taxa_entrega'");
    mudarTaxa.run(800);
    const entrega = (await pedir({ ...cliente, itens: [item(1, 'M')] })).dados;
    assert.deepEqual([entrega.taxaEntrega, entrega.total], [800, 4800]);

    const retirada = (await pedir({ ...cliente, tipo: 'retirada', itens: [item(1, 'M')] })).dados;
    assert.deepEqual([retirada.taxaEntrega, retirada.total, retirada.endereco], [0, 4000, null]);
    mudarTaxa.run(500);
});

test('ordem dos erros: formato (400), inexistente (404), esgotado (409)', async () => {
    const formato = await pedir({ ...cliente, nome: '', itens: [item(99, 'G')] });
    assert.equal(formato.status, 400);
    assert.deepEqual(formato.dados.erros.map((erro) => erro.campo), ['nome']);

    assert.equal((await pedir({ ...cliente, itens: [item(4, 'G'), item(99, 'G')] })).status, 404);
    assert.equal((await pedir({ ...cliente, itens: [item(4, 'G')] })).status, 409);
});
