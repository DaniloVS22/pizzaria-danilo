// V7: o servidor em modo de produção, como ficará atrás do proxy da hospedagem.
// Tudo roda só neste computador (HOST=127.0.0.1), com dados e senha fictícios.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pasta, caminho, SENHA } = require('./apoio');  // banco temporário: precisa vir antes do resto
const { lerAmbiente } = require('../src/ambiente');
const { criarLimite, ipDoCliente } = require('../src/limites');

const SITE = 'pizzaria.exemplo.test';
const AMBIENTE = {
    ...process.env, NODE_ENV: 'production', URL_PUBLICA: 'https://' + SITE,
    CAMINHO_BANCO: caminho, PORT: '0', HOST: '127.0.0.1',
};

let servidor;
let log = '';

function ligar() {
    return new Promise((pronto, falhou) => {
        const processo = spawn(process.execPath, ['src/server.js'], { cwd: path.join(__dirname, '..'), env: AMBIENTE });
        const limite = setTimeout(() => { processo.kill(); falhou(new Error('não ligou: ' + log)); }, 15000);
        const ler = (texto) => {
            log += texto;
            const achado = String(texto).match(/Produção: porta (\d+)/);
            if (achado) {
                clearTimeout(limite);
                pronto({ processo, porta: Number(achado[1]) });
            }
        };
        processo.stdout.on('data', ler);
        processo.stderr.on('data', ler);
    });
}

const desligar = () => new Promise((pronto) => {
    servidor.processo.once('exit', pronto);
    servidor.processo.kill();
});

before(async () => { servidor = await ligar(); });
after(desligar);

// Imita o proxy: ele recebe o HTTPS e repassa o endereço, o protocolo e o IP.
function chamar(metodo, rota, { corpo, ip = '203.0.113.1', host = SITE, protocolo = 'https', cabecalhos = {} } = {}) {
    return new Promise((pronto, falhou) => {
        const texto = corpo === undefined ? undefined : JSON.stringify(corpo);
        const requisicao = http.request({
            host: '127.0.0.1', port: servidor.porta, method: metodo, path: rota,
            headers: {
                host, 'x-forwarded-proto': protocolo, 'x-real-ip': ip,
                ...(texto ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(texto) } : {}),
                ...cabecalhos,
            },
        }, (resposta) => {
            let recebido = '';
            resposta.on('data', (parte) => { recebido += parte; });
            resposta.on('end', () => pronto({
                status: resposta.statusCode,
                cabecalhos: resposta.headers,
                dados: resposta.headers['content-type']?.includes('json') ? JSON.parse(recebido) : recebido,
            }));
        });
        requisicao.on('error', falhou);
        requisicao.end(texto);
    });
}

const entrar = (ip, senha = SENHA) => chamar('POST', '/api/admin/login', { ip, corpo: { senha } });
const pedir = (ip) => chamar('POST', '/api/pedidos', {
    ip,
    corpo: { nome: 'Maria Ficticia', telefone: '85900000001', tipo: 'retirada', itens: [{ idSabor: 1, tamanho: 'M', quantidade: 1 }] },
});

test('produção recusa iniciar com configuração incompleta ou insegura', (t) => {
    const originais = { ...process.env };
    t.after(() => { process.env = originais; });
    const certas = { NODE_ENV: 'production', URL_PUBLICA: 'https://' + SITE, ADMIN_SENHA: SENHA, CAMINHO_BANCO: caminho };
    const erradas = [
        ['URL_PUBLICA', ''], ['URL_PUBLICA', 'http://' + SITE], ['URL_PUBLICA', 'sem-protocolo'],
        ['ADMIN_SENHA', ''], ['ADMIN_SENHA', 'curta'],
        ['CAMINHO_BANCO', ''], ['CAMINHO_BANCO', 'dados/pizzaria.db'],
        ['CAMINHO_BANCO', path.join(__dirname, '..', 'dados', 'pizzaria.db')],  // dentro do projeto: some no deploy
    ];
    for (const [nome, valor] of erradas) {
        process.env = { ...certas, [nome]: valor };
        assert.throws(() => lerAmbiente(), new RegExp(nome), nome + '=' + valor);
    }
    process.env = { ...certas };
    assert.equal(lerAmbiente().host, '0.0.0.0');
    process.env = { ...certas, NODE_ENV: 'development', HOST: '0.0.0.0' };
    assert.equal(lerAmbiente().host, '127.0.0.1');      // fora de produção, HOST é ignorado
});

test('saúde responde à verificação da hospedagem, sem revelar nada', async () => {
    const resposta = await chamar('GET', '/saude', { host: 'healthcheck.railway.app', protocolo: 'http' });
    assert.equal(resposta.status, 200);
    assert.deepEqual(resposta.dados, { ok: true });
});

test('só atende pelo endereço público e só por HTTPS', async () => {
    assert.equal((await chamar('GET', '/')).status, 200);
    for (const host of ['localhost', 'outro-site.example', SITE + '.malicioso.example']) {
        assert.equal((await chamar('GET', '/api/sabores', { host })).status, 403, host);
    }
    const leitura = await chamar('GET', '/admin.html?x=1', { protocolo: 'http' });
    assert.equal(leitura.status, 301);
    assert.equal(leitura.cabecalhos.location, 'https://' + SITE + '/admin.html?x=1');
    assert.equal((await chamar('POST', '/api/admin/login', { protocolo: 'http', corpo: { senha: SENHA } })).status, 403);
});

test('cabeçalhos de segurança em páginas e na API', async () => {
    for (const rota of ['/', '/api/sabores']) {
        const { cabecalhos } = await chamar('GET', rota);
        assert.match(cabecalhos['content-security-policy'], /default-src 'self'.*frame-ancestors 'none'/);
        assert.equal(cabecalhos['strict-transport-security'], 'max-age=15552000');
        assert.equal(cabecalhos['x-content-type-options'], 'nosniff');
        assert.equal(cabecalhos['x-frame-options'], 'DENY');
        assert.equal(cabecalhos['referrer-policy'], 'no-referrer');
        assert.equal(cabecalhos['x-powered-by'], undefined);
    }
});

test('CORS fechado: nenhum outro site é autorizado a ler a API', async () => {
    const cabecalhos = { origin: 'https://outro-site.example', 'access-control-request-method': 'PATCH' };
    for (const [metodo, rota] of [['OPTIONS', '/api/pedidos/1/status'], ['OPTIONS', '/api/pedidos'], ['GET', '/api/sabores']]) {
        const resposta = await chamar(metodo, rota, { cabecalhos });
        assert.equal(resposta.cabecalhos['access-control-allow-origin'], undefined, metodo + ' ' + rota);
        assert.equal(resposta.cabecalhos['access-control-allow-credentials'], undefined);
    }
});

test('cookie Secure e alterações aceitas só da própria origem https', async () => {
    const login = await entrar('203.0.113.2');
    assert.equal(login.status, 200);
    const [enviado] = login.cabecalhos['set-cookie'];
    for (const marca of [/Secure/, /HttpOnly/, /SameSite=Strict/]) {
        assert.match(enviado, marca);
    }
    const alterar = (origin) => chamar('PUT', '/api/admin/taxa-entrega', {
        corpo: { taxaEntrega: 500 }, cabecalhos: { cookie: enviado.split(';')[0], origin },
    });
    assert.equal((await alterar('https://' + SITE)).status, 200);
    for (const origin of ['http://' + SITE, 'https://outro-site.example', 'null']) {
        assert.equal((await alterar(origin)).status, 403, origin);
    }
});

test('bloqueio de login vale para o IP que errou, não para todos', async () => {
    for (let i = 0; i < 4; i++) {
        assert.equal((await entrar('198.51.100.7', 'errada-' + i)).status, 401);
    }
    assert.equal((await entrar('198.51.100.7', 'errada-4')).status, 429);
    assert.equal((await entrar('198.51.100.7')).status, 429);
    assert.equal((await entrar('198.51.100.8')).status, 200);   // o dono continua entrando
});

test('pedidos em excesso do mesmo IP recebem 429; outro visitante não é afetado', async () => {
    for (let i = 0; i < 20; i++) {
        assert.equal((await pedir('192.0.2.50')).status, 201, 'pedido ' + (i + 1));
    }
    const barrado = await pedir('192.0.2.50');
    assert.equal(barrado.status, 429);
    assert.ok(Number(barrado.cabecalhos['retry-after']) > 0);
    assert.equal((await pedir('192.0.2.51')).status, 201);
});

test('o limite conta por janela de tempo, e o IP informado só vale em produção', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const limite = criarLimite({ maximo: 2, janela: 60000, chave: () => 'a' });
    const passar = () => {
        let status = 200;
        const res = { set() {}, status(codigo) { status = codigo; return { json() {} }; } };
        limite({}, res, () => {});
        return status;
    };
    assert.deepEqual([passar(), passar(), passar()], [200, 200, 429]);
    t.mock.timers.tick(60000);
    assert.equal(passar(), 200);

    const requisicao = { get: () => '203.0.113.99', socket: { remoteAddress: '127.0.0.1' } };
    assert.equal(ipDoCliente(requisicao), '127.0.0.1');   // este processo não está em produção
});

test('reinício: pedidos continuam no banco, sessões caem e há um backup do dia', async () => {
    const [cookie] = (await entrar('203.0.113.3')).cabecalhos['set-cookie'][0].split(';');
    const listar = () => chamar('GET', '/api/pedidos', { cabecalhos: { cookie } });
    const antes = (await listar()).dados.length;
    assert.ok(antes >= 21);

    await desligar();
    servidor = await ligar();
    assert.equal((await listar()).status, 401);
    const [novo] = (await entrar('203.0.113.3')).cabecalhos['set-cookie'][0].split(';');
    assert.equal((await chamar('GET', '/api/pedidos', { cabecalhos: { cookie: novo } })).dados.length, antes);

    const diarios = fs.readdirSync(path.join(pasta, 'backups')).filter((nome) => nome.includes('-diario-'));
    assert.equal(diarios.length, 1);                  // ligar de novo no mesmo dia não repete
});

test('o log de produção não mostra senha, telefone nem nome', () => {
    for (const segredo of [SENHA, 'errada-', '85900000001', 'Maria Ficticia', 'sessao_pizzaria']) {
        assert.ok(!log.includes(segredo), 'o log contém um dado sensível');
    }
});
