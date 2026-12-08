// As regras da cozinha com um repositório falso: sem SQLite e sem servidor.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { criarServicoCozinha } = require('../src/services/cozinha');

// Guarda os pedidos em uma lista. "gravou" imita o resultado da gravação.
function repositorioFalso(pedidos, gravou = true) {
    return {
        listarParaCozinha: (status) => pedidos.filter((pedido) => status.includes(pedido.status)),
        buscarParaCozinha: (id) => pedidos.find((pedido) => pedido.numero === id) ?? null,
        mudarStatus: () => gravou,
    };
}

const pedido = { numero: 1, tipo: 'entrega', status: 'pronto' };

test('lista os abertos já com o próximo passo', () => {
    const servico = criarServicoCozinha(repositorioFalso([pedido, { numero: 2, tipo: 'retirada', status: 'retirado' }]));
    assert.deepEqual(servico.listarPedidos(), [{ ...pedido, proximoStatus: 'entregue' }]);
});

test('avança um passo, ou responde 404 e 409', () => {
    const servico = criarServicoCozinha(repositorioFalso([pedido]));
    assert.equal(servico.avancarPedido('1', { status: 'entregue' }).status, 'entregue');
    assert.throws(() => servico.avancarPedido('9', { status: 'entregue' }), { status: 404 });
    assert.throws(() => servico.avancarPedido('1', { status: 'retirado' }), { status: 409 });
});

test('409 quando outra pessoa gravou primeiro', () => {
    const servico = criarServicoCozinha(repositorioFalso([pedido], false));
    assert.throws(() => servico.avancarPedido('1', { status: 'entregue' }), { status: 409 });
});
