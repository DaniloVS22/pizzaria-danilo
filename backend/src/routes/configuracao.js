const express = require('express');
const configuracao = require('../data/configuracao');

const rotas = express.Router();

// GET /api/configuracao: taxa e limites, para a tela mostrar a prévia.
rotas.get('/', (req, res) => {
    res.json(configuracao);
});

module.exports = rotas;
