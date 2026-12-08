// Atendimento manual de um cliente que pediu acesso ou exclusão dos dados.
//   npm run titular -- ver "(85) 90000-0001"
//   npm run titular -- apagar "(85) 90000-0001"
require('../src/ambiente').carregarAmbiente();
const { normalizarTelefone } = require('../src/services/validarPedido');
const { buscarPorTelefone, anonimizarPorTelefone } = require('../src/data/pedidos');
const { fecharBanco } = require('../src/db/conexao');

const [acao, texto] = process.argv.slice(2);
const telefone = normalizarTelefone(texto);

if ((acao !== 'ver' && acao !== 'apagar') || telefone === null) {
    console.log('Uso: npm run titular -- ver|apagar "(DDD) número"');
    process.exitCode = 1;
} else if (acao === 'ver') {
    console.log(buscarPorTelefone(telefone));
} else {
    const quantidade = anonimizarPorTelefone(telefone, new Date().toISOString());
    console.log(quantidade + ' pedido(s) anonimizado(s).');
}
fecharBanco();
