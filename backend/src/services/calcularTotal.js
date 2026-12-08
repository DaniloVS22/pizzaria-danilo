// calcularTotal(itens, tipo), como pede o guia: junta as três partes.
const { validarItens } = require('./validarPedido');        // valida os itens
const { lerTaxaEntrega } = require('../data/configuracao');  // lê os dados
const { calcularResumo } = require('./calcularResumo');      // faz a conta

// Total do pedido em centavos. Qualquer preço enviado pelo cliente é ignorado.
function calcularTotal(itens, tipo) {
    return calcularResumo(validarItens(itens), tipo, lerTaxaEntrega()).total;
}

module.exports = { calcularTotal };
