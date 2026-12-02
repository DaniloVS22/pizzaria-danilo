# Contexto do projeto

Projeto: sistema de pedidos da Pizzaria do Seu João.

Fluxo: registrar cliente e pedido (retirada ou entrega), escolher sabor e
tamanho, avisar se o sabor acabou, calcular o total (+ taxa de entrega),
avisar a cozinha e confirmar por WhatsApp.

Versão atual: V4 (o que já funciona: cardápio vindo da API, carrinho,
entrega ou retirada, pedido validado e recalculado no servidor, envio pelo link
wa.me, e sabores, preços e pedidos gravados em banco)

Stack atual: HTML/CSS/JS em frontend/ e Node.js 24 + Express em backend/, com
SQLite pelo módulo nativo node:sqlite (Plano B; veja docs/decisoes/002).
Testes com node:test, em bancos temporários.

Como rodar: cd backend; npm install; npm start (http://localhost:3000).
Testes: npm test. Outros: npm run ver-pedidos, npm run limpar-dados,
npm run titular -- ver|apagar "(DDD) número".

Banco: backend/dados/pizzaria.db (fora do Git; caminho em CAMINHO_BANCO).
Tabelas: sabores, precos, pedidos, itens_pedido e configuracoes. Mudanças no
esquema entram como nova migration em backend/src/db/migrations.

Estrutura: backend/src/routes (HTTP), services (regras), data (consultas) e
db (conexão, migrations e seeds).

API: GET /api/sabores, GET /api/configuracao e POST /api/pedidos
(201 criado, 400 dados inválidos, 404 sabor inexistente, 409 esgotado).

Regras: sabor indisponível não entra no pedido; total recalculado no
servidor; preço congelado no item; valores em centavos; telefone só com
dígitos e prefixo 55.

Convenções: código em português, interface em pt-BR, JavaScript puro,
commits no padrão feat/fix/docs.

Segurança e privacidade: coletar só o necessário; sem segredos no
código; consultas parametrizadas; dados fictícios em desenvolvimento.
Retenção: dados pessoais anonimizados após 90 dias (decisão do projeto, não
prazo legal), ao iniciar o servidor, diariamente e por comando manual.
Detalhes em docs/seguranca-lgpd.md.
