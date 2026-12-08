# ADR-005 - Status no servidor, concorrência e acesso somente local

**Contexto:** duas pessoas podem usar o painel ao mesmo tempo, e ainda não há
autenticação (prevista para a V6).

**Alternativas para a concorrência:**
1. Rota que só diz "avance": dois cliques avançariam duas etapas.
2. A tela envia o status desejado, o servidor confere a transição e grava com
   `UPDATE ... WHERE id = ? AND status = ?`.
3. Coluna de versão ou bloqueio do pedido enquanto alguém o edita.

**Decisão:** alternativa 2. A regra fica em `proximoStatus` no servidor. Quem
chega depois recebe 409 e a tela recarrega a lista. A atualização condicional
vale mesmo com dois processos usando o mesmo banco. Não foi preciso migration.

**Acesso:** o servidor escuta só em `127.0.0.1` e confere o cabeçalho `Host`,
aceitando apenas `localhost`, `127.0.0.1` e `[::1]`.

**Consequências:**
- Melhora: o botão não é a única proteção; chamadas diretas à API seguem a mesma
  regra.
- Piora: não dá para usar o painel em outro aparelho, como um tablet na cozinha,
  antes de haver autenticação e uma revisão dessa trava. Não há como desfazer um
  avanço feito por engano.

**Atualização (V6):** a autenticação foi adicionada (ADR-006). O acesso continua
restrito a este computador até a publicação.

**Atualização (V7):** a trava continua fora de produção. Em produção vale o
endereço público, com HTTPS (ADR-008).
