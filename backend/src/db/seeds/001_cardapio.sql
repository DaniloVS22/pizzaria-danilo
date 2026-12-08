-- Dados iniciais (fictícios). Roda a cada início, mas só insere o que falta:
-- "ON CONFLICT DO NOTHING" mantém preços e disponibilidade já alterados.

INSERT INTO sabores (id, nome, disponivel) VALUES
    (1, 'Calabresa', 1),
    (2, 'Mussarela', 1),
    (3, 'Portuguesa', 1),
    (4, 'Frango com catupiry', 0)
ON CONFLICT DO NOTHING;

INSERT INTO precos (sabor_id, tamanho, valor_centavos) VALUES
    (1, 'P', 3000), (1, 'M', 4000), (1, 'G', 5000),
    (2, 'P', 2500), (2, 'M', 3500), (2, 'G', 4500),
    (3, 'P', 3200), (3, 'M', 4200), (3, 'G', 5200),
    (4, 'P', 3200), (4, 'M', 4200), (4, 'G', 5200)
ON CONFLICT DO NOTHING;

-- Taxa de entrega em centavos (500 = R$ 5,00).
INSERT INTO configuracoes (chave, valor) VALUES
    ('taxa_entrega', 500)
ON CONFLICT DO NOTHING;
