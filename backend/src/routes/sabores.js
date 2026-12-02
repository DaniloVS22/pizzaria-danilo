const express = require('express');
const { listarSabores } = require('../data/sabores');

const rotas = express.Router();

// GET /api/sabores: devolve o cardápio.
rotas.get('/', (req, res) => {
    res.json(listarSabores());
});

module.exports = rotas;
