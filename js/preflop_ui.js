/* Preflop: ranges + treino */
(function () {
  const { el, C, makeGrid, legend, store, pct, pick, ph, table, track } = UI;
  let SCS = RG.scenarioList();
  const COND = (sc) => sc.type === 'vs3bet' || sc.type === 'vs4bet';
  const sid = (s) => RG.scName(s);
  const segsOf = (f) => [[C.raise, f.raise], [C.call, f.call], [C.fold, f.fold]];
  const leg = (sc) => { const L = RG.scLabels(sc); return legend([[C.raise, L[2]], ...(L[1] ? [[C.call, L[1]]] : []), [C.fold, 'Fold']]); };
  const ORD = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

  /* pote quando o vilão (SB ou BB) deu 3-bet de 8bb sobre o seu open */
  const vs3Pot = (sc) => (sc.hero === 'SB' ? 3 : 2.5) + 8 + (sc.villain === 'SB' ? 1 : sc.hero === 'SB' ? 0 : 0.5);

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
    if (sc.type === 'vs3bet') { const v = sc.villain; ORD.forEach((p) => { if (p !== hero && p !== v) fold(p); }); seats.SB = v === 'SB' ? { st: 'villain', chip: '8' } : { st: 'fold' }; seats.BB = v === 'BB' ? { st: 'villain', chip: '8' } : { st: 'fold' }; if (hero === 'SB') seats.SB = {}; set(hero, { chip: hero === 'SB' ? '3' : '2.5' }); mid = vs3Pot(sc) + 'bb'; }
    if (sc.type === 'vs4bet') { const v = { BTN: 'CO', SB: 'BTN', BB: 'BTN' }[hero]; ORD.forEach((p) => { if (p !== hero && p !== v) { fold(p); if (seats[p]) delete seats[p].chip; } }); set(v, { st: 'villain', chip: '22' }); set(hero, { chip: '8' }); mid = (30 + ({ BTN: 1.5, SB: 1, BB: 0.5 }[hero] || 0)) + 'bb'; }
    if (hero !== 'SB' && hero !== 'BB' && !seats[hero]) seats[hero] = {};
    if (hero === 'SB' || hero === 'BB') { /* mantém blinds */ }
    return table({ hero, seats, cards, active: RG.activeSeats(), mid: mid ? el('div', { class: 'potl' }, 'pote ' + mid.replace('.', ',')) : null });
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


  /* ---------- range do vilão ---------- */
  const VSIDE = { BTN: 'CO', SB: 'BTN', BB: 'BTN' };
  function villainInfo(sc) {
    const P = RG.parsed, N = C.villain;
    const one = (range, name, desc) => ({ name, desc, legend: [[N, 'Range dele']], segs: (k) => [[N, Math.min(1, range[k] || 0)]], w: (k) => range[k] || 0 });
    if (sc.type === 'rfi') {
      const d = P.VS_OPEN.BB[sc.hero]; if (!d) return null;
      const f = (k) => { const r = d.three[k] || 0, c = Math.min(d.call[k] || 0, 1 - r); return [r, c]; };
      return { name: 'BB', desc: 'Como o BB responde ao seu open, se ainda estiver na mão.', legend: [[C.raise, '3-bet'], [C.call, 'Call']], segs: (k) => { const [r, c] = f(k); return [[C.raise, r], [C.call, c]]; }, w: (k) => { const [r, c] = f(k); return r + c; } };
    }
    if (sc.type === 'vsopen') return one(P.RFI[sc.opener], sc.opener, `Range com que o ${sc.opener} abre.`);
    if (sc.type === 'vslimp') {
      const r = {}; for (const k of PK.ALL_KEYS) r[k] = RG.rankPct[k] > 0.06 && RG.rankPct[k] <= 0.6 ? 1 : 0;
      return one(r, 'limper', 'Estimativa do limp de amigo: mãos medianas e fracas, quase nunca as melhores. Não vem de solver.');
    }
    if (sc.type === 'vs3bet') { const v = sc.villain; return one(P.VS_OPEN[v][sc.hero].three, v, `Range de 3-bet do ${v} contra seu open (valor e alguns blefes).` + (v === 'SB' ? ' O SB tende a 3-betar ou foldar, com range mais polarizado.' : ' O BB 3-beta mais largo, com blefes mais baratos pelo desconto do blind.')); }
    if (sc.type === 'vs4bet') { const v = VSIDE[sc.hero]; return one(P.VS_3BET[v][sc.hero === 'BTN' ? 'BB' : sc.hero].four, v, `Range de 4-bet do ${v} (valor e alguns blefes).`); }
    return null;
  }
  const toRange = (w) => { const o = {}; for (const k of PK.ALL_KEYS) { const x = w(k); if (x > 0) o[k] = x; } return o; };
  function vsStats(sc, key, combo) {
    const v = villainInfo(sc); if (!v) return null;
    const rng = toRange(v.w), vc = PK.rangeCombos(rng, combo);
    if (!vc.length) return null;
    const e = PK.equity([{ a: combo[0], b: combo[1], w: 1 }], vc, [], 6000);
    let tot = 0, worse = 0;
    for (const k in rng) { const n = PK.comboCount(k) * rng[k]; tot += n; if (RG.rankPct[k] > RG.rankPct[key] || (k === key)) worse += k === key ? n / 2 : n; }
    return { v, eq: e ? e.eq : null, beat: tot ? worse / tot : null, pctRange: PK.rangePct(rng) };
  }
  /* preço do call em bb: quanto pagar, quanto já está no pote e a equity mínima (pot odds) */
  function callPrice(sc) {
    const h = sc.hero, posted = { BB: 1, SB: 0.5 }[h] || 0; let cost, pot;
    if (sc.type === 'vsopen') { const open = sc.opener === 'SB' ? 3 : 2.5; cost = open - posted; pot = 1.5 + (sc.opener === 'SB' ? open - 0.5 : open); }
    else if (sc.type === 'vslimp') { if (h === 'BB') return null; cost = 1 - posted; pot = 2.5; }
    else if (sc.type === 'vs3bet') { const ho = h === 'SB' ? 3 : 2.5; cost = 8 - ho; pot = vs3Pot(sc); }
    else if (sc.type === 'vs4bet') { cost = 14; pot = 30 + ({ BTN: 1.5, SB: 1, BB: 0.5 }[h] || 0); }
    else return null;
    const total = pot + cost;
    return { cost, pot, req: cost / total, oop: h === 'SB' || h === 'BB' || sc.type === 'vs3bet' && false };
  }
  const bb = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
  function reason(sc, key, f, st, pr) {
    const best = ['raise', 'call', 'fold'].sort((x, y) => f[y] - f[x])[0], eq = st && st.eq != null ? Math.round(st.eq * 100) : null, rp = RG.rankPct[key];
    const L = RG.scLabels(sc), who = st ? st.v.name : 'o vilão';
    let t = '';
    if (best === 'fold') t = eq != null && eq < 44 ? `Só ${eq}% de equity contra o range do ${who}: continuar custa mais do que a mão rende, ainda mais sem posição ou iniciativa.` : `A equity até parece ok (${eq}%), mas a mão realiza mal: fora de posição, dominada por boa parte do range ou sem blockers. O equilíbrio é desistir.`;
    else if (best === 'call') t = `Mão forte demais para foldar e sem o perfil ideal para ${L[2].toLowerCase()}: pagar realiza a equity (${eq}%) e mantém blefes dele no jogo.`;
    else t = rp < 0.14 ? `${L[2]} por valor: a mão domina boa parte do range do ${who} (${eq}% de equity) e quer construir o pote.` : `${L[2]} como blefe ou semi-blefe: poucos combos dominam essa mão, ela tem jogabilidade ou blockers e pressiona o ${who} a foldar mãos melhores.`;
    if (pr && st && st.eq != null) {
      const cover = st.eq >= pr.req;
      t += ` Pot odds: pagar ${bb(pr.cost)}bb para ganhar ${bb(pr.pot)}bb exige ${Math.round(pr.req * 100)}% de equity e a sua é ${Math.round(st.eq * 100)}% (${cover ? 'preço coberto' : 'preço não coberto'}).`;
      if (best === 'fold' && cover) t += ' Mesmo assim a solução desiste: sem posição ou com mão dominada você realiza bem menos equity do que o número bruto mostra.';
      else if (best === 'call' && !cover) t += ' Mesmo assim a solução paga: posição, implied odds e blockers compensam a diferença.';
      else if (best === 'fold') t += ' Desistir é correto: o preço não compensa.';
      else if (best === 'call') t += ' Pagar é correto: o preço compensa.';
      else t += ' Aqui ' + L[2].toLowerCase() + ' rende mais que pagar: tira o preço do vilão e dá a iniciativa.';
      if (['SB', 'BB'].includes(sc.hero) && best !== 'raise') t += ' Lembre que nos blinds você joga fora de posição e realiza só uma parte da equity.';
    }
    if (Math.max(f.raise, f.call, f.fold) < 0.85) t += ' É mão de fronteira: a solução mistura ações.';
    return t;
  }
  /* alternador "Seu range / Vilão" */
  function viewer(getSc, opts) {
    opts = opts || {};
    let view = store.get('pre_view', 'me'), curSc = null, curKey = null;
    const hint = el('div', { class: 'hint' }), info = el('div'), lg = el('div'), gm = makeGrid({ onhover: (k) => hov(k, 'me') }), gv = makeGrid({ onhover: (k) => hov(k, 'vil') });
    const wrap = el('div'), box = el('div');
    const seg = el('div', { class: 'seg' }, [['me', 'Seu range'], ['vil', 'Range do vilão']].map(([m, t]) => el('button', { 'data-v': m, class: m === view ? 'on' : '', onclick: () => { view = m; store.set('pre_view', m); draw(); } }, t)));
    function hov(k, w) {
      const sc = curSc; if (!sc) return;
      if (w === 'me') { const f = RG.freqs(sc, k), L = RG.scLabels(sc); hint.textContent = `${k}  ${L[2]} ${pct(f.raise, 0)}${L[1] ? '  ' + L[1] + ' ' + pct(f.call, 0) : ''}  Fold ${pct(f.fold, 0)}`; }
      else { const v = villainInfo(sc); hint.textContent = v ? `${k}  no range dele: ${pct(Math.min(1, v.w(k)), 0)}` : ''; }
    }
    function draw() {
      seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === view));
      const sc = curSc; if (!sc) return;
      const v = villainInfo(sc);
      if (view === 'vil' && !v) view = 'me';
      if (view === 'me') {
        gm.update((k) => { const f = RG.freqs(sc, k); return { segs: segsOf(f), dim: f.na, hl: k === curKey }; });
        lg.replaceChildren(leg(sc)); info.replaceChildren(); box.replaceChildren(gm.el);
      } else {
        gv.update((k) => ({ segs: v.segs(k), hl: k === curKey, dim: v.w(k) <= 0 }));
        lg.replaceChildren(legend(v.legend)); info.replaceChildren(el('p', { class: 'vinfo' }, el('b', {}, v.name + ': '), v.desc, ' ', el('span', { class: 'mono' }, PK.rangePct(toRange(v.w)).toFixed(1) + '% das mãos')));
        box.replaceChildren(gv.el);
      }
    }
    wrap.append(el('div', { class: 'vtoggle' }, seg), info, lg, box, hint);
    return { el: wrap, show(sc, key) { curSc = sc; curKey = key; if (!villainInfo(sc) && view === 'vil') view = 'me'; draw(); }, setView(v) { view = v; draw(); } };
  }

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
    const info = el('div'), tw = el('div'), noteEl = el('div');
    const vw = viewer();
    function draw() {
      const sc = SCS[cur], st = rangeStats(sc), L = RG.scLabels(sc);
      vw.show(sc, null); tw.replaceChildren(scTable(sc));
      noteEl.replaceChildren(modeNote() ? el('div', { class: 'note' }, modeNote()) : '');
      info.replaceChildren(...[el('p', { class: 'small mute', style: { margin: '10px 0' } }, RG.scDesc(sc)),
        el('div', { class: 'kpis' }, el('div', { class: 'kpi' }, el('b', { style: { color: 'var(--raise)' } }, (st.raise * 100).toFixed(1) + '%'), el('span', {}, L[2])), L[1] ? el('div', { class: 'kpi' }, el('b', { style: { color: 'var(--call)' } }, (st.call * 100).toFixed(1) + '%'), el('span', {}, L[1])) : null),
        callPrice(sc) ? el('div', { class: 'small mute', style: { marginTop: '10px' } }, el('b', {}, 'Preço do call: '), `${bb(callPrice(sc).cost)}bb para ganhar ${bb(callPrice(sc).pot)}bb, ou seja, ${Math.round(callPrice(sc).req * 100)}% de equity mínima.`) : null,
        COND(sc) ? el('div', { class: 'tiny dim', style: { marginTop: '6px' } }, sc.type === 'vs3bet' ? 'Percentual sobre as mãos com que você abre.' : 'Percentual sobre suas mãos de 3-bet.') : null].filter(Boolean));
    }
    body.append(el('div', { class: 'split wide-r' }, el('div', {}, el('div', { class: 'field' }, el('label', {}, 'Cenário'), sel), modeSel(draw), noteEl, tw, info), vw.el));
    draw();
  }

  /* ---------- treino ---------- */
  function train(body, rr) {
    const stats = store.get('pre_stats', { t: 0, c: 0, streak: 0, best: 0, by: {} });
    const types = Object.assign({ rfi: true, vsopen: true, vs3bet: true, vslimp: true, vs4bet: true }, store.get('pre_types', {}));
    let focus = store.get('pre_focus', true), q = null, answered = false;
    const MODE_SUF = { ' [paga demais]': 'station', ' [folda demais]': 'folder' };
    let only = SCS.find((s) => sid(s) === store.get('pre_only', '')) || null;
    const onlyEl = el('div');
    const statEl = el('div', { class: 'kpis sm' }), qEl = el('div'), resEl = el('div'), weakEl = el('div', { class: 'small mute' }), placeEl = el('div');
    const vw = viewer(), vwBox = el('div', { style: { display: 'none' } }, vw.el);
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
    /* "Cenário [modo]" -> { sc, mode } */
    function parseKey(k) {
      let name = k, md = 'gto';
      for (const suf in MODE_SUF) if (k.endsWith(suf)) { name = k.slice(0, -suf.length); md = MODE_SUF[suf]; }
      return { sc: SCS.find((s) => sid(s) === name), mode: md };
    }
    function showOnly() {
      onlyEl.replaceChildren(only ? el('div', { class: 'note', style: { display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'space-between', margin: '0 0 10px' } },
        el('span', {}, 'Treinando só: ', el('b', {}, sid(only))),
        el('button', { class: 'btn sm', onclick: () => setOnly(null) }, 'Voltar a todos')) : '');
    }
    function setOnly(sc, md) {
      only = sc; store.set('pre_only', sc ? sid(sc) : ''); showOnly();
      if (sc && md && md !== RG.getMode()) { RG.setMode(md); store.set('pre_exmode', md); rr(); return; }
      next(); if (sc) qEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    function weak() {
      const rows = Object.entries(stats.by).map(([k, v]) => [k, v[0], v[1], parseKey(k)]).filter(([, , n, pk]) => pk.sc && n >= 3).sort((a, b) => a[1] / a[2] - b[1] / b[2]).slice(0, 5);
      const col = (p) => (p < 0.5 ? '#ff8aa6' : p < 0.75 ? '#f7cf6b' : '#6ff0e5');
      weakEl.replaceChildren(rows.length ? el('div', {},
        el('h2', {}, 'Pontos fracos'),
        el('div', { class: 'dim small', style: { margin: '2px 0 8px', lineHeight: '1.45' } }, 'Os cenários em que você mais erra, do pior para o melhor. Só entram cenários com 3 ou mais respostas. Com poucas respostas a porcentagem oscila muito: um erro a mais muda bastante. ', el('b', {}, 'Clique em uma linha para treinar só aquele cenário.')),
        el('table', { class: 't' },
          el('tr', { class: 'dim small' }, el('th', { style: { fontWeight: 500 } }, 'Cenário'), el('td', { class: 'n' }, 'Acertos'), el('td', { class: 'n' }, '%'), el('td', {})),
          rows.map(([k, h, n, pk]) => el('tr', { class: 'clk' + (only && pk.sc === only ? ' on' : ''), title: 'Treinar só este cenário', tabindex: 0, onclick: () => setOnly(pk.sc, pk.mode), onkeydown: (e) => { if (e.key === 'Enter') setOnly(pk.sc, pk.mode); } }, el('th', {}, k), el('td', { class: 'n dim' }, h + ' de ' + n), el('td', { class: 'n', style: { color: col(h / n) } }, Math.round(h / n * 100) + '%'), el('td', { class: 'n dim' }, '›')))))
        : el('div', { class: 'dim small' }, 'Responda algumas mãos para ver seus pontos fracos.'));
    }
    const prim = (sc, k) => { const f = RG.freqs(sc, k); const m = Math.max(f.raise, f.call, f.fold); if (m < 0.85) return 'mix'; return f.raise === m ? 'r' : f.call === m ? 'c' : 'f'; };
    function borderline(sc, k) {
      if (prim(sc, k) === 'mix') return true;
      const i = PK.ALL_KEYS.indexOf(k), r = (i / 13) | 0, c = i % 13, me = prim(sc, k);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r2 = r + dr, c2 = c + dc; if (r2 < 0 || r2 > 12 || c2 < 0 || c2 > 12) continue; if (prim(sc, PK.gridKey(r2, c2)) !== me) return true; }
      return false;
    }
    function next() {
      answered = false; resEl.replaceChildren(); vwBox.style.display = 'none'; placeEl.style.display = '';
      const sc = only || pick(SCS.filter((s) => types[s.type]));
      let keys = PK.ALL_KEYS.filter((k) => !COND(sc) || !RG.freqs(sc, k).na);
      if (focus && Math.random() < 0.65) { const bl = keys.filter((k) => borderline(sc, k)); if (bl.length) keys = bl; }
      const w = keys.map((k) => PK.comboCount(k)), tot = w.reduce((x, y) => x + y, 0); let x = Math.random() * tot, key = keys[0];
      for (let i = 0; i < keys.length; i++) { x -= w[i]; if (x <= 0) { key = keys[i]; break; } }
      const cb = pick(PK.classCombos(key)); q = { sc, key, cards: cb };
      const L = RG.scLabels(sc), noFold = sc.type === 'vslimp' && sc.hero === 'BB';
      const btn = (a, label, k) => el('button', { class: 'abtn ' + a, 'data-a': a, onclick: () => ans(a) }, label, el('kbd', {}, k));
      qEl.replaceChildren(el('div', { class: 'small', style: { marginBottom: '8px' } }, el('b', {}, sid(sc)), el('span', { class: 'mute' }, '  ·  ' + RG.scDesc(sc))), scTable(sc, cb),
        el('div', { class: 'abar', id: 'abar' }, noFold ? null : btn('fold', 'Fold', 'F'), L[1] ? btn('call', L[1], 'C') : null, btn('raise', L[2], 'R')));
    }
    function ans(a) {
      if (answered) return; answered = true;
      const { sc, key, cards } = q, f = RG.freqs(sc, key), L = RG.scLabels(sc), fr = f[a];
      const best = ['raise', 'call', 'fold'].sort((x, y) => f[y] - f[x])[0];
      const kind = fr >= 0.85 ? 'ok' : fr >= 0.2 ? 'mid' : 'bad', ok = kind !== 'bad';
      const nm = { raise: L[2], call: L[1], fold: 'Fold' };
      stats.t++; if (ok) { stats.c++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
      const sk = sid(sc) + (RG.getMode() === 'gto' ? '' : ' [' + (RG.getMode() === 'station' ? 'paga demais' : 'folda demais') + ']'); const b = stats.by[sk] || (stats.by[sk] = [0, 0]); b[1]++; if (ok) b[0]++;
      store.set('pre_stats', stats); track('pre'); showStats(); weak();
      UI.markActions(qEl.querySelector('#abar'), a, best, kind);
      const st = vsStats(sc, key, cards);
      const title = kind === 'ok' ? 'Correto' : kind === 'mid' ? 'Aceitável (estratégia mista)' : 'Errado';
      const sub = kind === 'bad' ? `Você: ${nm[a]} · Solução: ${nm[best]} ${Math.round(f[best] * 100)}%` : `${nm[a]} aparece em ${Math.round(fr * 100)}% da solução`;
      const pr = callPrice(sc), metrics = [];
      if (st && st.eq != null) metrics.push(el('div', { class: 'm' }, el('b', {}, Math.round(st.eq * 100) + '%'), el('span', {}, `equity de ${key} contra o range do ${st.v.name}`)));
      if (st && st.beat != null) metrics.push(el('div', { class: 'm' }, el('b', {}, Math.round(st.beat * 100) + '%'), el('span', {}, 'do range dele é pior que a sua mão')));
      if (st) metrics.push(el('div', { class: 'm' }, el('b', {}, st.pctRange.toFixed(0) + '%'), el('span', {}, 'das mãos entram no range dele')));
      if (pr) metrics.splice(1, 0, el('div', { class: 'm' }, el('b', { style: { color: st && st.eq != null ? (st.eq >= pr.req ? 'var(--v-ok)' : 'var(--v-bad)') : '' } }, Math.round(pr.req * 100) + '%'), el('span', {}, `equity mínima para pagar ${bb(pr.cost)}bb e ganhar ${bb(pr.pot)}bb`)));
      metrics.push(el('div', { class: 'm' }, el('b', {}, Math.round(RG.rankPct[key] * 100) + '%'), el('span', {}, 'é o top da força geral da mão')));
      resEl.replaceChildren(el('div', { class: 'rc ' + kind },
        el('div', { class: 'rc-h' }, UI.glyph(kind, 'vb'), el('div', { class: 'rc-t' }, el('b', {}, title + '  ', el('span', { class: 'mono', style: { color: 'var(--text)' } }, key)), el('span', {}, sub)), el('button', { class: 'btn light', onclick: next }, 'Próxima', el('span', { class: 'kbd' }, 'Enter'))),
        el('div', { class: 'rc-b' }, UI.freqBar([{ key: 'raise', label: L[2], f: f.raise, color: C.raise }, { key: 'call', label: L[1] || '', f: f.call, color: C.call }, { key: 'fold', label: 'Fold', f: f.fold, color: C.fold }], a)),
        el('div', { class: 'why' }, metrics), el('div', { class: 'rc-note' }, el('b', {}, 'Por quê: '), reason(sc, key, f, st, pr), st ? el('div', { style: { marginTop: '8px' } }, el('button', { class: 'btn sm', onclick: () => { vw.setView('vil'); vwBox.scrollIntoView({ block: 'nearest' }); } }, 'Ver o range dele ao lado')) : null)));
      vw.show(sc, key); vwBox.style.display = ''; placeEl.style.display = 'none';
    }
    body.append(el('div', { class: 'split t42' },
      el('div', {}, onlyEl, el('details', { class: 'fl' }, el('summary', {}, 'Filtros e perfil da mesa'), el('div', { class: 'fl-b' }, modeSel(rr), filt, modeNote() ? el('div', { class: 'note' }, modeNote()) : null)), qEl, resEl),
      el('div', {}, statEl, el('div', { style: { height: '18px' } }), vwBox, placeEl, el('div', { style: { height: '22px' } }), weakEl)));
    placeEl.append(el('div', { class: 'note' }, 'Depois de responder, aparecem aqui o seu range e o range do vilão, para você entender o porquê.'));
    showStats(); weak(); showOnly(); next();
    const key = (e) => { if (!document.body.contains(body)) { removeEventListener('keydown', key); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Enter' && answered) next(); else if (!answered && q) { const L = RG.scLabels(q.sc); if (e.key === 'f') ans('fold'); else if (e.key === 'c' && L[1]) ans('call'); else if (e.key === 'r') ans('raise'); } };
    addEventListener('keydown', key);
  }
  APP.tabs.push({ id: 'preflop', label: 'Preflop', mount });
})();
