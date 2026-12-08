// Regressão da V1 e da V2: funções do frontend executadas sem navegador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
require('./apoio');  // banco temporário: precisa vir antes do resto
const { listarSabores } = require('../src/data/sabores');
const { lerConfiguracao } = require('../src/data/configuracao');

// Imitação mínima do navegador, só para o script conseguir carregar.
const elemento = { value: 'retirada', addEventListener() {}, appendChild() {}, removeAttribute() {} };
const contexto = vm.createContext({
    document: {
        getElementById: () => ({ ...elemento }),
        querySelector: () => elemento,
        querySelectorAll: () => [],
        addEventListener() {},
        createElement: () => ({ ...elemento }),
    },
    fetch: () => Promise.reject(new Error('sem rede nos testes')),
});

const ler = (nome) => fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', nome), 'utf8');
const codigo = ler('config.js') + ler('script.js');  // na ordem em que a página carrega
vm.runInContext(codigo, contexto);
vm.runInContext('sabores = ' + JSON.stringify(listarSabores()) + '; configuracao = ' + JSON.stringify(lerConfiguracao()), contexto);
const rodar = (expressao) => vm.runInContext(expressao, contexto);

test('formata centavos em reais', () => {
    assert.equal(rodar('formatarPreco(3000)'), 'R$ 30,00');
});

test('quantidade digitada: só inteiros de 1 a 20', () => {
    assert.equal(rodar("lerQuantidade('3')"), 3);
    for (const texto of ['', '0', '-1', '1.5', '21']) {
        assert.equal(rodar('lerQuantidade(' + JSON.stringify(texto) + ')'), null, texto);
    }
});

test('prévia na tela: R$ 135,00, R$ 55,00 com entrega e R$ 0,00 vazio', () => {
    assert.equal(rodar("calcularTotal([{idSabor:1,tamanho:'G',quantidade:2},{idSabor:2,tamanho:'M',quantidade:1}], 'retirada')"), 13500);
    assert.equal(rodar("calcularTotal([{idSabor:1,tamanho:'G',quantidade:1}], 'entrega')"), 5500);
    assert.equal(rodar("calcularTotal([], 'entrega')"), 0);
});

test('mensagem e link do WhatsApp usam os dados do servidor e o número da pizzaria', () => {
    const confirmado = {
        numero: 7, nome: 'Maria', telefone: '5585900000001', tipo: 'entrega', endereco: 'Rua A & B, #1',
        itens: [{ nome: 'Calabresa', tamanho: 'G', quantidade: 1, subtotal: 5000 }],
        subtotal: 5000, taxaEntrega: 500, total: 5500,
    };
    const link = rodar('gerarLinkWhatsApp(montarMensagem(' + JSON.stringify(confirmado) + '))');
    assert.ok(link.startsWith('https://wa.me/5585900000000?text='));
    const texto = decodeURIComponent(link.split('?text=')[1]);
    for (const trecho of ['nº 7', 'Maria', '5585900000001', 'Rua A & B, #1', 'Taxa de entrega: R$ 5,00', 'Total: R$ 55,00']) {
        assert.ok(texto.includes(trecho), trecho);
    }
});

test('retirada não leva endereço nem taxa na mensagem', () => {
    const texto = rodar("montarMensagem({numero:1,nome:'Carlos',telefone:'5585900000002',tipo:'retirada',endereco:null,itens:[],subtotal:3500,taxaEntrega:0,total:3500})");
    assert.ok(!texto.includes('Endereço') && !texto.includes('Taxa'));
});

test('V6: sabor que saiu do cardápio é retirado do carrinho', () => {
    rodar("carrinho.push({idSabor:1,tamanho:'G',quantidade:1},{idSabor:2,tamanho:'M',quantidade:2},{idSabor:1,tamanho:'P',quantidade:1})");
    const nomes = rodar('aplicarCardapio(sabores.filter((s) => s.id !== 1)).join()');
    assert.equal(nomes, 'Calabresa');
    assert.equal(rodar('JSON.stringify(carrinho.map((i) => i.idSabor))'), '[2]');
    assert.equal(rodar("calcularTotal(carrinho, 'retirada')"), 7000);
});
