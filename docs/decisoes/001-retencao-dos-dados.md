# ADR-001 - Retenção dos dados dos clientes

**Contexto:** a partir da V4 os pedidos ficam gravados, com nome, telefone e
endereço. Era preciso decidir por quanto tempo guardar e o que fazer depois.

**Alternativas:**
1. Prazo de 30 dias.
2. Prazo de 90 dias.
3. No fim do prazo, excluir o pedido inteiro.
4. No fim do prazo, anonimizar e manter itens e valores.

**Decisão:** 90 dias e anonimização (alternativas 2 e 4). O prazo foi definido
para este projeto acadêmico, como margem para resolver reclamações; não é uma
obrigação legal. A rotina roda ao iniciar o servidor, uma vez por dia enquanto
ele estiver ligado e pelo comando `npm run limpar-dados`. A finalidade é só
preparar, entregar e confirmar o pedido.

**Consequências:**
- Melhora: os dados pessoais não ficam para sempre e o histórico de vendas se
  mantém.
- Piora: depois do prazo não dá para saber de quem foi o pedido. O sistema não
  controla as cópias no WhatsApp, e com o servidor desligado a limpeza espera o
  próximo início.
