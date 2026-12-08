// Liga o servidor de verdade em outro processo, desliga e liga de novo.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const { spawn, execFileSync } = require('node:child_process');
const { caminho, entrar, SENHA } = require('./apoio');  // banco temporário: precisa vir antes do resto
const { obterBanco, fecharBanco } = require('../src/db/conexao');

const pastaBackend = path.join(__dirname, '..');
const ambiente = { ...process.env, CAMINHO_BANCO: caminho, PORT: '0' };  // porta livre qualquer

function ligarServidor() {
    return new Promise((pronto, falhou) => {
        const processo = spawn(process.execPath, ['src/server.js'], { cwd: pastaBackend, env: ambiente });
        let saida = '';
        const limite = setTimeout(() => { processo.kill(); falhou(new Error('servidor não ligou: ' + saida)); }, 15000);

        processo.stderr.on('data', (texto) => { saida += texto; });
        processo.stdout.on('data', (texto) => {
            saida += texto;
            const achado = saida.match(/localhost:(\d+)/);
            if (achado) {
                clearTimeout(limite);
                pronto({ processo, base: 'http://127.0.0.1:' + achado[1] });
            }
        });
    });
}

function desligar({ processo }) {
    return new Promise((pronto) => {
        processo.once('exit', pronto);
        processo.kill();  // encerra de forma brusca, como uma queda
    });
}

async function pedir(base) {
    const resposta = await fetch(base + '/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            nome: 'Maria Ficticia', telefone: '85900000001', tipo: 'retirada',
            itens: [{ idSabor: 2, tamanho: 'M', quantidade: 1 }],
        }),
    });
    return resposta.json();
}

test('pedidos e preços sobrevivem a reiniciar o servidor', { timeout: 60000 }, async () => {
    let servidor = await ligarServidor();
    const primeiro = await pedir(servidor.base);
    await desligar(servidor);

    // Com o servidor desligado: muda um preço e envelhece um pedido de teste.
    obterBanco().prepare('UPDATE precos SET valor_centavos = ? WHERE sabor_id = 2 AND tamanho = ?').run(3700, 'M');
    fecharBanco();

    servidor = await ligarServidor();
    const segundo = await pedir(servidor.base);
    await desligar(servidor);

    assert.equal(primeiro.numero, 1);
    assert.equal(segundo.numero, 2);        // a numeração continua
    assert.equal(primeiro.total, 3500);
    assert.equal(segundo.total, 3700);      // o seed não desfez o preço novo

    const gravados = obterBanco().prepare('SELECT total, nome FROM pedidos ORDER BY id').all();
    assert.deepEqual(gravados.map((p) => p.total), [3500, 3700]);
    assert.equal(gravados[0].nome, 'Maria Ficticia');

    obterBanco().prepare('UPDATE pedidos SET criado_em = ? WHERE id = 1').run('2000-01-01T00:00:00.000Z');
    fecharBanco();

    servidor = await ligarServidor();       // a inicialização aplica a retenção
    await desligar(servidor);
    assert.equal(obterBanco().prepare('SELECT nome FROM pedidos WHERE id = 1').get().nome, null);
    fecharBanco();
});

test('comandos manuais: limpar-dados, ver-pedidos e titular', () => {
    const rodar = (...args) => execFileSync(process.execPath, args, { cwd: pastaBackend, env: ambiente, encoding: 'utf8' });
    assert.match(rodar('scripts/limpar-dados.js'), /0 pedido\(s\)/);

    const resumo = rodar('scripts/ver-pedidos.js');
    assert.match(resumo, /2 pedido\(s\) no banco/);
    assert.ok(!resumo.includes('Maria') && !resumo.includes('85900000001'));  // sem dados pessoais

    assert.match(rodar('scripts/titular.js', 'ver', '(85) 90000-0001'), /Maria Ficticia/);
    assert.match(rodar('scripts/titular.js', 'apagar', '(85) 90000-0001'), /1 pedido\(s\) anonimizado/);
});

test('V5: status sobrevive a reiniciar e dois servidores não avançam o mesmo pedido duas vezes', { timeout: 60000 }, async () => {
    // As sessões ficam na memória de cada processo: é preciso entrar em cada servidor.
    const ligarEEntrar = async () => {
        const servidor = await ligarServidor();
        return { ...servidor, cookie: await entrar(servidor.base) };
    };
    const avancar = (servidor, numero, status) => fetch(servidor.base + '/api/pedidos/' + numero + '/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: servidor.cookie },
        body: JSON.stringify({ status }),
    });

    let servidor = await ligarEEntrar();
    const { numero } = await pedir(servidor.base);
    assert.equal((await avancar(servidor, numero, 'em_preparo')).status, 200);
    await desligar(servidor);

    const antiga = servidor.cookie;
    servidor = await ligarEEntrar();
    const outro = await ligarEEntrar();     // segundo processo usando o mesmo banco
    const semSessao = await fetch(servidor.base + '/api/pedidos', { headers: { Cookie: antiga } });
    assert.equal(semSessao.status, 401);    // reiniciar encerra as sessões
    const lista = await (await fetch(servidor.base + '/api/pedidos', { headers: { Cookie: servidor.cookie } })).json();
    assert.equal(lista.find((p) => p.numero === numero).status, 'em_preparo');

    const respostas = await Promise.all([avancar(servidor, numero, 'pronto'), avancar(outro, numero, 'pronto')]);
    await desligar(servidor);
    await desligar(outro);

    assert.deepEqual(respostas.map((r) => r.status).sort(), [200, 409]);
    assert.equal(obterBanco().prepare('SELECT status FROM pedidos WHERE id = ?').get(numero).status, 'pronto');
    fecharBanco();
});

// Os outros endereços deste computador na rede local, se houver.
const enderecosDeRede = Object.values(os.networkInterfaces()).flat()
    .filter((rede) => rede.family === 'IPv4' && !rede.internal)
    .map((rede) => rede.address);

test('o servidor não aceita conexões pela rede', { skip: enderecosDeRede.length === 0, timeout: 60000 }, async () => {
    const servidor = await ligarServidor();
    const porta = Number(new URL(servidor.base).port);
    const conecta = (host) => new Promise((pronto) => {
        const tomada = net.connect({ host, port: porta, timeout: 1500 });
        tomada.on('connect', () => { tomada.destroy(); pronto(true); });
        tomada.on('timeout', () => { tomada.destroy(); pronto(false); });
        tomada.on('error', () => pronto(false));
    });
    const local = await conecta('127.0.0.1');
    const pelaRede = await Promise.all(enderecosDeRede.map(conecta));
    await desligar(servidor);

    assert.equal(local, true);
    assert.ok(pelaRede.every((conectou) => !conectou));
});

test('o log do servidor não mostra senha, cookie nem dados do cliente', { timeout: 60000 }, async () => {
    const servidor = await ligarServidor();
    let log = '';
    for (const fluxo of [servidor.processo.stdout, servidor.processo.stderr]) {
        fluxo.on('data', (texto) => { log += texto; });
    }
    const cookie = await entrar(servidor.base);
    await fetch(servidor.base + '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"senha":"' + SENHA,                       // JSON quebrado com a senha dentro
    });
    await pedir(servidor.base);
    // Força um erro interno (500), que é o caso em que o servidor escreve no log.
    obterBanco().exec("CREATE TRIGGER falha BEFORE INSERT ON pedidos BEGIN SELECT RAISE(ABORT, 'falha proposital'); END");
    await pedir(servidor.base);
    await fetch(servidor.base + '/api/admin/sabores', { headers: { Cookie: cookie } });
    await new Promise((pronto) => setTimeout(pronto, 300));
    await desligar(servidor);
    obterBanco().exec('DROP TRIGGER falha');
    fecharBanco();

    assert.match(log, /falha proposital/);
    for (const segredo of [SENHA, cookie.split('=')[1], 'Maria Ficticia', '85900000001']) {
        assert.ok(!log.includes(segredo), 'o log contém um dado sensível');
    }
});
