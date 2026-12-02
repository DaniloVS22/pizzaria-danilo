// =========================================================
// 1. DADOS
// =========================================================

// Cardápio: uma lista (array) de objetos. Preços em centavos (inteiros).
const sabores = [
    { id: 1, nome: 'Calabresa', disponivel: true,
      precos: { P: 3000, M: 4000, G: 5000 } },
    { id: 2, nome: 'Mussarela', disponivel: true,
      precos: { P: 2500, M: 3500, G: 4500 } },
    { id: 3, nome: 'Portuguesa', disponivel: true,
      precos: { P: 3200, M: 4200, G: 5200 } },
    { id: 4, nome: 'Frango com catupiry', disponivel: false,
      precos: { P: 3200, M: 4200, G: 5200 } },
];

const TAMANHOS = ['P', 'M', 'G'];
const QUANTIDADE_MAXIMA = 20;

// Taxa de entrega em centavos (500 = R$ 5,00). Para mudar a taxa, mude só aqui.
const TAXA_ENTREGA = 500;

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

// Soma (preço do tamanho x quantidade) de todos os itens.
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
        return TAXA_ENTREGA;
    }
    return 0;
}

// Total = subtotal + taxa. Função pura: só recebe dados e devolve um número.
function calcularTotal(itens, tipo) {
    return calcularSubtotal(itens) + calcularTaxa(itens, tipo);
}

// "(85) 90000-0000" -> "5585900000000". Devolve null se o telefone for inválido.
function normalizarTelefone(texto) {
    // Só aceita dígitos e os símbolos comuns de telefone (letras são recusadas).
    if (!/^[\d\s()+-]*$/.test(texto)) {
        return null;
    }

    let digitos = texto.replace(/\D/g, '');  // remove tudo que não é dígito

    // 12 ou 13 dígitos começando com 55: o cliente já digitou o código do Brasil.
    // (Com 10 ou 11 dígitos, um "55" no começo é o DDD 55, do Rio Grande do Sul.)
    if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
        digitos = digitos.slice(2);
    }

    // DDD (2 dígitos sem zero) + celular (9 e mais 8) ou fixo (2 a 8 e mais 7).
    if (!/^[1-9]{2}(9\d{8}|[2-8]\d{7})$/.test(digitos)) {
        return null;
    }

    return '55' + digitos;
}

// Confere os dados e o carrinho. Devolve uma lista de erros (vazia = tudo certo).
function validarPedido(dados, itens) {
    const erros = [];

    if (itens.length === 0) {
        erros.push({ campo: null, mensagem: 'Seu carrinho está vazio. Adicione pelo menos uma pizza.' });
    }

    const temItemIndisponivel = itens.some(function (item) {
        const sabor = buscarSabor(item.idSabor);
        return !sabor || !sabor.disponivel;
    });
    if (temItemIndisponivel) {
        erros.push({ campo: null, mensagem: 'Há um sabor esgotado no carrinho. Remova-o para continuar.' });
    }

    if (dados.nome.trim().length < 2) {
        erros.push({ campo: 'nome', mensagem: 'Informe seu nome.' });
    }

    if (normalizarTelefone(dados.telefone) === null) {
        erros.push({ campo: 'telefone', mensagem: 'Informe um telefone válido com DDD. Exemplo: (85) 90000-0000.' });
    }

    if (dados.tipo !== 'entrega' && dados.tipo !== 'retirada') {
        erros.push({ campo: null, mensagem: 'Escolha entrega ou retirada.' });
    }

    if (dados.tipo === 'entrega' && dados.endereco.trim().length < 5) {
        erros.push({ campo: 'endereco', mensagem: 'Informe o endereço de entrega (rua, número e bairro).' });
    }

    return erros;
}

// Monta o texto do pedido que vai para o WhatsApp.
function montarMensagem(dados, itens) {
    const linhas = [
        '*Novo pedido - Pizzaria do Seu João*',
        '',
        'Nome: ' + dados.nome.trim(),
        'Telefone: ' + normalizarTelefone(dados.telefone),
        '',
        '*Itens:*',
    ];

    for (const item of itens) {
        const sabor = buscarSabor(item.idSabor);
        const valor = sabor.precos[item.tamanho] * item.quantidade;
        linhas.push(item.quantidade + 'x ' + sabor.nome + ' (' + item.tamanho + ') - ' + formatarPreco(valor));
    }

    linhas.push('', 'Subtotal: ' + formatarPreco(calcularSubtotal(itens)));

    if (dados.tipo === 'entrega') {
        linhas.push('Tipo: Entrega');
        linhas.push('Endereço: ' + dados.endereco.trim());
        linhas.push('Taxa de entrega: ' + formatarPreco(calcularTaxa(itens, dados.tipo)));
    } else {
        linhas.push('Tipo: Retirada');
    }

    linhas.push('*Total: ' + formatarPreco(calcularTotal(itens, dados.tipo)) + '*');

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
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QUANTIDADE_MAXIMA) {
        return null;
    }
    return quantidade;
}


// =========================================================
// 3. AÇÕES DO CARRINHO (mudam o array e redesenham a tela)
// =========================================================

function adicionarAoCarrinho(idSabor, tamanho, quantidade) {
    const sabor = buscarSabor(idSabor);

    // Segunda camada de proteção: mesmo que alguém reative o botão
    // pelo DevTools, sabor esgotado não entra no carrinho.
    if (!sabor || !sabor.disponivel) {
        alert('Este sabor está esgotado.');
        return;
    }

    // Se o mesmo sabor e tamanho já estão no carrinho, soma a quantidade.
    const itemExistente = carrinho.find(function (item) {
        return item.idSabor === idSabor && item.tamanho === tamanho;
    });

    if (itemExistente) {
        if (itemExistente.quantidade + quantidade > QUANTIDADE_MAXIMA) {
            alert('Máximo de ' + QUANTIDADE_MAXIMA + ' pizzas iguais por pedido.');
            return;
        }
        itemExistente.quantidade = itemExistente.quantidade + quantidade;
    } else {
        carrinho.push({ idSabor: idSabor, tamanho: tamanho, quantidade: quantidade });
    }

    limparErros();
    renderizarCarrinho();
}

function removerDoCarrinho(indice) {
    carrinho.splice(indice, 1);  // remove 1 item na posição "indice"
    limparErros();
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

    // Primeira camada de proteção: sabor esgotado aparece sinalizado e desabilitado.
    if (!sabor.disponivel) {
        cartao.classList.add('esgotado');
        cartao.appendChild(criarElemento('span', 'selo-esgotado', 'Esgotado'));
    }

    // --- Tamanhos P, M, G ---
    const grupoTamanhos = criarElemento('fieldset', 'tamanhos');
    grupoTamanhos.disabled = !sabor.disponivel;
    grupoTamanhos.appendChild(criarElemento('legend', '', 'Tamanho'));

    for (const tamanho of TAMANHOS) {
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
    campoQuantidade.max = String(QUANTIDADE_MAXIMA);
    campoQuantidade.value = '1';
    campoQuantidade.disabled = !sabor.disponivel;
    rotuloQuantidade.appendChild(campoQuantidade);

    const textoBotao = sabor.disponivel ? 'Adicionar' : 'Indisponível';
    const botao = criarElemento('button', 'botao botao-adicionar', textoBotao);
    botao.type = 'button';
    botao.disabled = !sabor.disponivel;

    // Evento de clique: esta função "lembra" do sabor, do grupo e do campo
    // deste cartão, por isso sabe exatamente qual pizza adicionar.
    botao.addEventListener('click', function () {
        const radioMarcado = grupoTamanhos.querySelector('input:checked');
        const quantidade = lerQuantidade(campoQuantidade.value);

        if (quantidade === null) {
            alert('Quantidade inválida. Use um número inteiro de 1 a ' + QUANTIDADE_MAXIMA + '.');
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
    limparErros();
    renderizarResumo();
}

function mostrarErros(erros) {
    limparErros();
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

function limparErros() {
    const lista = document.getElementById('erros');
    lista.innerHTML = '';
    lista.hidden = true;

    for (const campo of document.querySelectorAll('[aria-invalid]')) {
        campo.removeAttribute('aria-invalid');
    }
}

// Valida e, se estiver tudo certo, abre o WhatsApp com a mensagem pronta.
function enviarPedido(evento) {
    evento.preventDefault();  // impede o formulário de recarregar a página

    const dados = lerDadosDoFormulario();
    const erros = validarPedido(dados, carrinho);

    if (erros.length > 0) {
        mostrarErros(erros);
        return;
    }

    limparErros();
    const link = gerarLinkWhatsApp(montarMensagem(dados, carrinho));
    window.open(link, '_blank', 'noopener');  // o cliente ainda precisa apertar "enviar"
}


// =========================================================
// 6. INÍCIO: liga os eventos e desenha a página
// =========================================================
document.getElementById('formulario-pedido').addEventListener('submit', enviarPedido);

for (const radio of document.querySelectorAll('input[name="tipo"]')) {
    radio.addEventListener('change', alternarTipoPedido);
}

renderizarCardapio();
renderizarCarrinho();
alternarTipoPedido();  // o navegador pode lembrar a opção marcada ao recarregar
