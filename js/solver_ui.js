/* Aba Solver de river: GTO + exploit (lock do vilão IP) */
(function () {
  const { el, C, makeGrid, cardPicker, store, pct, legend } = UI;
  const LOCKS = {
    none: null,
    station: { name: 'Calling station', callPct: 0.78, valuePct: 0.12, bluffPct: 0, tip: 'paga com 78% da range e quase nunca aposta' },
    nit: { name: 'Nit', callPct: 0.25, valuePct: 0.2, bluffPct: 0, tip: 'só paga com 25% do topo e aposta só valor forte' },
    maniac: { name: 'Maníaco', callPct: 0.7, valuePct: 0.3, bluffPct: 0.3, tip: 'paga muito e aposta valor + muito blefe' },
    passive: { name: 'Passivo medroso', callPct: 0.38, valuePct: 0.1, bluffPct: 0, tip: 'folda bastante e só aposta com monstros' },
  };
  const DEF = { board: 'Ks 9d 4c 2h 7s', oop: '22-QQ,A2s+,K9s+,QTs+,J9s+,T9s,98s,87s,76s,AJo,AQo,KQo', ip: '55+,A2s+,K9s+,QTs+,JTs,T9s,98s,AJo+,KQo', pot: 30, stack: 70, bets: [0.33, 0.75], raise: 'allin', allin: false, iters: 1000, lock: 'station' };
  const BETS = [0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5];
  const barCol = (a, i, arr) => {
    if (a.kind === 'fold') return C.fold; if (a.kind === 'check' || a.kind === 'call') return C.call; if (a.kind === 'allin') return '#7a1c2b';
    const pal = ['#f2776c', '#e5484d', '#c93a44', '#a42d3a']; const k = arr.filter((x) => x.kind === 'bet' || x.kind === 'raise').indexOf(a); return pal[Math.min(k, pal.length - 1)];
  };
  function mount(root) {
    const cfg = Object.assign({}, DEF, store.get('river_cfg', {}));
    const picker = cardPicker(['F1', 'F2', 'F3', 'T', 'R'].map((n) => ({ name: n })), () => { });
    picker.set(PK.parseCards(cfg.board).concat([-1, -1, -1, -1, -1]).slice(0, 5));
    const oopT = el('textarea', { rows: 3, spellcheck: 'false' }), ipT = el('textarea', { rows: 3, spellcheck: 'false' });
    oopT.value = cfg.oop; ipT.value = cfg.ip;
    const presets = (ta) => el('div', { class: 'inl', style: { marginBottom: '6px' } }, [10, 20, 30, 45].map((p) => el('button', { class: 'btn sm', onclick: () => { ta.value = PK.rangeToString(RG.topPct(p)); } }, 'Top ' + p + '%')));
    const num = (v, w) => el('input', { type: 'number', value: v, step: 'any', style: { width: w || '90px' } });
    const potI = num(cfg.pot), stI = num(cfg.stack);
    const betBox = BETS.map((b) => el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: cfg.bets.includes(b), 'data-b': b }), Math.round(b * 100) + '%'));
    const allinBox = el('input', { type: 'checkbox', checked: cfg.allin });
    const raiseSel = el('select', {}, [['none', 'Sem raises'], ['allin', 'Raise = all-in'], ['pot', 'Raise pote + all-in']].map(([v, t]) => el('option', { value: v, selected: cfg.raise === v }, t)));
    const itSel = el('select', {}, [500, 1000, 2000, 4000].map((n) => el('option', { value: n, selected: cfg.iters === n }, n + ' iterações')));
    const lockSel = el('select', {}, el('option', { value: 'none' }, 'Só GTO (sem exploit)'), Object.entries(LOCKS).filter(([k]) => k !== 'none').map(([k, v]) => el('option', { value: k, selected: cfg.lock === k }, 'Exploit vs. ' + v.name + ' (IP)')));
    const prog = el('div', { class: 'progress', style: { display: 'none' } }, el('i')), status = el('div', { class: 'small mute' }), out = el('div', { style: { marginTop: '16px' } });
    const runBtn = el('button', { class: 'btn primary', onclick: run }, 'Resolver');

    async function run() {
      const board = picker.state.filter((x) => x >= 0);
      const err = (m) => out.replaceChildren(el('div', { class: 'note' }, m));
      if (board.length !== 5) return err('Selecione as 5 cartas do board (river).');
      const oop = PK.rangeCombos(PK.parseRange(oopT.value), board), ip = PK.rangeCombos(PK.parseRange(ipT.value), board);
      if (!oop.length || !ip.length) return err('Os dois ranges precisam ter pelo menos uma mão.');
      const bets = [...betBox].map((l) => l.firstChild).filter((i) => i.checked).map((i) => +i.dataset.b);
      const c = { board, oop, ip, pot: +potI.value, stack: +stI.value, bets, allin: allinBox.checked, raise: raiseSel.value };
      if (!(c.pot > 0) || !(c.stack > 0)) return err('Pote e stack precisam ser maiores que zero.');
      if (!bets.length && !c.allin) return err('Selecione pelo menos um tamanho de aposta.');
      Object.assign(cfg, { board: board.map(PK.cardStr).join(' '), oop: oopT.value, ip: ipT.value, pot: c.pot, stack: c.stack, bets, raise: c.raise, allin: c.allin, iters: +itSel.value, lock: lockSel.value }); store.set('river_cfg', cfg);
      runBtn.disabled = true; prog.style.display = ''; out.replaceChildren();
      const lock = LOCKS[lockSel.value], total = +itSel.value;
      try {
        const G = new RiverSolver(c), E = lock ? new RiverSolver(c) : null;
        if (E) E.setLock(lock);
        const steps = lock ? 2 : 1; let done = 0;
        for (const s of [G, E].filter(Boolean)) {
          for (let i = 0; i < total; i += 20) {
            s.run(Math.min(20, total - i)); done += Math.min(20, total - i);
            prog.firstChild.style.width = (100 * done / (total * steps)) + '%';
            status.textContent = `Resolvendo… ${done}/${total * steps} (${G.H[0].n} × ${G.H[1].n} combos, ${G.nodes.length} nós)`;
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        G.fillReach(); if (E) E.fillReach();
        const expl = G.exploitability();
        let evG = null, evE = null;
        if (lock) { G.setLock(lock); evG = G.ev(0, true); G.setLock(null); evE = E.ev(0, true); }
        status.textContent = `Pronto. Exploitability do GTO: ${(100 * expl / c.pot).toFixed(2)}% do pote (quanto menor, melhor; <1% é bom).`;
        results(G, E, lock, evG, evE, c);
      } catch (e) { console.error(e); err('Erro ao resolver: ' + e.message); }
      runBtn.disabled = false; prog.style.display = 'none';
    }

    function results(G, E, lock, evG, evE, c) {
      let which = 'G', path = [];
      const wrap = el('div', { class: 'gap' }), left = el('div', { class: 'gap' }), right = el('div');
      const grid = makeGrid({ onhover: (k) => hover(k) }), hint = el('div', { class: 'hint' });
      let curSummary = null, curNode = null;
      const hover = (k) => { const cell = curSummary && curSummary.cells[k]; if (!cell) { hint.textContent = k + ': fora do range'; return; } hint.textContent = `${k}: ` + curNode.actions.map((a, i) => `${a.label} ${Math.round(cell.f[i] * 100)}%`).join(' · ') + ` (${(cell.share * 100).toFixed(0)}% do range chega aqui)`; };
      const crumbs = el('div', { class: 'crumbs' }), head = el('div'), acts = el('div', { class: 'acts' }), lg = el('div');
      function S() { return which === 'G' ? G : E; }
      function nodeAt() { let n = S().root; for (const i of path) n = n.actions[i].child; return n; }
      function draw() {
        const s = S(), node = nodeAt(); curNode = node;
        crumbs.replaceChildren(el('button', { class: 'crumb' + (!path.length ? ' on' : ''), onclick: () => { path = []; draw(); } }, 'Início'));
        let n = s.root; path.forEach((i, idx) => { const a = n.actions[i]; crumbs.append(el('span', { class: 'sl' }, '›'), el('button', { class: 'crumb' + (idx === path.length - 1 ? ' on' : ''), onclick: () => { path = path.slice(0, idx + 1); draw(); } }, (n.player ? 'IP ' : 'OOP ') + a.label)); n = a.child; });
        const sm = s.summary(node); curSummary = sm;
        head.innerHTML = `<h2>${node.player ? 'IP' : 'OOP'} age${which === 'E' && node.player === 1 ? ' · estratégia fixa do vilão' : ''}</h2>`;
        acts.replaceChildren(...node.actions.map((a, i, arr) => el('button', { class: 'act', style: { background: barCol(a, i, arr), opacity: a.child.type === 'act' ? 1 : 0.85, cursor: a.child.type === 'act' ? 'pointer' : 'default' }, onclick: () => { if (a.child.type === 'act') { path.push(i); draw(); } } }, a.label, el('small', {}, pct(sm.freq[i], 1)))));
        grid.update((k) => { const cell = sm.cells[k]; if (!cell) return { dim: true, segs: [] }; return { segs: node.actions.map((a, i, arr) => [barCol(a, i, arr), cell.f[i]]), dim: cell.share < 0.02 }; });
        lg.replaceChildren(legend(node.actions.map((a, i, arr) => [barCol(a, i, arr), a.label])));
      }
      const toggle = E ? el('div', { class: 'seg', style: { alignSelf: 'start' } }, [['G', 'GTO (equilíbrio)'], ['E', 'Exploit vs. ' + lock.name]].map(([k, t]) => el('button', { class: k === which ? 'on' : '', onclick: (e) => { which = k; path = []; toggle.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); draw(); } }, t))) : null;
      left.append(toggle, crumbs, head, acts, lg, hint, grid.el);
      if (E) {
        const gain = evE - evG, rootG = G.summary(G.root), rootE = E.summary(E.root);
        const bf = (sm, node) => node.actions.reduce((s, a, i) => s + (a.kind === 'bet' || a.kind === 'allin' ? sm.freq[i] : 0), 0);
        const tips = []; if (lock.callPct > 0.55) tips.push('Ele <b>paga demais</b>: corte os blefes e aposte mais mãos de valor fino (pares médios, segundo par).'); if (lock.callPct < 0.45) tips.push('Ele <b>folda demais</b>: aumente os blefes e aposte pequeno/médio com mãos fracas.'); if (lock.valuePct < 0.2 && lock.bluffPct === 0) tips.push('Ele quase nunca aposta: quando checa, sua mão média tem valor — pode apostar fino em vez de passar.');
        right.append(el('div', { class: 'gap' }, el('h2', {}, 'Exploit vs. ' + lock.name), el('div', { class: 'small mute' }, lock.name + ': ' + lock.tip + '.'),
          el('div', { class: 'kpis sm' }, el('div', { class: 'kpi' }, el('b', {}, (evG >= 0 ? '+' : '') + evG.toFixed(2) + 'bb'), el('span', {}, 'EV do OOP jogando GTO')), el('div', { class: 'kpi' }, el('b', { style: { color: 'var(--accent)' } }, (evE >= 0 ? '+' : '') + evE.toFixed(2) + 'bb'), el('span', {}, 'EV do OOP com exploit')), el('div', { class: 'kpi' }, el('b', { style: { color: 'var(--accent)' } }, '+' + gain.toFixed(2) + 'bb'), el('span', {}, 'ganho por exploitar'))),
          el('div', { class: 'small' }, `Frequência de aposta do OOP: GTO ${pct(bf(rootG, G.root), 0)} → exploit ${pct(bf(rootE, E.root), 0)}.`),
          el('ul', { class: 'l small', html: tips.map((t) => '<li>' + t + '</li>').join('') }),
          el('div', { class: 'tiny mute' }, 'EV em bb relativo a um baseline fixo (útil só para comparar as duas linhas). O exploit é a melhor resposta à estratégia fixa do perfil acima.')));
      }
      right.append(el('div', {}, el('h2', {}, 'Como ler'), el('ul', { class: 'l small' },
        el('li', {}, 'Cada célula é uma classe de mão; as barras mostram a % de cada ação. Clique numa ação para ver a resposta do outro jogador.'),
        el('li', {}, 'Células apagadas: o jogador raramente chega com essa mão naquele ponto.'),
        el('li', {}, 'Resolve só o river, com os ranges e tamanhos que você escolher. Quanto mais realistas os ranges (estreitados pelas ações do flop e turn), mais útil o resultado.'))));
      const rk = [...right.children]; wrap.append(...(E ? [rk[0]] : []), left, rk[rk.length - 1]); out.replaceChildren(wrap); draw();
    }

    root.replaceChildren(UI.ph('Solver de river', 'Mini-solver GTO (CFR+) que roda no seu navegador. Resolve o river com os ranges e tamanhos que você escolher e mostra como exploitar um perfil de vilão.'),
      el('div', { class: 'split cfg cfgw' },
        el('div', {},
          el('div', { class: 'sec' }, el('h2', {}, 'Board'), picker.el),
          el('div', { class: 'sec' }, el('h2', {}, 'Ranges'), el('div', { class: 'field' }, el('label', {}, 'OOP (age primeiro)'), presets(oopT), oopT), el('div', { class: 'field' }, el('label', {}, 'IP (age depois)'), presets(ipT), ipT)),
          el('div', { class: 'sec' }, el('h2', {}, 'Stacks'), el('div', { class: 'inl' }, el('div', {}, el('label', {}, 'Pote (bb)'), potI), el('div', {}, el('label', {}, 'Stack restante (bb)'), stI))),
          el('div', { class: 'sec' }, el('h2', {}, 'Apostas'), el('div', {}, betBox, el('label', { class: 'chk' }, allinBox, 'All-in')), el('div', { class: 'field' }, raiseSel)),
          el('div', { class: 'sec' }, el('h2', {}, 'Resolver'), el('div', { class: 'field' }, itSel), el('div', { class: 'field' }, el('label', {}, 'Vilão IP'), lockSel), runBtn, el('div', { style: { marginTop: '12px' } }, prog, status))),
        out));
  }
  APP.tabs.push({ id: 'solver', label: 'Solver de river', mount });
})();
