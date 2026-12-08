// Variáveis de ambiente e a diferença entre desenvolvimento e produção.
const fs = require('node:fs');
const path = require('node:path');

const PASTA_PROJETO = path.resolve(__dirname, '..', '..');
const SENHA_MINIMA = 12;

// Lê backend/.env, se existir. Variáveis já definidas no terminal têm prioridade.
// Na hospedagem não há arquivo: as variáveis são cadastradas no painel.
function carregarAmbiente() {
    const arquivo = path.join(__dirname, '..', '.env');
    if (fs.existsSync(arquivo)) {
        process.loadEnvFile(arquivo);
    }
}

function emProducao() {
    return process.env.NODE_ENV === 'production';
}

function dentroDoProjeto(caminho) {
    const relativo = path.relative(PASTA_PROJETO, path.resolve(caminho));
    return !relativo.startsWith('..') && !path.isAbsolute(relativo);
}

// Em produção, recusa iniciar com configuração incompleta: é melhor o deploy
// falhar do que o site subir inseguro ou perder o banco no próximo reinício.
function lerAmbiente() {
    const producao = emProducao();
    const ambiente = {
        producao,
        porta: process.env.PORT || 3000,
        // Fora de produção, sempre só este computador. A hospedagem precisa de 0.0.0.0.
        host: producao ? process.env.HOST || '0.0.0.0' : '127.0.0.1',
        urlPublica: null,
    };
    if (!producao) {
        return ambiente;
    }

    const problemas = [];
    const url = URL.parse(process.env.URL_PUBLICA || '');
    if (url?.protocol !== 'https:') {
        problemas.push('URL_PUBLICA com o endereço https do site');
    }
    if ((process.env.ADMIN_SENHA || '').length < SENHA_MINIMA) {
        problemas.push('ADMIN_SENHA com ' + SENHA_MINIMA + ' caracteres ou mais');
    }
    const banco = process.env.CAMINHO_BANCO || '';
    if (!path.isAbsolute(banco) || dentroDoProjeto(banco)) {
        problemas.push('CAMINHO_BANCO com um caminho absoluto no volume persistente, fora da pasta do projeto');
    }
    if (problemas.length > 0) {
        throw new Error('Produção não iniciada. Defina: ' + problemas.join('; ') + '.');
    }

    ambiente.urlPublica = url;
    return ambiente;
}

module.exports = { carregarAmbiente, emProducao, lerAmbiente };
