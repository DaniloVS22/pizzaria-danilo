// Entrada com senha, usada pela cozinha e pela administração.
// A sessão fica em um cookie que o JavaScript não consegue ler.

// Mostra o formulário de senha e esconde o conteúdo protegido.
function mostrarLogin() {
    const area = document.getElementById('area-login');
    const jaEstava = area.hidden === false && document.getElementById('area-restrita').hidden === true;
    document.getElementById('area-restrita').hidden = true;
    document.getElementById('botao-sair').hidden = true;
    area.hidden = false;
    if (!jaEstava) {
        document.getElementById('senha').focus?.();
    }
}

function mostrarAreaRestrita() {
    document.getElementById('area-login').hidden = true;
    document.getElementById('area-restrita').hidden = false;
    document.getElementById('botao-sair').hidden = false;
    document.getElementById('erro-login').hidden = true;
}

function mostrarErroLogin(texto) {
    const erro = document.getElementById('erro-login');
    erro.textContent = texto;
    erro.hidden = false;
}

async function enviarSessao(endereco, corpo) {
    const resposta = await fetch(URL_API + endereco, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
        signal: AbortSignal.timeout(8000),
    });
    return { ok: resposta.ok, dados: await resposta.json() };
}

// "aoEntrar" carrega os dados da página; "aoSair" os apaga da tela.
function configurarLogin({ aoEntrar, aoSair }) {
    const formulario = document.getElementById('form-login');

    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const campo = document.getElementById('senha');
        const botao = document.getElementById('botao-entrar');
        botao.disabled = true;
        try {
            const resposta = await enviarSessao('/api/admin/login', { senha: campo.value });
            campo.value = '';   // a senha não fica na página
            if (resposta.ok) {
                document.getElementById('erro-login').hidden = true;
                await aoEntrar();
            } else {
                mostrarErroLogin(resposta.dados.erros[0].mensagem);
            }
        } catch {
            mostrarErroLogin('Não foi possível falar com o servidor. Tente novamente.');
        } finally {
            botao.disabled = false;
        }
    });

    document.getElementById('botao-sair').addEventListener('click', async () => {
        try {
            const resposta = await enviarSessao('/api/admin/logout', {});
            if (!resposta.ok) {
                throw new Error('logout recusado');
            }
        } catch {
            alert('Não foi possível sair: o servidor não respondeu. A sessão continua aberta.');
            return;
        }
        mostrarLogin();
        aoSair();
    });
}
