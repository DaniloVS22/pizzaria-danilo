# ADR-004 - Atualização do painel da cozinha por polling

**Contexto:** a V5 pede que o painel da cozinha mostre pedidos novos sem
recarregar a página.

**Alternativas:**
1. Polling: a tela pergunta ao servidor de tempos em tempos.
2. Server-Sent Events: o servidor avisa a tela quando algo muda.
3. WebSocket: conexão aberta nos dois sentidos.

**Decisão:** alternativa 1, com `setInterval` de 5 segundos. É a técnica citada
no guia, não exige dependência e se recupera sozinha depois de uma queda. A tela
não faz duas buscas ao mesmo tempo, desiste de uma resposta após 4 segundos e
descarta a lista que ficou velha por causa de um clique.

**Consequências:**
- Melhora: código curto e fácil de explicar; cada busca é uma requisição comum.
- Piora: um pedido pode levar cerca de 5 segundos para aparecer. Há requisições
  mesmo sem novidade, e cada aba aberta multiplica a carga. A cada busca vem a
  lista inteira de pedidos em aberto, então o custo cresce com o número de
  pedidos. Abas em segundo plano podem atualizar mais devagar.
