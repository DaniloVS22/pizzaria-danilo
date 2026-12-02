# ADR-003 - Dados do cliente dentro da tabela de pedidos

**Contexto:** era preciso decidir onde guardar nome, telefone e endereço.

**Alternativas:**
1. Uma tabela `clientes`, ligada aos pedidos.
2. Os dados dentro da própria tabela `pedidos`.

**Decisão:** alternativa 2, como sugere o guia. Não há cadastro de clientes e os
dados só servem para aquele pedido.

**Consequências:**
- Melhora: não se cria um perfil do cliente, o modelo é mais simples e a
  retenção apaga os campos pedido a pedido.
- Piora: os dados se repetem em pedidos do mesmo cliente, e atender um pedido de
  exclusão exige procurar todos pelo telefone.
