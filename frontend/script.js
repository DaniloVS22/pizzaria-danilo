// =========================================================
// 1. DADOS
// =========================================================

// O cardápio e as regras vêm do servidor (veja "carregarDados").
let sabores = [];
let configuracao = { taxaEntrega: 0, quantidadeMaxima: 1, tamanhos: [] };

// WhatsApp que recebe os pedidos: DDD + número, só dígitos, sem o 55.
// Este número é FICTÍCIO. Para testar, troque pelo seu ou pelo de um colega.
const NUMERO_PIZZARIA = '85900000000';

// Carrinho: cada item guarda só o id do sabor, o tamanho e a quantidade.
// Exemplo de item: { idSabor: 1, tamanho: 'G', quantidade: 2 }
const carrinho = [];


// =========================================================
// 2. FUNÇÕES DE REGRA (não mexem na tela)
// =========================================================

// 3000 -> "R$ 30,00"
function formatarPreco(centavos) {
    const reais = (centavos / 100).toFixed(2);  // 3000 -> "30.00"
    return 'R$ ' + reais.replace('.', ',');      // "30.00" -> "R$ 30,00"
}

// Procura um sabor pelo id. Devolve o objeto ou undefined.
function buscarSabor(idSabor) {
    return sabores.find(function (sabor) {
        return sabor.id === idSabor;
    });
}

// As três funções abaixo calculam só a PRÉVIA mostrada na tela.
// O valor oficial do pedido é o que o servidor devolve.
function calcularSubtotal(itens) {
    let subtotal = 0;
    for (const item of itens) {
        const sabor = buscarSabor(item.idSabor);
        subtotal = subtotal + sabor.precos[item.tamanho] * item.quantidade;
    }
    return subtotal;
}

// A taxa só existe na entrega. Carrinho vazio não paga taxa.
function calcularTaxa(itens, tipo) {
    if (tipo === 'entrega' && itens.length > 0) {
        return configuracao.taxaEntrega;
    }
    return 0;
}

function calcularTotal(itens, tipo) {
    return calcularSubtotal(itens) + calcularTaxa(itens, tipo);
}

// Monta o texto do WhatsApp usando somente o pedido confirmado pelo servidor.
function montarMensagem(pedido) {
    const linhas = [
        '*Novo pedido nº ' + pedido.numero + ' - Pizzaria do Seu João*',
        '',
        'Nome: ' + pedido.nome,
        'Telefone: ' + pedido.telefone,
        '',
        '*Itens:*',
    ];

    for (const item of pedido.itens) {
        linhas.push(item.quantidade + 'x ' + item.nome + ' (' + item.tamanho + ') - ' + formatarPreco(item.subtotal));
    }

    linhas.push('', 'Subtotal: ' + formatarPreco(pedido.subtotal));

    if (pedido.tipo === 'entrega') {
        linhas.push('Tipo: Entrega');
        linhas.push('Endereço: ' + pedido.endereco);
        linhas.push('Taxa de entrega: ' + formatarPreco(pedido.taxaEntrega));
    } else {
        linhas.push('Tipo: Retirada');
    }

    linhas.push('*Total: ' + formatarPreco(pedido.total) + '*');

    return linhas.join('\n');
}

// encodeURIComponent protege espaços, quebras de linha, acentos, "&" e "#".
function gerarLinkWhatsApp(mensagem) {
    return 'https://wa.me/55' + NUMERO_PIZZARIA + '?text=' + encodeURIComponent(mensagem);
}

// Converte o texto digitado em quantidade válida.
// Devolve o número, ou null se for inválido (vazio, 0, negativo, decimal, acima do máximo).
function lerQuantidade(valorDigitado) {
    const quantidade = Number(valorDigitado);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > configuracao.quantidadeMaxima) {
        return null;
    }
    return quantidade;
}


// =========================================================
// 3. AÇÕES DO CARRINHO (mudam o array e redesenham a tela)
// =========================================================

function adicionarAoCarrinho(idSabor, tamanho, quantidade) {
    if (enviando) {
        return;  // o carrinho fica travado durante o envio
    }

    const sabor = buscarSabor(idSabor);

    // Esgotados e desativados nem chegam à tela; o servidor também os recusa.
    if (!sabor) {
        alert('Este sabor não está mais disponível.');
        return;
    }

    // Se o mesmo sabor e tamanho já estão no carrinho, soma a quantidade.
    const itemExistente = carrinho.find(function (item) {
        return item.idSabor === idSabor && item.tamanho === tamanho;
    });

    if (itemExistente) {
        if (itemExistente.quantidade + quantidade > configuracao.quantidadeMaxima) {
            alert('Máximo de ' + configuracao.quantidadeMaxima + ' pizzas iguais por pedido.');
            return;
        }
        itemExistente.quantidade = itemExistente.quantidade + quantidade;
    } else {
        carrinho.push({ idSabor: idSabor, tamanho: tamanho, quantidade: quantidade });
    }

    limparAvisos();
    renderizarCarrinho();
}

function removerDoCarrinho(indice) {
    if (enviando) {
        return;
    }
    carrinho.splice(indice, 1);  // remove 1 item na posição "indice"
    limparAvisos();
    renderizarCarrinho();
}


// =========================================================
// 4. TELA (DOM): criar elementos e reagir a cliques
// =========================================================

// Atalho para criar um elemento com classe e texto.
function criarElemento(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) {
        elemento.className = classe;
    }
    if (texto) {
        elemento.textContent = texto;  // textContent: o texto nunca vira HTML
    }
    return elemento;
}

// Monta o cartão de um sabor (mesma estrutura do HTML aprovado).
function criarCartaoSabor(sabor) {
    const cartao = criarElemento('article', 'cartao-sabor');
    cartao.appendChild(criarElemento('h3', 'sabor-nome', sabor.nome));


    // --- Tamanhos P, M, G ---
    const grupoTamanhos = criarElemento('fieldset', 'tamanhos');
    grupoTamanhos.appendChild(criarElemento('legend', '', 'Tamanho'));

    for (const tamanho of configuracao.tamanhos) {
        const opcao = criarElemento('label', 'opcao-tamanho');

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'tamanho-' + sabor.id;   // um grupo por sabor
        radio.value = tamanho;
        radio.checked = (tamanho === 'M');    // M vem marcado

        const pilula = criarElemento('span', 'pilula', tamanho + ' ');
        pilula.appendChild(criarElemento('small', '', formatarPreco(sabor.precos[tamanho])));

        opcao.appendChild(radio);
        opcao.appendChild(pilula);
        grupoTamanhos.appendChild(opcao);
    }
    cartao.appendChild(grupoTamanhos);

    // --- Quantidade e botão ---
    const acoes = criarElemento('div', 'cartao-acoes');

    const rotuloQuantidade = criarElemento('label', 'quantidade', 'Qtd ');
    const campoQuantidade = document.createElement('input');
    campoQuantidade.type = 'number';
    campoQuantidade.min = '1';
    campoQuantidade.max = String(configuracao.quantidadeMaxima);
    campoQuantidade.value = '1';
    rotuloQuantidade.appendChild(campoQuantidade);

    const botao = criarElemento('button', 'botao botao-adicionar', 'Adicionar');
    botao.type = 'button';

    // Evento de clique: esta função "lembra" do sabor, do grupo e do campo
    // deste cartão, por isso sabe exatamente qual pizza adicionar.
    botao.addEventListener('click', function () {
        const radioMarcado = grupoTamanhos.querySelector('input:checked');
        const quantidade = lerQuantidade(campoQuantidade.value);

        if (quantidade === null) {
            alert('Quantidade inválida. Use um número inteiro de 1 a ' + configuracao.quantidadeMaxima + '.');
            return;
        }

        adicionarAoCarrinho(sabor.id, radioMarcado.value, quantidade);
        campoQuantidade.value = '1';  // volta ao padrão depois de adicionar
    });

    acoes.appendChild(rotuloQuantidade);
    acoes.appendChild(botao);
    cartao.appendChild(acoes);

    return cartao;
}

// Desenha todos os sabores dentro de <div id="cardapio">.
function renderizarCardapio() {
    const divCardapio = document.getElementById('cardapio');
    divCardapio.innerHTML = '';  // limpa antes de desenhar
    for (const sabor of sabores) {
        divCardapio.appendChild(criarCartaoSabor(sabor));
    }
    if (sabores.length === 0) {
        divCardapio.appendChild(criarElemento('p', 'aviso-servidor', 'Nenhum sabor disponível no momento.'));
    }
}

// Redesenha o carrinho inteiro a partir do array "carrinho".
function renderizarCarrinho() {
    const lista = document.getElementById('carrinho-itens');
    const mensagemVazio = document.getElementById('carrinho-vazio');

    lista.innerHTML = '';

    for (let indice = 0; indice < carrinho.length; indice++) {
        const item = carrinho[indice];
        const sabor = buscarSabor(item.idSabor);
        const precoUnitario = sabor.precos[item.tamanho];

        const linha = criarElemento('li', 'item-carrinho');

        const info = criarElemento('div', 'item-info');
        info.appendChild(criarElemento('span', 'item-nome', item.quantidade + '× ' + sabor.nome));
        info.appendChild(criarElemento('span', 'item-detalhe', item.tamanho + ' · ' + formatarPreco(precoUnitario) + ' cada'));

        const subtotal = criarElemento('span', 'item-subtotal', formatarPreco(precoUnitario * item.quantidade));

        const botaoRemover = criarElemento('button', 'botao-remover', 'Remover');
        botaoRemover.type = 'button';
        botaoRemover.addEventListener('click', function () {
            removerDoCarrinho(indice);
        });

        linha.appendChild(info);
        linha.appendChild(subtotal);
        linha.appendChild(botaoRemover);
        lista.appendChild(linha);
    }

    mensagemVazio.hidden = carrinho.length > 0;  // mostra "vazio" só se não houver itens
    renderizarResumo();
}

// Atualiza subtotal, taxa e total conforme o carrinho e o tipo escolhido.
function renderizarResumo() {
    const tipo = lerTipoPedido();
    const taxa = calcularTaxa(carrinho, tipo);

    document.getElementById('subtotal').textContent = formatarPreco(calcularSubtotal(carrinho));
    document.getElementById('taxa').textContent = formatarPreco(taxa);
    document.getElementById('linha-taxa').hidden = taxa === 0;
    document.getElementById('total').textContent = formatarPreco(calcularTotal(carrinho, tipo));
}


// =========================================================
// 5. FINALIZAÇÃO: formulário, erros e envio
// =========================================================

// Devolve 'entrega' ou 'retirada', conforme o rádio marcado.
function lerTipoPedido() {
    return document.querySelector('input[name="tipo"]:checked').value;
}

// Lê o formulário. Na retirada o endereço não é usado (coletar só o necessário).
function lerDadosDoFormulario() {
    const tipo = lerTipoPedido();
    return {
        nome: document.getElementById('nome').value,
        telefone: document.getElementById('telefone').value,
        tipo: tipo,
        endereco: tipo === 'entrega' ? document.getElementById('endereco').value : '',
    };
}

// Mostra o campo de endereço só na entrega e recalcula o total.
function alternarTipoPedido() {
    document.getElementById('campo-endereco').hidden = lerTipoPedido() !== 'entrega';
    limparAvisos();
    renderizarResumo();
}

function mostrarErros(erros) {
    limparAvisos();
    const lista = document.getElementById('erros');

    for (const erro of erros) {
        lista.appendChild(criarElemento('li', '', erro.mensagem));
        if (erro.campo) {
            document.getElementById(erro.campo).setAttribute('aria-invalid', 'true');
        }
    }
    lista.hidden = false;

    // Leva o cursor ao primeiro campo com problema.
    const primeiroComCampo = erros.find(function (erro) {
        return erro.campo;
    });
    if (primeiroComCampo) {
        document.getElementById(primeiroComCampo.campo).focus();
    }
}

// Apaga os erros e a confirmação do último pedido.
function limparAvisos() {
    const lista = document.getElementById('erros');
    lista.innerHTML = '';
    lista.hidden = true;
    document.getElementById('confirmacao').hidden = true;

    for (const campo of document.querySelectorAll('[aria-invalid]')) {
        campo.removeAttribute('aria-invalid');
    }
}

// Mostra o número e o total oficial. O link abre o WhatsApp de novo sem registrar outro pedido.
function mostrarConfirmacao(pedido, link, aviso) {
    const texto = 'Pedido nº ' + pedido.numero + ' registrado. Total: ' + formatarPreco(pedido.total) + '.';
    document.getElementById('confirmacao-texto').textContent = aviso ? texto + ' ' + aviso : texto;
    document.getElementById('link-whatsapp').href = link;
    document.getElementById('confirmacao').hidden = false;
}


// =========================================================
// 6. COMUNICAÇÃO COM O SERVIDOR
// =========================================================

// Leituras são repetidas: um site hospedado de graça "acorda" na primeira visita
// e pode falhar por alguns segundos. (O envio do pedido NÃO é repetido sozinho.)
async function buscarJson(url, tentativas = 3) {
    try {
        const resposta = await fetch(URL_API + url);
        if (!resposta.ok) {
            throw new Error('Resposta ' + resposta.status);
        }
        return await resposta.json();
    } catch (erro) {
        if (tentativas <= 1) {
            throw erro;
        }
        await new Promise((pronto) => setTimeout(pronto, 2000));
        return buscarJson(url, tentativas - 1);
    }
}

// Troca o cardápio e tira do carrinho o que saiu dele. Devolve os nomes retirados.
function aplicarCardapio(novos) {
    const retirados = [];
    for (let indice = carrinho.length - 1; indice >= 0; indice--) {
        const idSabor = carrinho[indice].idSabor;
        if (!novos.some((sabor) => sabor.id === idSabor)) {
            const nome = buscarSabor(idSabor).nome;
            if (!retirados.includes(nome)) {
                retirados.unshift(nome);
            }
            carrinho.splice(indice, 1);
        }
    }
    sabores = novos;
    return retirados;
}

function avisoDeRetirados(nomes) {
    return { campo: null, mensagem: 'Saiu do cardápio e foi retirado do carrinho: ' + nomes.join(', ') + '.' };
}

// Busca o cardápio e as regras. Sem eles não é possível fazer pedido.
// Devolve os nomes dos sabores retirados do carrinho.
async function carregarDados() {
    let retirados;
    try {
        const novaConfiguracao = await buscarJson('/api/configuracao');
        const novos = await buscarJson('/api/sabores');
        configuracao = novaConfiguracao;
        retirados = aplicarCardapio(novos);
    } catch (erro) {
        const divCardapio = document.getElementById('cardapio');
        divCardapio.innerHTML = '';
        divCardapio.appendChild(criarElemento('p', 'aviso-servidor',
            'Não foi possível carregar o cardápio. Aguarde um instante e recarregue a página.'));
        return [];
    }

    document.getElementById('dias-retencao').textContent = configuracao.diasRetencao;
    renderizarCardapio();
    renderizarCarrinho();
    document.getElementById('botao-enviar').disabled = false;
    return retirados;
}

// Ao voltar para a aba: se o cardápio mudou (esgotou, preço, taxa), redesenha.
async function atualizarCardapio() {
    if (enviando || document.hidden) {
        return;
    }
    try {
        const novaConfiguracao = await buscarJson('/api/configuracao');
        const novos = await buscarJson('/api/sabores');
        if (enviando || JSON.stringify([novaConfiguracao, novos]) === JSON.stringify([configuracao, sabores])) {
            return;
        }
    } catch {
        return;   // sem servidor: a tela fica como está e o envio avisará
    }
    const retirados = await carregarDados();
    if (retirados.length > 0) {
        mostrarErros([avisoDeRetirados(retirados)]);
    }
}

let enviando = false;     // há um envio em andamento
let ultimoEnvio = null;   // último pedido aceito: { chave, pedido, link }

// Identifica o conteúdo de um pedido, para reconhecer um reenvio igual.
function criarChave(corpo) {
    return JSON.stringify([corpo.nome.trim(), corpo.telefone.trim(), corpo.tipo, corpo.endereco.trim(), corpo.itens]);
}

// Trava cardápio, carrinho e formulário enquanto o servidor não responde.
function travarTela(travar) {
    const botao = document.getElementById('botao-enviar');
    enviando = travar;
    document.querySelector('main').inert = travar;
    botao.disabled = travar;
    botao.textContent = travar ? 'Enviando...' : 'Enviar pedido pelo WhatsApp';
}

function abrirWhatsApp(link) {
    window.open(link, '_blank', 'noopener');  // o cliente ainda precisa apertar "enviar"
}

// Esvazia o carrinho e o formulário para começar outro pedido.
function fazerNovoPedido() {
    ultimoEnvio = null;
    carrinho.length = 0;
    document.getElementById('formulario-pedido').reset();
    alternarTipoPedido();
    renderizarCarrinho();
}

// Envia o pedido ao servidor e, se ele aceitar, abre o WhatsApp.
async function enviarPedido(evento) {
    evento.preventDefault();  // impede o formulário de recarregar a página
    if (enviando) {
        return;
    }
    limparAvisos();

    // Só vão os dados do cliente e os itens: nenhum preço e nenhum total.
    const corpo = { ...lerDadosDoFormulario(), itens: carrinho };
    const chave = criarChave(corpo);

    // Mesmo pedido de antes: só reabre o WhatsApp, sem registrar de novo.
    if (ultimoEnvio && ultimoEnvio.chave === chave) {
        mostrarConfirmacao(ultimoEnvio.pedido, ultimoEnvio.link);
        abrirWhatsApp(ultimoEnvio.link);
        return;
    }

    const totalNaTela = calcularTotal(carrinho, corpo.tipo);
    let status;
    let dados;

    travarTela(true);
    try {
        const resposta = await fetch(URL_API + '/api/pedidos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corpo),
            signal: AbortSignal.timeout(10000),  // não deixa a tela travada para sempre
        });
        status = resposta.status;
        dados = await resposta.json();
    } catch (erro) {
        status = null;
    }
    travarTela(false);

    if (status === null) {
        mostrarErros([{ campo: null, mensagem: 'Não foi possível falar com o servidor. Tente novamente.' }]);
        return;
    }
    if (status !== 201) {
        // 404 ou 409: o cardápio mudou desde que a página foi aberta.
        const retirados = status === 404 || status === 409 ? await carregarDados() : [];
        mostrarErros(retirados.length > 0 ? [...dados.erros, avisoDeRetirados(retirados)] : dados.erros);
        return;
    }

    const link = gerarLinkWhatsApp(montarMensagem(dados));
    ultimoEnvio = { chave: chave, pedido: dados, link: link };

    // Preço mudou no servidor: o cliente confere antes de abrir o WhatsApp.
    if (dados.total !== totalNaTela) {
        mostrarConfirmacao(dados, link, 'Atenção: o total na tela era ' + formatarPreco(totalNaTela) +
            '. Se concordar com o novo valor, clique em "Abrir o WhatsApp".');
        await carregarDados();  // atualiza os preços exibidos
        return;
    }

    mostrarConfirmacao(dados, link);
    abrirWhatsApp(link);
}


// =========================================================
// 7. INÍCIO: liga os eventos e carrega a página
// =========================================================
document.getElementById('formulario-pedido').addEventListener('submit', enviarPedido);
document.getElementById('formulario-pedido').addEventListener('input', limparAvisos);
document.getElementById('botao-novo-pedido').addEventListener('click', fazerNovoPedido);

for (const radio of document.querySelectorAll('input[name="tipo"]')) {
    radio.addEventListener('change', alternarTipoPedido);
}

document.addEventListener('visibilitychange', atualizarCardapio);

alternarTipoPedido();  // o navegador pode lembrar a opção marcada ao recarregar
carregarDados();
