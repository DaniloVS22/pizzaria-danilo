const { buscarSabor } = require('../data/sabores');
const { QUANTIDADE_MAXIMA, TAMANHOS } = require('../data/configuracao');
const ErroPedido = require('./erroPedido');
const { limparTexto } = require('./texto');

const MAXIMO_LINHAS = 100;

function ehObjeto(valor) {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

// "(85) 90000-0000" -> "5585900000000". Devolve null se o telefone for inválido.
function normalizarTelefone(texto) {
    if (typeof texto !== 'string' || !/^[\d\s()+-]*$/.test(texto)) {
        return null;
    }

    let digitos = texto.replace(/\D/g, '');

    // 12 ou 13 dígitos começando com 55: o código do Brasil já foi digitado.
    // (Com 10 ou 11 dígitos, um "55" no começo é o DDD 55.)
    if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
        digitos = digitos.slice(2);
    }

    // DDD (2 dígitos sem zero) + celular (9 e mais 8) ou fixo (2 a 8 e mais 7).
    if (!/^[1-9]{2}(9\d{8}|[2-8]\d{7})$/.test(digitos)) {
        return null;
    }

    return '55' + digitos;
}

// 400: confere o formato dos itens e junta linhas repetidas (mesmo sabor e tamanho).
function conferirFormatoItens(itens) {
    const erro = (mensagem) => ({ itens: [], erros: [{ campo: null, mensagem }] });
    const maximo = QUANTIDADE_MAXIMA;

    if (!Array.isArray(itens) || itens.length === 0) {
        return erro('Seu carrinho está vazio. Adicione pelo menos uma pizza.');
    }
    if (itens.length > MAXIMO_LINHAS) {
        return erro('Pedido com itens demais.');
    }

    const agrupados = new Map();

    for (const item of itens) {
        if (!ehObjeto(item) || !Number.isInteger(item.idSabor) || item.idSabor < 1) {
            return erro('Item inválido: sabor não informado corretamente.');
        }
        if (!TAMANHOS.includes(item.tamanho)) {
            return erro('Tamanho inválido. Use P, M ou G.');
        }
        if (!Number.isInteger(item.quantidade) || item.quantidade < 1 || item.quantidade > maximo) {
            return erro('Quantidade inválida. Use um número inteiro de 1 a ' + maximo + '.');
        }

        const chave = item.idSabor + '-' + item.tamanho;
        const quantidade = item.quantidade + (agrupados.get(chave)?.quantidade ?? 0);

        // O limite vale para a soma, mesmo que o item venha repetido em várias linhas.
        if (quantidade > maximo) {
            return erro('Máximo de ' + maximo + ' pizzas iguais por pedido.');
        }

        // Só os três campos permitidos são copiados: preço do cliente fica para trás.
        agrupados.set(chave, { idSabor: item.idSabor, tamanho: item.tamanho, quantidade });
    }

    return { itens: [...agrupados.values()], erros: [] };
}

// 404 se o sabor não existe ou foi desativado; 409 se está esgotado.
// Devolve os itens com o nome e o preço atuais, para o cálculo não voltar ao banco.
function conferirCardapio(itens) {
    const encontrados = itens.map((item) => ({ item, sabor: buscarSabor(item.idSabor) }));

    const inexistente = encontrados.find(({ sabor }) => !sabor || !sabor.ativo);
    if (inexistente) {
        throw new ErroPedido(404, [{ campo: null, mensagem: 'Sabor não encontrado (id ' + inexistente.item.idSabor + ').' }]);
    }

    const esgotado = encontrados.find(({ sabor }) => !sabor.disponivel);
    if (esgotado) {
        throw new ErroPedido(409, [{ campo: null, mensagem: 'O sabor ' + esgotado.sabor.nome + ' está esgotado. Remova-o para continuar.' }]);
    }

    // Proteção contra cadastro incompleto no banco: sem preço não há venda.
    const semPreco = encontrados.find(({ item, sabor }) => sabor.precos[item.tamanho] === undefined);
    if (semPreco) {
        throw new ErroPedido(409, [{ campo: null, mensagem: 'O sabor ' + semPreco.sabor.nome + ' está sem preço no tamanho ' + semPreco.item.tamanho + '.' }]);
    }

    return encontrados.map(({ item, sabor }) => ({
        idSabor: sabor.id,
        nome: sabor.nome,
        tamanho: item.tamanho,
        quantidade: item.quantidade,
        precoUnitario: sabor.precos[item.tamanho],
    }));
}

// Valida só os itens. Devolve os itens agrupados e com preço, ou lança ErroPedido.
function validarItens(itens) {
    const resultado = conferirFormatoItens(itens);
    if (resultado.erros.length > 0) {
        throw new ErroPedido(400, resultado.erros);
    }
    return conferirCardapio(resultado.itens);
}

// Valida o pedido inteiro. Ordem dos erros: formato (400), inexistente (404), esgotado (409).
function validarPedido(corpo) {
    if (!ehObjeto(corpo)) {
        throw new ErroPedido(400, [{ campo: null, mensagem: 'Envie o pedido em formato JSON.' }]);
    }

    const resultadoItens = conferirFormatoItens(corpo.itens);
    const erros = [...resultadoItens.erros];

    const nome = limparTexto(corpo.nome);
    if (nome.length < 2 || nome.length > 60) {
        erros.push({ campo: 'nome', mensagem: 'Informe seu nome.' });
    }

    const telefone = normalizarTelefone(corpo.telefone);
    if (telefone === null) {
        erros.push({ campo: 'telefone', mensagem: 'Informe um telefone válido com DDD. Exemplo: (85) 90000-0000.' });
    }

    const tipo = corpo.tipo;
    if (tipo !== 'entrega' && tipo !== 'retirada') {
        erros.push({ campo: null, mensagem: 'Escolha entrega ou retirada.' });
    }

    // Na retirada o endereço é descartado: guardar só o necessário.
    let endereco = null;
    if (tipo === 'entrega') {
        endereco = limparTexto(corpo.endereco);
        if (endereco.length < 5 || endereco.length > 150) {
            erros.push({ campo: 'endereco', mensagem: 'Informe o endereço de entrega (rua, número e bairro).' });
        }
    }

    if (erros.length > 0) {
        throw new ErroPedido(400, erros);
    }

    const itens = conferirCardapio(resultadoItens.itens);

    return { nome, telefone, tipo, endereco, itens };
}

module.exports = { validarPedido, validarItens, normalizarTelefone };
