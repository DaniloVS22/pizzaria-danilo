// Rotas /api/admin. Só o login é aberto; tudo abaixo de "exigirLogin" pede sessão.
const express = require('express');
const autenticacao = require('../services/autenticacao');
const { exigirLogin, conferirOrigem, lerSessao, gravarCookie, apagarCookie } = require('../exigirLogin');
const administracao = require('../services/administracao');
const { ipDoCliente } = require('../limites');
const { listarSabores } = require('../data/sabores');

const rotas = express.Router();

rotas.post('/login', conferirOrigem, (req, res) => {
    const id = autenticacao.entrar(req.body?.senha, ipDoCliente(req));
    gravarCookie(req, res, id);
    res.set('Cache-Control', 'no-store').json({ ok: true });
});

rotas.post('/logout', conferirOrigem, (req, res) => {
    autenticacao.sair(lerSessao(req));
    apagarCookie(req, res);
    res.json({ ok: true });
});

rotas.use(exigirLogin);

rotas.get('/sabores', (req, res) => {
    res.json(listarSabores());   // inclui esgotados e desativados
});

rotas.post('/sabores', (req, res) => {
    res.status(201).json(administracao.cadastrarSabor(req.body));
});

rotas.put('/sabores/:id', (req, res) => {
    res.json(administracao.editarSabor(req.params.id, req.body));
});

rotas.patch('/sabores/:id/disponibilidade', (req, res) => {
    res.json(administracao.marcarSabor(req.params.id, 'disponivel', req.body));
});

rotas.patch('/sabores/:id/ativo', (req, res) => {
    res.json(administracao.marcarSabor(req.params.id, 'ativo', req.body));
});

rotas.put('/taxa-entrega', (req, res) => {
    res.json(administracao.alterarTaxa(req.body));
});

module.exports = rotas;
