# Auditoria acadêmica final

Feita pela IA em 08/12/2026, comparando o guia do professor (25 páginas) com o
repositório. A IA não vê o Classroom nem o que foi feito fora daqui.

**Registro do aluno:** o projeto foi apresentado ao professor e validado
(informado em 08/12/2026). Não há no repositório revisão ou aprovação escrita.

**Não auditado:** os cinco documentos citados na p. 3 que não foram
disponibilizados, entre eles o Roteiro de funcionalidades avançadas.

**Situações:** CONCLUÍDO · PARCIAL · PENDENTE · DEPENDENTE DO ALUNO.

## Pendências

| Pendência | Pág. | Peso na entrega |
|---|---|---|
| Professor como colaborador (o repositório é público, então ele já consegue ver) | 8, 25 | Menor |
| Três evoluções da V8, com issues, ADRs, testes e tags | 19, 20 | Requisito não cumprido |
| Lista comparativa do cardápio, com um colega | 18 | Requisito não cumprido |
| Diário da V8 (campos pessoais) | 20, 25 | Requisito não cumprido |
| "Quebre e conserte" com um colega | 16 | Requisito não cumprido |
| Revisão dos Pull Requests por um colega | 11, 20 | Requisito não cumprido |
| Reescrever o cálculo do total com dicas | 7 | Menor |

**Visibilidade:** o guia pede repositório privado com o professor como
colaborador (p. 8). O aluno optou por torná-lo **público** na entrega.

## Por versão

| Versão | Situação | Tag | Observação |
|---|---|---|---|
| V0 | CONCLUÍDO | `v0` | |
| V1 | CONCLUÍDO | `v1` | |
| V2 | CONCLUÍDO | `v2` | |
| V3 | PARCIAL | `v3` | Tag criada depois; PR sem revisão |
| V4 | CONCLUÍDO | `v4` | SQLite, Plano B autorizado (p. 12) |
| V5 | CONCLUÍDO | `v5` | |
| V6 | PARCIAL | `v6` | Falta o "quebre e conserte" |
| V7 | CONCLUÍDO | `v7` | Publicada e homologada pelo aluno |
| V8 | PARCIAL | — | Só as três refatorações |

As tags `v0` a `v6` guardam os diários como estavam na época. As versões
completas estão em `v7`, na `main` e em `final`.

## Documentos

| Requisito | Pág. | Situação | Observação |
|---|---|---|---|
| Diários V0 a V7 | 21, 25 | CONCLUÍDO | |
| Diário V8 | 20 | DEPENDENTE DO ALUNO | Só evidências técnicas |
| `docs/prompts.md`, com falhas | 22, 25 | CONCLUÍDO | Falhas no 006 e no 020; 016 a 022 redigidos pela IA |
| Pelo menos 3 ADRs | 22, 25 | CONCLUÍDO | São 8 |
| Segurança e LGPD | 11, 25 | CONCLUÍDO | |
| README: execução, testes e link | 17, 25 | CONCLUÍDO | |
| Declaração do uso de IA | 25 | CONCLUÍDO | README, relatório e commits |
| Nenhum segredo no repositório e no histórico | 25 | CONCLUÍDO | Conferido em 08/12/2026 |
| Commits pequenos e coerentes | 25 | PARCIAL | V3 a V7 têm um commit de código grande cada |
| Relatório reflexivo | 24, 25 | CONCLUÍDO | `relatorio-reflexivo.md`, texto do aluno |

## Validação

- 119 testes automatizados e roteiros no navegador, na versão consolidada.
- Segurança do repositório público (08/12/2026): sem senhas, chaves, bancos ou
  arquivos `.env` no histórico; telefones e IPs fictícios; `npm audit` sem
  vulnerabilidades.
- Site publicado (V7): `npm run verificar` 16/16 e testes funcionais do aluno,
  incluindo persistência após redeploy.
