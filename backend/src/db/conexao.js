const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const PASTA_BACKEND = path.join(__dirname, '..', '..');
const PASTA_MIGRATIONS = path.join(__dirname, 'migrations');
const PASTA_SEEDS = path.join(__dirname, 'seeds');

let banco = null;

// CAMINHO_BANCO vem do ambiente (.env); caminhos relativos partem de backend/.
function caminhoDoBanco() {
    return path.resolve(PASTA_BACKEND, process.env.CAMINHO_BANCO || 'dados/pizzaria.db');
}

// Executa "acao" em uma transação: ou grava tudo (COMMIT) ou nada (ROLLBACK).
function emTransacao(conexao, acao) {
    conexao.exec('BEGIN IMMEDIATE');
    try {
        const resultado = acao();
        conexao.exec('COMMIT');
        return resultado;
    } catch (erro) {
        if (conexao.isTransaction) {
            conexao.exec('ROLLBACK');
        }
        throw erro;
    }
}

function lerArquivosSql(pasta) {
    return fs.readdirSync(pasta)
        .filter((nome) => nome.endsWith('.sql'))
        .sort()
        .map((nome) => ({ nome, sql: fs.readFileSync(path.join(pasta, nome), 'utf8') }));
}

// Cópia consistente do banco (VACUUM INTO), conferida antes de seguir.
function criarBackup(conexao, caminho, migration) {
    const pasta = path.join(path.dirname(caminho), 'backups');
    fs.mkdirSync(pasta, { recursive: true });
    const carimbo = new Date().toISOString().replace(/[:.]/g, '-');
    const destino = path.join(pasta,
        path.parse(caminho).name + '-antes-de-' + path.parse(migration).name + '-' + carimbo + '.db');

    conexao.prepare('VACUUM INTO ?').run(destino);

    const copia = new DatabaseSync(destino, { readOnly: true });
    const resultado = copia.prepare('PRAGMA integrity_check').get().integrity_check;
    copia.close();
    if (resultado !== 'ok') {
        throw new Error('O backup não passou na verificação. A migration não foi aplicada.');
    }
    console.log('Backup do banco criado em ' + destino);
}

// Aplica, em ordem, as migrations que ainda não foram aplicadas.
function migrar(conexao, caminho) {
    conexao.exec('CREATE TABLE IF NOT EXISTS migrations_aplicadas (nome TEXT PRIMARY KEY, aplicada_em TEXT NOT NULL)');

    const aplicadas = new Set(conexao.prepare('SELECT nome FROM migrations_aplicadas').all().map((m) => m.nome));
    const pendentes = lerArquivosSql(PASTA_MIGRATIONS).filter((m) => !aplicadas.has(m.nome));

    // Banco que já existia: faz backup antes de mexer na estrutura.
    if (aplicadas.size > 0 && pendentes.length > 0) {
        criarBackup(conexao, caminho, pendentes[0].nome);
    }

    for (const { nome, sql } of pendentes) {
        emTransacao(conexao, () => {
            if (conexao.prepare('SELECT 1 FROM migrations_aplicadas WHERE nome = ?').get(nome)) {
                return;
            }
            conexao.exec(sql);
            conexao.prepare('INSERT INTO migrations_aplicadas (nome, aplicada_em) VALUES (?, ?)')
                .run(nome, new Date().toISOString());
        });
    }
}

function semear(conexao) {
    for (const { sql } of lerArquivosSql(PASTA_SEEDS)) {
        emTransacao(conexao, () => conexao.exec(sql));
    }
}

// Abre o banco na primeira vez que for usado, já com tabelas e dados iniciais.
function obterBanco() {
    if (banco) {
        return banco;
    }
    const caminho = caminhoDoBanco();
    fs.mkdirSync(path.dirname(caminho), { recursive: true });

    const conexao = new DatabaseSync(caminho);
    conexao.exec('PRAGMA foreign_keys = ON');    // faz valer as chaves estrangeiras
    conexao.exec('PRAGMA busy_timeout = 5000');  // espera se outro processo estiver gravando
    conexao.exec('PRAGMA secure_delete = ON');   // dado apagado é sobrescrito no arquivo

    try {
        migrar(conexao, caminho);
        semear(conexao);
    } catch (erro) {
        conexao.close();  // não deixa o arquivo preso se a preparação falhar
        throw erro;
    }
    banco = conexao;
    return banco;
}

function fecharBanco() {
    if (banco) {
        banco.close();
        banco = null;
    }
}

module.exports = { obterBanco, fecharBanco, emTransacao, caminhoDoBanco };
