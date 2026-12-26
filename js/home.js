/* Início: painel de progresso + rotina */
(function () {
  const { el, icon, ph, store, daily, pct } = UI;
  function mount(root) {
    const d = daily(), pre = store.get('pre_stats', { t: 0, c: 0 }), ma = store.get('math_stats', {}), sp = store.get('spot_stats', { t: 0, c: 0 });
    let mt = 0, mc = 0; for (const k in ma) { mt += ma[k][1]; mc += ma[k][0]; }
    const acc = (c, t) => (t ? Math.round(100 * c / t) + '%' : '–');
    const go = (id) => { location.hash = id; };
    const mods = [
      ['preflop', 'Preflop', 'Abrir, 3-bet, vs limp e vs 4-bet. Treino com a mesa e o range completo depois de cada mão.', 'pre', 30, acc(pre.c, pre.t)],
      ['math', 'Matemática', 'Pot odds, MDF, outs e blefes. Automatize os números.', 'math', 15, acc(mc, mt)],
      ['spots', 'Decisões', 'Pagar ou foldar contra o range com que cada tipo de amigo aposta.', 'spots', 10, acc(sp.c, sp.t)],
      ['solver', 'Solver de river', 'GTO no navegador e o ganho de exploitar um perfil de vilão.', 'solver', 1, ''],
      ['equity', 'Equity', 'Sua mão contra uma mão ou um range, com board.', null, 0, ''],
      ['friends', 'Amigos', 'Perfis dos adversários e plano de exploit.', null, 0, ''],
    ];
    const total = (d.pre || 0) + (d.math || 0) + (d.spots || 0);
    root.replaceChildren(
      ph('Início', new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + '. Rotina curta, todo dia: preflop, matemática e uma sessão de decisões.'),
      el('div', { class: 'split h135' },
        el('div', { class: 'gap' },
          el('div', {}, el('h2', {}, 'Hoje'), el('div', { class: 'kpis' }, el('div', { class: 'kpi' }, el('b', {}, total), el('span', {}, 'respostas hoje')), el('div', { class: 'kpi' }, el('b', {}, acc(pre.c, pre.t)), el('span', {}, 'acerto preflop')), el('div', { class: 'kpi' }, el('b', {}, acc(mc, mt)), el('span', {}, 'acerto matemática')), el('div', { class: 'kpi' }, el('b', {}, acc(sp.c, sp.t)), el('span', {}, 'acerto decisões')))),
          el('div', {}, el('h2', {}, 'Módulos'), el('div', { style: { borderTop: '1px solid var(--line)' } }, mods.map(([id, name, desc, key, goal, a]) => el('div', { class: 'mod', onclick: () => go(id) }, icon(id), el('b', {}, name), el('div', { class: 'd' }, desc),
            el('div', { class: 'r' }, key ? [el('div', { class: 'v' }, `${d[key] || 0}/${goal}`, a ? el('span', { class: 'dim', style: { fontWeight: 400 } }, '  ·  ' + a) : null), el('div', { class: 'meter' }, el('i', { style: { width: Math.min(100, 100 * (d[key] || 0) / goal) + '%' } }))] : null)))))),
        el('div', { class: 'gap' },
          el('div', {}, el('h2', {}, 'GTO ou exploit'), el('ul', { class: 'l' },
            el('li', {}, el('b', {}, 'GTO'), ' é o piso: ranges que ninguém consegue explorar.'),
            el('li', {}, el('b', {}, 'Exploit'), ' é o lucro: contra iniciantes, desviar na direção do erro deles rende mais.'),
            el('li', {}, 'Sem leitura, jogue GTO. Com ~20 mãos de leitura, faça ', el('b', {}, 'um ajuste por vez'), '.'))),
          el('div', {}, el('h2', {}, 'Vazamentos típicos e a resposta'), el('table', { class: 't' },
            [['Pagam demais', 'Mais valor, menos blefe, aposta maior com mão boa'], ['Limpam e pagam raise pequeno', 'Isole com 4bb+ e jogue em posição'], ['Amam top pair', 'Valor fino; fold quando o passivo acorda'], ['Quase não blefam no river', 'Fold de blefe-catcher contra aposta grande'], ['Foldam a aposta grande', 'Barrel de turn e river como blefe']].map(([a, b]) => el('tr', {}, el('th', {}, a), el('td', {}, b))))),
          el('div', { class: 'note' }, 'Ranges de preflop são aproximações 6-max 100bb. O solver cobre só o river. Os ranges de aposta da aba Decisões são estimativas por perfil. Boa base de treino, não verdade absoluta.'))));
  }
  APP.tabs.push({ id: 'home', label: 'Início', mount });
})();
