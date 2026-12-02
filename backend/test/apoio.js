// Cada arquivo de teste roda em um processo próprio, com um banco temporário só seu.
// O banco de verdade (backend/dados/) nunca é tocado pelos testes.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fecharBanco } = require('../src/db/conexao');

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'pizzaria-teste-'));
const caminho = path.join(pasta, 'teste.db');
process.env.CAMINHO_BANCO = caminho;

process.on('exit', () => {
    fecharBanco();
    fs.rmSync(pasta, { recursive: true, force: true });
});

module.exports = { pasta, caminho };
