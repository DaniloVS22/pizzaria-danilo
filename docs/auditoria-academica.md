# Auditoria acadêmica (V0 a V8)

Feita pela IA em 08/12/2026 e atualizada no mesmo dia, comparando o guia do professor (25 páginas) com o
repositório no branch `docs/regularizacao-academica`. Só vale o que está no repositório e no GitHub:
a IA não sabe o que foi entregue no Classroom nem o que você fez fora daqui.

**Situações:** CONCLUÍDO · PARCIAL · PENDENTE (dá para fazer agora) ·
DEPENDENTE DO ALUNO (exige você, um colega ou o professor).

**Não auditado:** o guia cita (p. 3) cinco outros documentos que não estão em
`referencias/`: Guia do estudante, Guia de versionamento, Documento orientador,
Prompts versionados e relatório reflexivo, e Roteiro de funcionalidades
avançadas. Peça-os ao professor.

## Pendências por prioridade

**1. Agora (bloqueiam a avaliação)**

- [ ] Adicionar o professor como colaborador (p. 8 e 25): *Settings* →
  *Collaborators*. O repositório é privado.
- [x] Branch `docs/regularizacao-academica` publicado, com os diários atualizados.
- [ ] Perguntar ao professor se a tag `final` basta para o que foi preenchido
  depois das tags `v0` a `v6` (p. 24). Não mover tags.

**2. V7** (p. 17): concluída e homologada em 08/12/2026.

**3. Com um colega**

- [ ] Revisão dos PRs #1 a #5 e, depois, merge no `main`, que ainda está na V2.
- [ ] "Quebre e conserte" da V6 (p. 16).
- [ ] Comparação da análise do cardápio de referência (p. 18).

**4. Antes da entrega final**

- [x] V8: três refatorações SOLID, no branch local `feature/v8-solid`.
- [ ] V8: evoluções, ADRs, testes e tags (p. 18 a 20).
- [ ] Relatório reflexivo (p. 24); material em `evidencias-relatorio.md`.
- [ ] Preparar a defesa oral (p. 24).

## Evidências de 08/12/2026

- Site publicado: https://outstanding-bravery-production-847230d5.up.railway.app
- `npm run verificar` contra o site público, executado pelo aluno: **16/16**
  (HTTPS, HSTS, CSP, autenticação, arquivos sensíveis, CORS e IP falso).
- Persistência após redeploy: **confirmada pelo aluno** (pedido, status e preço).
- Teste funcional completo em produção, pelo celular, feito pelo aluno.
- Commit publicado na Railway: `a2fbbec`.
- Tag `v3` criada em `8f03eea`; os 30 testes desse commit passam. As pendências
  da época estão na mensagem da tag.
- Testes por versão, rodados em cópias isoladas: V3 30, V4 45, V5 64, V6 95 e
  V7 109.

## Requisitos gerais

| Requisito | Pág. | Situação | O que falta |
|---|---|---|---|
| Regra de ouro: explicar tudo sem a IA | 2 | DEPENDENTE DO ALUNO | Estudar o código |
| Executar você mesmo antes de aceitar | 2 | PARCIAL | Registrado nos diários; sem registro na V3 |
| Só dados fictícios, sem segredos | 2 | CONCLUÍDO | |
| `CONTEXTO.md` atualizado | 21 | CONCLUÍDO | |
| Commits `feat/fix/docs`, pequenos e coerentes | 21, 25 | PARCIAL | Padrão seguido; V3 a V7 têm um commit de código grande cada |
| Código em um idioma, interface em pt-BR | 21 | CONCLUÍDO | |

## Por versão

| Versão | Requisito | Pág. | Situação | O que falta |
|---|---|---|---|---|
| V0 | Página, `CONTEXTO.md`, tag, diário e perguntas | 5, 6 | CONCLUÍDO | |
| V1 | Cardápio, carrinho, tag, diário e perguntas | 6, 7 | CONCLUÍDO | |
| V1 | Reescrever o cálculo com dicas | 7 | DEPENDENTE DO ALUNO | Sem confirmação |
| V2 | Formulário, regras, WhatsApp, tag, diário | 7–9 | CONCLUÍDO | O diário não detalha os três pedidos de teste do guia |
| V2 | Professor consegue ver | 8, 9 | PENDENTE | Adicionar como colaborador |
| V3 | API, testes, revisão, PR, tag, diário | 9–11 | CONCLUÍDO | Tag criada depois da entrega |
| V3 | PR revisado por colega | 11 | DEPENDENTE DO ALUNO | |
| V4 | SQLite (Plano B), transação, LGPD, ADR, tag, diário | 11–13 | CONCLUÍDO | |
| V5 | Painel, transições, teste com duas abas, tag, diário | 13, 14 | CONCLUÍDO | |
| V6 | CRUD, senha, histórico, tag | 15, 16 | CONCLUÍDO | |
| V6 | Diário e 3 perguntas | 16 | CONCLUÍDO | O teste relatado não cita desativar um sabor |
| V6 | "Quebre e conserte" com colega | 16 | DEPENDENTE DO ALUNO | |
| V7 | Porta, URL da API, CORS, variáveis, README, link | 16, 17 | CONCLUÍDO | Sem CORS liberado, por ser mesma origem (ADR-008) |
| V7 | Publicar e testar pelo celular | 17 | CONCLUÍDO | |
| V7 | Revisão final por gravidade | 17 | PARCIAL | `revisao-v7.md`; decidir o que corrigir nos itens abertos |
| V7 | Diário e 3 perguntas | 17 | CONCLUÍDO | |
| V7 | Tag `v7` | 24 | CONCLUÍDO | Enviar no Classroom |
| V8 | Lista comparativa com o cardápio real | 18 | DEPENDENTE DO ALUNO | |
| V8 | 3 refatorações SOLID com antes e depois | 19 | CONCLUÍDO | `refatoracoes-solid.md`, branch `feature/v8-solid` (não publicado) |
| V8 | 3 evoluções, issues, ADRs, testes, tags | 19, 20 | PENDENTE | |
| V8 | PR de cada evolução revisado por colega | 20 | DEPENDENTE DO ALUNO | |
| V8 | Diário e 3 perguntas | 20 | DEPENDENTE DO ALUNO | |

## Documentos

| Requisito | Pág. | Situação | O que falta |
|---|---|---|---|
| Diário em todas as versões, com suas palavras | 21, 25 | PARCIAL | V0 a V7 preenchidos; falta o "quebre e conserte" e a V8 |
| `docs/prompts.md` | 22, 25 | PARCIAL | 001 a 015 preenchidos; classificar 016 a 019 |
| Falhas registradas nos prompts | 22, 25 | CONCLUÍDO | Prompt 006 |
| Pelo menos 3 ADRs | 22, 25 | CONCLUÍDO | São 8. O ADR-006 não tem o título "Consequências" |
| Documentação de arquitetura | 24 | PARCIAL | Há `CONTEXTO.md`, README e ADRs; falta o desenho (você o fará à mão na defesa) |
| Segurança e LGPD | 11, 25 | CONCLUÍDO | |
| README com execução e testes | 17, 25 | CONCLUÍDO | |
| Nenhum segredo no repositório e no histórico | 25 | CONCLUÍDO | Conferido em 08/12/2026 |
| Declarar o uso da IA | 25 | CONCLUÍDO | README e commits |

## Entrega, avaliação e defesa

| Requisito | Pág. | Situação | O que falta |
|---|---|---|---|
| Classroom: link e nome da tag a cada versão | 24 | DEPENDENTE DO ALUNO | Conferir o que já foi enviado |
| Relatório reflexivo, 2 a 4 páginas | 24, 25 | PENDENTE | `docs/relatorio-reflexivo.md` (texto seu) |
| Tags `v8-<assunto>` e `final` | 24 | PENDENTE | |
| Defesa oral (5 atividades) | 24 | DEPENDENTE DO ALUNO | |

Pesos sugeridos (p. 25): funcionamento 20%, qualidade do código 20%, **diário,
prompts e documentos 25%**, **defesa oral 25%**, uso responsável da IA 10%.
Metade da nota está no que só você pode fazer.

Evidências para o relatório e a defesa: `evidencias-relatorio.md`.
