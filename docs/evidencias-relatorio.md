# Evidências para o relatório reflexivo

Material de consulta organizado pela IA. **Não é o relatório:** o texto de
`relatorio-reflexivo.md` (2 a 4 páginas, p. 24 do guia) é do aluno.

## Erros e correções

| Versão | O que aconteceu | Como apareceu | Correção | Onde olhar |
|---|---|---|---|---|
| V1 | No sabor esgotado, o tamanho M continuava verde, como se estivesse selecionado | Registrado no relatório da IA ao implementar o JavaScript | Regra de CSS que tira o destaque | `style.css`: `.cartao-sabor.esgotado` |
| V3 | Texto com quebra de linha forjava um total; clicar de novo duplicava o pedido | Revisão feita pela IA, a seu pedido | `limparTexto` no servidor; o mesmo pedido só reabre o WhatsApp | commit `8f03eea`; teste "quebras de linha..." em `api.test.js` |
| V4 | Um teste no navegador falhou por erro no próprio script de teste, não no sistema | Primeira rodada dos testes da IA | Script corrigido; os 15 testes repetidos | Diário da V4 (o script não está no repositório) |
| V5 | O botão perdia o foco do teclado quando a lista se redesenhava | Testes da IA no navegador | Guardar o elemento focado e devolver o foco | `frontend/cozinha.js`: `document.activeElement` |
| V6 | Sem pedidos, a cozinha ficava presa em "Aguardando a lista" depois do login | Regressão da IA no navegador | Correção no desenho da lista, com teste novo | `frontend/cozinha.js`; commit `9f51f65` |
| V7 | Cinco senhas erradas bloqueavam o login de **todos** os visitantes | Revisão da IA antes de publicar | Bloqueio por IP | `git diff d902fb7 fa165a5 -- backend/src/services/autenticacao.js`; teste "bloqueio de login vale para o IP..." |

## Atenção

- O guia pede **três erros que você encontrou** (relatório) e **um erro da IA que
  você encontrou** (defesa), p. 24. Pelos registros, os erros acima foram achados
  por revisões e testes da própria IA. Não os apresente como descobertas suas;
  reproduza e entenda os que escolher, e diga como cada um foi achado.
- Só o da V7 tem o "antes" e o "depois" no Git. Os outros foram corrigidos antes
  do commit.

## Perguntas para lembrar

1. Onde a IA mais ajudou? E quando atrapalhou ou fez você perder tempo?
2. Que erro você só entendeu depois de ver o código?
3. Como seus pedidos mudaram da V1 à V7?
4. A decisão entre Docker/MySQL e SQLite: o que você perdeu e ganhou?
5. O que você ainda não consegue explicar sem ajuda?
