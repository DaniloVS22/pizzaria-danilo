// Cardápio em memória: a fonte oficial de preços. Valores em centavos (inteiros).
const sabores = [
    { id: 1, nome: 'Calabresa', disponivel: true,
      precos: { P: 3000, M: 4000, G: 5000 } },
    { id: 2, nome: 'Mussarela', disponivel: true,
      precos: { P: 2500, M: 3500, G: 4500 } },
    { id: 3, nome: 'Portuguesa', disponivel: true,
      precos: { P: 3200, M: 4200, G: 5200 } },
    { id: 4, nome: 'Frango com catupiry', disponivel: false,
      precos: { P: 3200, M: 4200, G: 5200 } },
];

module.exports = sabores;
