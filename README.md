# PokerLab

Treino de poker (GTO + exploit) que roda 100% no navegador, sem servidor. Feito para estudar e ganhar de jogos entre amigos.

**Use agora:** https://nilberthsouza.github.io/pokerlab/

![Treino de preflop com resultado, equity e range do vilão](docs/img/treino-preflop.jpg)

## O que tem

- **Preflop**: ranges para 4-max, 5-max e 6-max a 100bb (abrir, vs open, vs limp, vs 3-bet, vs 4-bet), com treino, estatísticas e modo exploit (mesa que paga ou folda demais)
- **Matemática**: pot odds, MDF, outs, blefes e calculadoras
- **Decisões**: pagar ou foldar contra o range de aposta de cada tipo de vilão
- **Equity**: mão vs mão ou vs range (Monte Carlo)
- **Solver de River**: CFR+ no navegador, com comparação GTO vs. exploit
- **Amigos**: perfis dos adversários e plano de exploit

## Telas

### Treino de preflop

Depois de cada resposta o app mostra o veredito (correto, aceitável ou errado), a ação certa nos botões, a frequência da solução, a equity da sua mão contra o range do vilão, o preço do call (pot odds) e o motivo. O alternador "Range do vilão" mostra a grade dele.

### Ranges por cenário

![Ranges de preflop com mesa, fichas e preço do call](docs/img/ranges.jpg)

### Decisões contra o range de aposta

![Decisão de call ou fold com equity e EV](docs/img/decisoes.jpg)

### Solver de river

![Solver de river com GTO e exploit contra uma calling station](docs/img/solver.jpg)

## Rodar localmente

Abra o `index.html` ou rode `python -m http.server` na pasta e acesse `http://localhost:8000`.

## Limitações

Os ranges de preflop são aproximações; o solver resolve apenas o river com árvore simplificada. O range do limper e os ranges de aposta dos vilões em Decisões são estimativas, não vêm de solver. Para flop/turn use ferramentas dedicadas.
