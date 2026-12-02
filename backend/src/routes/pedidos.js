const express = require('express');
const { validarPedido } = require('../services/validarPedido');
const { calcularResumo } = require('../services/calcularTotal');
const { salvarPedido } = require('../data/pedidos');

const rotas = express.Router();

// POST /api/pedidos: valida, recalcula com os preços do servidor e guarda.
// Os erros (ErroPedido) são respondidos pelo tratador em server.js.
rotas.post('/', (req, res) => {
    const dados = validarPedido(req.body);
    const resumo = calcularResumo(dados.itens, dados.tipo);
    const pedido = salvarPedido({ ...dados, ...resumo });

    res.status(201).json(pedido);
});

module.exports = rotas;
