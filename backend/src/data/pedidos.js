// Pedidos em memória: somem quando o servidor é desligado (o banco vem na V4).
const pedidos = [];

function salvarPedido(dados) {
    const pedido = { numero: pedidos.length + 1, ...dados };
    pedidos.push(pedido);
    return pedido;
}

module.exports = { pedidos, salvarPedido };
