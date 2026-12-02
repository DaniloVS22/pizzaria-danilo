const express = require('express');
const { lerConfiguracao } = require('../data/configuracao');

const rotas = express.Router();

// GET /api/configuracao: taxa e limites, para a tela mostrar a prévia.
rotas.get('/', (req, res) => {
    res.json(lerConfiguracao());
});

module.exports = rotas;
