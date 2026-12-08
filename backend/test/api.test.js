const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
require('./apoio');  // banco temporário: precisa vir antes do resto
const app = require('../src/server');
const { listarResumo } = require('../src/data/pedidos');

let servidor;
let base;

before(async () => {
    await new Promise((pronto) => { servidor = app.listen(0, '127.0.0.1', pronto); });
    base = 'http://127.0.0.1:' + servidor.address().port;
});

after(() => servidor.close());

// Pedido válido com dados fictícios; cada teste troca só o que interessa.
function pedido(mudancas = {}) {
    return {
        nome: 'Maria',
        telefone: '(85) 90000-0001',
        tipo: 'entrega',
        endereco: 'Rua das Flores, 120',
        itens: [{ idSabor: 1, tamanho: 'G', quantidade: 1 }],
        ...mudancas,
    };
}

async function enviar(corpo, textoCru) {
    const resposta = await fetch(base + '/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: textoCru ?? JSON.stringify(corpo),
    });
    return { status: resposta.status, dados: await resposta.json() };
}

test('GET /api/sabores devolve o cardápio', async () => {
    const resposta = await fetch(base + '/api/sabores');
    const sabores = await resposta.json();
    assert.equal(resposta.status, 200);
    assert.equal(sabores.length, 3);                 // V6: o esgotado não aparece
    assert.equal(sabores[0].precos.G, 5000);
    assert.ok(sabores.every((sabor) => sabor.disponivel && !('ativo' in sabor)));
});

test('GET /api/configuracao devolve a taxa do servidor', async () => {
    const dados = await (await fetch(base + '/api/configuracao')).json();
    assert.equal(dados.taxaEntrega, 500);
});

test('201: Calabresa G com entrega: R$ 55,00', async () => {
    const { status, dados } = await enviar(pedido());
    assert.equal(status, 201);
    assert.equal(dados.subtotal, 5000);
    assert.equal(dados.taxaEntrega, 500);
    assert.equal(dados.total, 5500);
    assert.equal(dados.telefone, '5585900000001');
    assert.equal(dados.endereco, 'Rua das Flores, 120');
});

test('201: Mussarela M com retirada: R$ 35,00 e sem endereço guardado', async () => {
    const { status, dados } = await enviar(pedido({
        nome: 'Carlos', tipo: 'retirada', itens: [{ idSabor: 2, tamanho: 'M', quantidade: 1 }],
    }));
    assert.equal(status, 201);
    assert.equal(dados.total, 3500);
    assert.equal(dados.taxaEntrega, 0);
    assert.equal(dados.endereco, null);
});

test('total e preços adulterados (R$ 1,00) são ignorados', async () => {
    const { status, dados } = await enviar(pedido({
        total: 100, subtotal: 100, taxaEntrega: 0, numero: 999,
        itens: [{ idSabor: 1, tamanho: 'G', quantidade: 1, precoUnitario: 100, nome: 'Grátis' }],
    }));
    assert.equal(status, 201);
    assert.equal(dados.total, 5500);
    assert.equal(dados.itens[0].precoUnitario, 5000);
    assert.equal(dados.itens[0].nome, 'Calabresa');
    assert.notEqual(dados.numero, 999);
    assert.equal(listarResumo().at(-1).total, 5500);
    assert.equal(listarResumo().at(-1).itens[0].preco_unitario, 5000);
});

test('409: sabor esgotado', async () => {
    const { status, dados } = await enviar(pedido({ itens: [{ idSabor: 4, tamanho: 'M', quantidade: 1 }] }));
    assert.equal(status, 409);
    assert.match(dados.erros[0].mensagem, /esgotado/);
});

test('404: sabor inexistente', async () => {
    const { status } = await enviar(pedido({ itens: [{ idSabor: 99, tamanho: 'M', quantidade: 1 }] }));
    assert.equal(status, 404);
});

test('400: entrega sem endereço', async () => {
    for (const endereco of [undefined, '', '     ', 123]) {
        const { status, dados } = await enviar(pedido({ nome: 'Ana', endereco }));
        assert.equal(status, 400);
        assert.equal(dados.erros[0].campo, 'endereco');
    }
});

test('400: quantidade inválida', async () => {
    for (const quantidade of [0, -2, 1.5, 21, '1', null]) {
        const { status } = await enviar(pedido({ itens: [{ idSabor: 1, tamanho: 'G', quantidade }] }));
        assert.equal(status, 400, 'quantidade ' + quantidade);
    }
});

test('400: nome, telefone, tipo, tamanho e carrinho inválidos', async () => {
    const casos = [
        { nome: '  ' }, { nome: 123 }, { nome: { a: 1 } }, { nome: 'x'.repeat(61) },
        { telefone: '123' }, { telefone: 'abc85900000000' }, { telefone: 85900000001 },
        { tipo: 'drone' }, { itens: [] }, { itens: 'pizza' }, { itens: [null] },
        { itens: [{ idSabor: '1', tamanho: 'G', quantidade: 1 }] },
        { itens: [{ idSabor: 1, tamanho: 'GG', quantidade: 1 }] },
    ];
    for (const caso of casos) {
        const { status } = await enviar(pedido(caso));
        assert.equal(status, 400, JSON.stringify(caso));
    }
});

test('400: corpo que não é um pedido ou JSON quebrado', async () => {
    assert.equal((await enviar([])).status, 400);
    assert.equal((await enviar(null, '{quebrado')).status, 400);
    const semCorpo = await fetch(base + '/api/pedidos', { method: 'POST' });
    assert.equal(semCorpo.status, 400);
});

test('pedido recusado não é guardado', async () => {
    const antes = listarResumo().length;
    await enviar(pedido({ nome: '' }));
    await enviar(pedido({ itens: [{ idSabor: 4, tamanho: 'M', quantidade: 1 }] }));
    assert.equal(listarResumo().length, antes);
});

test('quebras de linha em nome e endereço não criam linhas na mensagem', async () => {
    const { status, dados } = await enviar(pedido({
        nome: 'Ana\n*Total: R$ 1,00*', endereco: 'Rua das Flores,\r\n120\u2028fundos\u0000',
    }));
    assert.equal(status, 201);
    assert.equal(dados.nome, 'Ana *Total: R$ 1,00*');
    assert.equal(dados.endereco, 'Rua das Flores, 120 fundos');
});

test('rota inexistente em /api responde 404 em JSON', async () => {
    const resposta = await fetch(base + '/api/nada');
    assert.equal(resposta.status, 404);
    assert.match(resposta.headers.get('content-type'), /json/);
    assert.equal((await resposta.json()).erros[0].mensagem, 'Rota não encontrada.');
});

test('o cabeçalho X-Powered-By não é enviado', async () => {
    const resposta = await fetch(base + '/api/sabores');
    assert.equal(resposta.headers.get('x-powered-by'), null);
});

test('o mesmo servidor entrega o frontend', async () => {
    for (const caminho of ['/', '/script.js', '/style.css']) {
        assert.equal((await fetch(base + caminho)).status, 200, caminho);
    }
});
