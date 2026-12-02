# Melhorias futuras

Pontos da revisão da V3 que ficaram para depois.

| Revisão | Ponto | Quando tratar |
|---|---|---|
| 5 | Não há limite total de pizzas por pedido (só 20 por sabor e tamanho). | Definir a regra de negócio |
| 6 | Nome só com números e telefone com símbolos fora de lugar são aceitos. | Endurecer a validação |
| 7 | Os itens são validados duas vezes (validação e cálculo). | Refatoração (V8) |
| 9 | Não há limite de requisições. (A numeração que recomeçava foi resolvida na V4, com o banco.) | V7 (publicação) |

Limite conhecido da correção 4: o bloqueio de pedido repetido vale enquanto a
página está aberta. Recarregar a página ou chamar a API direto registra outro
pedido; resolver isso exige controle no servidor.
