const express = require('express');
const { listarCardapio } = require('../data/sabores');

const rotas = express.Router();

// GET /api/sabores: o cardápio do cliente, sem esgotados nem desativados.
rotas.get('/', (req, res) => {
    res.json(listarCardapio());
});

module.exports = rotas;
