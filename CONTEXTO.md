# Contexto do projeto

Projeto: sistema de pedidos da Pizzaria do Seu João.

Fluxo: registrar cliente e pedido (retirada ou entrega), escolher sabor e
tamanho, avisar se o sabor acabou, calcular o total (+ taxa de entrega),
avisar a cozinha e confirmar por WhatsApp.

Versão atual: V2 (o que já funciona: cardápio, carrinho, dados do cliente,
entrega ou retirada, taxa de entrega, validação e pedido pelo link wa.me)

Stack atual: HTML/CSS/JS no navegador, sem servidor e sem banco

Regras: sabor indisponível não entra no pedido; total recalculado no
servidor; preço congelado no item; valores em centavos; telefone só com
dígitos e prefixo 55.

Convenções: código em português, interface em pt-BR, JavaScript puro,
commits no padrão feat/fix/docs.

Segurança e privacidade: coletar só o necessário; sem segredos no
código; consultas parametrizadas; dados fictícios em desenvolvimento.
