# Plano da V8 (proposta, nada implementado)

Em 08/12/2026 o aluno aprovou tecnicamente as três refatorações e as três
evoluções (pagamento, cancelamento e horário). Antes de implementar:

- **Roteiro de funcionalidades avançadas** (p. 19): das três evoluções, só o
  cancelamento está nele.
- **Análise do cardápio de referência** (p. 18): entrega obrigatória, comparada
  com um colega; pode mudar a escolha das evoluções. As refatorações não dependem
  dela.

Base: guia do professor, páginas 18 a 20.

## Obrigatório e opcional

| Obrigatório | Pág. |
|---|---|
| Estudar o cardápio de referência (Pizzaria Tropykaly no CardapioWeb), listar e comparar com um colega | 18 |
| Pedir à IA a revisão de arquivos, sem aplicar; refatorar **3 pontos** com antes e depois | 19 |
| Dizer o princípio de cada um e o que ficou sem corrigir | 19 |
| **Pelo menos 3 evoluções** (ou o número do professor) | 19 |
| Por evolução: issue, branch, PR revisado, migration nova, ADR, testes à mão, diário, prompts, tag | 19, 20 |
| Evoluções funcionando em produção | 20 |

Opcional: mais de três evoluções, ou outra proposta com o professor.

## Antes de começar

1. V7 publicada e validada (as evoluções precisam rodar em produção).
2. Pedir ao professor o **Roteiro de funcionalidades avançadas** (p. 19), que
   traz regras sugeridas para cancelamento e relatório.
3. Fazer você mesmo a lista do passo 1. A IA só entra depois, para apontar o que
   faltou (p. 18). A escolha das evoluções pode mudar com essa lista.

| O que o cliente vê e faz no site real | O que a pizzaria configura | Já temos? |
|---|---|---|
| | | |

## Três refatorações SOLID

### 1. Cálculo separado da validação e do banco (SRP)

- **Onde:** `services/calcularTotal.js` (`calcularResumo`) e
  `services/validarPedido.js` (`validarPedido`, `validarItens`,
  `conferirCardapio`); rota `POST /` em `routes/pedidos.js`.
- **Problema:** `calcularResumo` valida de novo, consulta o banco e calcula. Os
  itens são validados duas vezes e cada sabor é buscado três vezes.
- **Depois:** a validação devolve os itens já com sabor e preço;
  `calcularResumo(itens, tipo, taxaEntrega)` vira função pura. `limparTexto` sai
  para `services/texto.js` (hoje `validarSabor.js` o importa de
  `validarPedido.js`).
- **Prova:** teste do cálculo sem banco. Os testes de erro que hoje passam por
  `calcularTotal` mudam para os da validação.

### 2. Transições em tabela (OCP)

- **Onde:** `services/proximoStatus.js`, função `proximoStatus`.
- **Problema:** cada estado novo exige mais um `if`.
- **Depois:** uma tabela `{ estado: próximo }` (com a variação entrega ou
  retirada); a função só consulta. O cancelamento passa a ser dado novo, não
  reescrita.
- **Prova:** os testes atuais de todos os caminhos continuam passando sem mudar.

### 3. Serviço da cozinha recebe o repositório (DIP)

- **Onde:** `services/cozinha.js` (`listarPedidos`, `avancarPedido`), que importa
  `data/pedidos.js` direto.
- **Depois:** `criarServicoCozinha({ listar, buscar, mudarStatus })`; a rota
  entrega as funções do SQLite e o teste entrega um repositório falso.
- **Prova:** testar o conflito de duas pessoas sem banco.

**Violações que sugiro manter, e registrar:** `frontend/script.js` (555 linhas
com dados, carrinho, tela e rede); `services/administracao.js` acessando o banco
direto para abrir transação. Dividir agora custa mais do que ajuda na defesa.

A decisão dos três pontos é sua.

## Evoluções recomendadas

| Ordem | Evolução | Dificuldade no guia | Por que |
|---|---|---|---|
| 1 | **Forma de pagamento** | Baixa | Pequena, útil e fácil de explicar; exercita a migration |
| 2 | **Cancelamento e histórico** | Alta | Resolve um problema real (pedido falso não sai do painel) e mostra o OCP funcionando |
| 3 | **Horário de funcionamento** | Média | Regra pura, ótima para testes calculados à mão |

Reserva, se sobrar tempo: **relatório do dia**, que aproveita o histórico.
Deixaria de fora: meia pizza (mexe no núcleo do preço), fotos (envio e
armazenamento de arquivos) e confirmação automática (provedor externo, chave e
mensagens reais).

### Forma de pagamento

- **Banco** (`003_pagamento.sql`): `pedidos.pagamento` (`dinheiro`, `pix`,
  `cartao`) e `pedidos.troco_para` em centavos, ambos aceitando vazio por causa
  dos pedidos antigos.
- **Backend:** validar a forma; troco só em dinheiro e nunca menor que o total
  calculado pelo servidor (400).
- **Frontend:** opções no formulário, campo de troco e linha na mensagem do
  WhatsApp. A cozinha não muda.
- **ADR:** pagamento apenas informativo; nenhum dado de cartão.

### Cancelamento e histórico

- **Banco** (`004_cancelamento.sql`): tabela `historico_status` (pedido, de,
  para, motivo, data). A coluna `status` não precisa mudar.
- **Backend:** `POST /api/pedidos/:id/cancelamento`, com senha; mudança de status
  e histórico na mesma transação; 409 se já não puder cancelar.
- **Frontend:** botão "Cancelar" com motivo e confirmação na cozinha; histórico
  na administração.
- **ADR (você decide):** até qual status pode cancelar. Registrar que, com senha
  única, não se sabe **quem** cancelou. Motivo escolhido de uma lista, para
  ninguém escrever dado pessoal.

### Horário de funcionamento

- **Banco** (`005_horarios.sql`): tabela `horarios` (dia da semana, abre,
  fecha, em minutos). Começa aberta o dia todo, para não bloquear a
  demonstração.
- **Backend:** função `estaAberto(agora, horarios)` no fuso `America/Fortaleza`;
  `POST /api/pedidos` fora do horário devolve 409; `GET /api/configuracao`
  informa se está aberto.
- **Frontend:** aviso de fechado e botão desativado; edição na administração.
- **ADR:** o fuso, o que acontece com o carrinho ao fechar e se o horário pode
  passar da meia-noite.

## Estratégia de testes

1. Antes de refatorar: `npm test` verde (hoje, 109). Refatoração não muda
   comportamento.
2. Para cada regra, um caso calculado à mão antes do código (ex.: total
   R$ 55,00, troco para R$ 100,00 devolve R$ 45,00).
3. Testes de unidade (regra), de API (códigos 400, 401, 409) e de migration em
   um banco **com pedidos antigos**.
4. Navegador: pedido, cozinha e administração, com o WhatsApp bloqueado.
5. Depois do deploy: `npm run verificar`, um pedido fictício e conferir que os
   pedidos antigos continuam.
6. Você repete o teste principal de cada evolução e registra no diário.

## Branches e entrega

**Antes da V8**, limpar a pilha de PRs: pedir a revisão, juntar o #1 no `main` e
seguir em ordem (#2 a #5), trocando a base de cada um para `main`. Use *merge
commit*, não *squash*, para as tags continuarem no histórico. Depois, apontar a
Railway para o `main`.

```text
main
 ├─ refactor/solid            3 commits, um por princípio
 ├─ feature/forma-pagamento   migration 003 → tag v8-pagamento
 ├─ feature/cancelamento      migration 004 → tag v8-cancelamento
 └─ feature/horario           migration 005 → tag v8-horario
```

Um branch por vez, sempre saindo do `main` atualizado, para os números das
migrations não colidirem. Fluxo: issue com critérios de aceite → branch → testes
→ PR → revisão do colega → merge → deploy → tag.

## Riscos

- Cada merge no `main` publica de novo: não juntar nada na hora da defesa.
- A migration roda no banco publicado (há cópia automática antes).
- Sem revisor, os PRs param: combine com um colega desde já.
