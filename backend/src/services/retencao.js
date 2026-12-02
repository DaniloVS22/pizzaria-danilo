const { DIAS_RETENCAO } = require('../data/retencao');
const { anonimizarCriadosAntesDe } = require('../data/pedidos');

const UM_DIA = 24 * 60 * 60 * 1000;  // em milissegundos

// Anonimiza os pedidos com mais de 90 dias. Devolve quantos foram alterados.
function aplicarRetencao(agora = new Date()) {
    const limite = new Date(agora.getTime() - DIAS_RETENCAO * UM_DIA);
    return anonimizarCriadosAntesDe(limite.toISOString(), agora.toISOString());
}

// Aplica agora (na inicialização) e depois uma vez por dia, com o servidor ligado.
function agendarRetencao() {
    const executar = () => {
        const quantidade = aplicarRetencao();
        console.log('Retenção: ' + quantidade + ' pedido(s) anonimizado(s).');
    };

    executar();

    return setInterval(() => {
        try {
            executar();
        } catch (erro) {
            console.error('Falha na verificação diária de retenção: ' + erro.message);
        }
    }, UM_DIA);
}

module.exports = { aplicarRetencao, agendarRetencao, DIAS_RETENCAO, UM_DIA };
