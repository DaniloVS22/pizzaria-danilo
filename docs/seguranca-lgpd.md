# Segurança e LGPD

> Projeto acadêmico, com dados fictícios. Este documento **não substitui
> orientação jurídica**.

## Termos usados

- **Titular:** a pessoa dona dos dados (o cliente).
- **Finalidade:** o motivo de guardar o dado.
- **Retenção:** por quanto tempo o dado fica guardado.
- **Anonimizar:** apagar o que identifica a pessoa.

## Dados pessoais tratados

| Dado | Finalidade | Quando é coletado |
|---|---|---|
| Nome | Identificar o pedido | Sempre |
| Telefone (com 55) | Confirmar o pedido e atender o cliente | Sempre |
| Endereço | Entregar a pizza | Só na entrega (na retirada é descartado) |

Não coletamos CPF, e-mail nem dados de pagamento. Os dados servem **apenas para
preparar, entregar e confirmar o pedido**. Não são usados para promoções.

## Retenção

- Prazo adotado neste projeto: **90 dias** após o pedido. É uma decisão do
  projeto (ADR-001), **não um prazo exigido por lei**.
- Ao vencer, nome, telefone e endereço são apagados. Itens, preços, totais, tipo
  e data continuam, para o histórico de vendas.
- Quando é aplicado:
  1. ao iniciar o servidor;
  2. uma vez por dia enquanto ele estiver ligado;
  3. manualmente, com `npm run limpar-dados`.

## Backups

- As cópias ficam em `backups/`, ao lado do banco, fora do Git, e **contêm os
  dados pessoais** dos pedidos.
- Em produção há um backup por dia, apagado após **7 dias**. Um dado
  anonimizado ou apagado pode continuar até 7 dias nesses backups.
- Cópias feitas antes de migration ou restauração, e as manuais, não expiram:
  apague-as à mão.
- A retenção de 90 dias e o comando `titular` **não alteram os backups**. A
  restauração aplica a retenção de novo, mas **traz de volta o que um titular
  pediu para apagar**: repita o `titular -- apagar` depois de restaurar.

## Acesso e pedidos do titular

- Somente o responsável pela pizzaria acessa o banco.
- O cliente pede acesso ou exclusão pelo WhatsApp da loja. O atendimento é
  manual. Atenda apenas pedidos vindos do próprio telefone cadastrado.
  - Ver os dados: `npm run titular -- ver "(85) 90000-0001"`
  - Apagar os dados: `npm run titular -- apagar "(85) 90000-0001"`

## Medidas de proteção

- Coleta mínima e aviso de privacidade abaixo do formulário.
- O banco (`backend/dados/`) e o arquivo `.env` ficam fora do Git.
- Consultas parametrizadas, contra SQL Injection.
- No computador, o servidor aceita conexões só da própria máquina (`127.0.0.1`).
  Em produção, só pelo endereço público e por HTTPS (ADR-008).
- Cabeçalhos de segurança (CSP, entre outros) e nenhum CORS liberado.
- Em produção, limite de requisições por IP. O IP fica só na memória, para essa
  contagem, e não é gravado no banco nem no log pela aplicação.
- Nenhuma rota lista dados de clientes. `GET /api/pedidos`, do painel da
  cozinha, devolve só número, horário, tipo, status e itens: a consulta nem lê
  nome, telefone, endereço ou preços (mínimo necessário).
- Respostas de erro não revelam detalhes do banco.
- Cozinha e administração exigem senha (sessão de 8 horas, bloqueio após 5
  erros do mesmo IP). A senha fica no `.env` ou no painel da hospedagem; o cookie é `HttpOnly` e `SameSite=Strict`.
- O log do servidor não registra senha, cookie nem dados dos clientes.
- `PRAGMA secure_delete`: o dado apagado é sobrescrito no arquivo do banco.
- `npm run ver-pedidos` mostra os pedidos sem dados pessoais.

## Limitações conhecidas

- A **senha é compartilhada** entre administração e cozinha: não há registro de
  quem mudou status, preços ou taxa. Veja os demais limites no ADR-006.
- A publicação é uma **demonstração**: use somente dados fictícios. A hospedagem
  fica fora do Brasil, registra os próprios logs de acesso e não foi avaliada
  para dados reais.
- O arquivo do banco **não é criptografado**: a proteção depende da conta do
  Windows e do acesso físico ao computador.
- A retenção **não alcança as mensagens do WhatsApp** (nome, telefone e endereço
  vão no texto), nem cópias manuais do banco. Elas precisam ser apagadas à mão.
- Com o servidor desligado nada é anonimizado até o próximo início. Ligado, a
  anonimização pode ocorrer até um dia depois do prazo.
- Os backups ficam junto do banco. Não há registro de quem acessou o banco.
- Antes de usar com clientes reais, revise este documento com orientação
  adequada.
