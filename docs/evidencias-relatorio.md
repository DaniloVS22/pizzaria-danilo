# Evidências para o relatório reflexivo

Registro de apoio organizado pela IA a partir do histórico. O texto do aluno está
em [relatorio-reflexivo.md](relatorio-reflexivo.md).

## Erros e correções

| Versão | O que aconteceu | Como apareceu | Correção | Onde olhar |
|---|---|---|---|---|
| V1 | No sabor esgotado, o tamanho M continuava verde, como se estivesse selecionado | Registrado no relatório da IA ao implementar o JavaScript | Regra de CSS que tira o destaque | `style.css`: `.cartao-sabor.esgotado` |
| V3 | Texto com quebra de linha forjava um total; clicar de novo duplicava o pedido | Revisão feita pela IA, a seu pedido | `limparTexto` no servidor; o mesmo pedido só reabre o WhatsApp | commit `8f03eea`; teste "quebras de linha..." em `api.test.js` |
| V4 | Um teste no navegador falhou por erro no próprio script de teste, não no sistema | Primeira rodada dos testes da IA | Script corrigido; os 15 testes repetidos | Diário da V4 (o script não está no repositório) |
| V5 | O botão perdia o foco do teclado quando a lista se redesenhava | Testes da IA no navegador | Guardar o elemento focado e devolver o foco | `frontend/cozinha.js`: `document.activeElement` |
| V6 | Sem pedidos, a cozinha ficava presa em "Aguardando a lista" depois do login | Regressão da IA no navegador | Correção no desenho da lista, com teste novo | `frontend/cozinha.js`; commit `9f51f65` |
| V7 | Cinco senhas erradas bloqueavam o login de **todos** os visitantes | Revisão da IA antes de publicar | Bloqueio por IP | `git diff d902fb7 fa165a5 -- backend/src/services/autenticacao.js`; teste "bloqueio de login vale para o IP..." |

## Observações

- Os erros acima foram detectados por revisões e testes feitos com a IA.
- Só o da V7 tem o "antes" e o "depois" no Git; os outros foram corrigidos antes
  do commit.
