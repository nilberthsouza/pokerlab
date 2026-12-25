# PokerLab

Treino de poker (GTO + exploit) que roda 100% no navegador, sem servidor. Feito para estudar e ganhar de jogos entre amigos.

- **Preflop**: ranges 6-max 100bb (abrir, vs open, vs 3-bet) com treino e estatísticas
- **Matemática**: pot odds, MDF, outs, blefes e calculadoras
- **Decisões**: pagar/foldar contra o range de aposta de cada tipo de vilão
- **Equity**: mão vs mão ou vs range (Monte Carlo)
- **Solver de River**: CFR+ no navegador, com comparação GTO vs. exploit
- **Amigos**: perfis dos adversários e plano de exploit

## Rodar localmente

Abra o `index.html` ou rode `python -m http.server` na pasta e acesse `http://localhost:8000`.

## Limitações

Os ranges de preflop são aproximações; o solver resolve apenas o river com árvore simplificada. Para flop/turn use ferramentas dedicadas.
