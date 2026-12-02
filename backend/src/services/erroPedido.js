// Erro de regra de negócio: carrega o código HTTP e a lista de problemas.
class ErroPedido extends Error {
    constructor(status, erros) {
        super(erros[0].mensagem);
        this.status = status;
        this.erros = erros;   // [{ campo, mensagem }]
    }
}

module.exports = ErroPedido;
