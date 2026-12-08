const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { caminho } = require('./apoio');  // banco temporário: precisa vir antes do resto
const { obterBanco } = require('../src/db/conexao');
const { salvarPedido, listarResumo } = require('../src/data/pedidos');
const { aplicarRetencao, agendarRetencao, UM_DIA } = require('../src/services/retencao');

beforeEach(() => obterBanco().exec('DELETE FROM pedidos'));

// Cria um pedido fictício e "envelhece" a data dele.
function criarPedido(idadeEmDias, nome = 'Cliente Ficticio') {
    const pedido = salvarPedido({
        nome, telefone: '5585900000009', tipo: 'entrega', endereco: 'Rua Inventada, 99',
        subtotal: 5000, taxaEntrega: 500, total: 5500,
        itens: [{ idSabor: 1, tamanho: 'G', quantidade: 1, precoUnitario: 5000 }],
    });
    const data = new Date(Date.now() - idadeEmDias * UM_DIA).toISOString();
    obterBanco().prepare('UPDATE pedidos SET criado_em = ? WHERE id = ?').run(data, pedido.numero);
    return pedido.numero;
}

const ler = (numero) => obterBanco().prepare('SELECT * FROM pedidos WHERE id = ?').get(numero);

test('anonimiza após 90 dias e mantém itens e valores', () => {
    const vencido = criarPedido(91);
    const recente = criarPedido(89);

    assert.equal(aplicarRetencao(), 1);

    const antigo = ler(vencido);
    assert.deepEqual([antigo.nome, antigo.telefone, antigo.endereco], [null, null, null]);
    assert.ok(antigo.anonimizado_em);
    assert.equal(antigo.total, 5500);
    assert.equal(listarResumo()[0].itens[0].preco_unitario, 5000);
    assert.equal(ler(recente).nome, 'Cliente Ficticio');
    assert.equal(aplicarRetencao(), 0);  // rodar de novo não muda nada
});

test('o dado anonimizado não sobra dentro do arquivo do banco', () => {
    criarPedido(100, 'NomeQueDeveSumir');
    assert.ok(fs.readFileSync(caminho).includes('NomeQueDeveSumir'));
    aplicarRetencao();
    assert.ok(!fs.readFileSync(caminho).includes('NomeQueDeveSumir'));
});

test('verifica na inicialização e depois uma vez por dia', (t) => {
    t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });
    t.mock.method(console, 'log', () => {});

    const jaVencido = criarPedido(91);
    const venceAmanha = criarPedido(89.5);
    const intervalo = agendarRetencao();

    assert.equal(ler(jaVencido).nome, null);                  // na inicialização
    assert.equal(ler(venceAmanha).nome, 'Cliente Ficticio');

    t.mock.timers.tick(UM_DIA);                               // um dia com o servidor ligado
    assert.equal(ler(venceAmanha).nome, null);

    clearInterval(intervalo);
});
