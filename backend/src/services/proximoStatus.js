// Estados de um pedido e a única regra de transição do sistema.
//
//   novo -> em_preparo -> pronto -> entregue  (entrega)
//                                -> retirado  (retirada)
//
// "entregue" e "retirado" são finais: não há próximo.

const STATUS = ['novo', 'em_preparo', 'pronto', 'entregue', 'retirado'];

// Os que ainda dão trabalho à cozinha: é o que o painel lista.
const STATUS_ABERTOS = ['novo', 'em_preparo', 'pronto'];

// Devolve o único status permitido depois de "statusAtual", ou null se não houver.
function proximoStatus(statusAtual, tipo) {
    if (statusAtual === 'novo') {
        return 'em_preparo';
    }
    if (statusAtual === 'em_preparo') {
        return 'pronto';
    }
    if (statusAtual === 'pronto' && tipo === 'entrega') {
        return 'entregue';
    }
    if (statusAtual === 'pronto' && tipo === 'retirada') {
        return 'retirado';
    }
    return null;
}

module.exports = { proximoStatus, STATUS, STATUS_ABERTOS };
