// Consultas do cardápio. O "?" é um parâmetro: o valor nunca vira parte do SQL.
const { obterBanco } = require('../db/conexao');
const { TAMANHOS } = require('./configuracao');

const SELECAO = `
    SELECT s.id, s.nome, s.disponivel, s.ativo, p.tamanho, p.valor_centavos
    FROM sabores s
    LEFT JOIN precos p ON p.sabor_id = s.id`;

const ORDEM = " ORDER BY s.id, CASE p.tamanho WHEN 'P' THEN 1 WHEN 'M' THEN 2 ELSE 3 END";

// Junta as linhas (uma por tamanho) em { id, nome, disponivel, ativo, precos: { P, M, G } }.
function montarSabores(linhas) {
    const sabores = new Map();

    for (const linha of linhas) {
        if (!sabores.has(linha.id)) {
            sabores.set(linha.id, {
                id: linha.id, nome: linha.nome, disponivel: linha.disponivel === 1,
                ativo: linha.ativo === 1, precos: {},
            });
        }
        if (linha.tamanho) {
            sabores.get(linha.id).precos[linha.tamanho] = linha.valor_centavos;
        }
    }

    return [...sabores.values()];
}

// Todos os sabores, inclusive esgotados e desativados (administração).
function listarSabores() {
    return montarSabores(obterBanco().prepare(SELECAO + ORDEM).all());
}

// O que o cliente vê: só o que pode ser pedido agora.
function listarCardapio() {
    const filtro = ' WHERE s.ativo = 1 AND s.disponivel = 1';
    return montarSabores(obterBanco().prepare(SELECAO + filtro + ORDEM).all())
        .map(({ ativo, ...sabor }) => sabor);
}

// Devolve o sabor ou undefined.
function buscarSabor(idSabor) {
    const linhas = obterBanco().prepare(SELECAO + ' WHERE s.id = ?' + ORDEM).all(idSabor);
    return montarSabores(linhas)[0];
}

function gravarPrecos(idSabor, precos) {
    const gravar = obterBanco().prepare(`
        INSERT INTO precos (sabor_id, tamanho, valor_centavos) VALUES (?, ?, ?)
        ON CONFLICT (sabor_id, tamanho) DO UPDATE SET valor_centavos = excluded.valor_centavos`);
    for (const tamanho of TAMANHOS) {
        gravar.run(idSabor, tamanho, precos[tamanho]);
    }
}

// Chame dentro de uma transação: sabor e preços entram juntos.
function inserirSabor({ nome, precos }) {
    const resultado = obterBanco().prepare('INSERT INTO sabores (nome, disponivel) VALUES (?, 1)').run(nome);
    const id = Number(resultado.lastInsertRowid);
    gravarPrecos(id, precos);
    return id;
}

function atualizarSabor(id, { nome, precos }) {
    obterBanco().prepare('UPDATE sabores SET nome = ? WHERE id = ?').run(nome, id);
    gravarPrecos(id, precos);
}

// O nome da coluna vem desta lista fixa, nunca da requisição.
const MARCACOES = {
    disponivel: 'UPDATE sabores SET disponivel = ? WHERE id = ?',
    ativo: 'UPDATE sabores SET ativo = ? WHERE id = ?',
};

function marcarSabor(id, campo, valor) {
    obterBanco().prepare(MARCACOES[campo]).run(valor ? 1 : 0, id);
}

module.exports = { listarSabores, listarCardapio, buscarSabor, inserirSabor, atualizarSabor, marcarSabor };
