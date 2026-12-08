// V5: painel da cozinha (regra de transição, rotas, concorrência e privacidade).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { entrar } = require('./apoio');  // banco temporário: precisa vir antes do resto
const app = require('../src/server');
const { obterBanco } = require('../src/db/conexao');
const { mudarStatus } = require('../src/data/pedidos');
const { proximoStatus, STATUS } = require('../src/services/proximoStatus');

let servidor;
let base;
let cookie;

before(async () => {
    await new Promise((pronto) => { servidor = app.listen(0, '127.0.0.1', pronto); });
    base = 'http://127.0.0.1:' + servidor.address().port;
    cookie = await entrar(base);
});

after(() => servidor.close());

async function chamar(metodo, caminho, corpo, tipoDeConteudo = 'application/json') {
    const resposta = await fetch(base + caminho, {
        method: metodo,
        headers: { Cookie: cookie, ...(corpo === undefined ? {} : { 'Content-Type': tipoDeConteudo }) },
        body: typeof corpo === 'string' || corpo === undefined ? corpo : JSON.stringify(corpo),
    });
    return { status: resposta.status, cabecalhos: resposta.headers, dados: await resposta.json() };
}

async function criarPedido(tipo = 'retirada') {
    const { status, dados } = await chamar('POST', '/api/pedidos', {
        nome: 'Maria Ficticia', telefone: '85900000001', tipo,
        endereco: tipo === 'entrega' ? 'Rua Inventada, 10' : '',
        itens: [{ idSabor: 1, tamanho: 'M', quantidade: 2 }],
    });
    assert.equal(status, 201);
    return dados.numero;
}

const avancar = (numero, status) => chamar('PATCH', '/api/pedidos/' + numero + '/status', { status });
const lerStatus = (numero) => obterBanco().prepare('SELECT status FROM pedidos WHERE id = ?').get(numero).status;
const forcarStatus = (numero, status) => obterBanco().prepare('UPDATE pedidos SET status = ? WHERE id = ?').run(status, numero);

test('proximoStatus: todos os caminhos', () => {
    for (const tipo of ['entrega', 'retirada']) {
        assert.equal(proximoStatus('novo', tipo), 'em_preparo');
        assert.equal(proximoStatus('em_preparo', tipo), 'pronto');
        assert.equal(proximoStatus('entregue', tipo), null);
        assert.equal(proximoStatus('retirado', tipo), null);
        assert.equal(proximoStatus('inexistente', tipo), null);
    }
    assert.equal(proximoStatus('pronto', 'entrega'), 'entregue');
    assert.equal(proximoStatus('pronto', 'retirada'), 'retirado');
});

for (const [tipo, final] of [['entrega', 'entregue'], ['retirada', 'retirado']]) {
    test('200: pedido de ' + tipo + ' percorre o fluxo até ' + final + ' e sai da lista', async () => {
        const numero = await criarPedido(tipo);
        for (const status of ['em_preparo', 'pronto', final]) {
            const { status: codigo, dados } = await avancar(numero, status);
            assert.equal(codigo, 200);
            assert.equal(dados.status, status);
            assert.equal(lerStatus(numero), status);
        }
        const lista = (await chamar('GET', '/api/pedidos')).dados;
        assert.ok(!lista.some((pedido) => pedido.numero === numero));
        const finalizados = (await chamar('GET', '/api/pedidos?status=' + final)).dados;
        assert.ok(finalizados.some((pedido) => pedido.numero === numero && pedido.proximoStatus === null));
    });
}

test('409: todas as transições não permitidas são recusadas e nada muda', async () => {
    for (const tipo of ['entrega', 'retirada']) {
        const numero = await criarPedido(tipo);
        for (const atual of STATUS) {
            for (const destino of STATUS) {
                if (proximoStatus(atual, tipo) === destino) continue;
                forcarStatus(numero, atual);
                const { status, dados } = await avancar(numero, destino);
                assert.equal(status, 409, tipo + ': ' + atual + ' -> ' + destino);
                assert.equal(dados.erros[0].campo, 'status');
                assert.equal(lerStatus(numero), atual);
            }
        }
        forcarStatus(numero, 'retirado');  // tira da lista dos próximos testes
    }
});

test('404: pedido inexistente', async () => {
    const { status, dados } = await avancar(999999, 'em_preparo');
    assert.equal(status, 404);
    assert.equal(dados.erros[0].mensagem, 'Pedido não encontrado.');
});

test('400: número de pedido, status ou corpo inválidos', async () => {
    const numero = await criarPedido();
    for (const id of ['abc', '0', '-1', '1.5', '1e3', '9999999999999999999', '1%20OR%201=1']) {
        assert.equal((await avancar(id, 'em_preparo')).status, 400, id);
    }
    const url = '/api/pedidos/' + numero + '/status';
    for (const corpo of [{}, { status: 'cancelado' }, { status: 1 }, { status: ['em_preparo'] }, '{quebrado', undefined]) {
        assert.equal((await chamar('PATCH', url, corpo)).status, 400, JSON.stringify(corpo));
    }
    // Formulário de outro site (sem Content-Type JSON) não muda nada.
    assert.equal((await chamar('PATCH', url, '{"status":"em_preparo"}', 'text/plain')).status, 400);
    assert.equal(lerStatus(numero), 'novo');
});

test('GET: sem filtro lista os abertos, do mais antigo ao mais novo', async () => {
    const a = await criarPedido();
    const b = await criarPedido('entrega');
    await avancar(b, 'em_preparo');
    const { status, cabecalhos, dados } = await chamar('GET', '/api/pedidos');
    assert.equal(status, 200);
    assert.equal(cabecalhos.get('cache-control'), 'no-store');
    assert.ok(dados.every((pedido) => ['novo', 'em_preparo', 'pronto'].includes(pedido.status)));
    const numeros = dados.map((pedido) => pedido.numero);
    assert.deepEqual(numeros, [...numeros].sort((x, y) => x - y));
    assert.ok(numeros.includes(a) && numeros.includes(b));

    const filtrados = (await chamar('GET', '/api/pedidos?status=em_preparo')).dados;
    assert.ok(filtrados.every((pedido) => pedido.status === 'em_preparo'));
});

test('400: filtro de status inválido', async () => {
    for (const filtro of ['', 'cancelado', 'novo,x', 'novo&status=pronto', "novo' OR '1'='1"]) {
        assert.equal((await chamar('GET', '/api/pedidos?status=' + filtro)).status, 400, filtro);
    }
});

test('privacidade: a cozinha não recebe nome, telefone, endereço nem preços', async () => {
    const numero = await criarPedido('entrega');
    const respostas = [
        (await chamar('GET', '/api/pedidos')).dados.find((pedido) => pedido.numero === numero),
        (await avancar(numero, 'em_preparo')).dados,
    ];
    for (const pedido of respostas) {
        // Lista fechada de campos: qualquer campo novo precisa ser revisto aqui.
        assert.deepEqual(Object.keys(pedido).sort(), ['criadoEm', 'itens', 'numero', 'proximoStatus', 'status', 'tipo']);
        assert.deepEqual(Object.keys(pedido.itens[0]).sort(), ['quantidade', 'sabor', 'tamanho']);
        assert.doesNotMatch(JSON.stringify(pedido), /Maria|85900000001|Rua Inventada/);
    }
    const erro = await avancar(numero, 'entregue');
    assert.doesNotMatch(JSON.stringify(erro.dados), /Maria|85900000001|Rua Inventada/);
});

test('concorrência: várias pessoas avançando o mesmo pedido, só uma consegue', async () => {
    const numero = await criarPedido();
    const respostas = await Promise.all(Array.from({ length: 10 }, () => avancar(numero, 'em_preparo')));
    const codigos = respostas.map((resposta) => resposta.status).sort();
    assert.deepEqual(codigos, [200, ...Array(9).fill(409)]);
    assert.equal(lerStatus(numero), 'em_preparo');
});

test('concorrência: a gravação só vale se o status ainda for o que foi lido', async () => {
    const numero = await criarPedido();
    // Dois funcionários leram "novo"; o segundo grava depois do primeiro.
    assert.equal(mudarStatus(numero, 'novo', 'em_preparo'), true);
    assert.equal(mudarStatus(numero, 'novo', 'em_preparo'), false);
    assert.equal(lerStatus(numero), 'em_preparo');
});

test('403: endereço que não é deste computador é recusado', async () => {
    const pedirComo = (host) => new Promise((pronto, falhou) => {
        http.get({ host: '127.0.0.1', port: servidor.address().port, path: '/api/pedidos', headers: { host, cookie } },
            (resposta) => { resposta.resume(); pronto(resposta.statusCode); }).on('error', falhou);
    });
    for (const host of ['exemplo.com', '192.168.0.10:3000', 'localhost.exemplo.com']) {
        assert.equal(await pedirComo(host), 403, host);
    }
    for (const host of ['localhost:3000', '127.0.0.1', '[::1]:3000']) {
        assert.equal(await pedirComo(host), 200, host);
    }
});

test('o mesmo servidor entrega o painel', async () => {
    for (const caminho of ['/cozinha.html', '/cozinha.js']) {
        assert.equal((await fetch(base + caminho)).status, 200, caminho);
    }
});

test('proximoStatus: entradas estranhas', () => {
    for (const status of [undefined, '', 'toString', '__proto__', 'constructor']) {
        assert.equal(proximoStatus(status, 'entrega'), null, String(status));
    }
    for (const tipo of [undefined, 'toString', '__proto__']) {
        assert.equal(proximoStatus('pronto', tipo), null, String(tipo));
    }
});

test('409: se outra pessoa gravar entre a leitura e a escrita, avisa e não muda', async () => {
    const numero = await criarPedido();
    // O gatilho faz o UPDATE não alterar nada, como se o status já tivesse mudado.
    obterBanco().exec('CREATE TEMP TRIGGER alheio BEFORE UPDATE ON pedidos BEGIN SELECT RAISE(IGNORE); END');
    try {
        const { status, dados } = await avancar(numero, 'em_preparo');
        assert.equal(status, 409);
        assert.equal(dados.erros[0].mensagem, 'O pedido nº ' + numero + ' acabou de ser alterado por outra pessoa.');
    } finally {
        obterBanco().exec('DROP TRIGGER alheio');
    }
    assert.equal(lerStatus(numero), 'novo');
});
