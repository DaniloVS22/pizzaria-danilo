// Deixa o texto em uma única linha (sem quebras nem caracteres de controle),
// para ninguém forjar linhas na mensagem. Devolve '' se não for um texto.
function limparTexto(valor) {
    return typeof valor === 'string' ? valor.replace(/[\s\p{Cc}]+/gu, ' ').trim() : '';
}

module.exports = { limparTexto };
