const express = require('express');
const { validarPedido } = require('../services/validarPedido');
const { calcularResumo } = require('../services/calcularResumo');
const { lerTaxaEntrega } = require('../data/configuracao');
const repositorioPedidos = require('../data/pedidos');
const { criarServicoCozinha } = require('../services/cozinha');
const { exigirLogin } = require('../exigirLogin');

const rotas = express.Router();

// Aqui se decide qual repositório a cozinha usa: o do SQLite.
const cozinha = criarServicoCozinha(repositorioPedidos);

// POST /api/pedidos: valida, recalcula com os preços do servidor e guarda.
// Os erros (ErroPedido) são respondidos pelo tratador em server.js.
rotas.post('/', (req, res) => {
    const dados = validarPedido(req.body);
    const resumo = calcularResumo(dados.itens, dados.tipo, lerTaxaEntrega());
    const pedido = repositorioPedidos.salvarPedido({ ...dados, ...resumo });

    res.status(201).json(pedido);
});

// GET /api/pedidos?status=novo,pronto: lista para a cozinha, sem dados pessoais.
rotas.get('/', exigirLogin, (req, res) => {
    res.json(cozinha.listarPedidos(req.query.status));
});

// PATCH /api/pedidos/:id/status com { "status": "em_preparo" }: avança um passo.
rotas.patch('/:id/status', exigirLogin, (req, res) => {
    res.json(cozinha.avancarPedido(req.params.id, req.body));
});

module.exports = rotas;
