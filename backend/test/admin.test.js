// V6: autenticação, autorização, administração de sabores e preservação do histórico.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { SENHA, entrar } = require('./apoio');  // banco temporário: precisa vir antes do resto
const app = require('../src/server');
const { obterBanco, fecharBanco } = require('../src/db/conexao');
const { listarResumo } = require('../src/data/pedidos');
const { DURACAO_SESSAO, TEMPO_BLOQUEIO } = require('../src/services/autenticacao');

let servidor;
let base;
let cookie;

before(async () => {
    await new Promise((pronto) => { servidor = app.listen(0, '127.0.0.1', pronto); });
    base = 'http://127.0.0.1:' + servidor.address().port;
    cookie = await entrar(base);
});

after(() => servidor.close());

// "sessao: null" faz a requisição sem cookie.
async function chamar(metodo, caminho, corpo, { sessao = cookie, cabecalhos = {} } = {}) {
    const resposta = await fetch(base + caminho, {
        method: metodo,
        headers: {
            ...(sessao ? { Cookie: sessao } : {}),
            ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }),
            ...cabecalhos,
        },
        body: typeof corpo === 'string' || corpo === undefined ? corpo : JSON.stringify(corpo),
    });
    const texto = await resposta.text();
    return { status: resposta.status, cabecalhos: resposta.headers, dados: texto ? JSON.parse(texto) : null };
}

const entrarCom = (senha) => chamar('POST', '/api/admin/login', { senha }, { sessao: null });
const precos = (P = 3000, M = 4000, G = 5000) => ({ P, M, G });
const criar = (nome, valores = precos()) => chamar('POST', '/api/admin/sabores', { nome, precos: valores });
const marcar = (id, rota, corpo) => chamar('PATCH', '/api/admin/sabores/' + id + '/' + rota, corpo);
const cardapio = async () => (await chamar('GET', '/api/sabores', undefined, { sessao: null })).dados;
const pedir = (idSabor, tipo = 'retirada') => chamar('POST', '/api/pedidos', {
    nome: 'Maria Ficticia', telefone: '85900000001', tipo,
    endereco: tipo === 'entrega' ? 'Rua Inventada, 10' : '',
    itens: [{ idSabor, tamanho: 'M', quantidade: 1 }],
}, { sessao: null });

// Foto do que uma requisição não autorizada não pode mudar.
const foto = () => JSON.stringify(['sabores', 'precos', 'configuracoes', 'pedidos']
    .map((tabela) => obterBanco().prepare('SELECT * FROM ' + tabela).all()));

const ROTAS_PROTEGIDAS = [
    ['GET', '/api/admin/sabores'],
    ['POST', '/api/admin/sabores', { nome: 'Invasor', precos: precos() }],
    ['PUT', '/api/admin/sabores/1', { nome: 'Invasor', precos: precos(0, 0, 0) }],
    ['PATCH', '/api/admin/sabores/1/disponibilidade', { disponivel: false }],
    ['PATCH', '/api/admin/sabores/1/ativo', { ativo: false }],
    ['PUT', '/api/admin/taxa-entrega', { taxaEntrega: 0 }],
    ['GET', '/api/pedidos'],
    ['GET', '/api/pedidos/'],
    ['GET', '/API/Pedidos?status=novo'],
    ['PATCH', '/api/pedidos/1/status', { status: 'em_preparo' }],
    ['GET', '/api/admin/nao-existe'],
];

test('401: todas as rotas de administração e cozinha recusam quem não entrou', async () => {
    await pedir(1);
    const antes = foto();
    for (const sessao of [null, 'sessao_pizzaria=' + 'a'.repeat(64), 'sessao_pizzaria=']) {
        for (const [metodo, caminho, corpo] of ROTAS_PROTEGIDAS) {
            const { status, dados } = await chamar(metodo, caminho, corpo, { sessao });
            assert.equal(status, 401, metodo + ' ' + caminho + ' ' + sessao);
            assert.doesNotMatch(JSON.stringify(dados), /Maria|Calabresa/);
        }
    }
    assert.equal(foto(), antes);
});

test('cardápio, configuração e novo pedido continuam sem senha', async () => {
    for (const caminho of ['/api/sabores', '/api/configuracao']) {
        assert.equal((await chamar('GET', caminho, undefined, { sessao: null })).status, 200);
    }
    assert.equal((await pedir(1)).status, 201);
});

test('login: cookie HttpOnly e SameSite=Strict por 8 horas, sem a senha na resposta', async () => {
    const { status, cabecalhos, dados } = await entrarCom(SENHA);
    assert.equal(status, 200);
    const enviado = cabecalhos.get('set-cookie');
    assert.match(enviado, /^sessao_pizzaria=[0-9a-f]{64};/);
    assert.match(enviado, /Max-Age=28800/);
    assert.match(enviado, /HttpOnly/);
    assert.match(enviado, /SameSite=Strict/);
    assert.equal(cabecalhos.get('cache-control'), 'no-store');
    assert.deepEqual(dados, { ok: true });
});

test('login: 401 senha errada, 400 sem senha, e nada é escrito no log', async (t) => {
    const saida = [];
    for (const metodo of ['log', 'error', 'warn']) {
        t.mock.method(console, metodo, (...args) => saida.push(args.join(' ')));
    }
    const errada = await entrarCom('outra-senha-ficticia');
    assert.equal(errada.status, 401);
    assert.equal(errada.cabecalhos.get('set-cookie'), null);
    assert.doesNotMatch(JSON.stringify(errada.dados), /ficticia/);
    for (const senha of [undefined, '', 123, ['x'], 'x'.repeat(201)]) {
        assert.equal((await entrarCom(senha)).status, 400);
    }
    assert.equal((await chamar('POST', '/api/admin/login', '{"senha":"' + SENHA, { sessao: null })).status, 400);
    await entrar(base);  // acerto zera a contagem de erros
    assert.deepEqual(saida, []);
});

test('429: cinco erros bloqueiam por 15 minutos, até para a senha certa', async (t) => {
    // Relógio simulado no passado: o bloqueio já terá vencido quando o real voltar.
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() - 24 * 60 * 60 * 1000 });
    for (let i = 1; i <= 4; i++) {
        assert.equal((await entrarCom('errada-' + i)).status, 401, 'erro ' + i);
    }
    assert.equal((await entrarCom('errada-5')).status, 429);
    assert.equal((await entrarCom(SENHA)).status, 429);
    t.mock.timers.tick(TEMPO_BLOQUEIO - 1000);
    assert.equal((await entrarCom(SENHA)).status, 429);
    t.mock.timers.tick(1000);
    assert.equal((await entrarCom(SENHA)).status, 200);
});

test('a sessão expira em 8 horas', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
    const sessao = await entrar(base);
    const ver = async () => (await chamar('GET', '/api/admin/sabores', undefined, { sessao })).status;
    t.mock.timers.tick(DURACAO_SESSAO - 1000);
    assert.equal(await ver(), 200);
    t.mock.timers.tick(1000);
    assert.equal(await ver(), 401);
    t.mock.timers.reset();
    cookie = await entrar(base);
});

test('logout invalida a sessão no servidor', async () => {
    const sessao = await entrar(base);
    const saida = await chamar('POST', '/api/admin/logout', {}, { sessao });
    assert.equal(saida.status, 200);
    assert.match(saida.cabecalhos.get('set-cookie'), /sessao_pizzaria=;/);
    assert.equal((await chamar('GET', '/api/admin/sabores', undefined, { sessao })).status, 401);
});

test('sem ADMIN_SENHA, ou com senha curta, tudo fica bloqueado', async (t) => {
    t.after(() => { process.env.ADMIN_SENHA = SENHA; });
    for (const valor of [undefined, '', 'curta']) {
        if (valor === undefined) delete process.env.ADMIN_SENHA;
        else process.env.ADMIN_SENHA = valor;
        assert.equal((await entrarCom(valor || 'qualquer')).status, 503);
        assert.equal((await chamar('GET', '/api/admin/sabores')).status, 401);  // nem sessão antiga
    }
});

test('403: alteração vinda de outra origem é recusada, mesmo com cookie', async () => {
    const antes = foto();
    for (const origin of ['http://exemplo.com', 'http://localhost:9999', 'null']) {
        for (const [metodo, caminho, corpo] of ROTAS_PROTEGIDAS.filter(([m]) => m !== 'GET')) {
            const { status } = await chamar(metodo, caminho, corpo, { cabecalhos: { Origin: origin } });
            assert.equal(status, 403, origin + ' ' + metodo + ' ' + caminho);
        }
        const login = await chamar('POST', '/api/admin/login', { senha: SENHA }, { cabecalhos: { Origin: origin } });
        assert.equal(login.status, 403);
    }
    assert.equal(foto(), antes);
    const propria = await chamar('PUT', '/api/admin/taxa-entrega', { taxaEntrega: 500 }, { cabecalhos: { Origin: base } });
    assert.equal(propria.status, 200);
});

test('201: cadastra um sabor que já aparece no cardápio e pode ser pedido', async () => {
    const { status, dados } = await criar('  Quatro\n queijos ', precos(3500, 4500, 5500));
    assert.equal(status, 201);
    assert.equal(dados.nome, 'Quatro queijos');
    assert.deepEqual([dados.disponivel, dados.ativo, dados.precos], [true, true, precos(3500, 4500, 5500)]);
    assert.ok((await cardapio()).some((sabor) => sabor.id === dados.id));
    assert.equal((await pedir(dados.id)).dados.total, 4500);
});

test('limites aceitos: preço zero e máximo, nome com 60 caracteres, taxa zero e máxima', async () => {
    assert.equal((await criar('N'.repeat(60), precos(0, 1, 100000))).status, 201);
    for (const taxaEntrega of [0, 10000, 500]) {
        assert.equal((await chamar('PUT', '/api/admin/taxa-entrega', { taxaEntrega })).status, 200);
    }
});

test('400: nome, preços, marcações, taxa e número inválidos não mudam nada', async () => {
    const antes = foto();
    const sabores = [
        {}, { nome: 'Sem preço' }, { precos: precos() }, { nome: '', precos: precos() },
        { nome: '   ​ ', precos: precos() }, { nome: 'x'.repeat(61), precos: precos() }, { nome: 123, precos: precos() },
        ...[-1, 1.5, '3000', null, undefined, 100001].map((P) => ({ nome: 'Teste', precos: { P, M: 1, G: 1 } })),
        { nome: 'Falta G', precos: { P: 1, M: 1 } }, { nome: 'Lista', precos: [1, 2, 3] },
    ];
    for (const corpo of sabores) {
        for (const [metodo, caminho] of [['POST', '/api/admin/sabores'], ['PUT', '/api/admin/sabores/1']]) {
            assert.equal((await chamar(metodo, caminho, corpo)).status, 400, metodo + ' ' + JSON.stringify(corpo));
        }
    }
    for (const valor of [undefined, 'false', 0, null]) {
        assert.equal((await marcar(1, 'disponibilidade', { disponivel: valor })).status, 400);
        assert.equal((await marcar(1, 'ativo', { ativo: valor })).status, 400);
    }
    for (const taxaEntrega of [-1, 2.5, '500', null, undefined, 10001]) {
        assert.equal((await chamar('PUT', '/api/admin/taxa-entrega', { taxaEntrega })).status, 400, String(taxaEntrega));
    }
    for (const id of ['abc', '0', '-1', '1.5', '1%20OR%201=1']) {
        assert.equal((await marcar(id, 'ativo', { ativo: false })).status, 400, id);
    }
    assert.equal((await chamar('POST', '/api/admin/sabores', '{quebrado')).status, 400);
    assert.equal(foto(), antes);
});

test('404: sabor inexistente', async () => {
    assert.equal((await chamar('PUT', '/api/admin/sabores/999999', { nome: 'X', precos: precos() })).status, 404);
    assert.equal((await marcar(999999, 'disponibilidade', { disponivel: false })).status, 404);
    assert.equal((await marcar(999999, 'ativo', { ativo: false })).status, 404);
});

test('409: nome repetido, mudando maiúsculas, espaços ou em sabor desativado', async () => {
    for (const nome of ['Calabresa', 'CALABRESA', '  calabresa ', 'Cala​bresa']) {
        assert.equal((await criar(nome)).status, 409, nome);
    }
    assert.equal((await chamar('PUT', '/api/admin/sabores/2', { nome: 'calabresa', precos: precos() })).status, 409);
    const { dados } = await criar('Açaí');
    await marcar(dados.id, 'ativo', { ativo: false });
    const repetido = await criar('AÇAÍ');
    assert.equal(repetido.status, 409);
    assert.match(repetido.dados.erros[0].mensagem, /desativado/);
    // Salvar o próprio sabor com o mesmo nome não é repetição.
    assert.equal((await chamar('PUT', '/api/admin/sabores/1', { nome: 'Calabresa', precos: precos() })).status, 200);
});

test('concorrência: dez cadastros iguais ao mesmo tempo criam um só sabor', async () => {
    const respostas = await Promise.all(Array.from({ length: 10 }, () => criar('Simultâneo')));
    assert.deepEqual(respostas.map((r) => r.status).sort(), [201, ...Array(9).fill(409)]);
    assert.equal(obterBanco().prepare('SELECT COUNT(*) AS n FROM sabores WHERE nome = ?').get('Simultâneo').n, 1);
});

test('esgotado some do cardápio e é recusado (409) na hora; depois volta', async () => {
    await marcar(2, 'disponibilidade', { disponivel: false });
    assert.ok(!(await cardapio()).some((sabor) => sabor.id === 2));
    assert.equal((await pedir(2)).status, 409);
    await marcar(2, 'disponibilidade', { disponivel: true });
    assert.ok((await cardapio()).some((sabor) => sabor.id === 2));
    assert.equal((await pedir(2)).status, 201);
});

test('desativado some do cardápio, recebe 404, continua no banco e pode ser reativado', async () => {
    const antes = (await pedir(3)).dados.numero;
    await marcar(3, 'ativo', { ativo: false });
    assert.ok(!(await cardapio()).some((sabor) => sabor.id === 3));
    assert.equal((await pedir(3)).status, 404);
    const admin = (await chamar('GET', '/api/admin/sabores')).dados;
    assert.equal(admin.find((sabor) => sabor.id === 3).ativo, false);
    assert.equal(listarResumo().find((p) => p.id === antes).itens[0].sabor, 'Portuguesa');
    await marcar(3, 'ativo', { ativo: true });
    assert.equal((await pedir(3)).status, 201);
});

test('não existe rota para apagar sabor', async () => {
    assert.equal((await chamar('DELETE', '/api/admin/sabores/1')).status, 404);
});

test('histórico: nome, preço e taxa de pedidos antigos não mudam', async () => {
    const { dados: sabor } = await criar('Nome Antigo', precos(1000, 2000, 3000));
    const antigo = (await pedir(sabor.id, 'entrega')).dados;
    const ler = () => ({ ...obterBanco().prepare(`
        SELECT p.subtotal, p.taxa_entrega, p.total, i.nome_sabor, i.preco_unitario
        FROM pedidos p JOIN itens_pedido i ON i.pedido_id = p.id WHERE p.id = ?`).get(antigo.numero) });
    const original = ler();

    await chamar('PUT', '/api/admin/sabores/' + sabor.id, { nome: 'Nome Novo', precos: precos(9000, 9900, 9990) });
    await chamar('PUT', '/api/admin/taxa-entrega', { taxaEntrega: 900 });
    await marcar(sabor.id, 'ativo', { ativo: false });

    assert.deepEqual(ler(), original);
    assert.deepEqual(original, { subtotal: 2000, taxa_entrega: 500, total: 2500, nome_sabor: 'Nome Antigo', preco_unitario: 2000 });
    const cozinha = (await chamar('GET', '/api/pedidos')).dados;
    assert.equal(cozinha.find((p) => p.numero === antigo.numero).itens[0].sabor, 'Nome Antigo');

    await marcar(sabor.id, 'ativo', { ativo: true });
    const novo = (await pedir(sabor.id, 'entrega')).dados;
    assert.deepEqual([novo.itens[0].nome, novo.total], ['Nome Novo', 10800]);
    await chamar('PUT', '/api/admin/taxa-entrega', { taxaEntrega: 500 });
});

test('SQL Injection e HTML no nome são gravados como texto comum', async () => {
    for (const nome of ["x'); DROP TABLE pedidos;--", '<img src=x onerror=alert(1)>']) {
        const { status, dados } = await criar(nome);
        assert.equal(status, 201);
        assert.equal(dados.nome, nome);
    }
    assert.ok(listarResumo().length > 0);
});

test('os seeds não sobrescrevem o que a administração mudou', async () => {
    await chamar('PUT', '/api/admin/sabores/1', { nome: 'Calabresa da Casa', precos: precos(3300, 4300, 5300) });
    await marcar(2, 'ativo', { ativo: false });
    await marcar(4, 'disponibilidade', { disponivel: true });
    await chamar('PUT', '/api/admin/taxa-entrega', { taxaEntrega: 750 });
    const antes = foto();

    fecharBanco();                       // reabrir roda as migrations e os seeds de novo
    assert.equal(foto(), antes);
});

test('o mesmo servidor entrega as telas', async () => {
    for (const caminho of ['/admin.html', '/admin.js', '/login.js']) {
        assert.equal((await fetch(base + caminho)).status, 200, caminho);
    }
});
