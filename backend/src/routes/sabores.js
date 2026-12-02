const express = require('express');
const sabores = require('../data/sabores');

const rotas = express.Router();

// GET /api/sabores: devolve o cardápio.
rotas.get('/', (req, res) => {
    res.json(sabores);
});

module.exports = rotas;
