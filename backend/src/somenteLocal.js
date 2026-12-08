// Enquanto o sistema não for publicado, o servidor só atende quem o chama por um
// endereço deste computador. Escutar em 127.0.0.1 já barra a rede; conferir o
// cabeçalho Host barra também um site externo que aponte o próprio domínio para
// 127.0.0.1 (DNS rebinding) e túneis que publiquem a porta sem querer.
const PERMITIDOS = ['localhost', '127.0.0.1', '[::1]'];

function somenteLocal(req, res, next) {
    if (PERMITIDOS.includes(req.hostname)) {
        return next();
    }
    res.status(403).json({ erros: [{ campo: null, mensagem: 'Acesso permitido somente neste computador.' }] });
}

module.exports = somenteLocal;
