-- Migration 002 (V6): desativação de sabores e nome congelado no item do pedido.

-- Sabor que sai de linha é desativado, nunca apagado: o histórico aponta para ele.
ALTER TABLE sabores ADD COLUMN ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1));

-- Para acrescentar uma coluna obrigatória, o SQLite pede que a tabela seja
-- recriada: cria a nova, copia os itens (com o nome atual) e troca as duas.
CREATE TABLE itens_pedido_nova (
    id              INTEGER PRIMARY KEY,
    pedido_id       INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
    sabor_id        INTEGER NOT NULL REFERENCES sabores (id),
    nome_sabor      TEXT    NOT NULL CHECK (length(nome_sabor) > 0),
    tamanho         TEXT    NOT NULL CHECK (tamanho IN ('P', 'M', 'G')),
    quantidade      INTEGER NOT NULL CHECK (quantidade BETWEEN 1 AND 20),
    preco_unitario  INTEGER NOT NULL CHECK (preco_unitario >= 0),
    UNIQUE (pedido_id, sabor_id, tamanho)
) STRICT;

INSERT INTO itens_pedido_nova (id, pedido_id, sabor_id, nome_sabor, tamanho, quantidade, preco_unitario)
SELECT i.id, i.pedido_id, i.sabor_id, s.nome, i.tamanho, i.quantidade, i.preco_unitario
FROM itens_pedido i
JOIN sabores s ON s.id = i.sabor_id;

DROP TABLE itens_pedido;
ALTER TABLE itens_pedido_nova RENAME TO itens_pedido;
