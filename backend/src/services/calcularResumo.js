// Só faz contas: recebe tudo pronto, não valida e não acessa o banco.
// Valores em centavos.

// "itens" já validados, cada um com precoUnitario e quantidade.
function calcularResumo(itens, tipo, taxaEntrega) {
    const detalhados = itens.map((item) => ({ ...item, subtotal: item.precoUnitario * item.quantidade }));
    const subtotal = detalhados.reduce((soma, item) => soma + item.subtotal, 0);
    const taxa = tipo === 'entrega' ? taxaEntrega : 0;

    return { itens: detalhados, subtotal, taxaEntrega: taxa, total: subtotal + taxa };
}

module.exports = { calcularResumo };
