// Painel da cozinha. Atualiza sozinho perguntando ao servidor a cada 5 segundos (polling).

const INTERVALO = 5000;       // de quanto em quanto tempo buscar a lista
const TEMPO_LIMITE = 4000;    // desiste de uma resposta antes da próxima busca
const COLUNAS = ['novo', 'em_preparo', 'pronto'];

// Texto do botão conforme o próximo status informado pelo servidor.
const ACOES = {
    em_preparo: 'Começar preparo',
    pronto: 'Marcar como pronto',
    entregue: 'Marcar como entregue',
    retirado: 'Marcar como retirado',
};

let pedidos = [];             // última lista recebida
let conectado = false;
let semSessao = false;         // o servidor pediu a senha
let ultimaAtualizacao = null;
let buscando = false;         // impede duas buscas ao mesmo tempo
let versao = 0;               // muda a cada alteração de status feita nesta tela
const emEnvio = new Set();    // pedidos com alteração aguardando resposta
let desenhoAtual = '';
let temporizadorAviso = null;

// Faz a requisição e devolve { ok, status, dados }. Falha de rede ou demora lança erro.
async function pedirJson(endereco, opcoes = {}) {
    const resposta = await fetch(URL_API + endereco, { ...opcoes, signal: AbortSignal.timeout(TEMPO_LIMITE) });
    return { ok: resposta.ok, status: resposta.status, dados: await resposta.json() };
}

async function atualizarPainel() {
    if (buscando) {
        return;               // a busca em andamento já vai trazer a lista
    }
    buscando = true;
    try {
        let versaoDaBusca;
        let resposta;
        do {
            versaoDaBusca = versao;
            resposta = await pedirJson('/api/pedidos?status=' + COLUNAS.join(','));
            // Se um status mudou durante a busca, a resposta pode estar velha: busca de novo.
        } while (versaoDaBusca !== versao);

        if (resposta.status === 401) {
            pedirSenha();     // sem sessão, nenhum pedido fica na tela
        } else {
            if (!resposta.ok || !Array.isArray(resposta.dados)) {
                throw new Error('resposta inesperada');
            }
            pedidos = resposta.dados;
            semSessao = false;
            ultimaAtualizacao = new Date();
            mostrarAreaRestrita();
        }
        conectado = true;
    } catch {
        conectado = false;    // mantém a última lista na tela e tenta de novo depois
    } finally {
        buscando = false;
        desenhar();
    }
}

function pedirSenha() {
    semSessao = true;
    pedidos = [];
    ultimaAtualizacao = null;
    mostrarLogin();
}

async function avancar(pedido) {
    if (emEnvio.has(pedido.numero)) {
        return;
    }
    emEnvio.add(pedido.numero);
    versao++;
    esconderAviso();
    desenhar();

    try {
        const resposta = await pedirJson('/api/pedidos/' + pedido.numero + '/status', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: pedido.proximoStatus }),
        });
        if (resposta.ok) {
            // Mostra o novo status na hora, sem esperar a próxima busca.
            pedidos = pedidos.map((p) => (p.numero === resposta.dados.numero ? resposta.dados : p));
        } else if (resposta.status === 401) {
            pedirSenha();
        } else {
            // 409: outra pessoa já avançou este pedido.
            const motivo = resposta.dados.erros?.[0]?.mensagem || 'Não foi possível mudar o status.';
            avisar(motivo + ' A lista foi recarregada.');
        }
    } catch {
        avisar('Sem resposta ao mudar o pedido nº ' + pedido.numero +
            '. Confira o status quando a lista voltar.');
    } finally {
        emEnvio.delete(pedido.numero);
        versao++;
        desenhar();
        await atualizarPainel();
    }
}

function avisar(texto) {
    const aviso = document.getElementById('aviso-acao');
    aviso.textContent = texto;
    aviso.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(esconderAviso, 10000);
}

function esconderAviso() {
    document.getElementById('aviso-acao').hidden = true;
}

function criarElemento(etiqueta, classe, texto) {
    const elemento = document.createElement(etiqueta);
    if (classe) {
        elemento.className = classe;
    }
    if (texto !== undefined) {
        elemento.textContent = texto;   // textContent: nada é interpretado como HTML
    }
    return elemento;
}

// "19:30" para pedidos de hoje; com a data para os mais antigos.
function formatarMomento(textoIso, agora = new Date()) {
    const momento = new Date(textoIso);
    const hora = momento.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (momento.toDateString() === agora.toDateString()) {
        return hora;
    }
    return momento.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + hora;
}

function criarCartao(pedido) {
    const cartao = criarElemento('li', 'cartao-pedido');
    cartao.dataset.numero = pedido.numero;

    const topo = criarElemento('div', 'pedido-topo');
    topo.appendChild(criarElemento('strong', 'pedido-numero', 'Pedido nº ' + pedido.numero));
    topo.appendChild(criarElemento('span', 'pedido-hora', formatarMomento(pedido.criadoEm)));
    cartao.appendChild(topo);

    cartao.appendChild(criarElemento('span', 'pedido-tipo tipo-' + pedido.tipo,
        pedido.tipo === 'entrega' ? 'Entrega' : 'Retirada'));

    const itens = criarElemento('ul', 'pedido-itens');
    for (const item of pedido.itens) {
        itens.appendChild(criarElemento('li', '', item.quantidade + 'x ' + item.sabor + ' ' + item.tamanho));
    }
    cartao.appendChild(itens);

    if (pedido.proximoStatus) {
        const enviando = emEnvio.has(pedido.numero);
        const botao = criarElemento('button', 'botao', enviando ? 'Salvando…' : ACOES[pedido.proximoStatus]);
        botao.type = 'button';
        botao.id = 'acao-' + pedido.numero;
        botao.disabled = enviando || !conectado;
        botao.addEventListener('click', () => avancar(pedido));
        cartao.appendChild(botao);
    }
    return cartao;
}

function desenharSituacao() {
    const hora = ultimaAtualizacao ? ultimaAtualizacao.toLocaleTimeString('pt-BR') : null;
    let situacao = hora ? 'Última atualização às ' + hora : 'Aguardando o servidor…';
    if (semSessao) {
        situacao = 'Entre com a senha para ver os pedidos.';
    }
    document.getElementById('situacao').textContent = situacao;

    const aviso = document.getElementById('aviso-conexao');
    aviso.hidden = conectado;
    if (!conectado) {
        const texto = 'Sem contato com o servidor. ' +
            (hora ? 'A lista abaixo é a das ' + hora + '. ' : '') +
            'Tentando de novo a cada 5 segundos.';
        if (aviso.textContent !== texto) {
            aviso.textContent = texto;  // evita que o leitor de tela repita o aviso
        }
    }
}

function desenhar() {
    desenharSituacao();

    // Só recria os cartões quando algo mudou, para não tirar o foco do botão a cada busca.
    const desenho = JSON.stringify([pedidos, conectado, ultimaAtualizacao !== null, [...emEnvio]]);
    if (desenho === desenhoAtual) {
        return;
    }
    desenhoAtual = desenho;
    const focado = document.activeElement?.id;  // recriar os cartões tiraria o foco

    for (const status of COLUNAS) {
        const daColuna = pedidos.filter((pedido) => pedido.status === status);
        const lista = document.getElementById('lista-' + status);
        lista.replaceChildren(...daColuna.map(criarCartao));
        if (daColuna.length === 0) {
            lista.appendChild(criarElemento('li', 'coluna-vazia',
                ultimaAtualizacao ? 'Nenhum pedido.' : 'Aguardando a lista.'));
        }
        document.getElementById('contador-' + status).textContent = daColuna.length;
    }
    if (focado?.startsWith('acao-')) {
        document.getElementById(focado)?.focus();
    }
}

// Depois de entrar ou sair, a lista que estiver a caminho já não vale.
function recomecar() {
    versao++;
    return atualizarPainel();
}

configurarLogin({
    aoEntrar: recomecar,
    aoSair: () => {
        pedirSenha();
        desenhar();
        recomecar();
    },
});

atualizarPainel();
setInterval(atualizarPainel, INTERVALO);

// O navegador atrasa temporizadores em abas escondidas: ao voltar, atualiza na hora.
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        atualizarPainel();
    }
});
