// V6: conversão de preços digitados na tela de administração.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ler = (nome) => fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', nome), 'utf8');
const elemento = () => ({ addEventListener() {}, replaceChildren() {} });
const contexto = vm.createContext({
    document: { getElementById: elemento },
    fetch: () => Promise.reject(new Error('sem rede nos testes')),
    AbortSignal,
});
vm.runInContext(ler('config.js') + ler('login.js') + ler('admin.js'), contexto);
const rodar = (expressao) => vm.runInContext(expressao, contexto);

test('reais digitados viram centavos inteiros', () => {
    for (const [texto, centavos] of [['30', 3000], ['30,5', 3050], ['30,50', 3050], ['0,07', 7], ['19.99', 1999], [' 5 ', 500], ['0', 0]]) {
        assert.equal(rodar('lerReais(' + JSON.stringify(texto) + ')'), centavos, texto);
    }
});

test('texto que não é um preço vira null (o servidor recusa)', () => {
    for (const texto of ['', '-1', 'abc', '1.000,00', '3,999', '1e3', 'R$ 5']) {
        assert.equal(rodar('lerReais(' + JSON.stringify(texto) + ')'), null, texto);
    }
});
