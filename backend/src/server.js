const path = require('node:path');
const express = require('express');
const rotasSabores = require('./routes/sabores');
const rotasConfiguracao = require('./routes/configuracao');
const rotasPedidos = require('./routes/pedidos');
const rotasAdmin = require('./routes/admin');
const { senhaConfigurada } = require('./services/autenticacao');
const ErroPedido = require('./services/erroPedido');
const { agendarRetencao } = require('./services/retencao');
const { carregarAmbiente, lerAmbiente } = require('./ambiente');
const { enderecoPermitido, exigirHttps, cabecalhos } = require('./seguranca');
const { protegerContraAbuso } = require('./limites');
const { agendarBackup } = require('./services/backup');
const { obterBanco, fecharBanco } = require('./db/conexao');

// O .env só é lido quando o servidor é iniciado de verdade (não nos testes).
if (require.main === module) {
    carregarAmbiente();
}
let ambiente;
try {
    ambiente = lerAmbiente();
} catch (erro) {
    console.error(erro.message);
    process.exit(1);
}

const app = express();
app.disable('x-powered-by');  // não anuncia a tecnologia do servidor
if (ambiente.producao) {
    app.set('trust proxy', 1);  // confia em UM proxy: o da hospedagem, que faz o HTTPS
}

// Verificação de saúde da hospedagem. Fica antes das proteções porque chega por
// outro endereço e sem HTTPS, e não revela nada.
app.get('/saude', (req, res) => {
    obterBanco().prepare('SELECT 1').get();
    res.json({ ok: true });
});

app.use(cabecalhos(ambiente));
app.use(enderecoPermitido(ambiente));
app.use(exigirHttps(ambiente));
if (ambiente.producao) {
    protegerContraAbuso(app);
}
app.use(express.json({ limit: '20kb' }));

app.use('/api/sabores', rotasSabores);
app.use('/api/configuracao', rotasConfiguracao);
app.use('/api/pedidos', rotasPedidos);
app.use('/api/admin', rotasAdmin);

// Qualquer outro endereço em /api responde 404 em JSON.
app.use('/api', (req, res) => {
    res.status(404).json({ erros: [{ campo: null, mensagem: 'Rota não encontrada.' }] });
});

// O mesmo servidor entrega as páginas do frontend (mesma origem, sem CORS).
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

// Tratador de erros: transforma qualquer falha em uma resposta JSON.
app.use((erro, req, res, next) => {
    if (erro instanceof ErroPedido) {
        return res.status(erro.status).json({ erros: erro.erros });
    }
    // Erros do express.json(): JSON malformado (400) ou grande demais (413).
    if (erro.status >= 400 && erro.status < 500) {
        return res.status(erro.status).json({ erros: [{ campo: null, mensagem: 'Requisição inválida.' }] });
    }
    console.error(erro.stack || erro.message);  // só no servidor, sem o corpo da requisição
    res.status(500).json({ erros: [{ campo: null, mensagem: 'Erro interno no servidor.' }] });
});

// Só abre a porta quando executado direto (nos testes o app é importado).
if (require.main === module) {
    obterBanco();       // cria tabelas e dados iniciais antes de aceitar pedidos
    agendarRetencao();  // verifica a retenção agora e depois uma vez por dia
    if (ambiente.producao) {
        agendarBackup();
    }

    const servidor = app.listen(ambiente.porta, ambiente.host, (erro) => {
        if (erro) {
            console.error('Não foi possível iniciar o servidor: ' + erro.message);
            process.exit(1);
        }
        const porta = servidor.address().port;
        if (ambiente.producao) {
            console.log('Produção: porta ' + porta + ', endereço ' + ambiente.urlPublica.origin);
            return;
        }
        console.log('Pizzaria do Seu João em http://localhost:' + porta);
        console.log('Painel da cozinha em http://localhost:' + porta + '/cozinha.html');
        console.log('Administração em http://localhost:' + porta + '/admin.html');
        if (!senhaConfigurada()) {
            console.log('ATENÇÃO: cozinha e administração bloqueadas. Defina ADMIN_SENHA em backend/.env.');
        }
    });

    // A hospedagem avisa antes de desligar (novo deploy): termina e fecha o banco.
    process.on('SIGTERM', () => {
        servidor.close(() => {
            fecharBanco();
            console.log('Desligando: banco fechado.');
            process.exit(0);
        });
        setTimeout(() => process.exit(0), 5000).unref();
    });
}

module.exports = app;
