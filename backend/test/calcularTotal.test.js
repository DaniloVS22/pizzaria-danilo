const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./apoio');  // banco temporário: precisa vir antes do resto
const { calcularTotal } = require('../src/services/calcularTotal');
const { validarItens } = require('../src/services/validarPedido');

const item = (idSabor, tamanho, quantidade = 1) => ({ idSabor, tamanho, quantidade });

test('Calabresa G com entrega: R$ 55,00', () => {
    assert.equal(calcularTotal([item(1, 'G')], 'entrega'), 5500);
});

test('Mussarela M com retirada: R$ 35,00', () => {
    assert.equal(calcularTotal([item(2, 'M')], 'retirada'), 3500);
});

test('V1: 2 calabresas G + 1 mussarela M: R$ 135,00', () => {
    assert.equal(calcularTotal([item(1, 'G', 2), item(2, 'M')], 'retirada'), 13500);
});

test('ignora preço enviado junto do item e não altera a entrada', () => {
    const itens = [{ ...item(1, 'G'), precoUnitario: 1, preco: 1 }];
    const copia = structuredClone(itens);
    assert.equal(calcularTotal(itens, 'retirada'), 5000);
    assert.deepEqual(itens, copia);
});

test('sabor inexistente lança 404, e não erro interno', () => {
    assert.throws(() => calcularTotal([item(99, 'G')], 'retirada'), { status: 404 });
});

test('sabor esgotado lança 409', () => {
    assert.throws(() => calcularTotal([item(4, 'G')], 'retirada'), { status: 409 });
});

test('tamanho inválido lança 400, nunca total NaN', () => {
    for (const tamanho of ['X', 'g', '', 'toString', '__proto__', null]) {
        assert.throws(() => calcularTotal([item(1, tamanho)], 'retirada'), { status: 400 });
    }
});

test('quantidade inválida lança 400', () => {
    for (const quantidade of [0, -1, 1.5, 21, '2', null, NaN]) {
        assert.throws(() => calcularTotal([{ idSabor: 1, tamanho: 'G', quantidade }], 'retirada'), { status: 400 });
    }
});

test('linhas repetidas não burlam o limite de 20', () => {
    assert.throws(() => calcularTotal([item(1, 'G', 15), item(1, 'G', 6)], 'retirada'), { status: 400 });
    const itens = validarItens([item(1, 'G', 15), item(1, 'G', 5)]);
    assert.equal(itens.length, 1);
    assert.equal(itens[0].quantidade, 20);
});
