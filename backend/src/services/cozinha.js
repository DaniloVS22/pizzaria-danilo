// Regras do painel da cozinha: valida o que chega e decide se o status pode mudar.
const ErroPedido = require('./erroPedido');
const { proximoStatus, STATUS, STATUS_ABERTOS } = require('./proximoStatus');
const { listarParaCozinha, buscarParaCozinha, mudarStatus } = require('../data/pedidos');

function falhar(status, campo, mensagem) {
    throw new ErroPedido(status, [{ campo, mensagem }]);
}

// Acrescenta o próximo passo, para a tela não precisar repetir a regra.
function comProximo(pedido) {
    return { ...pedido, proximoStatus: proximoStatus(pedido.status, pedido.tipo) };
}

// "filtro" é o texto de ?status=novo,pronto. Sem filtro, lista os pedidos em aberto.
function lerFiltro(filtro) {
    if (filtro === undefined) {
        return STATUS_ABERTOS;
    }
    const pedidos = typeof filtro === 'string' ? filtro.split(',') : [];
    if (pedidos.length === 0 || !pedidos.every((status) => STATUS.includes(status))) {
        falhar(400, 'status', 'Status inválido. Use: ' + STATUS.join(', ') + '.');
    }
    return [...new Set(pedidos)];
}

function listarPedidos(filtro) {
    return listarParaCozinha(lerFiltro(filtro)).map(comProximo);
}

// Ordem das verificações: dados inválidos (400), pedido inexistente (404),
// transição não permitida (409).
function avancarPedido(idTexto, corpo) {
    const id = /^[1-9]\d{0,14}$/.test(idTexto) ? Number(idTexto) : null;
    if (id === null) {
        falhar(400, 'id', 'Número de pedido inválido.');
    }
    const novo = corpo?.status;
    if (!STATUS.includes(novo)) {
        falhar(400, 'status', 'Informe um status válido: ' + STATUS.join(', ') + '.');
    }

    const pedido = buscarParaCozinha(id);
    if (!pedido) {
        falhar(404, 'id', 'Pedido não encontrado.');
    }
    if (proximoStatus(pedido.status, pedido.tipo) !== novo) {
        falhar(409, 'status', 'O pedido nº ' + id + ' está em "' + pedido.status +
            '" e não pode passar para "' + novo + '".');
    }
    // Só grava se o status ainda for o que acabamos de ler.
    if (!mudarStatus(id, pedido.status, novo)) {
        falhar(409, 'status', 'O pedido nº ' + id + ' acabou de ser alterado por outra pessoa.');
    }
    return comProximo({ ...pedido, status: novo });
}

module.exports = { listarPedidos, avancarPedido };
