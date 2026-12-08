# Refatorações SOLID da V8

Três mudanças de organização, **sem mudar o comportamento**. Em cada uma, os
testes que descrevem o comportamento foram executados no código antigo antes.

## 1. Responsabilidade única (SRP): o resumo do pedido

**Problema.** `calcularResumo` fazia três trabalhos: validava, consultava o banco
e calculava. Os itens eram validados duas vezes e, para testar uma soma, era
preciso um banco com o cardápio.

**Antes** (`services/calcularTotal.js`):

```js
function calcularResumo(itens, tipo) {
    const detalhados = validarItens(itens).map(function (item) {
        const sabor = buscarSabor(item.idSabor);
        const precoUnitario = sabor.precos[item.tamanho];
        return { /* ... */ subtotal: precoUnitario * item.quantidade };
    });
    const subtotal = detalhados.reduce((soma, item) => soma + item.subtotal, 0);
    const taxaEntrega = tipo === 'entrega' ? lerTaxaEntrega() : 0;
    return { itens: detalhados, subtotal, taxaEntrega, total: subtotal + taxaEntrega };
}
```

**Depois** (`services/calcularResumo.js`, sem nenhum `require`):

```js
function calcularResumo(itens, tipo, taxaEntrega) {
    const detalhados = itens.map((item) => ({ ...item, subtotal: item.precoUnitario * item.quantidade }));
    const subtotal = detalhados.reduce((soma, item) => soma + item.subtotal, 0);
    const taxa = tipo === 'entrega' ? taxaEntrega : 0;
    return { itens: detalhados, subtotal, taxaEntrega: taxa, total: subtotal + taxa };
}
```

E a rota junta as partes:

```js
const dados = validarPedido(req.body);                                        // validação
const resumo = calcularResumo(dados.itens, dados.tipo, lerTaxaEntrega());     // conta
const pedido = salvarPedido({ ...dados, ...resumo });                         // dados
```

**Princípio.** Cada parte tem um único motivo para mudar: regra de aceitação,
forma de guardar ou fórmula do total.

**Benefícios.** A conta é testada sem banco (`calcularResumo.test.js`); cada item
é validado uma vez; `validarSabor` não depende mais da validação de pedido para
limpar um texto (`services/texto.js`).

**Decisões.** `calcularTotal(itens, tipo)` continua existindo, porque o guia pede
essa função (p. 8 e 10); agora ela só junta as três partes. `validarPedido` passa
a devolver os itens com nome e preço. A validação ainda consulta o cardápio
direto: não criei uma camada extra só para isso.

**Testes.** Antes: 112 passando. Depois: 114. Dois testes que chamavam a
`calcularResumo` antiga foram ajustados, com os mesmos valores esperados.
