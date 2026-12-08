// Testes de segurança do site publicado. Não usa senha e não cria pedidos.
// Uso: npm run verificar -- https://seu-endereco.up.railway.app
const site = URL.parse(process.argv[2] || '');
if (site?.protocol !== 'https:') {
    console.error('Uso: npm run verificar -- https://endereco-do-site');
    process.exit(1);
}

let falhas = 0;

function conferir(nome, certo, detalhe) {
    if (!certo) falhas++;
    console.log((certo ? 'OK    ' : 'FALHA ') + nome + (certo ? '' : ' (recebido: ' + detalhe + ')'));
}

function chamar(caminho, opcoes = {}) {
    return fetch(new URL(caminho, site), { redirect: 'manual', signal: AbortSignal.timeout(30000), ...opcoes });
}

// O primeiro acesso pode encontrar o serviço dormindo (cold start).
async function acordar() {
    for (let tentativa = 1; tentativa <= 5; tentativa++) {
        const resposta = await chamar('/saude').catch(() => null);
        if (resposta?.ok) return;
        await new Promise((pronto) => setTimeout(pronto, 3000));
    }
    throw new Error('O site não respondeu em /saude.');
}

async function verificar() {
    await acordar();

    const pagina = await chamar('/');
    const cabecalho = (nome) => pagina.headers.get(nome) || '';
    conferir('página inicial abre por HTTPS', pagina.status === 200, pagina.status);
    conferir('HSTS ligado', cabecalho('strict-transport-security').includes('max-age'), 'ausente');
    conferir('CSP restrita', cabecalho('content-security-policy').includes("default-src 'self'"), 'ausente');
    conferir('não pode ser colocado em quadro', cabecalho('x-frame-options') === 'DENY', 'ausente');
    conferir('nosniff', cabecalho('x-content-type-options') === 'nosniff', 'ausente');

    const semHttps = await fetch('http://' + site.host + '/', { redirect: 'manual', signal: AbortSignal.timeout(30000) })
        .catch((erro) => ({ status: erro.message }));
    conferir('HTTP redireciona para HTTPS', [301, 308].includes(semHttps.status), semHttps.status);

    for (const caminho of ['/api/pedidos', '/api/admin/sabores']) {
        const { status } = await chamar(caminho);
        conferir(caminho + ' exige senha', status === 401, status);
    }

    const alterar = await chamar('/api/pedidos/1/status', { method: 'PATCH' });
    conferir('mudar status exige senha', alterar.status === 401, alterar.status);

    for (const caminho of ['/.env', '/backend/.env', '/package.json', '/dados/pizzaria.db', '/..%2fbackend%2f.env']) {
        const { status } = await chamar(caminho);
        conferir(caminho + ' não é entregue', status >= 400, status);
    }

    const outroSite = await chamar('/api/sabores', { headers: { origin: 'https://outro-site.example' } });
    conferir('CORS fechado', !outroSite.headers.has('access-control-allow-origin'), 'liberado');

    // Seis senhas erradas, cada uma fingindo ser outro IP. Se a hospedagem
    // sobrescreve o X-Real-IP, a quinta já é bloqueada (429).
    const respostas = [];
    for (let i = 1; i <= 6; i++) {
        const { status } = await chamar('/api/admin/login', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.' + i },
            body: JSON.stringify({ senha: 'senha-errada-de-teste-' + i }),
        });
        respostas.push(status);
    }
    conferir('IP falso não escapa do bloqueio de login', respostas.at(-1) === 429, respostas.join(', '));

    console.log(falhas === 0 ? '\nTudo certo.' : '\n' + falhas + ' falha(s).');
    console.log('Atenção: o login pelo SEU IP fica bloqueado por 15 minutos depois deste teste.');
    process.exitCode = falhas === 0 ? 0 : 1;
}

verificar().catch((erro) => {
    console.error('Não foi possível verificar: ' + erro.message);
    process.exitCode = 1;
});
