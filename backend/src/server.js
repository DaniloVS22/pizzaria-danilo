const path = require('node:path');
const express = require('express');
const rotasSabores = require('./routes/sabores');
const rotasConfiguracao = require('./routes/configuracao');
const rotasPedidos = require('./routes/pedidos');
const rotasAdmin = require('./routes/admin');
const { senhaConfigurada } = require('./services/autenticacao');
const ErroPedido = require('./services/erroPedido');
const { agendarRetencao } = require('./services/retencao');
const carregarAmbiente = require('./ambiente');
const somenteLocal = require('./somenteLocal');
const { obterBanco } = require('./db/conexao');

const app = express();
app.disable('x-powered-by');  // não anuncia a tecnologia do servidor

app.use(somenteLocal);        // até a publicação (V7), só atende endereços deste computador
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
    carregarAmbiente();
    obterBanco();       // cria tabelas e dados iniciais antes de aceitar pedidos
    agendarRetencao();  // verifica a retenção agora e depois uma vez por dia

    const porta = process.env.PORT || 3000;
    const servidor = app.listen(porta, '127.0.0.1', (erro) => {
        if (erro) {
            console.error('Não foi possível iniciar o servidor: ' + erro.message);
            process.exit(1);
        }
        console.log('Pizzaria do Seu João em http://localhost:' + servidor.address().port);
        console.log('Painel da cozinha em http://localhost:' + servidor.address().port + '/cozinha.html');
        console.log('Administração em http://localhost:' + servidor.address().port + '/admin.html');
        if (!senhaConfigurada()) {
            console.log('ATENÇÃO: cozinha e administração bloqueadas. Defina ADMIN_SENHA em backend/.env.');
        }
    });
}

module.exports = app;
