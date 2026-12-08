// Comando manual da retenção: npm run limpar-dados
require('../src/ambiente').carregarAmbiente();
const { aplicarRetencao, DIAS_RETENCAO } = require('../src/services/retencao');
const { fecharBanco } = require('../src/db/conexao');

const quantidade = aplicarRetencao();
console.log(quantidade + ' pedido(s) com mais de ' + DIAS_RETENCAO + ' dias anonimizado(s).');
fecharBanco();
