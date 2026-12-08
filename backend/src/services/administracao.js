// Regras da administração: nome sem repetição, sabor inexistente e desativação.
const sabores = require('../data/sabores');
const { gravarTaxaEntrega } = require('../data/configuracao');
const { obterBanco, emTransacao } = require('../db/conexao');
const { lerId, validarSabor, validarMarcacao, validarTaxa } = require('./validarSabor');
const ErroPedido = require('./erroPedido');

function falhar(status, campo, mensagem) {
    throw new ErroPedido(status, [{ campo, mensagem }]);
}

function exigirSabor(id) {
    return sabores.buscarSabor(id) || falhar(404, 'id', 'Sabor não encontrado.');
}

// "calabresa" e "Calabresa" são o mesmo nome. Vale também para os desativados.
function conferirNomeLivre(nome, idIgnorado) {
    const comparavel = (texto) => texto.normalize('NFC').toLocaleLowerCase('pt-BR');
    const repetido = sabores.listarSabores()
        .find((sabor) => sabor.id !== idIgnorado && comparavel(sabor.nome) === comparavel(nome));
    if (repetido) {
        falhar(409, 'nome', 'Já existe um sabor com o nome "' + repetido.nome + '"' +
            (repetido.ativo ? '.' : ', que está desativado. Reative-o em vez de criar outro.'));
    }
}

function cadastrarSabor(corpo) {
    const dados = validarSabor(corpo);
    // Conferir o nome e gravar na mesma transação: dois cadastros não passam juntos.
    const id = emTransacao(obterBanco(), () => {
        conferirNomeLivre(dados.nome);
        return sabores.inserirSabor(dados);
    });
    return sabores.buscarSabor(id);
}

function editarSabor(idTexto, corpo) {
    const id = lerId(idTexto);
    const dados = validarSabor(corpo);
    emTransacao(obterBanco(), () => {
        exigirSabor(id);
        conferirNomeLivre(dados.nome, id);
        sabores.atualizarSabor(id, dados);
    });
    return sabores.buscarSabor(id);
}

// "campo" é "disponivel" (esgotado ou não) ou "ativo" (desativado ou não).
function marcarSabor(idTexto, campo, corpo) {
    const id = lerId(idTexto);
    const valor = validarMarcacao(corpo, campo);
    exigirSabor(id);
    sabores.marcarSabor(id, campo, valor);
    return sabores.buscarSabor(id);
}

function alterarTaxa(corpo) {
    const taxaEntrega = validarTaxa(corpo);
    gravarTaxaEntrega(taxaEntrega);
    return { taxaEntrega };
}

module.exports = { cadastrarSabor, editarSabor, marcarSabor, alterarTaxa };
