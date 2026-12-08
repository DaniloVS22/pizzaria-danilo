// Senha única (ADMIN_SENHA, no .env) e sessões guardadas na memória do servidor.
// A senha e os identificadores de sessão nunca são escritos em log.
const crypto = require('node:crypto');
const ErroPedido = require('./erroPedido');

const DURACAO_SESSAO = 8 * 60 * 60 * 1000;   // 8 horas
const MAXIMO_TENTATIVAS = 5;
const TEMPO_BLOQUEIO = 15 * 60 * 1000;       // 15 minutos
const TAMANHO_MINIMO_SENHA = 12;
const TAMANHO_MAXIMO_SENHA = 200;

const sessoes = new Map();   // identificador -> momento em que expira
let tentativasErradas = 0;
let bloqueadoAte = 0;

function falhar(status, mensagem) {
    throw new ErroPedido(status, [{ campo: 'senha', mensagem }]);
}

function senhaConfigurada() {
    return (process.env.ADMIN_SENHA || '').length >= TAMANHO_MINIMO_SENHA;
}

// Compara em tempo constante: a demora não revela quantos caracteres acertaram.
function senhaCorreta(tentativa) {
    const resumir = (texto) => crypto.createHash('sha256').update(texto).digest();
    return crypto.timingSafeEqual(resumir(tentativa), resumir(process.env.ADMIN_SENHA));
}

function apagarVencidas() {
    for (const [id, expiraEm] of sessoes) {
        if (Date.now() >= expiraEm) {
            sessoes.delete(id);
        }
    }
}

function bloquearSeNecessario() {
    if (Date.now() < bloqueadoAte) {
        const minutos = Math.ceil((bloqueadoAte - Date.now()) / 60000);
        falhar(429, 'Muitas tentativas incorretas. Tente de novo em ' + minutos + ' minuto(s).');
    }
}

// Confere a senha e devolve o identificador de uma sessão nova.
function entrar(tentativa) {
    if (!senhaConfigurada()) {
        falhar(503, 'Acesso bloqueado: defina ADMIN_SENHA (mínimo de ' + TAMANHO_MINIMO_SENHA +
            ' caracteres) em backend/.env e reinicie o servidor.');
    }
    bloquearSeNecessario();  // bloqueado, nem a senha certa entra
    if (typeof tentativa !== 'string' || tentativa === '' || tentativa.length > TAMANHO_MAXIMO_SENHA) {
        falhar(400, 'Informe a senha.');
    }

    if (!senhaCorreta(tentativa)) {
        tentativasErradas++;
        if (tentativasErradas >= MAXIMO_TENTATIVAS) {
            tentativasErradas = 0;
            bloqueadoAte = Date.now() + TEMPO_BLOQUEIO;
            bloquearSeNecessario();
        }
        falhar(401, 'Senha incorreta.');
    }

    tentativasErradas = 0;
    apagarVencidas();
    const id = crypto.randomBytes(32).toString('hex');
    sessoes.set(id, Date.now() + DURACAO_SESSAO);
    return id;
}

function sessaoValida(id) {
    apagarVencidas();
    return senhaConfigurada() && sessoes.has(id);
}

function sair(id) {
    sessoes.delete(id);
}

module.exports = {
    entrar, sair, sessaoValida, senhaConfigurada,
    DURACAO_SESSAO, TEMPO_BLOQUEIO, MAXIMO_TENTATIVAS, TAMANHO_MINIMO_SENHA,
};
