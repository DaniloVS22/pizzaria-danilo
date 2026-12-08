// Estados de um pedido e a única regra de transição do sistema.
//
//   novo -> em_preparo -> pronto -> entregue  (entrega)
//                                -> retirado  (retirada)
//
// "entregue" e "retirado" são finais: não há próximo.

const STATUS = ['novo', 'em_preparo', 'pronto', 'entregue', 'retirado'];

// Os que ainda dão trabalho à cozinha: é o que o painel lista.
const STATUS_ABERTOS = ['novo', 'em_preparo', 'pronto'];

// O que vem depois de cada status. Texto: vale para qualquer pedido.
// Objeto: depende do tipo. Status que não está na tabela é final.
const TRANSICOES = {
    novo: 'em_preparo',
    em_preparo: 'pronto',
    pronto: { entrega: 'entregue', retirada: 'retirado' },
};

// Procura só o que foi escrito na tabela (e não nomes herdados, como "toString").
function procurar(tabela, chave) {
    return Object.hasOwn(tabela, chave) ? tabela[chave] : null;
}

// Devolve o único status permitido depois de "statusAtual", ou null se não houver.
function proximoStatus(statusAtual, tipo) {
    const regra = procurar(TRANSICOES, statusAtual);
    return regra !== null && typeof regra === 'object' ? procurar(regra, tipo) : regra;
}

module.exports = { proximoStatus, STATUS, STATUS_ABERTOS };
