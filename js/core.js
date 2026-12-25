/* Núcleo: cartas, avaliador, ranges, equity */
(function (G) {
  const RK = '23456789TJQKA', SU = 'cdhs';
  const SUIT_SYM = { c: '♣', d: '♦', h: '♥', s: '♠' };
  const cardId = (r, s) => r * 4 + s;
  const cardStr = (id) => RK[id >> 2] + SU[id & 3];
  function parseCard(s) {
    const r = RK.indexOf(s[0].toUpperCase()), su = SU.indexOf(s[1].toLowerCase());
    return r < 0 || su < 0 ? -1 : cardId(r, su);
  }
  function parseCards(str) {
    const m = (str || '').replace(/[,\s]+/g, '').match(/[2-9TJQKAtjqka][cdhsCDHS]/g) || [];
    return m.map(parseCard);
  }

  /* ---------- avaliador (5-7 cartas) ---------- */
  function straightHigh(m) {
    for (let h = 12; h >= 4; h--) { const n = 0x1f << (h - 4); if ((m & n) === n) return h; }
    if ((m & 0x100f) === 0x100f) return 3;
    return -1;
  }
  function top5(mask) {
    let v = 0, n = 0;
    for (let r = 12; r >= 0 && n < 5; r--) if (mask & (1 << r)) { v = (v << 4) | r; n++; }
    return v;
  }
  function evaluate(c) {
    const rc = [0,0,0,0,0,0,0,0,0,0,0,0,0], sm = [0,0,0,0], sc = [0,0,0,0];
    let mask = 0;
    for (let i = 0; i < c.length; i++) {
      const x = c[i], r = x >> 2, s = x & 3;
      rc[r]++; sm[s] |= 1 << r; sc[s]++; mask |= 1 << r;
    }
    for (let s = 0; s < 4; s++) if (sc[s] >= 5) {
      const sh = straightHigh(sm[s]);
      if (sh >= 0) return (8 << 20) | (sh << 16);
      return (5 << 20) | top5(sm[s]);
    }
    const q = [], t = [], p = [], si = [];
    for (let r = 12; r >= 0; r--) {
      const n = rc[r];
      if (n === 4) q.push(r); else if (n === 3) t.push(r); else if (n === 2) p.push(r); else if (n === 1) si.push(r);
    }
    if (q.length) {
      let k = -1;
      for (let r = 12; r >= 0; r--) if (rc[r] && r !== q[0]) { k = r; break; }
      return (7 << 20) | (q[0] << 16) | (k << 12);
    }
    if (t.length && (t.length > 1 || p.length)) {
      const pr = t.length > 1 ? Math.max(t[1], p.length ? p[0] : -1) : p[0];
      return (6 << 20) | (t[0] << 16) | (pr << 12);
    }
    const sh = straightHigh(mask);
    if (sh >= 0) return (4 << 20) | (sh << 16);
    if (t.length) return (3 << 20) | (t[0] << 16) | (si[0] << 12) | (si[1] << 8);
    if (p.length >= 2) {
      const rest = [p[2], si[0]].filter((x) => x !== undefined);
      return (2 << 20) | (p[0] << 16) | (p[1] << 12) | (Math.max(...rest) << 8);
    }
    if (p.length) return (1 << 20) | (p[0] << 16) | (si[0] << 12) | (si[1] << 8) | (si[2] << 4);
    return top5(mask);
  }
  const CAT = ['Carta alta', 'Par', 'Dois pares', 'Trinca', 'Sequência', 'Flush', 'Full house', 'Quadra', 'Straight flush'];
  const catOf = (score) => score >> 20;

  /* ---------- ranges ---------- */
  const hk = (a, b, s) => (a === b ? RK[a] + RK[a] : RK[Math.max(a, b)] + RK[Math.min(a, b)] + (s ? 's' : 'o'));
  function addTok(out, tok, w) {
    const set = (k) => { out[k] = w; };
    const cls = (t) => {
      const a = RK.indexOf(t[0]), b = RK.indexOf(t[1]);
      if (a < 0 || b < 0) return null;
      return { a, b, suf: t[2] || '' };
    };
    const emit = (a, b, suf) => {
      if (a === b) set(hk(a, a));
      else if (suf === 's') set(hk(a, b, true));
      else if (suf === 'o') set(hk(a, b, false));
      else { set(hk(a, b, true)); set(hk(a, b, false)); }
    };
    if (tok.includes('-')) {
      const [x, y] = tok.split('-'), A = cls(x), B = cls(y);
      if (!A || !B) return;
      if (A.a === A.b && B.a === B.b) {
        for (let r = Math.min(A.a, B.a); r <= Math.max(A.a, B.a); r++) emit(r, r, '');
      } else if (Math.max(A.a, A.b) === Math.max(B.a, B.b)) {
        const hi = Math.max(A.a, A.b);
        for (let l = Math.min(Math.min(A.a, A.b), Math.min(B.a, B.b)); l <= Math.max(Math.min(A.a, A.b), Math.min(B.a, B.b)); l++) emit(hi, l, A.suf);
      } else {
        const gap = Math.abs(A.a - A.b);
        const hs = [Math.max(A.a, A.b), Math.max(B.a, B.b)];
        for (let h = Math.min(...hs); h <= Math.max(...hs); h++) emit(h, h - gap, A.suf);
      }
      return;
    }
    if (tok.endsWith('+')) {
      const A = cls(tok.slice(0, -1));
      if (!A) return;
      if (A.a === A.b) { for (let r = A.a; r <= 12; r++) emit(r, r, ''); }
      else {
        const hi = Math.max(A.a, A.b), lo = Math.min(A.a, A.b);
        for (let l = lo; l < hi; l++) emit(hi, l, A.suf);
      }
      return;
    }
    const A = cls(tok);
    if (A) emit(A.a, A.b, A.suf);
  }
  function parseRange(str) {
    const out = {};
    for (let tok of (str || '').split(/[\s,]+/)) {
      if (!tok) continue;
      let w = 1; const ci = tok.indexOf(':');
      if (ci >= 0) { w = parseFloat(tok.slice(ci + 1)); tok = tok.slice(0, ci); }
      if (isNaN(w)) w = 1;
      addTok(out, tok, Math.max(0, Math.min(1, w)));
    }
    return out;
  }
  function classCombos(key) {
    const a = RK.indexOf(key[0]), b = RK.indexOf(key[1]), res = [];
    if (a === b) { for (let s1 = 0; s1 < 4; s1++) for (let s2 = s1 + 1; s2 < 4; s2++) res.push([cardId(a, s1), cardId(a, s2)]); }
    else if (key[2] === 's') { for (let s = 0; s < 4; s++) res.push([cardId(a, s), cardId(b, s)]); }
    else { for (let s1 = 0; s1 < 4; s1++) for (let s2 = 0; s2 < 4; s2++) if (s1 !== s2) res.push([cardId(a, s1), cardId(b, s2)]); }
    return res;
  }
  function rangeCombos(range, dead) {
    const d = new Set(dead || []), out = [];
    for (const k in range) {
      const w = range[k]; if (w <= 0) continue;
      for (const [a, b] of classCombos(k)) if (!d.has(a) && !d.has(b)) out.push({ a, b, w, key: k });
    }
    return out;
  }
  function rangeToString(range) {
    return Object.keys(range).filter((k) => range[k] > 0).map((k) => (range[k] < 1 ? k + ':' + (+range[k].toFixed(2)) : k)).join(',');
  }
  const comboCount = (k) => (k.length === 2 ? 6 : k[2] === 's' ? 4 : 12);
  function rangePct(range) {
    let n = 0; for (const k in range) n += range[k] * comboCount(k);
    return (100 * n) / 1326;
  }
  /* grade 13x13: linha i / coluna j, A=0 ... 2=12 */
  function gridKey(i, j) {
    const a = 12 - i, b = 12 - j;
    if (i === j) return RK[a] + RK[a];
    return i < j ? RK[a] + RK[b] + 's' : RK[b] + RK[a] + 'o';
  }
  const ALL_KEYS = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) ALL_KEYS.push(gridKey(i, j));

  /* ---------- RNG / baralho ---------- */
  const rnd = Math.random;
  function deckWithout(dead) {
    const d = new Set(dead), out = [];
    for (let i = 0; i < 52; i++) if (!d.has(i)) out.push(i);
    return out;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- equity Monte Carlo ---------- */
  function pickW(cum, total) {
    const x = rnd() * total; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] >= x) hi = m; else lo = m + 1; }
    return lo;
  }
  function cumOf(combos) { let t = 0; const c = combos.map((x) => (t += x.w)); return [c, t]; }
  /* hero: array de combos {a,b,w}; vill idem. Retorna {win,tie,lose,eq} */
  function equity(hero, vill, board, iters) {
    board = board || [];
    const dead = new Set(board);
    hero = hero.filter((c) => !dead.has(c.a) && !dead.has(c.b));
    vill = vill.filter((c) => !dead.has(c.a) && !dead.has(c.b));
    if (!hero.length || !vill.length) return null;
    const [hc, ht] = cumOf(hero), [vc, vt] = cumOf(vill);
    const need = 5 - board.length;
    let win = 0, tie = 0, lose = 0, n = 0;
    const used = new Uint8Array(52);
    iters = iters || 20000;
    for (let it = 0; it < iters; it++) {
      const h = hero[pickW(hc, ht)], v = vill[pickW(vc, vt)];
      if (h.a === v.a || h.a === v.b || h.b === v.a || h.b === v.b) continue;
      used.fill(0);
      used[h.a] = used[h.b] = used[v.a] = used[v.b] = 1;
      for (const x of board) used[x] = 1;
      const bd = board.slice();
      for (let k = 0; k < need; k++) { let c; do { c = (rnd() * 52) | 0; } while (used[c]); used[c] = 1; bd.push(c); }
      const hs = evaluate([h.a, h.b, ...bd]), vs = evaluate([v.a, v.b, ...bd]);
      if (hs > vs) win++; else if (hs < vs) lose++; else tie++;
      n++;
    }
    if (!n) return null;
    return { win: win / n, tie: tie / n, lose: lose / n, eq: (win + tie / 2) / n, n };
  }
  /* equity exata no river de uma mão contra lista de combos */
  function equityRiverExact(hero2, vill, board) {
    const hs = evaluate([hero2[0], hero2[1], ...board]);
    let w = 0, t = 0, l = 0;
    for (const v of vill) {
      if (v.a === hero2[0] || v.a === hero2[1] || v.b === hero2[0] || v.b === hero2[1]) continue;
      const vs = evaluate([v.a, v.b, ...board]);
      if (hs > vs) w += v.w; else if (hs < vs) l += v.w; else t += v.w;
    }
    const T = w + t + l;
    return T ? { win: w / T, tie: t / T, lose: l / T, eq: (w + t / 2) / T } : null;
  }

  G.PK = {
    RK, SU, SUIT_SYM, cardId, cardStr, parseCard, parseCards, evaluate, CAT, catOf,
    parseRange, rangeCombos, classCombos, rangeToString, rangePct, comboCount, gridKey, ALL_KEYS,
    deckWithout, shuffle, equity, equityRiverExact, rnd,
  };
})(typeof window !== 'undefined' ? window : globalThis);
