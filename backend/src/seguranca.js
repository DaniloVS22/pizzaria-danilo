// Proteções aplicadas a todas as requisições: endereço, HTTPS e cabeçalhos.
const ENDERECOS_LOCAIS = ['localhost', '127.0.0.1', '[::1]'];

function recusar(res, status, mensagem) {
    res.status(status).json({ erros: [{ campo: null, mensagem }] });
}

// Só atende pelo endereço esperado: o público em produção, o local no seu computador.
// Barra, por exemplo, um domínio de terceiros apontado para o servidor.
function enderecoPermitido(ambiente) {
    const permitidos = ambiente.producao ? [ambiente.urlPublica.hostname] : ENDERECOS_LOCAIS;
    return (req, res, next) => {
        if (permitidos.includes(req.hostname)) {
            return next();
        }
        recusar(res, 403, 'Endereço não permitido.');
    };
}

// Em produção nada trafega sem HTTPS. A hospedagem já redireciona; isto é a segunda barreira.
function exigirHttps(ambiente) {
    return (req, res, next) => {
        if (!ambiente.producao || req.secure) {
            return next();
        }
        if (req.method === 'GET' || req.method === 'HEAD') {
            return res.redirect(301, ambiente.urlPublica.origin + req.originalUrl);
        }
        recusar(res, 403, 'Use HTTPS.');
    };
}

// Instruções para o navegador. A CSP só deixa carregar arquivos deste site e
// impede script injetado na página; as demais barram quadros e vazamentos.
function cabecalhos(ambiente) {
    const lista = {
        'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; " +
            "form-action 'self'; frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
    if (ambiente.producao) {
        // HSTS: o navegador passa a usar sempre HTTPS neste endereço (180 dias).
        lista['Strict-Transport-Security'] = 'max-age=15552000';
    }
    return (req, res, next) => {
        res.set(lista);
        next();
    };
}

module.exports = { enderecoPermitido, exigirHttps, cabecalhos };
