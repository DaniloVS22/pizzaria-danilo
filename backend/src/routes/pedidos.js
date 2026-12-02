const express = require('express');
const { validarPedido } = require('../services/validarPedido');
const { calcularResumo } = require('../services/calcularTotal');
const { salvarPedido } = require('../data/pedidos');
const { listarPedidos, avancarPedido } = require('../services/cozinha');

const rotas = express.Router();

// POST /api/pedidos: valida, recalcula com os preços do servidor e guarda.
// Os erros (ErroPedido) são respondidos pelo tratador em server.js.
rotas.post('/', (req, res) => {
    const dados = validarPedido(req.body);
    const resumo = calcularResumo(dados.itens, dados.tipo);
    const pedido = salvarPedido({ ...dados, ...resumo });

    res.status(201).json(pedido);
});

// GET /api/pedidos?status=novo,pronto: lista para a cozinha, sem dados pessoais.
rotas.get('/', (req, res) => {
    res.set('Cache-Control', 'no-store');  // o painel precisa sempre da lista atual
    res.json(listarPedidos(req.query.status));
});

// PATCH /api/pedidos/:id/status com { "status": "em_preparo" }: avança um passo.
rotas.patch('/:id/status', (req, res) => {
    res.json(avancarPedido(req.params.id, req.body));
});

module.exports = rotas;
