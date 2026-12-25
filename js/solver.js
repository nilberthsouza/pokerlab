/* Mini-solver de river: CFR+ vetorizado, 2 jogadores (0=OOP, 1=IP), árvore com bets/raises configuráveis.
   Showdown em O(n+m) com remoção de cartas (blockers). Suporta "lock" do IP (perfil exploitável). */
(function (G) {
  class RiverSolver {
    constructor(cfg) {
      this.cfg = cfg;
      const board = cfg.board;
      this.P0 = cfg.pot; this.S = cfg.stack;
      this.H = [cfg.oop, cfg.ip].map((combos) => {
        const n = combos.length, a = new Int8Array(n), b = new Int8Array(n), w = new Float64Array(n), str = new Int32Array(n);
        combos.forEach((c, i) => { a[i] = c.a; b[i] = c.b; w[i] = c.w; str[i] = PK.evaluate([c.a, c.b, ...board]); });
        return { n, a, b, w, str, combos };
      });
      this.prep();
      this.nodes = [];
      this.root = this.build();
      this.iter = 0;
      this.lockPlayer = -1;
    }
    prep() {
      const [A, B] = this.H;
      for (const X of [A, B]) {
        X.sorted = Array.from({ length: X.n }, (_, i) => i).sort((i, j) => X.str[i] - X.str[j]);
      }
      [[A, B], [B, A]].forEach(([X, Y]) => {
        X.less = new Int32Array(X.n); X.le = new Int32Array(X.n); X.same = new Int32Array(X.n).fill(-1);
        let p1 = 0, p2 = 0;
        for (let k = 0; k < X.n; k++) {
          const s = X.str[X.sorted[k]];
          while (p1 < Y.n && Y.str[Y.sorted[p1]] < s) p1++;
          while (p2 < Y.n && Y.str[Y.sorted[p2]] <= s) p2++;
          X.less[k] = p1; X.le[k] = p2;
        }
        const map = new Map();
        for (let j = 0; j < Y.n; j++) map.set(Math.min(Y.a[j], Y.b[j]) * 64 + Math.max(Y.a[j], Y.b[j]), j);
        for (let i = 0; i < X.n; i++) { const j = map.get(Math.min(X.a[i], X.b[i]) * 64 + Math.max(X.a[i], X.b[i])); if (j !== undefined) X.same[i] = j; }
      });
    }
    /* ---------- árvore ---------- */
    build() {
      const cfg = this.cfg, P0 = this.P0, S = this.S, nodes = this.nodes;
      const mk = (n) => { n.id = nodes.length; nodes.push(n); return n; };
      const sd = (c) => mk({ type: 'sd', payoff: P0 / 2 + c[0] });
      const fmt = (x) => +x.toFixed(2);
      const self = this;
      function act(player, c, raises, checked) {
        const opp = 1 - player, facing = c[opp] - c[player], potNow = P0 + c[0] + c[1];
        const node = mk({ type: 'act', player, actions: [], c: c.slice(), potNow });
        const seen = new Set();
        if (facing <= 0) {
          if (player === 0) node.actions.push({ label: 'Check', kind: 'check', child: act(1, c, 0, true) });
          else node.actions.push({ label: 'Check', kind: 'check', child: sd(c) });
          const tos = [];
          for (const f of cfg.bets) {
            let to = c[player] + f * potNow, label = `Bet ${Math.round(f * 100)}%`;
            if (to >= S * 0.85) { to = S; label = 'All-in'; }
            tos.push([to, label]);
          }
          if (cfg.allin) tos.push([S, 'All-in']);
          tos.sort((x, y) => x[0] - y[0]);
          for (const [to, label] of tos) {
            const key = fmt(to); if (seen.has(key) || to - c[player] < 0.01 * potNow) continue; seen.add(key);
            const c2 = c.slice(); c2[player] = to;
            node.actions.push({ label: label === 'All-in' ? `All-in ${fmt(to)}` : `${label} (${fmt(to - c[player])})`, kind: label === 'All-in' ? 'allin' : 'bet', amount: to, child: act(opp, c2, 1, false) });
          }
        } else {
          node.actions.push({ label: 'Fold', kind: 'fold', child: mk({ type: 'fold', folder: player, payoff: P0 / 2 + c[player] }) });
          const c3 = c.slice(); c3[player] = Math.min(c[opp], S);
          node.actions.push({ label: 'Call', kind: 'call', child: sd(c3) });
          if (cfg.raise !== 'none' && raises < 2 && c[opp] < S) {
            const tos = [];
            if (cfg.raise === 'pot' && raises === 1) {
              let to = c[opp] + (P0 + 2 * c[opp]);
              tos.push(to >= S * 0.85 ? [S, 'All-in'] : [to, 'Raise']);
            }
            tos.push([S, 'All-in']);
            for (const [to, kind] of tos) {
              const key = fmt(to); if (seen.has(key) || to <= c[opp]) continue; seen.add(key);
              const c2 = c.slice(); c2[player] = to;
              node.actions.push({ label: kind === 'All-in' ? `All-in ${fmt(to)}` : `Raise ${fmt(to)}`, kind: kind === 'All-in' ? 'allin' : 'raise', amount: to, child: act(opp, c2, raises + 1, false) });
            }
          }
        }
        const n = self.H[player].n;
        node.reg = new Float64Array(node.actions.length * n);
        node.ss = new Float64Array(node.actions.length * n);
        return node;
      }
      return act(0, [0, 0], 0, false);
    }
    /* ---------- vetores terminais ---------- */
    validSum(p, ro) {
      const X = this.H[p], Y = this.H[1 - p], S = new Float64Array(52);
      let tot = 0;
      for (let j = 0; j < Y.n; j++) { const r = ro[j]; tot += r; S[Y.a[j]] += r; S[Y.b[j]] += r; }
      const out = new Float64Array(X.n);
      for (let i = 0; i < X.n; i++) { const s = X.same[i]; out[i] = tot - S[X.a[i]] - S[X.b[i]] + (s >= 0 ? ro[s] : 0); }
      return out;
    }
    showdown(p, ro, payoff) {
      const X = this.H[p], Y = this.H[1 - p], n = X.n;
      const S = new Float64Array(52), cA = new Float64Array(52), cB = new Float64Array(52);
      let tot = 0, cumA = 0, cumB = 0, p1 = 0, p2 = 0;
      for (let j = 0; j < Y.n; j++) { const r = ro[j]; tot += r; S[Y.a[j]] += r; S[Y.b[j]] += r; }
      const out = new Float64Array(n);
      for (let k = 0; k < n; k++) {
        const i = X.sorted[k], a = X.a[i], b = X.b[i];
        while (p1 < X.less[k]) { const j = Y.sorted[p1++], r = ro[j]; cumA += r; cA[Y.a[j]] += r; cA[Y.b[j]] += r; }
        while (p2 < X.le[k]) { const j = Y.sorted[p2++], r = ro[j]; cumB += r; cB[Y.a[j]] += r; cB[Y.b[j]] += r; }
        const s = X.same[i], rs = s >= 0 ? ro[s] : 0;
        const less = cumA - cA[a] - cA[b];
        const le = cumB - cB[a] - cB[b] + rs;
        const valid = tot - S[a] - S[b] + rs;
        out[i] = payoff * (less - (valid - le));
      }
      return out;
    }
    /* ---------- estratégias ---------- */
    regretStrat(node, n) {
      const nA = node.actions.length, reg = node.reg, out = new Float64Array(nA * n);
      for (let h = 0; h < n; h++) {
        let s = 0;
        for (let a = 0; a < nA; a++) s += reg[a * n + h];
        if (s > 0) for (let a = 0; a < nA; a++) out[a * n + h] = reg[a * n + h] / s;
        else for (let a = 0; a < nA; a++) out[a * n + h] = 1 / nA;
      }
      return out;
    }
    avgStrat(node, n) {
      const nA = node.actions.length, ss = node.ss, out = new Float64Array(nA * n);
      for (let h = 0; h < n; h++) {
        let s = 0;
        for (let a = 0; a < nA; a++) s += ss[a * n + h];
        if (s > 0) for (let a = 0; a < nA; a++) out[a * n + h] = ss[a * n + h] / s;
        else for (let a = 0; a < nA; a++) out[a * n + h] = 1 / nA;
      }
      return out;
    }
    stratFor(node, mode, useLock) {
      const n = this.H[node.player].n;
      if (useLock && node.player === this.lockPlayer && node.lockS) return node.lockS;
      return mode === 'train' ? this.regretStrat(node, n) : this.avgStrat(node, n);
    }
    walk(node, p, rs, ro, mode, t, useLock) {
      const X = this.H[p];
      if (node.type === 'fold') {
        const v = this.validSum(p, ro), m = (node.folder === p ? -1 : 1) * node.payoff;
        for (let i = 0; i < v.length; i++) v[i] *= m;
        return v;
      }
      if (node.type === 'sd') return this.showdown(p, ro, node.payoff);
      const nA = node.actions.length, pl = node.player, n = this.H[pl].n;
      const strat = this.stratFor(node, mode, useLock);
      if (pl === p) {
        const vs = [];
        for (let a = 0; a < nA; a++) {
          const r2 = new Float64Array(n);
          for (let h = 0; h < n; h++) r2[h] = rs[h] * strat[a * n + h];
          vs.push(this.walk(node.actions[a].child, p, r2, ro, mode, t, useLock));
        }
        const v = new Float64Array(n);
        if (mode === 'br') {
          for (let h = 0; h < n; h++) { let m = -Infinity; for (let a = 0; a < nA; a++) if (vs[a][h] > m) m = vs[a][h]; v[h] = m; }
          return v;
        }
        for (let a = 0; a < nA; a++) for (let h = 0; h < n; h++) v[h] += strat[a * n + h] * vs[a][h];
        if (mode === 'train') {
          for (let a = 0; a < nA; a++) for (let h = 0; h < n; h++) {
            const k = a * n + h;
            const r = node.reg[k] + vs[a][h] - v[h];
            node.reg[k] = r > 0 ? r : 0;
            node.ss[k] += t * rs[h] * strat[k];
          }
        }
        return v;
      }
      const v = new Float64Array(X.n), O = this.H[pl];
      for (let a = 0; a < nA; a++) {
        const r2 = new Float64Array(O.n);
        for (let h = 0; h < O.n; h++) r2[h] = ro[h] * strat[a * O.n + h];
        const va = this.walk(node.actions[a].child, p, rs, r2, mode, t, useLock);
        for (let i = 0; i < v.length; i++) v[i] += va[i];
      }
      return v;
    }
    run(iters) {
      const w0 = this.H[0].w, w1 = this.H[1].w;
      for (let k = 0; k < iters; k++) {
        this.iter++;
        this.walk(this.root, 0, w0, w1, 'train', this.iter, true);
        if (this.lockPlayer !== 1) this.walk(this.root, 1, w1, w0, 'train', this.iter, true);
      }
    }
    /* ---------- lock ---------- */
    setLock(prof) {
      if (!prof) { this.lockPlayer = -1; return; }
      this.lockPlayer = 1;
      const X = this.H[1], idx = Array.from({ length: X.n }, (_, i) => i).sort((i, j) => X.str[j] - X.str[i]);
      let W = 0; for (let i = 0; i < X.n; i++) W += X.w[i];
      const pct = new Float64Array(X.n); let cum = 0;
      for (const i of idx) { pct[i] = (cum + X.w[i] / 2) / W; cum += X.w[i]; }
      for (const node of this.nodes) {
        if (node.type !== 'act' || node.player !== 1) continue;
        const nA = node.actions.length, n = X.n, s = new Float64Array(nA * n);
        const kinds = node.actions.map((a) => a.kind);
        if (kinds.includes('fold')) {
          const fi = kinds.indexOf('fold'), ci = kinds.indexOf('call');
          for (let h = 0; h < n; h++) s[(pct[h] < prof.callPct ? ci : fi) * n + h] = 1;
        } else {
          const bets = kinds.map((k, i) => (k === 'bet' || k === 'allin' ? i : -1)).filter((i) => i >= 0);
          const ci = kinds.indexOf('check');
          const bi = bets.length ? bets[Math.min(bets.length - 1, Math.floor(bets.length / 2))] : -1;
          for (let h = 0; h < n; h++) {
            const bet = bi >= 0 && (pct[h] < prof.valuePct || pct[h] > 1 - prof.bluffPct);
            s[(bet ? bi : ci) * n + h] = 1;
          }
        }
        node.lockS = s;
      }
    }
    /* ---------- métricas ---------- */
    norm() {
      const v = this.validSum(0, this.H[1].w); let N = 0;
      for (let i = 0; i < this.H[0].n; i++) N += this.H[0].w[i] * v[i];
      return N;
    }
    ev(p, useLock) {
      const w = [this.H[0].w, this.H[1].w], v = this.walk(this.root, p, w[p], w[1 - p], 'eval', 0, useLock);
      let s = 0; for (let i = 0; i < v.length; i++) s += w[p][i] * v[i];
      return s / this.norm();
    }
    exploitability() {
      const w = [this.H[0].w, this.H[1].w], N = this.norm(); let tot = 0;
      for (let p = 0; p < 2; p++) {
        const v = this.walk(this.root, p, w[p], w[1 - p], 'br', 0, false);
        let s = 0; for (let i = 0; i < v.length; i++) s += w[p][i] * v[i];
        tot += s / N;
      }
      return tot / 2;
    }
    /* ---------- leitura p/ interface ---------- */
    fillReach() {
      const go = (node, r0, r1) => {
        if (node.type !== 'act') return;
        node.rs = [r0, r1][node.player];
        const n = this.H[node.player].n, st = this.stratFor(node, 'avg', true);
        node.strat = st;
        node.actions.forEach((ac, a) => {
          const r = new Float64Array(n);
          for (let h = 0; h < n; h++) r[h] = node.rs[h] * st[a * n + h];
          go(ac.child, node.player === 0 ? r : r0, node.player === 1 ? r : r1);
        });
      };
      go(this.root, this.H[0].w, this.H[1].w);
    }
    summary(node) {
      const X = this.H[node.player], n = X.n, nA = node.actions.length;
      const cells = {}; const tot = new Float64Array(nA); let R = 0;
      for (let i = 0; i < n; i++) {
        const key = X.combos[i].key, r = node.rs[i];
        const c = cells[key] || (cells[key] = { reach: 0, n: 0, f: new Float64Array(nA) });
        c.n += X.w[i]; c.reach += r;
        for (let a = 0; a < nA; a++) { c.f[a] += r * node.strat[a * n + i]; tot[a] += r * node.strat[a * n + i]; }
        R += r;
      }
      for (const k in cells) { const c = cells[k]; if (c.reach > 1e-9) for (let a = 0; a < nA; a++) c.f[a] /= c.reach; c.share = c.n ? c.reach / c.n : 0; }
      return { cells, freq: Array.from(tot, (x) => (R ? x / R : 0)), player: node.player };
    }
  }
  G.RiverSolver = RiverSolver;
})(typeof window !== 'undefined' ? window : globalThis);
