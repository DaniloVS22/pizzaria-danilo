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

## 2. Aberto/fechado (OCP): as transições de status

**Problema.** A regra era uma sequência de `if`. Cada estado novo obrigava a
mexer no corpo da função, com risco de quebrar os caminhos que já funcionavam.

**Antes** (`services/proximoStatus.js`):

```js
function proximoStatus(statusAtual, tipo) {
    if (statusAtual === 'novo') return 'em_preparo';
    if (statusAtual === 'em_preparo') return 'pronto';
    if (statusAtual === 'pronto' && tipo === 'entrega') return 'entregue';
    if (statusAtual === 'pronto' && tipo === 'retirada') return 'retirado';
    return null;
}
```

**Depois:**

```js
const TRANSICOES = {
    novo: 'em_preparo',
    em_preparo: 'pronto',
    pronto: { entrega: 'entregue', retirada: 'retirado' },
};

function proximoStatus(statusAtual, tipo) {
    const regra = procurar(TRANSICOES, statusAtual);
    return regra !== null && typeof regra === 'object' ? procurar(regra, tipo) : regra;
}
```

**Princípio.** Aberto para extensão, fechado para modificação: o fluxo cresce
mudando a tabela, e a função não muda.

**Exemplo de extensão.** Um estado "saiu para entrega" seria só dado:

```js
pronto: { entrega: 'em_rota', retirada: 'retirado' },
em_rota: 'entregue',
```

**Limites, para não exagerar na defesa.**
- Ainda seria preciso incluir `em_rota` em `STATUS` e `STATUS_ABERTOS` e dar um
  nome ao botão e à coluna em `frontend/cozinha.js`.
- O **cancelamento não entra nesta tabela**: ela guarda o único passo para a
  frente, e cancelar é outra ação, com regra própria.

**Alternativa descartada.** Uma classe para cada estado: muito código para três
linhas de regra.

**Testes.** Antes e depois: 115 passando, sem alterar nenhum teste, incluindo
todas as transições inválidas e entradas estranhas.

## 3. Inversão de dependência (DIP): o serviço da cozinha

**Problema.** A regra da cozinha importava o acesso ao SQLite. Para testar uma
decisão ("pode avançar?"), era preciso banco; o caso de duas pessoas gravando ao
mesmo tempo só se reproduzia com um gatilho dentro do banco.

**Antes** (`services/cozinha.js`):

```js
const { listarParaCozinha, buscarParaCozinha, mudarStatus } = require('../data/pedidos');

function avancarPedido(idTexto, corpo) { /* usa o SQLite importado */ }

module.exports = { listarPedidos, avancarPedido };
```

**Depois:**

```js
function criarServicoCozinha({ listarParaCozinha, buscarParaCozinha, mudarStatus }) {
    function listarPedidos(filtro) { /* igual */ }
    function avancarPedido(idTexto, corpo) { /* igual */ }
    return { listarPedidos, avancarPedido };
}
```

```js
// routes/pedidos.js: o único lugar que sabe que é SQLite
const cozinha = criarServicoCozinha(repositorioPedidos);
```

**Princípio.** A regra de negócio não depende do detalhe (o banco). Ela declara
do que precisa, e o detalhe é entregue de fora.

**Benefícios.** Teste com uma lista no lugar do banco, inclusive o conflito
(`cozinhaServico.test.js`). Trocar o SQLite por MySQL exigiria três funções com
os mesmos nomes, sem tocar na regra. Atenção: com um banco assíncrono, o serviço
também precisaria de `await`.

**Decisões.** Uma função que recebe um objeto, sem classes, interfaces ou
biblioteca de injeção. A montagem fica na rota, que é o único uso.

**Testes.** Antes: 116 passando. Depois: 119.

## O que ficou sem corrigir, de propósito

| Onde | Violação | Por que ficou |
|---|---|---|
| `frontend/script.js` | Dados, carrinho, tela e rede no mesmo arquivo (SRP) | Dividir mexe em todo o frontend sem ganho para o pedido |
| `services/administracao.js` | Acessa o banco direto para abrir transações (DIP) | Um único uso e testes já cobrem |
| `services/validarPedido.js` | Valida e consulta o cardápio (SRP e DIP) | Separar criaria uma camada só para repassar a busca |
| `services/retencao.js` | Importa o acesso aos dados (DIP) | Regra pequena, já testada |

## Como mostrar na defesa

- `git log --oneline v7..feature/v8-solid`: cada refatoração tem um commit, quase
  sempre precedido do teste que fixa o comportamento.
- `git show <commit>`: o antes e o depois reais.
