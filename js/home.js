/* Aba Início: método de estudo */
(function () {
  const { el } = UI;
  function mount(root) {
    const go = (id) => { location.hash = id; };
    const step = (n, t, d, id) => el('div', { class: 'panel' }, el('div', { class: 'tag g' }, 'Passo ' + n), el('h3', { style: { marginTop: '8px' } }, t), el('p', { class: 'small mute', style: { margin: '0 0 10px' } }, d), el('button', { class: 'btn sm', onclick: () => go(id) }, 'Abrir →'));
    root.replaceChildren(
      el('div', { class: 'hero' }, el('h1', { style: { fontSize: '34px' } }, 'Poker', el('span', { style: { color: 'var(--accent)' } }, 'Lab')), el('p', { class: 'sub', style: { maxWidth: '640px', fontSize: '16px' } }, 'Treino de GTO + exploit para ganhar de jogo entre amigos. Tudo roda no navegador, sem servidor e sem instalar nada.'),
        el('div', { class: 'inl' }, el('button', { class: 'btn primary', onclick: () => go('preflop') }, 'Começar pelo preflop'), el('button', { class: 'btn', onclick: () => go('solver') }, 'Abrir o solver de river'))),
      el('h2', { style: { margin: '26px 0 12px' } }, 'Rotina sugerida'),
      el('div', { class: 'grid2' },
        step(1, 'Preflop (10 min/dia)', 'Treine abrir, 3-bet e call até acertar 90%+. Preflop sólido já tira você da lista de quem perde pra galera.', 'preflop'),
        step(2, 'Matemática (5 min/dia)', 'Pot odds, MDF e outs automáticos. É a base para decidir rápido e não pagar demais.', 'math'),
        step(3, 'Decisões (15 min)', 'Pague ou desista contra o range com que cada tipo de amigo aposta. Aqui o exploit nasce.', 'spots'),
        step(4, 'Solver (1x/semana)', 'Resolva spots de river que você jogou mal e compare GTO vs. exploit contra o perfil do amigo.', 'solver'),
        step(5, 'Perfis (pós-sessão)', 'Anote cada amigo e consulte o plano de exploit antes da próxima noite.', 'friends')),
      el('div', { class: 'row', style: { marginTop: '24px' } },
        el('div', { class: 'col panel' }, el('h2', {}, 'GTO ou exploit?'), el('ul', { class: 'l small' },
          el('li', {}, el('b', {}, 'GTO'), ' é seu piso: ranges sólidos e frequências equilibradas que não podem ser explorados.'),
          el('li', {}, el('b', {}, 'Exploit'), ' é o lucro: contra amigos iniciantes, o desvio certo rende mais que qualquer equilíbrio.'),
          el('li', {}, 'Regra prática: sem leitura → GTO. Com leitura de ~20 mãos → desvie na direção do erro dele, <b>um ajuste por vez</b>.'),
          el('li', {}, 'Não exagere: contra quem paga demais, blefar menos já resolve; não vire "só valor" em tudo.'))),
        el('div', { class: 'col panel' }, el('h2', {}, 'Erros mais comuns de iniciantes'), el('table', { class: 't' },
          [['Pagam demais (preflop e postflop)', 'Mais valor, menos blefe, apostas maiores com mão boa'],
           ['Limpam e pagam raises pequenos', 'Isole com raise maior, jogue em posição'],
           ['Apaixonam por top pair / qualquer par', 'Aposte valor fino; foldar quando o passivo acorda'],
           ['Raramente blefam no river', 'Fold de blefe-catchers vs. aposta grande'],
           ['Foldam demais a apostas grandes depois de pagar uma rua', 'Barrel turn/river como blefe com o tamanho certo'],
           ['Não dão 3-bet / 4-bet', 'Quando eles 3-betam, é forte; seu 3-bet de valor fica caro']].map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', { class: 'small' }, b))))),
        el('div', { class: 'col panel' }, el('h2', {}, 'Limitações (leia)'), el('ul', { class: 'l small' },
          el('li', {}, 'Os ranges de preflop são aproximações de 6-max 100bb baseadas em soluções públicas; não são saída de solver exata.'),
          el('li', {}, 'O solver resolve só o <b>river</b> (árvore simplificada, 1–2 raises). Para flop/turn use ferramentas pesadas (GTO Wizard, PioSolver, Monker).'),
          el('li', {}, 'Os ranges de aposta na aba Decisões são estimados por perfil: ótimo para treino, não é verdade absoluta.'),
          el('li', {}, 'Jogo com rake alto, ante ou stacks curtos muda os ranges: ajuste.')))));
  }
  APP.tabs.push({ id: 'home', label: 'Início', mount });
})();
