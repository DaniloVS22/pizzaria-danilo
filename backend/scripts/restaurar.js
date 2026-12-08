// Restaura um backup: npm run restaurar -- <arquivo> --confirmar
require('../src/ambiente').carregarAmbiente();
const fs = require('node:fs');
const path = require('node:path');
const { fecharBanco, caminhoDoBanco } = require('../src/db/conexao');
const { pastaDeBackups } = require('../src/db/copia');
const { restaurar } = require('../src/services/backup');

const [nome, confirmacao] = process.argv.slice(2);
const pasta = pastaDeBackups(caminhoDoBanco());

if (!nome || confirmacao !== '--confirmar') {
    console.log('Uso: npm run restaurar -- <arquivo> --confirmar');
    console.log('Pare o servidor antes. Os pedidos feitos depois do backup deixam de aparecer.');
    console.log('Backups em ' + pasta + ':');
    for (const arquivo of fs.existsSync(pasta) ? fs.readdirSync(pasta) : []) {
        console.log('  ' + arquivo);
    }
    process.exitCode = 1;
} else {
    restaurar(path.resolve(pasta, nome))
        .then((seguranca) => console.log('Restaurado. O estado anterior ficou em ' + seguranca +
            '\nReinicie o servidor.'))
        .catch((erro) => {
            console.error(erro.message);
            process.exitCode = 1;
        })
        .finally(fecharBanco);
}
