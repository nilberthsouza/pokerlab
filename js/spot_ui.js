/* Aba Decisões: pagar ou foldar contra o range de aposta de um perfil de vilão */
(function () {
  const { el, C, makeGrid, cardsEl, store, pct, pick, rnd, ph, table, track } = UI;
  const PROF = {
    station: { name: 'Calling station (paga tudo)', top: 45, value: 0.25, bl: ['fixed', 0.1], tip: 'Calling stations apostam quase só valor. Quando ele aposta grande e você tem um par fraco/blefe-catcher, <b>foldar</b> é quase sempre certo. Em compensação, pague menos blefes dele (ele não blefa) e aposte seu valor fino.' },
    nit: { name: 'Nit (só joga mãos fortes)', top: 12, value: 0.45, bl: ['none', 0], tip: 'O nit aposta o topo do range e quase nunca blefa. Contra aposta dele, só pague com mãos que batem o topo do range — pares médios foldam.' },
    maniac: { name: 'Maníaco (aposta tudo)', top: 60, value: 0.4, bl: ['fixed', 1.0], tip: 'O maníaco aposta valor e muito blefe. Pague mais largo (muitos pares médios e blefe-catchers), deixe ele se enforcar e não blefe contra ele.' },
    reg: { name: 'Regular (equilibrado)', top: 25, value: 0.35, bl: ['gto', 0], tip: 'Contra um range equilibrado, a decisão é pot odds pura: pague com equity > aposta/(pote+2·aposta). A frequência de blefes dele é a GTO.' },
    passive: { name: 'Passivo medroso (só aposta monstro)', top: 30, value: 0.2, bl: ['none', 0], tip: 'Quando o passivo finalmente aposta (ou aumenta), ele tem. Respeite — só pague com mãos muito fortes.' },
  };
  const SIZES = [[0.33, '33% do pote'], [0.5, '50% do pote'], [0.75, '75% do pote'], [1, 'pote'], [1.5, '150% do pote']];

  function strengthMC(c, board, n) {
    const dead = new Set([...board, c.a, c.b]); let s = 0;
    const need = 5 - board.length, used = new Uint8Array(52);
    for (let i = 0; i < n; i++) {
      used.fill(0); used[c.a] = used[c.b] = 1; board.forEach((x) => (used[x] = 1));
      const pickc = () => { let x; do { x = (Math.random() * 52) | 0; } while (used[x]); used[x] = 1; return x; };
      const o1 = pickc(), o2 = pickc(), bd = board.slice(); for (let k = 0; k < need; k++) bd.push(pickc());
      const a = PK.evaluate([c.a, c.b, ...bd]), b = PK.evaluate([o1, o2, ...bd]); s += a > b ? 1 : a === b ? 0.5 : 0;
    }
    return s / n;
  }
  function bettingRange(prof, board, f) {
    const combos = PK.rangeCombos(RG.topPct(prof.top), board);
    const river = board.length === 5;
    const sc = combos.map((c) => ({ c, s: river ? PK.evaluate([c.a, c.b, ...board]) + Math.random() * 0.01 : strengthMC(c, board, 40) }));
    sc.sort((x, y) => y.s - x.s);
    const nV = Math.max(1, Math.round(sc.length * prof.value)), val = sc.slice(0, nV);
    let nB = prof.bl[0] === 'none' ? 0 : prof.bl[0] === 'fixed' ? Math.round(nV * prof.bl[1]) : Math.round(nV * f / (1 + f));
    const cand = river ? sc.slice(Math.floor(sc.length * 0.6)) : sc.slice(nV, nV + Math.max(nB, Math.round(sc.length * 0.35)));
    PK.shuffle(cand);
    const bl = cand.slice(0, nB);
    return { all: [...val.map((x) => ({ ...x.c, w: 1, tag: 'V' })), ...bl.map((x) => ({ ...x.c, w: 1, tag: 'B' }))], nV: val.length, nB: bl.length, range: combos.length };
  }
  function genSpot(opt) {
    const street = pick(opt.streets), len = street === 'flop' ? 3 : street === 'turn' ? 4 : 5;
    const deck = PK.shuffle(PK.deckWithout([])), board = deck.slice(0, len);
    const pk = opt.prof === 'random' ? pick(Object.keys(PROF)) : opt.prof, prof = PROF[pk];
    const [f] = pick(SIZES), P = pick([8, 12, 16, 20, 30, 40, 60]), B = Math.round(P * f * 10) / 10, req = B / (P + 2 * B);
    const br = bettingRange(prof, board, f);
    let best = null;
    for (let t = 0; t < 14; t++) {
      const rest = PK.shuffle(PK.deckWithout(board)), h = [rest[0], rest[1]];
      const vc = br.all.filter((c) => c.a !== h[0] && c.a !== h[1] && c.b !== h[0] && c.b !== h[1]);
      if (vc.length < 6) continue;
      const e = board.length === 5 ? PK.equityRiverExact(h, vc, board) : PK.equity([{ a: h[0], b: h[1], w: 1 }], vc, board, 4000);
      if (!e) continue;
      const d = Math.abs(e.eq - req), cand = { h, eq: e.eq, vc, d };
      if (!best || (opt.hard ? d < best.d : false)) best = cand;
      if (!opt.hard) break;
    }
    if (!best) return genSpot(opt);
    const full = board.length === 5 ? PK.equityRiverExact(best.h, PK.rangeCombos(RG.topPct(prof.top), [...board, ...best.h]), board) : PK.equity([{ a: best.h[0], b: best.h[1], w: 1 }], PK.rangeCombos(RG.topPct(prof.top), [...board, ...best.h]), board, 4000);
    return { street, board, hero: best.h, pk, prof, P, B, f, req, eq: best.eq, eqFull: full && full.eq, br, vc: best.vc };
  }

  function mount(root) {
    const opt = store.get('spot_opt', { streets: ['flop', 'turn', 'river'], prof: 'random', hard: true });
    let sp = null, answered = false;
    const stats = store.get('spot_stats', { t: 0, c: 0 });
    const qEl = el('div'), fb = el('div'), grid = makeGrid(), gw = el('div'), stat = el('div', { class: 'small mute' });
    const profSel = el('select', { onchange: () => { opt.prof = profSel.value; store.set('spot_opt', opt); next(); } }, el('option', { value: 'random' }, 'Vilão aleatório'), Object.entries(PROF).map(([k, v]) => el('option', { value: k, selected: opt.prof === k }, v.name)));
    const stBox = ['flop', 'turn', 'river'].map((s) => el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: opt.streets.includes(s), onchange: (e) => { opt.streets = ['flop', 'turn', 'river'].filter((x) => (x === s ? e.target.checked : opt.streets.includes(x))); if (!opt.streets.length) { opt.streets = [s]; e.target.checked = true; } store.set('spot_opt', opt); } }), s));
    const hardBox = el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: opt.hard, onchange: (e) => { opt.hard = e.target.checked; store.set('spot_opt', opt); } }), 'Decisões difíceis (perto do limite)');
    const showStat = () => (stat.textContent = stats.t ? `Acertos: ${stats.c}/${stats.t} (${Math.round(100 * stats.c / stats.t)}%)` : '');
    function next() {
      answered = false; fb.replaceChildren(); gw.replaceChildren();
      qEl.replaceChildren(el('div', { class: 'mute small' }, 'Calculando range do vilão…'));
      setTimeout(() => {
        sp = genSpot(opt);
        qEl.replaceChildren(el('div', { class: 'small', style: { marginBottom: '8px' } }, el('span', { class: 'tag g' }, sp.street), el('b', {}, sp.prof.name)),
          table({ hero: 'BTN', active: RG.activeSeats(), seats: { UTG: { st: 'fold' }, HJ: { st: 'fold' }, CO: { st: 'fold' }, SB: { st: 'fold' }, BB: { st: 'villain', chip: sp.B + 'bb' } }, cards: sp.hero, mid: [el('div', {}, cardsEl(sp.board, true)), el('div', { class: 'potl' }, 'pote ' + String(sp.P).replace('.', ',') + 'bb')] }),
          el('p', { class: 'small mute', style: { margin: '12px 0 0' } }, `Você paga ${sp.B}bb para ganhar ${(sp.P + sp.B).toFixed(1)}bb.`),
          el('div', { class: 'abar', id: 'abar' }, el('button', { class: 'abtn fold', 'data-a': 'fold', onclick: () => ans('fold') }, 'Fold', el('kbd', {}, 'F')), el('button', { class: 'abtn call', 'data-a': 'call', onclick: () => ans('call') }, 'Call', el('kbd', {}, 'C'))), fb);
      }, 20);
    }
    function ans(a) {
      if (answered) return; answered = true; const s = sp, margin = Math.abs(s.eq - s.req) < 0.03;
      const should = s.eq > s.req ? 'call' : 'fold', exact = a === should;
      const kind = exact ? 'ok' : margin ? 'mid' : 'bad', ok = kind !== 'bad';
      stats.t++; if (ok) stats.c++; store.set('spot_stats', stats); track('spots'); showStat();
      UI.markActions(qEl.querySelector('#abar'), a, should, kind);
      const evc = s.eq * (s.P + s.B) - (1 - s.eq) * s.B, nm = { call: 'Call', fold: 'Fold' };
      const title = kind === 'ok' ? 'Correto' : kind === 'mid' ? 'Na margem (as duas ações servem)' : 'Errado';
      const sub = kind === 'bad' ? `Você: ${nm[a]} · Correto: ${nm[should]}` : `Equity ${pct(s.eq)} contra ${pct(s.req)} necessários`;
      const m = (v, l, col) => el('div', { class: 'm' }, el('b', col ? { style: { color: col } } : {}, v), el('span', {}, l));
      fb.replaceChildren(el('div', { class: 'rc ' + kind },
        el('div', { class: 'rc-h' }, UI.glyph(kind, 'vb'), el('div', { class: 'rc-t' }, el('b', {}, title), el('span', {}, sub)), el('button', { class: 'btn light', onclick: next }, 'Próximo', el('span', { class: 'kbd' }, 'Enter'))),
        el('div', { class: 'why', style: { borderTop: 0, background: 'none' } }, m(pct(s.eq), 'sua equity contra o range que aposta'), m(pct(s.req), 'equity necessária para pagar'), m((evc >= 0 ? '+' : '') + evc.toFixed(1) + 'bb', 'EV do call', evc >= 0 ? 'var(--v-ok)' : 'var(--v-bad)'), m(s.eqFull != null ? pct(s.eqFull) : '–', 'equity contra o range inteiro dele (ele não aposta tudo)')),
        el('div', { class: 'rc-note' }, el('b', {}, 'Range de aposta: '), `${s.br.nV} combos de valor e ${s.br.nB} de blefe. `, el('span', { html: s.prof.tip }))));
      const hk = (() => { const a = s.hero[0] >> 2, b = s.hero[1] >> 2; if (a === b) return PK.RK[a] + PK.RK[a]; return PK.RK[Math.max(a, b)] + PK.RK[Math.min(a, b)] + ((s.hero[0] & 3) === (s.hero[1] & 3) ? 's' : 'o'); })();
      const cnt = {}; s.vc.forEach((c) => { const k = c.key; (cnt[k] || (cnt[k] = { V: 0, B: 0 }))[c.tag]++; });
      grid.update((k) => { const c = cnt[k], n = PK.comboCount(k); return c ? { segs: [[C.raise, c.V / n], [C.fold, c.B / n]], title: `${k}: ${c.V} valor, ${c.B} blefe`, hl: k === hk } : { segs: [], hl: k === hk }; });
      gw.replaceChildren(el('div', {}, el('h2', {}, 'Range com que ele aposta'), UI.legend([[C.raise, 'Valor'], [C.fold, 'Blefe / semi-blefe']]), grid.el));
    }
    const key = (e) => { if (!document.body.contains(qEl)) { removeEventListener('keydown', key); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (!answered && sp) { if (e.key === 'f') ans('fold'); else if (e.key === 'c') ans('call'); } else if (e.key === 'Enter' && answered) next(); };
    addEventListener('keydown', key);
    root.replaceChildren(ph('Decisões', 'Pague ou desista contra o range com que cada amigo aposta. A equity é contra o range de aposta estimado, não contra todas as mãos dele. É estimativa, não solver.'),
      el('div', { class: 'split t42' }, el('div', {}, el('div', { class: 'field' }, el('label', {}, 'Vilão'), profSel), el('div', { class: 'inl' }, stBox, hardBox), stat, qEl), gw));
    showStat(); next();
  }
  APP.tabs.push({ id: 'spots', label: 'Decisões', mount });
})();
