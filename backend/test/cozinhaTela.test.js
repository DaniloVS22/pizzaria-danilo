// V5: comportamento do painel (cozinha.js) sem navegador, com rede controlada pelo teste.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ler = (nome) => fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', nome), 'utf8');
const codigo = ler('config.js') + ler('login.js') + ler('cozinha.js');  // na ordem em que a página carrega
const esperar = () => new Promise((pronto) => setImmediate(pronto));

function criarElementoFalso() {
    return {
        filhos: [], dataset: {}, textContent: '', hidden: false, disabled: false,
        appendChild(filho) { this.filhos.push(filho); },
        replaceChildren(...filhos) { this.filhos = filhos; },
        addEventListener(tipo, acao) { this[tipo] = acao; },
    };
}

// Carrega a tela; cada fetch fica parado até o teste responder.
function abrirPainel() {
    const elementos = {};
    const requisicoes = [];
    const intervalos = [];
    const contexto = vm.createContext({
        document: {
            getElementById: (id) => (elementos[id] ??= criarElementoFalso()),
            createElement: criarElementoFalso,
            addEventListener() {},
        },
        fetch: (endereco, opcoes) => new Promise((pronto, falhou) => requisicoes.push({
            endereco,
            metodo: opcoes.method || 'GET',
            responder: (dados, status = 200) => pronto({ ok: status < 300, status, json: async () => dados }),
            cair: () => falhou(new Error('sem rede')),
        })),
        setInterval: (acao, tempo) => intervalos.push({ acao, tempo }),
        setTimeout: () => 0,
        clearTimeout() {},
        AbortSignal,
    });
    vm.runInContext(codigo, contexto);
    return { elementos, requisicoes, intervalos };
}

const pedido = (status, proximo) => ({
    numero: 1, criadoEm: new Date().toISOString(), tipo: 'retirada', status, proximoStatus: proximo,
    itens: [{ quantidade: 1, sabor: 'Calabresa', tamanho: 'M' }],
});
const cartoes = (painel, status) => painel.elementos['lista-' + status].filhos.filter((f) => f.className === 'cartao-pedido');
const botaoDe = (cartao) => cartao.filhos.find((f) => f.className === 'botao');

test('painel busca a cada 5 segundos sem sobrepor requisições', async () => {
    const painel = abrirPainel();
    assert.equal(painel.intervalos[0].tempo, 5000);
    painel.intervalos[0].acao();
    painel.intervalos[0].acao();
    assert.equal(painel.requisicoes.length, 1);      // a primeira ainda não respondeu
    painel.requisicoes[0].responder([]);
    await esperar();
    painel.intervalos[0].acao();
    assert.equal(painel.requisicoes.length, 2);
});

test('painel avisa quando o servidor cai, mantém a lista e se recupera', async () => {
    const painel = abrirPainel();
    painel.requisicoes[0].responder([pedido('novo', 'em_preparo')]);
    await esperar();
    assert.equal(painel.elementos['aviso-conexao'].hidden, true);

    painel.intervalos[0].acao();
    painel.requisicoes[1].cair();
    await esperar();
    assert.equal(painel.elementos['aviso-conexao'].hidden, false);
    assert.equal(cartoes(painel, 'novo').length, 1);               // não some
    assert.equal(botaoDe(cartoes(painel, 'novo')[0]).disabled, true);

    painel.intervalos[0].acao();
    painel.requisicoes[2].responder({ erros: [] }, 500);           // voltou, mas com erro
    await esperar();
    assert.equal(painel.elementos['aviso-conexao'].hidden, false);

    painel.intervalos[0].acao();
    painel.requisicoes[3].responder([pedido('novo', 'em_preparo')]);
    await esperar();
    assert.equal(painel.elementos['aviso-conexao'].hidden, true);
    assert.equal(botaoDe(cartoes(painel, 'novo')[0]).disabled, false);
});

test('painel descarta a lista velha que chega depois de um clique', async () => {
    const painel = abrirPainel();
    painel.requisicoes[0].responder([pedido('novo', 'em_preparo')]);
    await esperar();

    painel.intervalos[0].acao();                                   // busca que vai ficar velha
    const botao = botaoDe(cartoes(painel, 'novo')[0]);
    botao.click();
    botao.click();                                                 // clique duplo
    assert.deepEqual(painel.requisicoes.map((r) => r.metodo), ['GET', 'GET', 'PATCH']);

    painel.requisicoes[2].responder(pedido('em_preparo', 'pronto'));
    await esperar();
    painel.requisicoes[1].responder([pedido('novo', 'em_preparo')]);  // resposta atrasada
    await esperar();
    assert.equal(cartoes(painel, 'novo').length, 0);
    assert.equal(cartoes(painel, 'em_preparo').length, 1);
    assert.equal(painel.requisicoes.length, 4);                    // buscou de novo
});

test('painel explica o conflito (409) e recarrega a lista', async () => {
    const painel = abrirPainel();
    painel.requisicoes[0].responder([pedido('novo', 'em_preparo')]);
    await esperar();
    botaoDe(cartoes(painel, 'novo')[0]).click();
    painel.requisicoes[1].responder({ erros: [{ campo: 'status', mensagem: 'Já alterado.' }] }, 409);
    await esperar();
    assert.match(painel.elementos['aviso-acao'].textContent, /Já alterado\. A lista foi recarregada/);
    painel.requisicoes[2].responder([pedido('pronto', 'retirado')]);
    await esperar();
    assert.equal(cartoes(painel, 'pronto').length, 1);
});

test('V6: sem sessão a tela pede a senha e apaga os pedidos', async () => {
    const painel = abrirPainel();
    painel.requisicoes[0].responder([pedido('novo', 'em_preparo')]);
    await esperar();
    assert.equal(painel.elementos['area-restrita'].hidden, false);

    painel.intervalos[0].acao();
    painel.requisicoes[1].responder({ erros: [] }, 401);           // sessão venceu
    await esperar();
    assert.equal(painel.elementos['area-login'].hidden, false);
    assert.equal(painel.elementos['area-restrita'].hidden, true);
    assert.equal(cartoes(painel, 'novo').length, 0);
    assert.equal(painel.elementos['aviso-conexao'].hidden, true);  // não é queda do servidor
});

test('V6: depois de entrar, uma lista vazia aparece como "Nenhum pedido"', async () => {
    const painel = abrirPainel();
    painel.requisicoes[0].responder({ erros: [] }, 401);
    await esperar();
    painel.intervalos[0].acao();
    painel.requisicoes[1].responder([]);
    await esperar();
    assert.equal(painel.elementos['lista-novo'].filhos[0].textContent, 'Nenhum pedido.');
});
