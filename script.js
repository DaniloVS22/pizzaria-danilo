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
function calcularTotal(itens) {
    let total = 0;
    for (const item of itens) {
        const sabor = buscarSabor(item.idSabor);
        total = total + sabor.precos[item.tamanho] * item.quantidade;
    }
    return total;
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

    renderizarCarrinho();
}

function removerDoCarrinho(indice) {
    carrinho.splice(indice, 1);  // remove 1 item na posição "indice"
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
    const campoTotal = document.getElementById('total');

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
    campoTotal.textContent = formatarPreco(calcularTotal(carrinho));
}


// =========================================================
// 5. INÍCIO: desenha a página quando o script carrega
// =========================================================
renderizarCardapio();
renderizarCarrinho();
