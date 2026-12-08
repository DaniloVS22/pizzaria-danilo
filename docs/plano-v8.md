# Plano da V8

Base: guia do professor, páginas 18 a 20. Situação em 08/12/2026:

| Parte | Situação |
|---|---|
| Três refatorações SOLID | Feitas: [refatoracoes-solid.md](refatoracoes-solid.md) |
| Três evoluções | Aprovadas tecnicamente, **não implementadas** |
| Análise do cardápio de referência | Pendente (aluno e um colega) |
| Roteiro de funcionalidades avançadas | Não disponibilizado |

O guia exige pelo menos três refatorações e três evoluções (ou o número que o
professor definir); cada evolução com issue, branch, PR revisado, migration, ADR,
testes, diário, prompts, tag e funcionando em produção.

## O que falta antes de implementar

1. **Cardápio de referência** (p. 18): Pizzaria Tropykaly no CardapioWeb. A lista
   é sua; a IA só entra depois, para apontar o que faltou.

   | O que o cliente vê e faz | O que a pizzaria configura | Já temos? |
   |---|---|---|
   | | | |

2. **Roteiro de funcionalidades avançadas** (p. 19): das três, só o cancelamento
   está nele. As regras e o modelo de dados abaixo podem mudar.

## Decisões que são suas

| Evolução | Pergunta | Sugestão |
|---|---|---|
| Pagamento | É obrigatório escolher? | Sim, em pedidos novos |
| Cancelamento | Até qual status? | `novo` e `em_preparo` |
| Cancelamento | Quais motivos? | desistiu, sem ingrediente, pedido falso, outro |
| Horário | Pode passar da meia-noite? | Não nesta versão |
| Horário | O carrinho se perde ao fechar? | Não; só o envio é bloqueado |

Os SQL abaixo foram testados em um banco temporário com um pedido antigo, mas
ainda não são migrations do projeto.

## 1. Forma de pagamento (branch `feature/forma-pagamento`)

**Regras.** Dinheiro, Pix ou cartão, apenas informativo. Troco só em dinheiro e
nunca menor que o total calculado pelo servidor. Nenhum dado de cartão.

**Migration** `003_pagamento.sql` (pedidos antigos ficam sem o dado):

```sql
ALTER TABLE pedidos ADD COLUMN pagamento TEXT
    CHECK (pagamento IN ('dinheiro', 'pix', 'cartao'));
ALTER TABLE pedidos ADD COLUMN troco_para INTEGER
    CHECK (troco_para IS NULL OR (pagamento IS 'dinheiro' AND troco_para >= total));
```

O `IS` é necessário: com `=`, um pedido sem forma de pagamento passaria.

**Endpoints.** `POST /api/pedidos` recebe `pagamento` e `trocoPara` (centavos) e
os devolve. Erros: 400.

**Backend.** Forma validada em `validarPedido`; o troco é conferido **depois** de
`calcularResumo`, porque precisa do total; `salvarPedido` grava as colunas.

**Tela.** Opções no formulário, campo de troco só para dinheiro e linha na
mensagem do WhatsApp. Incluir os dois campos em `criarChave` (`script.js`), senão
trocar o pagamento reabriria a mensagem antiga. A cozinha não muda.

**Testes** (1 Calabresa G com entrega = R$ 55,00):

| Caso | Esperado |
|---|---|
| Dinheiro, troco para R$ 100,00 | 201; troco de R$ 45,00 |
| Troco para R$ 50,00 | 400 |
| Pix com troco | 400 |
| Sem forma de pagamento | 400 |
| Banco antigo após a migration | Pedidos preservados |

Os testes atuais que criam pedidos precisarão enviar `pagamento`.

**ADR.** Registrar o pagamento sem processar pagamento online.

## 2. Cancelamento e histórico (branch `feature/cancelamento`)

**Regras.** Cancelar exige login e motivo de uma lista (texto livre convidaria a
escrever dado pessoal). `cancelado` é final. Toda mudança de status é registrada.

**Migration** `004_historico.sql` (a coluna `status` não muda):

```sql
CREATE TABLE historico_status (
    id         INTEGER PRIMARY KEY,
    pedido_id  INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
    de         TEXT NOT NULL,
    para       TEXT NOT NULL,
    motivo     TEXT CHECK (motivo IN ('cliente_desistiu', 'sem_ingrediente', 'pedido_falso', 'outro')),
    criado_em  TEXT NOT NULL,
    CHECK ((para = 'cancelado') = (motivo IS NOT NULL))
) STRICT;
```

**Endpoints.**

| Rota | Faz | Erros |
|---|---|---|
| `POST /api/pedidos/:id/cancelamento` `{ motivo }` | Cancela | 400, 401, 404, 409 |
| `GET /api/admin/historico` | Últimas mudanças, sem dados pessoais | 401 |

**Backend.** Regra própria `podeCancelar(status)`, fora da tabela de transições.
O repositório da cozinha ganha `cancelar`; ele e `mudarStatus` gravam status e
histórico na mesma transação. `cancelado` entra em `STATUS`, não em
`STATUS_ABERTOS`.

**Tela.** Botão "Cancelar" com motivo e confirmação na cozinha; histórico na
administração.

**Testes.** Cancelar um `novo` (sai do painel, uma linha no histórico);
cancelar `entregue` ou duas vezes (409); motivo inválido (400); sem login (401);
avançar um cancelado (409); falha ao gravar o histórico não muda o status.

**ADR.** Até quando cancelar e quem pode. Com senha única, não se sabe **quem**
cancelou.

## 3. Horário de funcionamento (branch `feature/horario`)

**Regras.** O servidor decide, no fuso `America/Fortaleza`. O minuto da abertura
já é aberto; o do fechamento já é fechado. Fora do horário, o pedido é recusado.

**Migration** `005_horarios.sql` (minutos desde a meia-noite; começa aberto o dia
todo, para não bloquear a demonstração):

```sql
CREATE TABLE horarios (
    dia     INTEGER PRIMARY KEY CHECK (dia BETWEEN 0 AND 6),   -- 0 = domingo
    aberto  INTEGER NOT NULL CHECK (aberto IN (0, 1)),
    abre    INTEGER NOT NULL CHECK (abre BETWEEN 0 AND 1439),
    fecha   INTEGER NOT NULL CHECK (fecha BETWEEN 1 AND 1440),
    CHECK (abre < fecha)
) STRICT;
INSERT INTO horarios (dia, aberto, abre, fecha) VALUES
    (0,1,0,1440), (1,1,0,1440), (2,1,0,1440), (3,1,0,1440),
    (4,1,0,1440), (5,1,0,1440), (6,1,0,1440);
```

**Endpoints.**

| Rota | Faz | Erros |
|---|---|---|
| `GET /api/configuracao` | Passa a informar `aberto` e `horarios` | |
| `PUT /api/admin/horarios` | Grava os sete dias | 400, 401 |
| `POST /api/pedidos` | Recusa fora do horário | 409 |

**Backend.** `estaAberto(agora, horarios)` sem banco, recebendo o instante, como
`calcularResumo`.

**Tela.** Aviso de fechado e botão de envio desativado; tabela dos dias na
administração.

**Testes** (terça das 18:00 às 23:00; Fortaleza = UTC−3):

| Instante (UTC) | Hora local na terça | Esperado |
|---|---|---|
| 08/12 20:59 | 17:59 | fechado |
| 08/12 21:00 | 18:00 | aberto |
| 09/12 01:30 | 22:30 | aberto |
| 09/12 02:00 | 23:00 | fechado |

**ADR.** Fuso, carrinho ao fechar e meia-noite.

## Entrega de cada evolução (p. 19 e 20)

issue com critérios de aceite → branch → teste calculado à mão → código → PR
revisado por colega → diário e prompts → tag `v8-<assunto>`.

Ordem: pagamento (003), cancelamento (004), horário (005). Um branch por vez,
para os números das migrations não colidirem. Se a ordem mudar, renumerar antes
de publicar: migration aplicada não se edita.

```text
v7 ── feature/v8-solid ── forma-pagamento ── cancelamento ── horario
```

Enquanto os PRs não forem revisados e juntados, cada branch sai do anterior. O
ideal é juntar tudo no `main` antes (com *merge commit*, para as tags
continuarem no histórico) e partir dele. O branch
`docs/regularizacao-academica` já está contido em `feature/v8-solid`.

Publicar exige sua autorização: a Railway está no `feature/deploy`. As migrations
rodam no banco publicado, com cópia automática antes.

## Testes em toda evolução

`npm test`; migration sobre um banco com pedidos antigos; navegador (cliente,
cozinha e administração) com o WhatsApp bloqueado; depois de publicar,
`npm run verificar` e um pedido fictício.
