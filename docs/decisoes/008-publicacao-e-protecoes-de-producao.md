# ADR-008 - Publicação e proteções de produção

**Contexto:** a V7 prepara a publicação. O banco é um arquivo SQLite (ADR-002),
então a hospedagem precisa de disco que sobreviva a deploys, sem custo.

**Alternativas de hospedagem** (documentação consultada em 08/12/2026):
1. Railway Free: US$ 5 de uso por mês, sem cartão, 1 volume de 0,5 GB. A conta
   nova começa em um teste de 30 dias, que não vira Free sozinho.
2. Render Free: disco apagado a cada reinício; o SQLite não persistiria.
3. Trocar para um MySQL externo, como sugere o guia.

**Decisão:** alternativa 1, ainda **a confirmar no painel** antes de publicar.
Não migramos para MySQL.

**Arquitetura:** um único serviço entrega páginas e API na mesma origem.

**Proteções:**
- Produção só inicia com configuração completa (`ambiente.js`).
- HTTPS obrigatório, HSTS, CSP restrita e endereço (`Host`) conferido.
- Sem cabeçalhos de CORS: nenhum outro site lê a API. O guia pede "aceitar só o
  endereço do front"; como o front é o próprio servidor, não liberar ninguém é
  mais restrito.
- Confiança em um proxy (`trust proxy 1`); IP do visitante em `X-Real-IP`.
- Limite de requisições em memória, sem dependência nova.
- `/saude` para a hospedagem, sem revelar nada.
- Backup diário no volume, por 7 dias.
- A configuração do deploy fica no painel: o `railway.json` está sendo
  descontinuado.

**Consequências:**
- Melhora: o mesmo código roda no computador e na hospedagem; só mudam as
  variáveis.
- Piora: há cold start; sessões e contadores zeram a cada reinício; um só
  servidor (o SQLite não permite várias réplicas); os backups ficam no mesmo
  volume do banco; se o crédito do mês acabar, o site para.
