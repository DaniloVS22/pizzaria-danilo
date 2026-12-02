# Contexto do projeto

Projeto: sistema de pedidos da Pizzaria do Seu João.

Fluxo: registrar cliente e pedido (retirada ou entrega), escolher sabor e
tamanho, avisar se o sabor acabou, calcular o total (+ taxa de entrega),
avisar a cozinha e confirmar por WhatsApp.

Versão atual: V3 (o que já funciona: cardápio vindo da API, carrinho,
entrega ou retirada, pedido validado e recalculado no servidor, e envio
pelo link wa.me)

Stack atual: HTML/CSS/JS em frontend/ e Node.js + Express em backend/,
com os dados em memória (sem banco). Testes com node:test.

Como rodar: cd backend; npm install; npm start (http://localhost:3000).
Testes: cd backend; npm test.

Estrutura: backend/src/routes (HTTP), services (regras) e data (memória).

API: GET /api/sabores, GET /api/configuracao e POST /api/pedidos
(201 criado, 400 dados inválidos, 404 sabor inexistente, 409 esgotado).

Regras: sabor indisponível não entra no pedido; total recalculado no
servidor; preço congelado no item; valores em centavos; telefone só com
dígitos e prefixo 55.

Convenções: código em português, interface em pt-BR, JavaScript puro,
commits no padrão feat/fix/docs.

Segurança e privacidade: coletar só o necessário; sem segredos no
código; consultas parametrizadas; dados fictícios em desenvolvimento.
