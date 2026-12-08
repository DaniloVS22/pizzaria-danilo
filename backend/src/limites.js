// Limite de requisições contra abuso. As contagens ficam na memória do servidor.
const { emProducao } = require('./ambiente');

const MINUTO = 60 * 1000;

// Atrás do proxy da hospedagem, o IP do visitante vem no cabeçalho X-Real-IP.
// Fora de produção esse cabeçalho é ignorado, pois qualquer um poderia inventá-lo.
function ipDoCliente(req) {
    return (emProducao() && req.get('x-real-ip')) || req.socket.remoteAddress;
}

// No máximo "maximo" requisições por "chave" dentro de cada janela de tempo.
function criarLimite({ maximo, janela, chave = ipDoCliente }) {
    const contagens = new Map();

    return (req, res, next) => {
        const agora = Date.now();
        if (contagens.size > 1000) {   // descarta as vencidas para a memória não crescer
            for (const [quem, contagem] of contagens) {
                if (agora >= contagem.termina) contagens.delete(quem);
            }
        }

        const quem = chave(req);
        let contagem = contagens.get(quem);
        if (!contagem || agora >= contagem.termina) {
            contagem = { total: 0, termina: agora + janela };
            contagens.set(quem, contagem);
        }
        contagem.total++;

        if (contagem.total > maximo) {
            res.set('Retry-After', String(Math.ceil((contagem.termina - agora) / 1000)));
            return res.status(429).json({ erros: [{ campo: null, mensagem: 'Muitas requisições. Aguarde alguns minutos.' }] });
        }
        next();
    };
}

// Limites usados em produção. A cozinha consulta 12 vezes por minuto por aba.
function protegerContraAbuso(app) {
    app.use('/api', criarLimite({ maximo: 600, janela: 5 * MINUTO }));
    app.post('/api/admin/login', criarLimite({ maximo: 20, janela: 15 * MINUTO }));
    // Pedidos: por visitante e, depois, no total, para o banco não ser inundado.
    app.post('/api/pedidos',
        criarLimite({ maximo: 20, janela: 10 * MINUTO }),
        criarLimite({ maximo: 300, janela: 60 * MINUTO, chave: () => 'todos' }));
}

module.exports = { criarLimite, protegerContraAbuso, ipDoCliente };
