-- Migration 001: tabelas da V4. Depois de aplicada, não edite: crie a 002.
-- Valores em dinheiro são sempre inteiros, em centavos.

CREATE TABLE sabores (
    id          INTEGER PRIMARY KEY,
    nome        TEXT    NOT NULL UNIQUE,
    disponivel  INTEGER NOT NULL CHECK (disponivel IN (0, 1))
) STRICT;

-- Chave primária composta: um preço para cada sabor em cada tamanho.
CREATE TABLE precos (
    sabor_id        INTEGER NOT NULL REFERENCES sabores (id),
    tamanho         TEXT    NOT NULL CHECK (tamanho IN ('P', 'M', 'G')),
    valor_centavos  INTEGER NOT NULL CHECK (valor_centavos >= 0),
    PRIMARY KEY (sabor_id, tamanho)
) STRICT;

-- Os dados do cliente ficam no próprio pedido (veja o ADR-002).
-- Depois da anonimização, nome, telefone e endereço ficam vazios (NULL).
CREATE TABLE pedidos (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT,
    telefone        TEXT,
    tipo            TEXT    NOT NULL CHECK (tipo IN ('entrega', 'retirada')),
    endereco        TEXT,
    subtotal        INTEGER NOT NULL CHECK (subtotal >= 0),
    taxa_entrega    INTEGER NOT NULL CHECK (taxa_entrega >= 0),
    total           INTEGER NOT NULL CHECK (total = subtotal + taxa_entrega),
    status          TEXT    NOT NULL DEFAULT 'novo',
    criado_em       TEXT    NOT NULL,
    anonimizado_em  TEXT,
    CHECK (anonimizado_em IS NOT NULL OR (nome IS NOT NULL AND telefone IS NOT NULL)),
    CHECK (anonimizado_em IS NOT NULL OR tipo = 'retirada' OR endereco IS NOT NULL),
    CHECK (tipo = 'entrega' OR endereco IS NULL)
) STRICT;

-- preco_unitario é uma cópia do preço no momento do pedido (preço congelado).
CREATE TABLE itens_pedido (
    id              INTEGER PRIMARY KEY,
    pedido_id       INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
    sabor_id        INTEGER NOT NULL REFERENCES sabores (id),
    tamanho         TEXT    NOT NULL CHECK (tamanho IN ('P', 'M', 'G')),
    quantidade      INTEGER NOT NULL CHECK (quantidade BETWEEN 1 AND 20),
    preco_unitario  INTEGER NOT NULL CHECK (preco_unitario >= 0),
    UNIQUE (pedido_id, sabor_id, tamanho)
) STRICT;

CREATE TABLE configuracoes (
    chave  TEXT    PRIMARY KEY,
    valor  INTEGER NOT NULL CHECK (valor >= 0)
) STRICT;
