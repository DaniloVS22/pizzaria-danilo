// Cópia consistente do banco (VACUUM INTO), conferida antes de ser aceita.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function pastaDeBackups(caminhoDoBanco) {
    return path.join(path.dirname(caminhoDoBanco), 'backups');
}

// "ok" quando o arquivo é um banco íntegro deste sistema.
function conferirArquivo(arquivo) {
    const banco = new DatabaseSync(arquivo, { readOnly: true });
    try {
        const integridade = banco.prepare('PRAGMA integrity_check').get().integrity_check;
        banco.prepare('SELECT COUNT(*) FROM pedidos').get();
        return integridade;
    } finally {
        banco.close();
    }
}

// Cria "<banco>-<rotulo>-<data e hora>.db" na pasta de backups e devolve o caminho.
function copiarBanco(conexao, caminhoDoBanco, rotulo, agora = new Date()) {
    const pasta = pastaDeBackups(caminhoDoBanco);
    fs.mkdirSync(pasta, { recursive: true });
    const carimbo = agora.toISOString().replace(/[:.]/g, '-');
    const destino = path.join(pasta, path.parse(caminhoDoBanco).name + '-' + rotulo + '-' + carimbo + '.db');

    conexao.prepare('VACUUM INTO ?').run(destino);

    if (conferirArquivo(destino) !== 'ok') {
        throw new Error('O backup não passou na verificação.');
    }
    return destino;
}

module.exports = { copiarBanco, conferirArquivo, pastaDeBackups };
