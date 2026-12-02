// Consultas dos pedidos. Todos os valores entram por parâmetros "?".
const { obterBanco, emTransacao } = require('../db/conexao');

// Grava o pedido e os itens na MESMA transação: ou entram todos, ou nenhum.
// preco_unitario copia o preço de agora, para o pedido não mudar no futuro.
function salvarPedido(dados) {
    const banco = obterBanco();

    return emTransacao(banco, () => {
        const resultado = banco.prepare(`
            INSERT INTO pedidos (nome, telefone, tipo, endereco, subtotal, taxa_entrega, total, criado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .run(dados.nome, dados.telefone, dados.tipo, dados.endereco,
                dados.subtotal, dados.taxaEntrega, dados.total, new Date().toISOString());

        const numero = Number(resultado.lastInsertRowid);

        const inserirItem = banco.prepare(`
            INSERT INTO itens_pedido (pedido_id, sabor_id, tamanho, quantidade, preco_unitario)
            VALUES (?, ?, ?, ?, ?)`);

        for (const item of dados.itens) {
            inserirItem.run(numero, item.idSabor, item.tamanho, item.quantidade, item.precoUnitario);
        }

        return { numero, ...dados };
    });
}

// Apaga os dados pessoais dos pedidos criados antes de "limite". Itens e valores ficam.
function anonimizarCriadosAntesDe(limite, agora) {
    const resultado = obterBanco().prepare(`
        UPDATE pedidos
        SET nome = NULL, telefone = NULL, endereco = NULL, anonimizado_em = ?
        WHERE anonimizado_em IS NULL AND criado_em < ?`)
        .run(agora, limite);
    return Number(resultado.changes);
}

// Pedido do titular: dados guardados para um telefone.
function buscarPorTelefone(telefone) {
    return obterBanco().prepare(
        'SELECT id, nome, telefone, tipo, endereco, criado_em FROM pedidos WHERE telefone = ? ORDER BY id')
        .all(telefone);
}

function anonimizarPorTelefone(telefone, agora) {
    const resultado = obterBanco().prepare(`
        UPDATE pedidos
        SET nome = NULL, telefone = NULL, endereco = NULL, anonimizado_em = ?
        WHERE telefone = ?`)
        .run(agora, telefone);
    return Number(resultado.changes);
}

// Resumo sem dados pessoais, com o preço congelado de cada item.
function listarResumo() {
    const banco = obterBanco();
    const itens = banco.prepare(`
        SELECT i.quantidade, s.nome AS sabor, i.tamanho, i.preco_unitario
        FROM itens_pedido i
        JOIN sabores s ON s.id = i.sabor_id
        WHERE i.pedido_id = ?
        ORDER BY i.id`);

    return banco.prepare('SELECT id, tipo, total, status, criado_em, anonimizado_em FROM pedidos ORDER BY id')
        .all()
        .map((pedido) => ({ ...pedido, itens: itens.all(pedido.id) }));
}

module.exports = {
    salvarPedido, anonimizarCriadosAntesDe, buscarPorTelefone, anonimizarPorTelefone, listarResumo,
};
