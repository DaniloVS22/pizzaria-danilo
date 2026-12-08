const { obterBanco } = require('../db/conexao');
const { DIAS_RETENCAO } = require('./retencao');

// Limites fixos do sistema. A taxa de entrega fica no banco (tabela configuracoes).
const QUANTIDADE_MAXIMA = 20;            // pizzas iguais (mesmo sabor e tamanho)
const TAMANHOS = ['P', 'M', 'G'];

function lerTaxaEntrega() {
    return obterBanco().prepare('SELECT valor FROM configuracoes WHERE chave = ?').get('taxa_entrega').valor;
}

function gravarTaxaEntrega(valor) {
    obterBanco().prepare('UPDATE configuracoes SET valor = ? WHERE chave = ?').run(valor, 'taxa_entrega');
}

function lerConfiguracao() {
    return {
        taxaEntrega: lerTaxaEntrega(),
        quantidadeMaxima: QUANTIDADE_MAXIMA,
        tamanhos: TAMANHOS,
        diasRetencao: DIAS_RETENCAO,
    };
}

module.exports = { lerConfiguracao, lerTaxaEntrega, gravarTaxaEntrega, QUANTIDADE_MAXIMA, TAMANHOS };
