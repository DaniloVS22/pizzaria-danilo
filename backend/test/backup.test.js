// V7: backup diário e restauração.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const { pasta, caminho } = require('./apoio');  // banco temporário: precisa vir antes do resto
const { obterBanco, fecharBanco } = require('../src/db/conexao');
const { salvarPedido } = require('../src/data/pedidos');
const { backupDiario } = require('../src/services/backup');
const { UM_DIA } = require('../src/services/retencao');

const backups = path.join(pasta, 'backups');
const listar = (trecho) => fs.readdirSync(backups).filter((nome) => nome.includes(trecho)).sort();

const novoPedido = () => salvarPedido({
    nome: 'Cliente Ficticio', telefone: '5585900000009', tipo: 'retirada', endereco: null,
    subtotal: 5000, taxaEntrega: 0, total: 5000,
    itens: [{ idSabor: 1, tamanho: 'G', quantidade: 1, precoUnitario: 5000 }],
});
const contarPedidos = () => obterBanco().prepare('SELECT COUNT(*) AS n FROM pedidos').get().n;

function rodar(...args) {
    return execFileSync(process.execPath, args, {
        cwd: path.join(__dirname, '..'), env: process.env, encoding: 'utf8', stdio: 'pipe',
    });
}

test('um backup por dia, guardados por 7 dias; os outros não são apagados', () => {
    const inicio = new Date('2026-03-01T10:00:00Z');
    assert.ok(backupDiario(inicio));
    assert.equal(backupDiario(new Date(inicio.getTime() + 3600000)), null);   // mesmo dia
    fs.copyFileSync(path.join(backups, listar('-diario-')[0]), path.join(backups, 'copia-antiga-2020-01-01.db'));

    for (let dia = 1; dia <= 10; dia++) {
        backupDiario(new Date(inicio.getTime() + dia * UM_DIA));
    }
    const dias = listar('-diario-').map((nome) => nome.match(/\d{4}-\d{2}-\d{2}/)[0]);
    assert.equal(dias.length, 7);
    assert.deepEqual([dias[0], dias.at(-1)], ['2026-03-05', '2026-03-11']);
    assert.equal(listar('copia-antiga').length, 1);
});

test('backup e restauração pelos comandos, guardando o estado anterior', () => {
    obterBanco().exec('DELETE FROM pedidos');
    novoPedido();
    assert.match(rodar('scripts/backup.js'), /Backup criado/);
    const [copia] = listar('-manual-');

    novoPedido();
    obterBanco().prepare('UPDATE precos SET valor_centavos = 9999 WHERE sabor_id = 1').run();
    assert.equal(contarPedidos(), 2);

    // Sem --confirmar nada muda.
    assert.throws(() => rodar('scripts/restaurar.js', copia), (erro) => erro.stdout.includes('Uso:'));
    assert.equal(contarPedidos(), 2);

    // Restaura com o banco ainda aberto por este processo, como faria um servidor ligado.
    assert.match(rodar('scripts/restaurar.js', copia, '--confirmar'), /Restaurado/);
    assert.equal(contarPedidos(), 1);
    assert.equal(obterBanco().prepare("SELECT valor_centavos FROM precos WHERE sabor_id = 1 AND tamanho = 'G'").get().valor_centavos, 5000);

    const anterior = new DatabaseSync(path.join(backups, listar('antes-de-restaurar')[0]), { readOnly: true });
    assert.equal(anterior.prepare('SELECT COUNT(*) AS n FROM pedidos').get().n, 2);
    anterior.close();
});

test('arquivo danificado ou inexistente não toca no banco', () => {
    fs.writeFileSync(path.join(backups, 'estragado.db'), 'isto não é um banco');
    const antes = contarPedidos();
    fecharBanco();
    for (const arquivo of ['estragado.db', 'nao-existe.db']) {
        assert.throws(() => rodar('scripts/restaurar.js', arquivo, '--confirmar'), arquivo);
    }
    assert.equal(contarPedidos(), antes);
    assert.ok(fs.existsSync(caminho));
});
