# ADR-007 - Histórico dos pedidos e saída de sabores

**Contexto:** com a administração, nomes, preços e a taxa passam a mudar. Pedidos
antigos precisam continuar como foram feitos.

**Alternativas para o nome:**
1. Proibir renomear sabor que já foi pedido.
2. Copiar o nome para o item do pedido.

**Alternativas para tirar um sabor de linha:**
1. Apagar os que nunca foram pedidos.
2. Sempre desativar.

**Decisão:** alternativa 2 nos dois casos. A migration 002 recria
`itens_pedido` com a coluna obrigatória `nome_sabor` e acrescenta `ativo` em
`sabores`. Preço e taxa já eram gravados no pedido desde a V4. Não há rota para
apagar sabor. Antes de migrar um banco existente, o servidor faz uma cópia com
`VACUUM INTO` em `backend/dados/backups/` e confere a integridade.

**Cardápio do cliente:** esgotados e desativados não aparecem. Isso substitui o
comportamento da V1, que mostrava o esgotado sinalizado. A tela atualiza ao ser
aberta, ao voltar para a aba e quando um pedido é recusado; o servidor recusa o
pedido na hora (409 esgotado, 404 desativado).

**Consequências:**
- Melhora: o histórico não muda e o seed não recria sabores.
- Piora: nomes de sabores desativados continuam ocupados (reative em vez de
  recriar). Uma página parada e visível só percebe a mudança ao enviar o pedido.
  Itens anteriores à migration recebem o nome que o sabor tinha no momento dela.
