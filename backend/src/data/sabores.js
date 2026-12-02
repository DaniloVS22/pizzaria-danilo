// Consultas do cardápio. O "?" é um parâmetro: o valor nunca vira parte do SQL.
const { obterBanco } = require('../db/conexao');

const SELECAO = `
    SELECT s.id, s.nome, s.disponivel, p.tamanho, p.valor_centavos
    FROM sabores s
    LEFT JOIN precos p ON p.sabor_id = s.id`;

const ORDEM = " ORDER BY s.id, CASE p.tamanho WHEN 'P' THEN 1 WHEN 'M' THEN 2 ELSE 3 END";

// Junta as linhas (uma por tamanho) em { id, nome, disponivel, precos: { P, M, G } }.
function montarSabores(linhas) {
    const sabores = new Map();

    for (const linha of linhas) {
        if (!sabores.has(linha.id)) {
            sabores.set(linha.id, {
                id: linha.id, nome: linha.nome, disponivel: linha.disponivel === 1, precos: {},
            });
        }
        if (linha.tamanho) {
            sabores.get(linha.id).precos[linha.tamanho] = linha.valor_centavos;
        }
    }

    return [...sabores.values()];
}

function listarSabores() {
    return montarSabores(obterBanco().prepare(SELECAO + ORDEM).all());
}

// Devolve o sabor ou undefined.
function buscarSabor(idSabor) {
    const linhas = obterBanco().prepare(SELECAO + ' WHERE s.id = ?' + ORDEM).all(idSabor);
    return montarSabores(linhas)[0];
}

module.exports = { listarSabores, buscarSabor };
