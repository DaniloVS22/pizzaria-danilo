const fs = require('node:fs');
const path = require('node:path');

// Lê backend/.env, se existir. Variáveis já definidas no terminal têm prioridade.
function carregarAmbiente() {
    const arquivo = path.join(__dirname, '..', '.env');
    if (fs.existsSync(arquivo)) {
        process.loadEnvFile(arquivo);
    }
}

module.exports = carregarAmbiente;
