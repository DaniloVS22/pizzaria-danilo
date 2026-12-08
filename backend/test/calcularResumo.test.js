// A conta sozinha: sem banco, sem servidor e sem preparar nada.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcularResumo } = require('../src/services/calcularResumo');

// À mão: 2 x R$ 50,00 + 1 x R$ 35,00 = R$ 135,00; taxa de R$ 5,00.
const itens = [
    { precoUnitario: 5000, quantidade: 2 },
    { precoUnitario: 3500, quantidade: 1 },
];

test('entrega soma a taxa', () => {
    const resumo = calcularResumo(itens, 'entrega', 500);
    assert.deepEqual([resumo.subtotal, resumo.taxaEntrega, resumo.total], [13500, 500, 14000]);
    assert.deepEqual(resumo.itens.map((item) => item.subtotal), [10000, 3500]);
});

test('retirada não cobra a taxa e não altera os itens recebidos', () => {
    const resumo = calcularResumo(itens, 'retirada', 500);
    assert.deepEqual([resumo.taxaEntrega, resumo.total], [0, 13500]);
    assert.equal(itens[0].subtotal, undefined);
});
