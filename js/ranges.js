/* Ranges de preflop: 6-max, 100bb, open 2.5x (SB 3x). Aproximações de ranges de solver publicados. */
(function (G) {
  const HAND_ORDER = ["AA","KK","QQ","JJ","TT","99","88","AKs","AKo","AQs","AJs","77","ATs","66","KQs","AQo","KJs","AJo","ATo","A9s","A8s","KTs","KQo","KJo","A6s","A7s","A9o","QJs","K9s","A8o","KTo","K8s","A5o","QTs","55","A5s","A3s","A6o","A4s","A7o","QTo","K9o","K7s","QJo","Q9s","A4o","K6s","44","A2s","Q8s","K5s","JTs","J9s","A3o","A2o","K8o","K4s","K7o","Q9o","JTo","Q6s","K3s","J9o","J8s","K6o","Q7s","33","T9s","K4o","K2s","Q5s","Q8o","K5o","J7s","K2o","Q7o","Q4s","T8s","J6s","Q3s","J8o","K3o","T9o","J5s","98s","Q6o","T7s","Q5o","J4s","J7o","Q2s","Q4o","T6s","T8o","22","T7o","97s","J6o","J2s","J5o","Q3o","98o","J3s","Q2o","T5s","87s","86s","J4o","T4s","97o","96s","95s","T6o","T3s","T2s","76s","J2o","J3o","87o","96o","84s","85s","T5o","93s","86o","94s","T3o","75s","65s","76o","T4o","95o","92s","74s","64s","82s","T2o","85o","83s","54s","94o","93o","84o","92o","53s","73s","75o","54o","65o","63s","83o","43s","74o","72s","64o","82o","62s","32s","52s","53o","63o","42s","73o","43o","62o","52o","42o","72o","32o"];

  /* top X% (por combos) a partir da ordenação por equity vs. aleatório */
  function topPct(pct) {
    const out = {}; let n = 0; const lim = pct / 100 * 1326;
    for (const k of HAND_ORDER) { if (n >= lim) break; out[k] = 1; n += PK.comboCount(k); }
    return out;
  }

  const POS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
  const RFI = {
    UTG: '44+,22-33:0.5,A9s+,A8s:0.5,A5s-A3s,A2s:0.5,KTs+,K9s:0.5,QTs+,JTs,T9s,98s,87s,76s,65s,AJo+,ATo:0.4,KQo',
    HJ: '22+,A8s+,A7s:0.5,A5s-A2s,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,65s,54s:0.5,ATo+,KJo+,KTo:0.4,QJo',
    CO: '22+,A2s+,K7s+,Q9s+,J8s+,T8s+,97s+,86s+,76s,65s,54s,ATo+,A9o:0.5,KTo+,QTo+,JTo',
    BTN: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,54s,43s,A2o+,K8o+,K7o:0.5,Q9o+,J9o+,T9o,98o,87o:0.5',
    SB: '22+,A2s+,K2s+,Q5s+,J7s+,T7s+,97s+,86s+,76s,65s,54s,A2o+,K9o+,Q9o+,J9o+,T9o,98o:0.5',
  };
  /* Enfrentando open: [hero][opener] = {three, call}. 3bet tem prioridade; resto da frequência vai pro call. */
  const VS_OPEN = {
    HJ: {
      UTG: { three: 'QQ+,AKs,AKo', call: '77-JJ,AQs,AJs,KQs,JTs:0.5,AQo:0.3' },
    },
    CO: {
      UTG: { three: 'QQ+,AKs,AKo,A5s:0.5', call: '77-JJ,AQs,AJs,KQs,QJs:0.5,JTs,T9s:0.5,AQo:0.5' },
      HJ: { three: 'QQ+,AKs,AKo,A5s-A4s:0.5', call: '66-JJ,ATs+,KQs,KJs,QJs,JTs,T9s,98s:0.5,AQo:0.5' },
    },
    BTN: {
      UTG: { three: 'QQ+,AKs,AKo,A5s:0.5', call: '66-JJ,ATs+,KQs,KJs,QJs,JTs,T9s,98s,87s:0.5,AQo:0.5' },
      HJ: { three: 'QQ+,AKs,AKo,A5s-A4s,KQs:0.2', call: '55-JJ,ATs+,A9s:0.4,KJs+,QJs,JTs,T9s,98s,87s,76s,AQo,AJo:0.4,KQo:0.5' },
      CO: { three: 'JJ+,AQs+,AKo,AQo:0.5,A5s-A3s,KQs:0.4', call: '44-TT,A9s+,KTs+,QTs+,J9s+,T9s,98s,87s,76s,65s,AJo,AQo:0.5,KQo,KJo:0.5' },
    },
    SB: {
      UTG: { three: 'QQ+,AKs,AKo,A5s:0.5', call: '77-JJ,AQs,AJs,KQs,KJs:0.5,QJs:0.5,JTs:0.5,T9s:0.5,AQo:0.5' },
      HJ: { three: 'QQ+,AKs,AKo,A5s-A4s,KQs:0.3', call: '77-JJ,ATs+,KQs,KJs,QJs,JTs,T9s:0.5,AQo,98s:0.3' },
      CO: { three: 'JJ+,AQs+,AKo,AQo:0.4,A5s-A3s,KQs:0.4,76s:0.3', call: '66-TT,ATs-AJs,KQs,KJs,QJs,JTs,T9s,98s:0.5,AQo,AJo:0.4' },
      BTN: { three: 'TT+,AJs+,AQo+,AJo:0.3,A5s-A2s,KQs,QJs:0.3,JTs:0.3,76s:0.5,65s:0.5', call: '55-99,ATs,A9s,KJs,KTs,QJs,QTs,JTs,T9s,98s,87s:0.5,AJo:0.7,KQo' },
    },
    BB: {
      UTG: { three: 'QQ+,AKs,AKo,A5s:0.5,A4s:0.5', call: '22-JJ,A2s+,K9s+,Q9s+,J9s+,T9s,T8s,98s,97s:0.5,87s,86s:0.5,76s,75s:0.5,65s,64s:0.4,54s,AJo-AQo,ATo:0.5,KQo,KJo:0.5,QJo:0.5' },
      HJ: { three: 'QQ+,AKs,AKo,A5s:0.6,A4s:0.6', call: '22-JJ,A2s+,K8s+,Q9s+,J8s+,T8s+,97s+,86s+,76s,75s,65s,64s,54s,ATo+,A9o:0.4,KQo,KJo,KTo:0.5,QJo,QTo:0.4,JTo:0.4' },
      CO: { three: 'JJ+,AQs+,AKo,A5s-A4s,KQs:0.3', call: '22-TT,A2s+,K6s+,Q8s+,J8s+,T7s+,96s+,85s+,75s+,64s+,53s+,43s,A8o+,KTo+,QTo+,JTo,T9o:0.5' },
      BTN: { three: 'TT+,AQs+,AKo,AQo:0.4,A5s-A3s,KQs,76s,65s', call: '22-99,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,74s+,64s+,53s+,43s,A2o+,K8o+,Q9o+,J9o+,T8o+,98o,87o' },
      SB: { three: '99+,AJs+,AQo+,A5s-A2s,KQs,K9s:0.5', call: '22-88,A2s+,K2s+,Q2s+,J4s+,T6s+,95s+,85s+,74s+,64s+,53s+,43s,A2o+,K5o+,Q8o+,J8o+,T8o+,97o+,87o,76o:0.5' },
    },
  };
  /* Abriu e levou 3bet: [hero] = {four, call} (hero só entra com mãos do próprio RFI) */
  const VS_3BET = {
    UTG: { four: 'AA,KK,AKs,AKo:0.5,A5s:0.4,A4s:0.4', call: '88-QQ,AQs,AJs:0.6,KQs:0.6,AKo:0.5,JTs:0.4' },
    HJ: { four: 'KK+,AKs,AKo:0.6,A5s:0.5,A4s:0.4', call: '77-QQ,AQs,AJs,ATs:0.5,KQs,KJs:0.5,QJs:0.4,JTs,T9s:0.4,AQo:0.5,AKo:0.4' },
    CO: { four: 'QQ+,AKs,AKo,A5s-A4s:0.5', call: '55-JJ,AQs,AJs,ATs,KQs,KJs,QJs,JTs,T9s,98s:0.5,AQo:0.6' },
    BTN: { four: 'QQ+,AKs,AKo,A5s-A2s:0.6', call: '44-JJ,ATs+,A9s,KTs+,QTs+,J9s+,T9s,98s,87s,76s,65s:0.5,AQo,AJo:0.5,KQo:0.5' },
    SB: { four: 'QQ+,AKs,AKo,A5s-A3s:0.5', call: '22-JJ,A2s+,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,65s,54s,AJo,AQo,KQo,KJo:0.5,QJo:0.3' },
  };

  const parsed = {
    RFI: {}, VS_OPEN: {}, VS_3BET: {},
  };
  for (const p in RFI) parsed.RFI[p] = PK.parseRange(RFI[p]);
  for (const h in VS_OPEN) { parsed.VS_OPEN[h] = {}; for (const o in VS_OPEN[h]) parsed.VS_OPEN[h][o] = { three: PK.parseRange(VS_OPEN[h][o].three), call: PK.parseRange(VS_OPEN[h][o].call) }; }
  for (const h in VS_3BET) parsed.VS_3BET[h] = { four: PK.parseRange(VS_3BET[h].four), call: PK.parseRange(VS_3BET[h].call) };

  /* Frequências de ação por mão num cenário -> {raise, call, fold} */
  function freqs(sc, key) {
    if (sc.type === 'rfi') { const r = Math.min(1, parsed.RFI[sc.hero][key] || 0); return { raise: r, call: 0, fold: 1 - r }; }
    if (sc.type === 'vsopen') {
      const d = parsed.VS_OPEN[sc.hero][sc.opener];
      const r = d.three[key] || 0, c = Math.min(d.call[key] || 0, 1 - r);
      return { raise: r, call: c, fold: 1 - r - c };
    }
    const d = parsed.VS_3BET[sc.hero];
    const inOpen = parsed.RFI[sc.hero][key] || 0;
    if (!inOpen) return { raise: 0, call: 0, fold: 1, na: true };
    const r = d.four[key] || 0, c = Math.min(d.call[key] || 0, 1 - r);
    return { raise: r, call: c, fold: 1 - r - c };
  }
  function scenarioList() {
    const l = [];
    for (const p of ['UTG', 'HJ', 'CO', 'BTN', 'SB']) l.push({ type: 'rfi', hero: p });
    for (const h in VS_OPEN) for (const o in VS_OPEN[h]) l.push({ type: 'vsopen', hero: h, opener: o });
    for (const h in VS_3BET) l.push({ type: 'vs3bet', hero: h });
    return l;
  }
  const scName = (s) => s.type === 'rfi' ? `${s.hero} · abrir (RFI)` : s.type === 'vsopen' ? `${s.hero} vs open ${s.opener}` : `${s.hero} abriu, levou 3-bet`;
  const scDesc = (s) => s.type === 'rfi' ? `Todos foldaram até você no ${s.hero}. Stack 100bb.` : s.type === 'vsopen' ? `${s.opener} abre 2.5bb. Você está no ${s.hero}. Stacks 100bb.` : `Você abriu no ${s.hero} (2.5bb) e o vilão deu 3-bet (~8bb). Stacks 100bb.`;
  const scLabels = (s) => s.type === 'rfi' ? ['Fold', null, 'Raise'] : s.type === 'vsopen' ? ['Fold', 'Call', '3-bet'] : ['Fold', 'Call', '4-bet'];

  G.RG = { HAND_ORDER, topPct, POS, RFI, VS_OPEN, VS_3BET, parsed, freqs, scenarioList, scName, scDesc, scLabels };
})(typeof window !== 'undefined' ? window : globalThis);
