/* Aba Preflop: ranges + treino */
(function () {
  const { el, C, makeGrid, legend, cardsEl, store, pct, pick, rnd } = UI;
  const SCS = RG.scenarioList();
  const COND = (sc) => sc.type === 'vs3bet' || sc.type === 'vs4bet';
  const sid = (s) => RG.scName(s);
  const segsOf = (f, sc) => { const L = RG.scLabels(sc); return [[C.raise, f.raise], [C.call, f.call], [C.fold, f.fold]]; };
  const leg = (sc) => { const L = RG.scLabels(sc); return legend([[C.raise, L[2]], ...(L[1] ? [[C.call, L[1]]] : []), [C.fold, 'Fold']]); };

  function rangeStats(sc) {
    let r = 0, c = 0, base = 0;
    for (const k of PK.ALL_KEYS) {
      const n = PK.comboCount(k), f = RG.freqs(sc, k);
      if (COND(sc)) { if (f.na) continue; base += n * (sc.type === 'vs3bet' ? (RG.parsed.RFI[sc.hero][k] || 0) : 1); r += f.raise * n * (sc.type === 'vs3bet' ? (RG.parsed.RFI[sc.hero][k] || 0) : 1); c += f.call * n * (sc.type === 'vs3bet' ? (RG.parsed.RFI[sc.hero][k] || 0) : 1); continue; }
      r += f.raise * n; c += f.call * n;
    }
    if (!COND(sc)) base = 1326;
    return { raise: r / base, call: c / base };
  }
  const modeSel = (after) => el('div', { class: 'field' }, el('label', {}, 'Perfil da mesa'), el('select', { onchange: (e) => { RG.setMode(e.target.value); store.set('pre_exmode', e.target.value); after(); } }, Object.entries(RG.MODES).map(([k, t]) => el('option', { value: k, selected: RG.getMode() === k }, t))));
  const modeNote = () => RG.getMode() === 'station' ? 'Mesa paga demais: menos blefes de 3-bet (eles não foldam), mais 3-bet/iso por valor, e aposte maior com mão boa.' : RG.getMode() === 'folder' ? 'Mesa folda demais: roube mais (abertura mais larga em CO/BTN/SB) e dê mais 3-bet de blefe em posição e nos blinds.' : '';

  function mount(root) {
    RG.setMode(store.get('pre_exmode', 'gto'));
    let mode = store.get('pre_mode', 'train');
    const body = el('div');
    const tabs = el('div', { class: 'tabs2' }, [['train', 'Treino'], ['charts', 'Ranges']].map(([m, t]) => el('button', { class: m === mode ? 'on' : '', onclick: () => { mode = m; store.set('pre_mode', m); mount(root); } }, t)));
    root.replaceChildren(el('h1', {}, 'Preflop'), el('p', { class: 'sub' }, '6-max, 100bb. Ranges aproximados de soluções GTO de 6-max (open 2.5bb). Frequências mistas aparecem como barras divididas.'), tabs, body);
    mode === 'charts' ? charts(body) : train(body, () => mount(root));
  }

  function charts(body) {
    let cur = store.get('pre_chart', 0); if (cur >= SCS.length) cur = 0;
    const sel = el('select', { onchange: () => { cur = +sel.value; store.set('pre_chart', cur); draw(); } }, SCS.map((s, i) => el('option', { value: i, selected: i === cur }, sid(s))));
    const info = el('div', { class: 'mute small' }), hint = el('div', { class: 'hint' }), noteEl = el('div', { class: 'tag y', style: { display: 'none', marginBottom: '8px', whiteSpace: 'normal' } });
    const grid = makeGrid({ onhover: (k) => { const sc = SCS[cur], f = RG.freqs(sc, k), L = RG.scLabels(sc); hint.textContent = `${k}: ${L[2]} ${pct(f.raise, 0)}${L[1] ? ' · ' + L[1] + ' ' + pct(f.call, 0) : ''} · Fold ${pct(f.fold, 0)}`; } });
    const lg = el('div');
    function draw() {
      const sc = SCS[cur], st = rangeStats(sc), L = RG.scLabels(sc);
      grid.update((k) => { const f = RG.freqs(sc, k); return { segs: segsOf(f, sc), dim: f.na }; });
      lg.replaceChildren(leg(sc)); noteEl.textContent = modeNote(); noteEl.style.display = modeNote() ? '' : 'none';
      info.innerHTML = `${RG.scDesc(sc)}<br><b>${L[2]}:</b> ${(st.raise * 100).toFixed(1)}%${L[1] ? ` · <b>${L[1]}:</b> ${(st.call * 100).toFixed(1)}%` : ''}${sc.type === 'vs3bet' ? ' (das mãos que abrem)' : sc.type === 'vs4bet' ? ' (das mãos de 3-bet)' : ''}`;
    }
    body.append(el('div', { class: 'row' }, el('div', { class: 'col' }, el('div', { class: 'field' }, el('label', {}, 'Cenário'), sel), modeSel(draw), noteEl, info, lg, hint, grid.el),
      el('div', { class: 'col panel' }, el('h3', {}, 'Como usar'), el('ul', { class: 'l small' },
        el('li', {}, 'Estude um cenário por vez e depois teste no ', el('b', {}, 'Treino'), '.'),
        el('li', {}, 'Barras divididas = estratégia mista (ex.: 50% 3-bet / 50% call). Em casa, escolha a ação mais frequente.'),
        el('li', {}, 'Contra iniciantes: seus 3-bets de valor podem ser mais largos (eles pagam demais) e seus blefes de 3-bet menos frequentes (eles não foldam).'),
        el('li', {}, 'Sem rake e sem ante; nos jogos da turma costuma haver mais limp, mais call e stacks diferentes — trate isto como base, não como lei.')))));
    draw();
  }

  function train(body, rr) {
    const stats = store.get('pre_stats', { t: 0, c: 0, streak: 0, best: 0, by: {} });
    const types = Object.assign({ rfi: true, vsopen: true, vs3bet: true, vslimp: true, vs4bet: true }, store.get('pre_types', {}));
    let focus = store.get('pre_focus', true), q = null, answered = false;
    const statEl = el('div', { class: 'stat' }), qEl = el('div'), fbEl = el('div'), gridWrap = el('div');
    const grid = makeGrid();
    const typeBox = el('div', {}, [['rfi', 'Abrir (RFI)'], ['vsopen', 'Vs open'], ['vslimp', 'Vs limp'], ['vs3bet', 'Vs 3-bet'], ['vs4bet', 'Vs 4-bet']].map(([k, t]) => el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: types[k], onchange: (e) => { types[k] = e.target.checked; if (!Object.values(types).some(Boolean)) { types[k] = true; e.target.checked = true; } store.set('pre_types', types); next(); } }), t)),
      el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: focus, onchange: (e) => { focus = e.target.checked; store.set('pre_focus', focus); } }), 'Focar em mãos de fronteira'));
    function showStats() {
      statEl.replaceChildren(el('div', {}, el('b', {}, stats.t ? Math.round(100 * stats.c / stats.t) + '%' : '–'), el('span', {}, 'acerto')), el('div', {}, el('b', {}, stats.c + '/' + stats.t), el('span', {}, 'respostas')), el('div', {}, el('b', {}, stats.streak), el('span', {}, 'sequência')), el('div', {}, el('b', {}, stats.best), el('span', {}, 'recorde')),
        el('button', { class: 'btn sm', onclick: () => { if (confirm('Zerar estatísticas?')) { Object.assign(stats, { t: 0, c: 0, streak: 0, best: 0, by: {} }); store.set('pre_stats', stats); showStats(); weak(); } } }, 'Zerar'));
    }
    const weakEl = el('div', { class: 'small mute' });
    function weak() {
      const rows = Object.entries(stats.by).filter(([, v]) => v[1] >= 3).map(([k, v]) => [k, v[0] / v[1], v[1]]).sort((a, b) => a[1] - b[1]).slice(0, 4);
      weakEl.innerHTML = rows.length ? '<b>Seus pontos fracos:</b> ' + rows.map(([k, a, n]) => `${k} (${Math.round(a * 100)}% em ${n})`).join(' · ') : 'Responda algumas mãos para ver seus pontos fracos aqui.';
    }
    const prim = (sc, k) => { const f = RG.freqs(sc, k); const m = Math.max(f.raise, f.call, f.fold); if (m < 0.85) return 'mix'; return f.raise === m ? 'r' : f.call === m ? 'c' : 'f'; };
    function borderline(sc, k) {
      if (prim(sc, k) === 'mix') return true;
      const i = PK.ALL_KEYS.indexOf(k), r = (i / 13) | 0, c = i % 13, me = prim(sc, k);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (rr < 0 || rr > 12 || cc < 0 || cc > 12) continue; if (prim(sc, PK.gridKey(rr, cc)) !== me) return true; }
      return false;
    }
    function next() {
      answered = false; fbEl.replaceChildren(); gridWrap.replaceChildren();
      const pool = SCS.filter((s) => types[s.type]);
      const sc = pick(pool);
      let keys = PK.ALL_KEYS.filter((k) => !COND(sc) || !RG.freqs(sc, k).na);
      if (focus && Math.random() < 0.65) { const b = keys.filter((k) => borderline(sc, k)); if (b.length) keys = b; }
      const w = keys.map((k) => PK.comboCount(k)), tot = w.reduce((a, b) => a + b, 0); let x = Math.random() * tot, key = keys[0];
      for (let i = 0; i < keys.length; i++) { x -= w[i]; if (x <= 0) { key = keys[i]; break; } }
      const cb = pick(PK.classCombos(key)); q = { sc, key, cards: cb };
      const L = RG.scLabels(sc);
      qEl.replaceChildren(el('div', { class: 'panel' }, el('div', { class: 'mute small' }, sid(sc)), el('p', {}, RG.scDesc(sc)), el('div', { style: { margin: '10px 0 14px' } }, cardsEl(cb)),
        el('div', { class: 'inl' }, (sc.type === 'vslimp' && sc.hero === 'BB') ? null : el('button', { class: 'btn fold', onclick: () => ans('fold') }, 'Fold'), L[1] ? el('button', { class: 'btn call', onclick: () => ans('call') }, L[1]) : null, el('button', { class: 'btn raise', onclick: () => ans('raise') }, L[2]))));
    }
    function ans(a) {
      if (answered) return; answered = true;
      const { sc, key } = q, f = RG.freqs(sc, key), L = RG.scLabels(sc), fr = f[a];
      const ok = fr >= 0.2, best = ['raise', 'call', 'fold'].sort((x, y) => f[y] - f[x])[0];
      const nm = { raise: L[2], call: L[1], fold: 'Fold' };
      stats.t++; if (ok) { stats.c++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
      const sk = sid(sc) + (RG.getMode() === 'gto' ? '' : ' [' + (RG.getMode() === 'station' ? 'paga demais' : 'folda demais') + ']'); const b = stats.by[sk] || (stats.by[sk] = [0, 0]); b[1]++; if (ok) b[0]++;
      store.set('pre_stats', stats); showStats(); weak();
      const mix = Math.max(f.raise, f.call, f.fold) < 0.95;
      fbEl.replaceChildren(el('div', { class: 'fb ' + (ok ? 'ok' : 'bad') },
        el('b', {}, ok ? (fr >= 0.85 ? '✔ Correto' : '✔ Aceitável (estratégia mista)') : '✘ Errado'), ` — ${key}: `,
        ['raise', 'call', 'fold'].filter((x) => f[x] > 0.005 && nm[x]).map((x) => `${nm[x]} ${Math.round(f[x] * 100)}%`).join(' · '),
        mix ? el('div', { class: 'small mute' }, 'Mão de fronteira: a solução mistura ações. Em casa, escolha a mais frequente (' + nm[best] + ').') : null,
        el('div', { style: { marginTop: '10px' } }, el('button', { class: 'btn primary', onclick: next }, 'Próxima mão ⏎'))));
      grid.update((k) => ({ segs: segsOf(RG.freqs(sc, k), sc), hl: k === key, dim: RG.freqs(sc, k).na }));
      gridWrap.replaceChildren(el('div', { class: 'panel', style: { marginTop: '12px' } }, el('div', { class: 'mute small' }, sid(sc)), leg(sc), grid.el));
    }
    body.append(el('div', { class: 'row' }, el('div', { class: 'col gap' }, typeBox, modeSel(rr), el('div', { class: 'tag y', style: { display: modeNote() ? '' : 'none', whiteSpace: 'normal' } }, modeNote()), statEl, weakEl, qEl, fbEl), el('div', { class: 'col' }, gridWrap)));
    showStats(); weak(); next();
    const key = (e) => { if (!document.body.contains(body)) { removeEventListener('keydown', key); return; } if (e.key === 'Enter' && answered) next(); else if (!answered && q) { const L = RG.scLabels(q.sc); if (e.key === 'f') ans('fold'); else if (e.key === 'c' && L[1]) ans('call'); else if (e.key === 'r') ans('raise'); } };
    addEventListener('keydown', key);
  }
  APP.tabs.push({ id: 'preflop', label: 'Preflop', mount });
})();
