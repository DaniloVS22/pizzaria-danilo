// Backup diário e restauração.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync, backup } = require('node:sqlite');
const { obterBanco, fecharBanco, caminhoDoBanco } = require('../db/conexao');
const { copiarBanco, conferirArquivo, pastaDeBackups } = require('../db/copia');
const { aplicarRetencao, UM_DIA } = require('./retencao');

const DIAS_DE_BACKUP = 7;
const DIARIO = /-diario-(\d{4}-\d{2}-\d{2})T.*\.db$/;

// Faz no máximo um backup por dia e apaga os diários com mais de 7 dias.
// Os outros backups (antes de migration ou restauração, manuais) não são tocados.
function backupDiario(agora = new Date()) {
    const pasta = pastaDeBackups(caminhoDoBanco());
    const diarios = () => (fs.existsSync(pasta) ? fs.readdirSync(pasta) : []).filter((nome) => DIARIO.test(nome));
    const hoje = agora.toISOString().slice(0, 10);

    let criado = null;
    if (!diarios().some((nome) => nome.match(DIARIO)[1] === hoje)) {
        criado = copiarBanco(obterBanco(), caminhoDoBanco(), 'diario', agora);
    }

    const limite = new Date(agora.getTime() - DIAS_DE_BACKUP * UM_DIA).toISOString().slice(0, 10);
    for (const nome of diarios()) {
        if (nome.match(DIARIO)[1] <= limite) {
            fs.rmSync(path.join(pasta, nome));
        }
    }
    return criado;
}

function agendarBackup() {
    const executar = () => {
        try {
            const criado = backupDiario();
            if (criado) console.log('Backup diário criado.');
        } catch (erro) {
            console.error('Falha no backup diário: ' + erro.message);
        }
    };
    executar();
    return setInterval(executar, UM_DIA);
}

// Substitui o conteúdo do banco pelo do backup. Antes, guarda o estado atual.
async function restaurar(arquivo) {
    if (!fs.existsSync(arquivo) || conferirArquivo(arquivo) !== 'ok') {
        throw new Error('Arquivo de backup inexistente ou danificado.');
    }
    const seguranca = copiarBanco(obterBanco(), caminhoDoBanco(), 'antes-de-restaurar');
    fecharBanco();

    // A cópia usa o mecanismo do próprio SQLite, que respeita o bloqueio do banco.
    const origem = new DatabaseSync(arquivo, { readOnly: true });
    try {
        await backup(origem, caminhoDoBanco());
    } finally {
        origem.close();
    }

    obterBanco();          // aplica migrations, se o backup for de uma versão antiga
    aplicarRetencao();     // o backup pode trazer dados que já venceram
    return seguranca;
}

module.exports = { backupDiario, agendarBackup, restaurar, DIAS_DE_BACKUP };
