// Cada arquivo de teste roda em um processo próprio, com um banco temporário só seu.
// O banco de verdade (backend/dados/) nunca é tocado pelos testes.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fecharBanco } = require('../src/db/conexao');

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'pizzaria-teste-'));
const caminho = path.join(pasta, 'teste.db');
process.env.CAMINHO_BANCO = caminho;

// Senha FICTÍCIA, só para os testes. A real fica no backend/.env.
const SENHA = 'senha-ficticia-de-teste';
process.env.ADMIN_SENHA = SENHA;

// Faz login e devolve o cookie para mandar nas próximas requisições.
async function entrar(base) {
    const resposta = await fetch(base + '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senha: SENHA }),
    });
    if (resposta.status !== 200) {
        throw new Error('login de teste falhou: ' + resposta.status);
    }
    return resposta.headers.get('set-cookie').split(';')[0];
}

process.on('exit', () => {
    fecharBanco();
    fs.rmSync(pasta, { recursive: true, force: true });
});

module.exports = { pasta, caminho, SENHA, entrar };
