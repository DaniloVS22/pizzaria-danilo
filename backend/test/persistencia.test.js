// Liga o servidor de verdade em outro processo, desliga e liga de novo.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { caminho } = require('./apoio');  // banco temporário: precisa vir antes do resto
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
