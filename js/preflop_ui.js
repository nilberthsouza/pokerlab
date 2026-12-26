/* Preflop: ranges + treino */
(function () {
  const { el, C, makeGrid, legend, store, pct, pick, ph, table, track } = UI;
  let SCS = RG.scenarioList();
  const COND = (sc) => sc.type === 'vs3bet' || sc.type === 'vs4bet';
  const sid = (s) => RG.scName(s);
  const segsOf = (f) => [[C.raise, f.raise], [C.call, f.call], [C.fold, f.fold]];
  const leg = (sc) => { const L = RG.scLabels(sc); return legend([[C.raise, L[2]], ...(L[1] ? [[C.call, L[1]]] : []), [C.fold, 'Fold']]); };
  const ORD = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

  /* mesa do cenário */
  function scTable(sc, cards) {
    const seats = {}, hero = sc.hero, hi = ORD.indexOf(hero);
    const fold = (p) => { seats[p] = Object.assign({ st: 'fold' }, seats[p]); };
    seats.SB = { chip: '0.5' }; seats.BB = { chip: '1' };
    const set = (p, o) => { seats[p] = Object.assign({}, seats[p], o); };
    let mid = null;
    if (sc.type === 'rfi') { ORD.forEach((p, i) => { if (i < hi) fold(p); }); mid = '1.5bb'; }
    if (sc.type === 'vsopen') { const oi = ORD.indexOf(sc.opener); ORD.forEach((p, i) => { if (i < hi && i !== oi) fold(p); }); set(sc.opener, { st: 'villain', chip: '2.5' }); mid = sc.hero === 'BB' || sc.hero === 'SB' ? '4bb' : '4bb'; if (sc.opener === 'SB') set('SB', { chip: '3' }); }
    if (sc.type === 'vslimp') { const lim = RG.LIMPER[sc.hero], li = ORD.indexOf(lim); ORD.forEach((p, i) => { if (i < hi && i !== li) fold(p); }); set(lim, { st: 'villain', chip: '1' }); mid = '2.5bb'; }
    if (sc.type === 'vs3bet') { const v = sc.hero === 'BB' ? 'SB' : 'BB'; ORD.forEach((p) => { if (p !== hero && p !== v) fold(p); }); seats.SB = v === 'SB' ? { st: 'villain', chip: '8' } : { st: 'fold' }; seats.BB = v === 'BB' ? { st: 'villain', chip: '8' } : { st: 'fold' }; if (hero === 'SB') seats.SB = {}; set(hero, { chip: '2.5' }); mid = '10.5bb'; }
    if (sc.type === 'vs4bet') { const v = { BTN: 'CO', SB: 'BTN', BB: 'BTN' }[hero]; ORD.forEach((p) => { if (p !== hero && p !== v) fold(p); }); set(v, { st: 'villain', chip: '22' }); set(hero, { chip: '8' }); mid = '30bb'; }
    if (hero !== 'SB' && hero !== 'BB' && !seats[hero]) seats[hero] = {};
    if (hero === 'SB' || hero === 'BB') { /* mantém blinds */ }
    return table({ hero, seats, cards, active: RG.activeSeats(), mid: mid ? el('div', { class: 'potl' }, 'pote ' + mid) : null });
  }

  function rangeStats(sc) {
    let r = 0, c = 0, base = 0;
    for (const k of PK.ALL_KEYS) {
      const n = PK.comboCount(k), f = RG.freqs(sc, k), w = sc.type === 'vs3bet' ? (RG.parsed.RFI[sc.hero][k] || 0) : 1;
      if (COND(sc)) { if (f.na) continue; base += n * w; r += f.raise * n * w; c += f.call * n * w; } else { r += f.raise * n; c += f.call * n; }
    }
    if (!COND(sc)) base = 1326;
    return { raise: r / base, call: c / base };
  }
  const modeNote = () => RG.getMode() === 'station' ? 'Mesa paga demais: menos blefes de 3-bet (eles não foldam), mais 3-bet e iso por valor, e aposta maior com mão boa.' : RG.getMode() === 'folder' ? 'Mesa folda demais: roube mais (abertura mais larga em CO, BTN e SB) e dê mais 3-bet de blefe em posição e nos blinds.' : '';
  const modeSel = (after) => el('div', { class: 'field' }, el('label', {}, 'Mesa'), el('select', { onchange: (e) => { RG.setMode(e.target.value); store.set('pre_exmode', e.target.value); after(); } }, Object.entries(RG.MODES).map(([k, t]) => el('option', { value: k, selected: RG.getMode() === k }, t))));

  function mount(root) {
    RG.setSize(store.get('size', 6)); SCS = RG.scenarioList();
    RG.setMode(store.get('pre_exmode', 'gto'));
    let mode = store.get('pre_mode', 'train');
    const seg = el('div', { class: 'seg' }, [['train', 'Treino'], ['charts', 'Ranges']].map(([m, t]) => el('button', { class: m === mode ? 'on' : '', onclick: () => { mode = m; store.set('pre_mode', m); mount(root); } }, t)));
    const body = el('div');
    root.replaceChildren(ph('Preflop', RG.getSize() + '-max, 100bb, open de 2.5bb. As posições valem pela distância ao botão, então CO, BTN, SB e BB usam os mesmos ranges em qualquer tamanho de mesa. Barras divididas indicam estratégia mista.', seg), body);
    mode === 'charts' ? charts(body) : train(body, () => mount(root));
  }

  /* ---------- ranges ---------- */
  function charts(body) {
    let cur = Math.max(0, SCS.findIndex((s) => sid(s) === store.get('pre_chart_name', '')));
    const sel = el('select', { style: { width: '100%' }, onchange: () => { cur = +sel.value; store.set('pre_chart_name', sid(SCS[cur])); draw(); } }, SCS.map((s, i) => el('option', { value: i, selected: i === cur }, sid(s))));
    const info = el('div'), hint = el('div', { class: 'hint' }), tw = el('div'), noteEl = el('div'), lg = el('div');
    const grid = makeGrid({ onhover: (k) => { const sc = SCS[cur], f = RG.freqs(sc, k), L = RG.scLabels(sc); hint.textContent = `${k}  ${L[2]} ${pct(f.raise, 0)}${L[1] ? '  ' + L[1] + ' ' + pct(f.call, 0) : ''}  Fold ${pct(f.fold, 0)}`; } });
    function draw() {
      const sc = SCS[cur], st = rangeStats(sc), L = RG.scLabels(sc);
      grid.update((k) => { const f = RG.freqs(sc, k); return { segs: segsOf(f), dim: f.na }; });
      lg.replaceChildren(leg(sc)); tw.replaceChildren(scTable(sc));
      noteEl.replaceChildren(modeNote() ? el('div', { class: 'note' }, modeNote()) : '');
      info.replaceChildren(el('p', { class: 'small mute', style: { margin: '10px 0' } }, RG.scDesc(sc)),
        el('div', { class: 'kpis' }, el('div', { class: 'kpi' }, el('b', { style: { color: 'var(--raise)' } }, (st.raise * 100).toFixed(1) + '%'), el('span', {}, L[2])), L[1] ? el('div', { class: 'kpi' }, el('b', { style: { color: 'var(--call)' } }, (st.call * 100).toFixed(1) + '%'), el('span', {}, L[1])) : null),
        COND(sc) ? el('div', { class: 'tiny dim', style: { marginTop: '6px' } }, sc.type === 'vs3bet' ? 'Percentual sobre as mãos com que você abre.' : 'Percentual sobre suas mãos de 3-bet.') : null);
    }
    body.append(el('div', { class: 'split wide-r' }, el('div', {}, el('div', { class: 'field' }, el('label', {}, 'Cenário'), sel), modeSel(draw), noteEl, tw, info), el('div', {}, lg, grid.el, hint)));
    draw();
  }

  /* ---------- treino ---------- */
  function train(body, rr) {
    const stats = store.get('pre_stats', { t: 0, c: 0, streak: 0, best: 0, by: {} });
    const types = Object.assign({ rfi: true, vsopen: true, vs3bet: true, vslimp: true, vs4bet: true }, store.get('pre_types', {}));
    let focus = store.get('pre_focus', true), q = null, answered = false;
    const statEl = el('div', { class: 'kpis sm' }), qEl = el('div'), fbEl = el('div'), rightEl = el('div'), weakEl = el('div', { class: 'small mute' });
    const grid = makeGrid();
    const filt = el('div', { class: 'inl', style: { gap: 0 } }, [['rfi', 'Abrir'], ['vsopen', 'Open'], ['vslimp', 'Limp'], ['vs3bet', '3bet'], ['vs4bet', '4bet']].map(([k, t]) => el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: types[k], onchange: (e) => { types[k] = e.target.checked; if (!Object.values(types).some(Boolean)) { types[k] = true; e.target.checked = true; } store.set('pre_types', types); next(); } }), t)),
      el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: focus, onchange: (e) => { focus = e.target.checked; store.set('pre_focus', focus); } }), 'Fronteira'));
    function showStats() {
      statEl.replaceChildren(
        el('div', { class: 'kpi' }, el('b', {}, stats.t ? Math.round(100 * stats.c / stats.t) + '%' : '–'), el('span', {}, 'acerto')),
        el('div', { class: 'kpi' }, el('b', {}, stats.c + '/' + stats.t), el('span', {}, 'respostas')),
        el('div', { class: 'kpi' }, el('b', {}, stats.streak), el('span', {}, 'sequência')),
        el('div', { class: 'kpi' }, el('b', {}, stats.best), el('span', {}, 'recorde')),
        el('button', { class: 'btn ghost sm', style: { alignSelf: 'center' }, onclick: () => { if (confirm('Zerar estatísticas?')) { Object.assign(stats, { t: 0, c: 0, streak: 0, best: 0, by: {} }); store.set('pre_stats', stats); showStats(); weak(); } } }, 'Zerar'));
    }
    function weak() {
      const rows = Object.entries(stats.by).filter(([, v]) => v[1] >= 3).map(([k, v]) => [k, v[0] / v[1], v[1]]).sort((a, b) => a[1] - b[1]).slice(0, 5);
      weakEl.replaceChildren(rows.length ? el('div', {}, el('h2', {}, 'Pontos fracos'), el('table', { class: 't' }, rows.map(([k, a, n]) => el('tr', {}, el('th', {}, k), el('td', { class: 'n' }, Math.round(a * 100) + '%'), el('td', { class: 'n dim' }, n + 'x'))))) : el('div', { class: 'dim small' }, 'Responda algumas mãos para ver seus pontos fracos.'));
    }
    const prim = (sc, k) => { const f = RG.freqs(sc, k); const m = Math.max(f.raise, f.call, f.fold); if (m < 0.85) return 'mix'; return f.raise === m ? 'r' : f.call === m ? 'c' : 'f'; };
    function borderline(sc, k) {
      if (prim(sc, k) === 'mix') return true;
      const i = PK.ALL_KEYS.indexOf(k), r = (i / 13) | 0, c = i % 13, me = prim(sc, k);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr2 = r + dr, cc = c + dc; if (rr2 < 0 || rr2 > 12 || cc < 0 || cc > 12) continue; if (prim(sc, PK.gridKey(rr2, cc)) !== me) return true; }
      return false;
    }
    function placeholder() { rightEl.replaceChildren(el('div', {}, statEl, el('div', { style: { height: '22px' } }), weakEl, el('div', { class: 'note', style: { marginTop: '22px' } }, 'O range completo do cenário aparece aqui depois que você responder.'))); }
    function next() {
      answered = false; fbEl.replaceChildren(); placeholder();
      const sc = pick(SCS.filter((s) => types[s.type]));
      let keys = PK.ALL_KEYS.filter((k) => !COND(sc) || !RG.freqs(sc, k).na);
      if (focus && Math.random() < 0.65) { const b = keys.filter((k) => borderline(sc, k)); if (b.length) keys = b; }
      const w = keys.map((k) => PK.comboCount(k)), tot = w.reduce((a, b) => a + b, 0); let x = Math.random() * tot, key = keys[0];
      for (let i = 0; i < keys.length; i++) { x -= w[i]; if (x <= 0) { key = keys[i]; break; } }
      const cb = pick(PK.classCombos(key)); q = { sc, key, cards: cb };
      const L = RG.scLabels(sc), noFold = sc.type === 'vslimp' && sc.hero === 'BB';
      qEl.replaceChildren(el('div', { class: 'small', style: { marginBottom: '8px' } }, el('b', {}, sid(sc)), el('span', { class: 'mute' }, '  ·  ' + RG.scDesc(sc))), scTable(sc, cb),
        el('div', { class: 'abar' }, noFold ? null : el('button', { class: 'abtn fold', onclick: () => ans('fold') }, 'Fold', el('kbd', {}, 'F')), L[1] ? el('button', { class: 'abtn call', onclick: () => ans('call') }, L[1], el('kbd', {}, 'C')) : null, el('button', { class: 'abtn raise', onclick: () => ans('raise') }, L[2], el('kbd', {}, 'R'))));
    }
    function ans(a) {
      if (answered) return; answered = true;
      const { sc, key } = q, f = RG.freqs(sc, key), L = RG.scLabels(sc), fr = f[a];
      const ok = fr >= 0.2, best = ['raise', 'call', 'fold'].sort((x, y) => f[y] - f[x])[0];
      const nm = { raise: L[2], call: L[1], fold: 'Fold' };
      stats.t++; if (ok) { stats.c++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
      const sk = sid(sc) + (RG.getMode() === 'gto' ? '' : ' [' + (RG.getMode() === 'station' ? 'paga demais' : 'folda demais') + ']'); const b = stats.by[sk] || (stats.by[sk] = [0, 0]); b[1]++; if (ok) b[0]++;
      store.set('pre_stats', stats); track('pre'); showStats(); weak();
      const mix = Math.max(f.raise, f.call, f.fold) < 0.95;
      fbEl.replaceChildren(el('div', { class: 'fb ' + (ok ? 'ok' : 'bad') },
        el('div', { class: 'v' }, ok ? (fr >= 0.85 ? 'Correto' : 'Aceitável (estratégia mista)') : 'Errado', el('span', { class: 'mono mute', style: { fontWeight: 400 } }, '   ' + key)),
        el('div', { class: 'bar', style: { margin: '10px 0 6px', maxWidth: '420px' } }, [['raise', C.raise], ['call', C.call], ['fold', C.fold]].map(([x, col]) => f[x] > 0.005 && nm[x] ? el('div', { style: { width: f[x] * 100 + '%', background: col, color: '#fff' } }, nm[x] + ' ' + Math.round(f[x] * 100) + '%') : null)),
        mix ? el('div', { class: 'small mute' }, 'Mão de fronteira. Em casa, escolha a ação mais frequente (' + nm[best] + ').') : null,
        el('div', { style: { marginTop: '12px' } }, el('button', { class: 'btn primary', onclick: next }, 'Próxima mão', el('span', { class: 'kbd', style: { background: 'rgba(0,0,0,.2)', borderColor: 'transparent', color: 'inherit' } }, 'Enter')))));
      grid.update((k) => ({ segs: segsOf(RG.freqs(sc, k)), hl: k === key, dim: RG.freqs(sc, k).na }));
      rightEl.replaceChildren(el('div', {}, statEl, fbEl, el('h2', { style: { marginTop: '22px' } }, 'Range de referência'), leg(sc), grid.el));
    }
    body.append(el('div', { class: 'split t42' }, el('div', {}, el('div', { class: 'toolbar' }, modeSel(rr), filt), modeNote() ? el('div', { class: 'note' }, modeNote()) : null, qEl), rightEl));
    showStats(); weak(); next();
    const key = (e) => { if (!document.body.contains(body)) { removeEventListener('keydown', key); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Enter' && answered) next(); else if (!answered && q) { const L = RG.scLabels(q.sc); if (e.key === 'f') ans('fold'); else if (e.key === 'c' && L[1]) ans('call'); else if (e.key === 'r') ans('raise'); } };
    addEventListener('keydown', key);
  }
  APP.tabs.push({ id: 'preflop', label: 'Preflop', mount });
})();
