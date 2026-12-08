# Contexto do projeto

Projeto: sistema de pedidos da Pizzaria do Seu João.

Fluxo: registrar cliente e pedido (retirada ou entrega), escolher sabor e
tamanho, avisar se o sabor acabou, calcular o total (+ taxa de entrega),
avisar a cozinha e confirmar por WhatsApp.

Versão atual: V8 em andamento (três refatorações SOLID feitas; evoluções não
iniciadas). A V7 está publicada na Railway e homologada (o que já funciona: cardápio vindo da API, carrinho,
entrega ou retirada, pedido validado e recalculado no servidor, envio pelo link
wa.me, sabores, preços e pedidos gravados em banco, painel da cozinha com
atualização automática, administração protegida por senha e preparação para
produção)

Stack atual: HTML/CSS/JS em frontend/ e Node.js 24 + Express em backend/, com
SQLite pelo módulo nativo node:sqlite (Plano B; veja docs/decisoes/002).
Testes com node:test, em bancos temporários.

Como rodar: cd backend; npm install; npm start (http://localhost:3000;
cozinha em /cozinha.html; administração em /admin.html).
Antes: copie backend/.env.example para backend/.env e defina ADMIN_SENHA
(mínimo de 12 caracteres).
Testes: npm test. Outros: npm run ver-pedidos, npm run limpar-dados,
npm run titular -- ver|apagar "(DDD) número", npm run backup,
npm run restaurar -- <arquivo> --confirmar.

Produção (docs/decisoes/008 e README): NODE_ENV=production, URL_PUBLICA,
CAMINHO_BANCO no volume e ADMIN_SENHA no painel da hospedagem.

Banco: backend/dados/pizzaria.db (fora do Git; caminho em CAMINHO_BANCO).
Tabelas: sabores, precos, pedidos, itens_pedido e configuracoes. Mudanças no
esquema entram como nova migration em backend/src/db/migrations.

Estrutura: backend/src/routes (HTTP), services (regras), data (consultas) e
db (conexão, migrations e seeds).

API: GET /api/sabores, GET /api/configuracao e POST /api/pedidos
(201 criado, 400 dados inválidos, 404 sabor inexistente, 409 esgotado).
Cozinha (com login): GET /api/pedidos?status=novo,em_preparo,pronto (200, 400) e
PATCH /api/pedidos/:id/status com {"status": "..."} (200, 400, 404, 409).
Admin: POST /api/admin/login e /logout; com login: GET, POST /api/admin/sabores,
PUT /api/admin/sabores/:id, PATCH .../disponibilidade e .../ativo, PUT
/api/admin/taxa-entrega (200, 201, 400, 401, 403, 404, 409; login: 429, 503).

Status: novo -> em_preparo -> pronto -> entregue (entrega) ou retirado
(retirada). Sem pular nem voltar; a regra fica em services/proximoStatus.js.
A tela da cozinha faz polling a cada 5 s (docs/decisoes/004).

Regras: sabor esgotado ou desativado não aparece no cardápio nem entra no
pedido; sabor nunca é apagado, só desativado; todo sabor tem preços P, M e G;
nome não se repete; nome, preço e taxa ficam congelados no pedido; total recalculado no
servidor; preço congelado no item; valores em centavos; telefone só com
dígitos e prefixo 55.

Convenções: código em português, interface em pt-BR, JavaScript puro,
commits no padrão feat/fix/docs.

Segurança e privacidade: senha única e sessão por cookie (docs/decisoes/006);
fora de produção o servidor só atende este computador (docs/decisoes/005); a
cozinha não recebe dados pessoais; coletar só o necessário; sem segredos no
código; consultas parametrizadas; dados fictícios em desenvolvimento.
Retenção: dados pessoais anonimizados após 90 dias (decisão do projeto, não
prazo legal), ao iniciar o servidor, diariamente e por comando manual.
Detalhes em docs/seguranca-lgpd.md.
