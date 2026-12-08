# Melhorias futuras

Pontos da revisão da V3 que ficaram para depois.

| Revisão | Ponto | Quando tratar |
|---|---|---|
| 5 | Não há limite total de pizzas por pedido (só 20 por sabor e tamanho). | Definir a regra de negócio |
| 6 | Nome só com números e telefone com símbolos fora de lugar são aceitos. | Endurecer a validação |
| 7 | Os itens eram validados duas vezes (validação e cálculo). | Resolvido na V8 ([refatorações](refatoracoes-solid.md)) |
| 9 | Não há limite de requisições. (A numeração que recomeçava foi resolvida na V4, com o banco.) | V7 (publicação) |

Limite conhecido da correção 4: o bloqueio de pedido repetido vale enquanto a
página está aberta. Recarregar a página ou chamar a API direto registra outro
pedido; resolver isso exige controle no servidor.

## Painel da cozinha (V5)

| Ponto | Quando tratar |
|---|---|
| Sem senha e sem registro de quem mudou o status | V6 (autenticação) |
| Não há como desfazer um clique errado nem cancelar pedido | Definir a regra de negócio |
| A lista de abertos vem inteira a cada busca; com muitos pedidos, paginar ou enviar só as mudanças | Quando o volume exigir |
| Pedidos esquecidos em aberto ficam no painel indefinidamente | Definir a regra de negócio |
| Sem som ou destaque para pedido novo | Melhoria de uso |

## Administração e autenticação (V6)

A autenticação resolve o ponto "sem senha" da V5; o registro de quem mudou
continua pendente.

| Ponto | Quando tratar |
|---|---|
| Um usuário por pessoa, com perfis (cozinha sem acesso a preços) | Evolução (V8) |
| Registro de quem alterou status, preços e taxa | Evolução (V8) |
| HTTPS, cookie `Secure` e revisão do bloqueio por tentativas | V7 (publicação) |
| Sessões somem ao reiniciar o servidor | V7 (publicação) |
| Duas edições do mesmo sabor ao mesmo tempo: vale a última | Quando houver mais editores |
| Backups com dados pessoais não passam pela retenção | V7 (publicação) |
| Página do cliente parada não atualiza o cardápio sozinha | Melhoria de uso |

## Publicação (V7)

Resolvidos: limite de requisições (revisão 9), HTTPS e cookie `Secure`, bloqueio
por tentativas agora por IP e backup diário. Os pontos abertos estão em
[revisao-v7.md](revisao-v7.md). Sessões continuam sumindo ao reiniciar.
