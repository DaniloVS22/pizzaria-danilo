// Mostra os pedidos gravados, sem dados pessoais: npm run ver-pedidos
require('../src/ambiente').carregarAmbiente();
const { listarResumo } = require('../src/data/pedidos');
const { fecharBanco } = require('../src/db/conexao');

const reais = (centavos) => 'R$ ' + (centavos / 100).toFixed(2).replace('.', ',');
const pedidos = listarResumo();

for (const pedido of pedidos) {
    const anonimizado = pedido.anonimizado_em ? ' (anonimizado)' : '';
    console.log('Pedido ' + pedido.id + ' | ' + pedido.criado_em + ' | ' + pedido.tipo + ' | ' +
        pedido.status + ' | total ' + reais(pedido.total) + anonimizado);
    for (const item of pedido.itens) {
        console.log('   ' + item.quantidade + 'x ' + item.sabor + ' ' + item.tamanho +
            ' a ' + reais(item.preco_unitario));
    }
}
console.log(pedidos.length + ' pedido(s) no banco.');
fecharBanco();
