// Validação do que a administração envia. Preços e taxa: inteiros em centavos.
const { limparTexto } = require('./validarPedido');
const { TAMANHOS } = require('../data/configuracao');
const ErroPedido = require('./erroPedido');

// Limites escolhidos para este projeto.
const NOME_MAXIMO = 60;
const PRECO_MAXIMO = 100000;   // R$ 1.000,00
const TAXA_MAXIMA = 10000;     // R$ 100,00

function falhar(erros) {
    throw new ErroPedido(400, erros);
}

const valorValido = (valor, maximo) => Number.isInteger(valor) && valor >= 0 && valor <= maximo;

function lerId(texto) {
    if (!/^[1-9]\d{0,14}$/.test(texto)) {
        falhar([{ campo: 'id', mensagem: 'Número de sabor inválido.' }]);
    }
    return Number(texto);
}

// { nome, precos: { P, M, G } }: o nome e os três preços são obrigatórios.
function validarSabor(corpo) {
    const erros = [];

    // Tira caracteres invisíveis, que criariam dois nomes aparentemente iguais.
    const nome = limparTexto(typeof corpo?.nome === 'string' ? corpo.nome.replace(/\p{Cf}/gu, '') : '')
        .normalize('NFC');
    if (nome.length < 1 || nome.length > NOME_MAXIMO) {
        erros.push({ campo: 'nome', mensagem: 'Informe o nome do sabor, com até ' + NOME_MAXIMO + ' caracteres.' });
    }

    const precos = {};
    for (const tamanho of TAMANHOS) {
        const valor = corpo?.precos?.[tamanho];
        if (!valorValido(valor, PRECO_MAXIMO)) {
            erros.push({ campo: 'preco' + tamanho, mensagem: 'Preço ' + tamanho + ' inválido: use um valor de R$ 0,00 a R$ 1.000,00.' });
        }
        precos[tamanho] = valor;
    }

    if (erros.length > 0) {
        falhar(erros);
    }
    return { nome, precos };
}

function validarMarcacao(corpo, campo) {
    if (typeof corpo?.[campo] !== 'boolean') {
        falhar([{ campo, mensagem: 'Informe "' + campo + '" como verdadeiro ou falso.' }]);
    }
    return corpo[campo];
}

function validarTaxa(corpo) {
    if (!valorValido(corpo?.taxaEntrega, TAXA_MAXIMA)) {
        falhar([{ campo: 'taxaEntrega', mensagem: 'Taxa inválida: use um valor de R$ 0,00 a R$ 100,00.' }]);
    }
    return corpo.taxaEntrega;
}

module.exports = { lerId, validarSabor, validarMarcacao, validarTaxa, NOME_MAXIMO, PRECO_MAXIMO, TAXA_MAXIMA };
