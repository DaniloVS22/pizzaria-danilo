// Administração: sabores, preços, disponibilidade e taxa de entrega.
// Quem valida de verdade é o servidor; a tela só converte e mostra as respostas.

const TAMANHOS = ['P', 'M', 'G'];

// "30", "30,5" ou "30,50" -> centavos (inteiro). Qualquer outra coisa -> null.
function lerReais(texto) {
    const partes = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(texto.trim());
    if (!partes) {
        return null;   // o servidor recusa null e devolve a mensagem de erro
    }
    return Number(partes[1]) * 100 + Number((partes[2] || '').padEnd(2, '0'));
}

// 3050 -> "30,50"
function paraCampo(centavos) {
    return (centavos / 100).toFixed(2).replace('.', ',');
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

function mostrarMensagem(elemento, texto, erro) {
    elemento.textContent = texto;
    elemento.className = 'mensagem-admin' + (erro ? ' mensagem-erro' : '');
}

async function pedirJson(endereco, metodo = 'GET', corpo) {
    const resposta = await fetch(URL_API + endereco, {
        method: metodo,
        headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        signal: AbortSignal.timeout(8000),
    });
    return { ok: resposta.ok, status: resposta.status, dados: await resposta.json() };
}

// Faz uma alteração: trava o botão, trata sessão vencida, erros e queda do servidor.
async function alterar({ botao, mensagem, endereco, metodo, corpo, sucesso }) {
    botao.disabled = true;
    mostrarMensagem(mensagem, 'Salvando…');
    try {
        const resposta = await pedirJson(endereco, metodo, corpo);
        if (resposta.status === 401) {
            mostrarLogin();
        } else if (!resposta.ok) {
            mostrarMensagem(mensagem, resposta.dados.erros.map((e) => e.mensagem).join(' '), true);
        } else {
            mostrarMensagem(mensagem, sucesso(resposta.dados));
        }
    } catch {
        mostrarMensagem(mensagem, 'Sem resposta do servidor. Recarregue a página para conferir.', true);
    } finally {
        botao.disabled = false;
    }
}

function criarCampo(rotulo, classe, valor) {
    const etiqueta = criarElemento('label', 'campo ' + classe, rotulo);
    const campo = criarElemento('input');
    campo.type = 'text';
    campo.autocomplete = 'off';
    campo.value = valor;
    etiqueta.appendChild(campo);
    return { etiqueta, campo };
}

function lerPrecos(campos) {
    return Object.fromEntries(TAMANHOS.map((t) => [t, lerReais(campos[t].value)]));
}

function criarCartaoSabor(inicial) {
    let sabor = inicial;
    const cartao = criarElemento('li', 'cartao-admin');
    cartao.dataset.id = sabor.id;

    const situacao = criarElemento('span', 'situacao-sabor');
    const formulario = criarElemento('form', 'linha-campos');
    formulario.noValidate = true;
    const nome = criarCampo('Nome', 'campo-nome', sabor.nome);
    nome.campo.maxLength = 60;
    formulario.appendChild(nome.etiqueta);

    const precos = {};
    for (const tamanho of TAMANHOS) {
        const preco = criarCampo(tamanho + ' (R$)', 'campo-preco', paraCampo(sabor.precos[tamanho] ?? 0));
        preco.campo.inputMode = 'decimal';
        precos[tamanho] = preco.campo;
        formulario.appendChild(preco.etiqueta);
    }
    const salvar = criarElemento('button', 'botao', 'Salvar');
    salvar.type = 'submit';
    formulario.appendChild(salvar);

    const esgotar = criarElemento('button', 'botao-secundario botao-disponivel');
    esgotar.type = 'button';
    const ativar = criarElemento('button', 'botao-secundario botao-ativo');
    ativar.type = 'button';
    const acoes = criarElemento('div', 'acoes-sabor');
    acoes.append(situacao, esgotar, ativar);
    const mensagem = criarElemento('p', 'mensagem-admin');
    mensagem.setAttribute('role', 'status');

    // Atualiza só a situação e os botões, sem apagar o que está sendo digitado.
    function atualizarSituacao(novo) {
        sabor = novo;
        situacao.textContent = !sabor.ativo ? 'Desativado' : sabor.disponivel ? 'No cardápio' : 'Esgotado';
        cartao.classList.toggle('fora-do-cardapio', !sabor.ativo || !sabor.disponivel);
        esgotar.textContent = sabor.disponivel ? 'Marcar como esgotado' : 'Marcar como disponível';
        esgotar.hidden = !sabor.ativo;
        ativar.textContent = sabor.ativo ? 'Desativar' : 'Reativar';
    }
    atualizarSituacao(sabor);

    const base = '/api/admin/sabores/' + sabor.id;

    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        alterar({
            botao: salvar, mensagem, endereco: base, metodo: 'PUT',
            corpo: { nome: nome.campo.value, precos: lerPrecos(precos) },
            sucesso: (novo) => {
                nome.campo.value = novo.nome;
                TAMANHOS.forEach((t) => { precos[t].value = paraCampo(novo.precos[t]); });
                atualizarSituacao(novo);
                return 'Salvo. Pedidos antigos não mudam.';
            },
        });
    });

    esgotar.addEventListener('click', () => alterar({
        botao: esgotar, mensagem, endereco: base + '/disponibilidade', metodo: 'PATCH',
        corpo: { disponivel: !sabor.disponivel },
        sucesso: (novo) => {
            atualizarSituacao(novo);
            return novo.disponivel ? 'De volta ao cardápio.' : 'Esgotado: saiu do cardápio.';
        },
    }));

    ativar.addEventListener('click', () => {
        if (sabor.ativo && !confirm('Desativar "' + sabor.nome + '"? Ele sai do cardápio e pode ser reativado.')) {
            return;
        }
        alterar({
            botao: ativar, mensagem, endereco: base + '/ativo', metodo: 'PATCH',
            corpo: { ativo: !sabor.ativo },
            sucesso: (novo) => {
                atualizarSituacao(novo);
                return novo.ativo ? 'Sabor reativado.' : 'Sabor desativado.';
            },
        });
    });

    cartao.append(formulario, acoes, mensagem);
    return cartao;
}

function limparDados() {
    document.getElementById('lista-sabores').replaceChildren();
    document.getElementById('taxa-entrega').value = '';
}

async function carregar() {
    const aviso = document.getElementById('aviso-pagina');
    try {
        const sabores = await pedirJson('/api/admin/sabores');
        if (sabores.status === 401) {
            aviso.hidden = true;
            limparDados();
            mostrarLogin();
            return;
        }
        const configuracao = await pedirJson('/api/configuracao');
        if (!sabores.ok || !configuracao.ok) {
            throw new Error('resposta inesperada');
        }
        document.getElementById('taxa-entrega').value = paraCampo(configuracao.dados.taxaEntrega);
        document.getElementById('lista-sabores').replaceChildren(...sabores.dados.map(criarCartaoSabor));
        aviso.hidden = true;
        mostrarAreaRestrita();
    } catch {
        aviso.textContent = 'Não foi possível carregar. Confira se o servidor está ligado e recarregue a página.';
        aviso.hidden = false;
    }
}

document.getElementById('form-taxa').addEventListener('submit', (evento) => {
    evento.preventDefault();
    const campo = document.getElementById('taxa-entrega');
    alterar({
        botao: evento.submitter, mensagem: document.getElementById('mensagem-taxa'),
        endereco: '/api/admin/taxa-entrega', metodo: 'PUT',
        corpo: { taxaEntrega: lerReais(campo.value) },
        sucesso: (dados) => {
            campo.value = paraCampo(dados.taxaEntrega);
            return 'Taxa salva. Vale para os próximos pedidos.';
        },
    });
});

document.getElementById('form-novo').addEventListener('submit', (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    const campos = Object.fromEntries(TAMANHOS.map((t) => [t, document.getElementById('novo-' + t)]));
    alterar({
        botao: evento.submitter, mensagem: document.getElementById('mensagem-novo'),
        endereco: '/api/admin/sabores', metodo: 'POST',
        corpo: { nome: document.getElementById('novo-nome').value, precos: lerPrecos(campos) },
        sucesso: (sabor) => {
            formulario.reset();
            document.getElementById('lista-sabores').appendChild(criarCartaoSabor(sabor));
            return 'Sabor "' + sabor.nome + '" cadastrado.';
        },
    });
});

configurarLogin({ aoEntrar: carregar, aoSair: limparDados });
carregar();
