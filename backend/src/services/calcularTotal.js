const { buscarSabor } = require('../data/sabores');
const { lerTaxaEntrega } = require('../data/configuracao');
const { validarItens } = require('./validarPedido');

// Valida os itens, busca os preços no banco e calcula tudo.
// Qualquer preço ou total enviado pelo cliente é ignorado.
function calcularResumo(itens, tipo) {
    const detalhados = validarItens(itens).map(function (item) {
        const sabor = buscarSabor(item.idSabor);
        const precoUnitario = sabor.precos[item.tamanho];
        return {
            idSabor: sabor.id,
            nome: sabor.nome,
            tamanho: item.tamanho,
            quantidade: item.quantidade,
            precoUnitario: precoUnitario,
            subtotal: precoUnitario * item.quantidade,
        };
    });

    const subtotal = detalhados.reduce((soma, item) => soma + item.subtotal, 0);
    const taxaEntrega = tipo === 'entrega' ? lerTaxaEntrega() : 0;

    return { itens: detalhados, subtotal, taxaEntrega, total: subtotal + taxaEntrega };
}

// Total do pedido em centavos.
function calcularTotal(itens, tipo) {
    return calcularResumo(itens, tipo).total;
}

module.exports = { calcularTotal, calcularResumo };
