// Proteção das rotas da administração e da cozinha: cookie de sessão e origem.
const { sessaoValida, DURACAO_SESSAO } = require('./services/autenticacao');
const ErroPedido = require('./services/erroPedido');
const { emProducao } = require('./ambiente');

const NOME_COOKIE = 'sessao_pizzaria';

function lerSessao(req) {
    const partes = (req.headers.cookie || '').split(';').map((parte) => parte.trim().split('='));
    return partes.find(([nome]) => nome === NOME_COOKIE)?.[1];
}

// HttpOnly: o JavaScript da página não lê o cookie. SameSite=Strict: outros
// sites não o enviam. Secure: com HTTPS, nunca é enviado sem criptografia.
function opcoesDoCookie(req) {
    return { httpOnly: true, sameSite: 'strict', path: '/', secure: req.secure };
}

function gravarCookie(req, res, id) {
    res.cookie(NOME_COOKIE, id, { ...opcoesDoCookie(req), maxAge: DURACAO_SESSAO });
}

function apagarCookie(req, res) {
    res.clearCookie(NOME_COOKIE, opcoesDoCookie(req));
}

// O endereço das nossas próprias páginas.
function origemPropria(req) {
    return emProducao() ? new URL(process.env.URL_PUBLICA).origin : req.protocol + '://' + req.get('host');
}

// Alterações só valem se vierem das próprias páginas. Outro programa em
// localhost, em outra porta, conta como o mesmo "site" para o cookie.
function conferirOrigem(req, res, next) {
    const origem = req.get('origin');
    if (req.method !== 'GET' && req.method !== 'HEAD' && origem !== undefined && origem !== origemPropria(req)) {
        throw new ErroPedido(403, [{ campo: null, mensagem: 'Origem não permitida.' }]);
    }
    next();
}

function exigirSessao(req, res, next) {
    res.set('Cache-Control', 'no-store');
    if (!sessaoValida(lerSessao(req))) {
        throw new ErroPedido(401, [{ campo: null, mensagem: 'Entre com a senha para continuar.' }]);
    }
    next();
}

const exigirLogin = [exigirSessao, conferirOrigem];

module.exports = { exigirLogin, conferirOrigem, lerSessao, gravarCookie, apagarCookie, NOME_COOKIE };
