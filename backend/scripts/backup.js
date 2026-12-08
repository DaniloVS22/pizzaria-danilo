// Cria um backup agora: npm run backup
require('../src/ambiente').carregarAmbiente();
const { obterBanco, fecharBanco, caminhoDoBanco } = require('../src/db/conexao');
const { copiarBanco } = require('../src/db/copia');

console.log('Backup criado em ' + copiarBanco(obterBanco(), caminhoDoBanco(), 'manual'));
console.log('Ele contém dados dos clientes: guarde com cuidado e apague quando não precisar.');
fecharBanco();
