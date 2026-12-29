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
      UTG: { three: 'QQ+,AKs,AKo,JJ:0.3,AQs:0.3,A5s:0.6,A4s:0.3,KQs:0.2', call: '66-JJ,AQs,AJs,ATs:0.5,KQs,KJs:0.5,QJs:0.5,JTs,T9s:0.5,98s:0.3,AQo:0.5' },
    },
    CO: {
      UTG: { three: 'QQ+,AKs,AKo,JJ:0.3,AQs:0.3,A5s:0.6,A4s:0.3,KQs:0.2', call: '55-JJ,AQs,AJs,ATs:0.6,KQs,KJs:0.6,QJs,JTs,T9s,98s:0.5,87s:0.3,AQo:0.6,KQo:0.2' },
      HJ: { three: 'QQ+,AKs,AKo,JJ:0.4,AQs:0.4,A5s-A4s:0.6,KQs:0.3,AQo:0.2', call: '55-JJ,AQs,AJs,ATs,A9s:0.3,KQs,KJs,KTs:0.5,QJs,QTs:0.5,JTs,T9s,98s,87s:0.5,76s:0.3,AQo:0.6,AJo:0.3,KQo:0.4' },
    },
    BTN: {
      UTG: { three: 'QQ+,AKs,AKo,JJ:0.3,AQs:0.4,A5s:0.7,A4s:0.4,KQs:0.2', call: '44-JJ,AQs,AJs,ATs,A9s:0.3,KQs,KJs,KTs:0.6,QJs,QTs:0.6,JTs,J9s:0.4,T9s,98s,87s,76s:0.6,65s:0.4,AQo:0.7,AJo:0.3,KQo:0.4' },
      HJ: { three: 'JJ+,TT:0.3,AQs+,AKo,AQo:0.3,A5s-A4s:0.8,A3s:0.3,KQs:0.4', call: '44-TT,AQs:0.3,AJs,ATs,A9s,A8s:0.4,KQs,KJs,KTs,K9s:0.3,QJs,QTs,JTs,J9s,T9s,T8s:0.4,98s,97s:0.3,87s,76s,65s,54s:0.4,AQo:0.7,AJo,ATo:0.4,KQo,KJo:0.5,QJo:0.2' },
      CO: { three: 'TT+,AQs+,AJs:0.5,AKo,AQo:0.6,A9s:0.3,A8s:0.2,A5s-A2s:0.9,KQs:0.7,KJs:0.5,K9s:0.4,QJs:0.4,Q9s:0.2,JTs:0.3,J9s:0.2,T9s:0.4,98s:0.4,87s:0.4,76s:0.6,65s:0.5,54s:0.3', call: '22-99,AJs:0.5,ATs-A8s,A7s:0.6,KQs:0.3,KJs:0.5,KTs,K9s:0.6,K8s:0.4,QJs:0.6,QTs,Q9s:0.5,Q8s:0.3,JTs:0.7,J9s:0.8,J8s:0.5,T9s:0.6,T8s,T7s:0.4,98s:0.6,97s,96s:0.4,87s:0.6,86s,85s:0.3,76s:0.4,75s,64s:0.4,65s:0.5,54s:0.7,53s:0.4,43s:0.3,AQo:0.4,AJo,ATo,A9o:0.4,A8o:0.2,KQo,KJo,KTo,K9o:0.3,QJo,QTo:0.5,Q9o:0.3,JTo,J9o:0.3,T9o:0.3,98o:0.2' },
    },
    SB: {
      UTG: { three: 'QQ+,AKs,AKo,JJ:0.3,AQs:0.4,A5s:0.7,A4s:0.5,KQs:0.3', call: '99-JJ,88-77:0.4,AQs:0.6,AJs,KQs:0.6,KJs:0.3,QJs:0.3,JTs:0.5,AQo:0.5' },
      HJ: { three: 'JJ+,TT:0.3,AQs+,AKo,AQo:0.2,A5s-A3s:0.6,KQs:0.4', call: '77-TT,AJs,ATs,KQs:0.5,KJs:0.5,QJs,JTs,T9s:0.5,AQo:0.5' },
      CO: { three: 'TT+,AQs+,AJs:0.4,AKo,AQo:0.5,A5s-A2s:0.7,KQs:0.5,KJs:0.2,76s:0.4,65s:0.3', call: '66-99,AJs:0.6,ATs-A9s:0.6,KQs:0.5,KJs,KTs:0.5,QJs,JTs,T9s,98s:0.5,AQo:0.5,AJo:0.3,KQo:0.4' },
      BTN: { three: '99+,AJs+,ATs:0.5,A9s:0.5,AQo+,AJo:0.5,KQs,KQo:0.4,KJs:0.4,QJs:0.5,JTs:0.5,T9s:0.4,98s:0.3,87s:0.5,76s,65s,54s:0.5,A5s-A2s', call: '55-88,ATs:0.5,A9s:0.5,KJs:0.6,KTs,QJs:0.5,QTs:0.7,JTs:0.5,T9s:0.5,98s:0.5,AJo:0.5,ATo:0.5,KQo:0.6' },
    },
    BB: {
      UTG: { three: 'QQ+,AKs,AKo,JJ:0.3,AQs:0.3,A5s:0.7,A4s:0.6,KQs:0.4', call: '22-JJ,A2s+,K7s+,Q8s+,J8s+,T7s+,97s+,86s+,75s+,65s,64s,54s,53s:0.5,ATo+,A9o:0.5,KJo+,KTo:0.5,QJo,QTo:0.4,JTo:0.4' },
      HJ: { three: 'JJ+,TT:0.3,AQs+,AKo,AQo:0.3,A5s-A4s,A3s:0.4,KQs:0.5,KJs:0.2,76s:0.2', call: '22-TT,A2s+,K6s+,Q7s+,J7s+,T7s+,96s+,85s+,75s+,64s+,53s+,A8o+,A7o:0.5,KTo+,K9o:0.5,QTo+,JTo,T9o:0.5,98o:0.3' },
      CO: { three: 'TT+,99:0.3,AQs+,AJs:0.5,AKo,AQo:0.6,A5s-A2s:0.8,KQs,KJs:0.3,QJs:0.2,K9s:0.3,76s:0.5,65s:0.4,54s:0.3', call: '22-99,A2s+,K4s+,Q6s+,J7s+,T6s+,95s+,85s+,74s+,64s+,53s+,43s,A5o+,A4o:0.5,K9o+,Q9o+,J9o+,T8o+,98o,87o:0.5' },
      BTN: { three: '99+,88:0.4,AJs+,ATs:0.4,AQo+,AJo:0.6,KQs,KQo:0.3,A5s-A2s,K9s:0.5,K8s:0.3,QJs:0.5,JTs:0.4,98s:0.3,87s:0.5,76s,65s,54s:0.6', call: '22-88,A2s+,K2s+,Q2s+,J4s+,T5s+,95s+,84s+,74s+,63s+,53s+,43s,A2o+,K6o+,Q8o+,J8o+,T8o+,97o+,87o,76o:0.5,65o:0.3' },
      SB: { three: '88+,ATs+,AQo+,AJo:0.6,KQs,KQo:0.4,KJs:0.5,KTs:0.4,A5s-A2s,K9s:0.6,QJs:0.5,JTs:0.5,T9s:0.4,98s:0.4,87s,76s,65s,54s:0.7', call: '22-77,A2s+,K2s+,Q2s+,J2s+,T4s+,94s+,84s+,73s+,63s+,52s+,42s+,32s,A2o+,K4o+,Q7o+,J7o+,T7o+,96o+,86o+,76o,65o:0.5' },
    },
  };
  /* Abriu e levou 3bet: [hero] = {four, call} (hero só entra com mãos do próprio RFI) */
  const VS_3BET = {
    UTG: {
      BB: { four: 'AA,KK,AKs,AKo:0.5,A5s:0.4,A4s:0.4', call: '88-QQ,AQs,AJs:0.6,KQs:0.6,AKo:0.5,JTs:0.4' },
      SB: { four: 'AA,KK,AKs,AKo:0.5,A5s:0.5,A4s:0.4', call: '99-QQ,AQs,AJs:0.5,KQs:0.5,AKo:0.5,JTs:0.2' },
    },
    HJ: {
      BB: { four: 'KK+,AKs,AKo:0.6,A5s:0.5,A4s:0.4', call: '77-QQ,AQs,AJs,ATs:0.5,KQs,KJs:0.5,QJs:0.4,JTs,T9s:0.4,AQo:0.5,AKo:0.4' },
      SB: { four: 'KK+,AKs,AKo:0.6,A5s:0.5,A4s:0.4', call: '88-QQ,AQs,AJs,ATs:0.4,KQs,KJs:0.3,QJs:0.2,JTs:0.7,T9s:0.2,AQo:0.4,AKo:0.4' },
    },
    CO: {
      BB: { four: 'QQ+,AKs,AKo,A5s-A4s:0.5', call: '55-JJ,AQs,AJs,ATs,KQs,KJs,QJs,JTs,T9s,98s:0.5,AQo:0.6' },
      SB: { four: 'QQ+,AKs,AKo,A5s-A4s:0.5', call: '66-JJ,AQs,AJs,ATs:0.7,KQs,KJs:0.8,QJs:0.7,JTs:0.8,T9s:0.6,98s:0.2,AQo:0.5' },
    },
    BTN: {
      BB: { four: 'QQ+,AKs,AKo,JJ:0.2,A5s-A2s:0.6,K9s:0.3', call: '33-JJ,ATs+,A9s-A7s,A6s-A2s:0.4,KTs+,K9s:0.5,QTs+,Q9s:0.4,J9s+,J8s:0.4,T9s,T8s:0.6,98s,97s:0.5,87s,76s,65s,54s:0.5,AQo,AJo,ATo:0.4,KQo,KJo:0.5,QJo:0.3' },
      SB: { four: 'QQ+,AKs,AKo,JJ:0.2,A5s-A2s:0.5,K9s:0.2', call: '44-JJ,ATs+,A9s:0.7,A8s:0.3,A6s-A2s:0.3,KTs+,K9s:0.3,QTs+,Q9s:0.2,J9s+,T9s,T8s:0.4,98s,97s:0.3,87s,76s,65s,54s:0.3,AQo,AJo:0.8,ATo:0.1,KQo,KJo:0.3,QJo:0.2' },
    },
    SB: {
      BB: { four: 'QQ+,AKs,AKo,A5s-A3s:0.5', call: '22-JJ,A2s+,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,65s,54s,AJo,AQo,KQo,KJo:0.5,QJo:0.3' },
    },
  };


  /* Contra limp(s): iso-raise / overlimp (call) / fold. Em jogo de amigos aparece MUITO. */
  const VS_LIMP = {
    CO: { raise: '88+,ATs+,A5s-A2s:0.6,KJs+,QJs,AQo+,AJo:0.5,KQo', call: '22-77,A2s-A9s,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,65s,54s' },
    BTN: { raise: '66+,A2s+,K8s+,Q9s+,J9s+,T9s,98s:0.5,ATo+,KTo+,QJo,QTo:0.4', call: '22-55,K2s-K7s,Q5s+,J7s+,T7s+,96s+,86s+,75s+,64s+,54s,43s,A2o-A9o,K9o,QTo,JTo,T9o,98o' },
    SB: { raise: '77+,A2s+,K9s+,QTs+,JTs,ATo+,KJo+,QJo:0.5', call: '22-66,K2s-K8s,Q5s+,J7s+,T7s+,96s+,86s+,75s+,64s+,54s,A2o-A9o,K9o,KTo,QTo,JTo,T9o,98o,87o' },
    BB: { raise: '77+,A2s+,K8s+,Q9s+,J9s+,T9s,98s,87s,ATo+,KTo+,QJo,QTo:0.5', call: '' },
  };
  /* Você deu 3-bet e levou 4-bet: pool = suas mãos de 3-bet no cenário de referência */
  const VS_4BET = {
    BTN: { ref: 'CO', five: 'KK+,AKs,AKo:0.6,A5s:0.4', call: '99-QQ,AQs,AJs:0.5,KQs:0.4,AKo:0.4,A5s:0.6,A4s:0.4' },
    SB: { ref: 'BTN', five: 'QQ+,AKs,AKo,A5s-A3s:0.5', call: '88-JJ,AQs,AJs:0.5,KQs:0.4,A2s:0.4' },
    BB: { ref: 'BTN', five: 'KK+,AKs,AKo:0.5,A5s:0.4,A4s:0.3', call: '88-QQ,AQs,AJs:0.5,KQs:0.4,AKo:0.5,A3s:0.3' },
  };
  const parsed = {
    RFI: {}, VS_OPEN: {}, VS_3BET: {}, VS_LIMP: {}, VS_4BET: {},
  };
  for (const p in RFI) parsed.RFI[p] = PK.parseRange(RFI[p]);
  for (const h in VS_OPEN) { parsed.VS_OPEN[h] = {}; for (const o in VS_OPEN[h]) parsed.VS_OPEN[h][o] = { three: PK.parseRange(VS_OPEN[h][o].three), call: PK.parseRange(VS_OPEN[h][o].call) }; }
  for (const h in VS_3BET) { parsed.VS_3BET[h] = {}; for (const v in VS_3BET[h]) parsed.VS_3BET[h][v] = { four: PK.parseRange(VS_3BET[h][v].four), call: PK.parseRange(VS_3BET[h][v].call) }; }

  for (const h in VS_LIMP) parsed.VS_LIMP[h] = { raise: PK.parseRange(VS_LIMP[h].raise), call: PK.parseRange(VS_LIMP[h].call) };
  for (const h in VS_4BET) parsed.VS_4BET[h] = { five: PK.parseRange(VS_4BET[h].five), call: PK.parseRange(VS_4BET[h].call) };

  /* percentil de força de cada mão (por combos) para os ajustes de exploit */
  const rankPct = {}; { let n = 0; for (const k of HAND_ORDER) { n += PK.comboCount(k); rankPct[k] = n / 1326; } }
  const BLUFF3 = new Set(['A5s', 'A4s', 'A3s', 'A2s', 'K9s', 'K8s', 'Q9s', '76s', '65s', '54s']);
  const VALUE3 = new Set(['TT', '99', 'AQo', 'AJs', 'KQs', 'KQo', 'AQs', 'JJ']);
  const WIDEN = { CO: 0.36, BTN: 0.6, SB: 0.56 };
  const MODES = { gto: 'GTO (base)', station: 'Mesa paga demais (exploit)', folder: 'Mesa folda demais (exploit)' };
  let mode = 'gto';
  const setMode = (m) => { mode = m; };
  const getMode = () => mode;
  function adjust(sc, key, f) {
    if (mode === 'gto' || f.na) return f;
    let { raise, call, fold } = f;
    if (mode === 'station') {
      if (sc.type === 'vsopen' || sc.type === 'vslimp') {
        if (BLUFF3.has(key) && sc.type === 'vsopen') { const r = raise; raise = 0; fold += r; }
        else if (VALUE3.has(key) && (call > 0 || raise > 0)) { const t = Math.min(1, raise + call); raise = Math.max(raise, 0.7 * t); call = t - raise; fold = 1 - t; }
        else if (sc.type === 'vslimp') { /* iso mais largo por valor: mais raise com mãos que já continuam */ const t = raise + call; if (t > 0 && call > 0 && rankPct[key] < 0.3) { raise = Math.min(1, raise + call * 0.5); call = t - raise; } }
      }
    } else if (mode === 'folder') {
      if (sc.type === 'vsopen' && BLUFF3.has(key) && ['BTN', 'SB', 'BB'].includes(sc.hero)) { const t = Math.min(1, raise + call); raise = Math.max(raise, 0.8); call = Math.max(0, Math.min(call, 1 - raise)); fold = 1 - raise - call; }
      if (sc.type === 'rfi' && WIDEN[sc.hero] && rankPct[key] <= WIDEN[sc.hero] && raise < 1) { raise = Math.max(raise, 0.7); fold = 1 - raise; }
    }
    return { raise, call, fold };
  }
  /* Frequências de ação por mão num cenário -> {raise, call, fold} */
  function freqsBase(sc, key) {
    if (sc.type === 'rfi') { const r = Math.min(1, parsed.RFI[sc.hero][key] || 0); return { raise: r, call: 0, fold: 1 - r }; }
    if (sc.type === 'vsopen') {
      const d = parsed.VS_OPEN[sc.hero][sc.opener];
      const r = d.three[key] || 0, c = Math.min(d.call[key] || 0, 1 - r);
      return { raise: r, call: c, fold: 1 - r - c };
    }
    if (sc.type === 'vslimp') {
      const d = parsed.VS_LIMP[sc.hero], r = d.raise[key] || 0, c = Math.min(d.call[key] || 0, 1 - r);
      return { raise: r, call: c, fold: sc.hero === 'BB' ? 0 : 1 - r - c };
    }
    if (sc.type === 'vs4bet') {
      const d = parsed.VS_4BET[sc.hero], pool = parsed.VS_OPEN[sc.hero][VS_4BET[sc.hero].ref].three;
      if (!(pool[key] > 0)) return { raise: 0, call: 0, fold: 1, na: true };
      const r = d.five[key] || 0, c = Math.min(d.call[key] || 0, 1 - r);
      return { raise: r, call: c, fold: 1 - r - c };
    }
    const d = parsed.VS_3BET[sc.hero][sc.villain];
    const inOpen = parsed.RFI[sc.hero][key] || 0;
    if (!inOpen) return { raise: 0, call: 0, fold: 1, na: true };
    const r = d.four[key] || 0, c = Math.min(d.call[key] || 0, 1 - r);
    return { raise: r, call: c, fold: 1 - r - c };
  }
  const freqs = (sc, key) => adjust(sc, key, freqsBase(sc, key));
  const SEATS_BY = { 6: ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'], 5: ['HJ', 'CO', 'BTN', 'SB', 'BB'], 4: ['CO', 'BTN', 'SB', 'BB'] };
  let size = 6;
  const setSize = (n) => { size = SEATS_BY[n] ? n : 6; };
  const getSize = () => size;
  const activeSeats = () => SEATS_BY[size];
  const LIMPER = { CO: 'HJ', BTN: 'CO', SB: 'BTN', BB: 'SB' };
  function scenarioListAll() {
    const l = [];
    for (const p of ['UTG', 'HJ', 'CO', 'BTN', 'SB']) l.push({ type: 'rfi', hero: p });
    for (const h in VS_OPEN) for (const o in VS_OPEN[h]) l.push({ type: 'vsopen', hero: h, opener: o });
    for (const h in VS_LIMP) l.push({ type: 'vslimp', hero: h });
    for (const h in VS_3BET) for (const v in VS_3BET[h]) l.push({ type: 'vs3bet', hero: h, villain: v });
    for (const h in VS_4BET) l.push({ type: 'vs4bet', hero: h });
    return l;
  }
  function scenarioList() {
    const a = activeSeats(), has = (p) => a.includes(p);
    return scenarioListAll().filter((s) => has(s.hero) && (s.type !== 'vsopen' || has(s.opener)) && (s.type !== 'vslimp' || has(LIMPER[s.hero])) && (s.type !== 'vs4bet' || has(VS_4BET[s.hero].ref)));
  }
  const scName = (s) => s.type === 'vslimp' ? `${s.hero} vs limp` : s.type === 'vs4bet' ? `${s.hero} deu 3-bet, levou 4-bet` : s.type === 'rfi' ? `${s.hero} · abrir (RFI)` : s.type === 'vsopen' ? `${s.hero} vs open ${s.opener}` : `${s.hero} abriu, levou 3-bet do ${s.villain}`;
  const scDesc = (s) => s.type === 'vslimp' ? (s.hero === 'BB' ? 'O SB completou (limp) e você está no BB. Stacks 100bb. Dê check ou aumente (~4bb).' : `Um jogador deu limp (1bb) antes de você no ${s.hero}. Stacks 100bb. Isole (~4bb), complete (overlimp) ou desista.`) : s.type === 'vs4bet' ? `Você deu 3-bet no ${s.hero} e o vilão deu 4-bet (~22bb). Stacks 100bb.` : s.type === 'rfi' ? `Todos foldaram até você no ${s.hero}. Stack 100bb.` : s.type === 'vsopen' ? `${s.opener} abre ${s.opener === 'SB' ? '3' : '2.5'}bb. Você está no ${s.hero}. Stacks 100bb.` : `Você abriu no ${s.hero} (${s.hero === 'SB' ? '3' : '2.5'}bb) e o ${s.villain} deu 3-bet (~8bb). Stacks 100bb.`;
  const scLabels = (s) => s.type === 'vslimp' ? ['Fold', s.hero === 'BB' ? 'Check' : 'Overlimp', 'Iso-raise'] : s.type === 'vs4bet' ? ['Fold', 'Call', '5-bet all-in'] : s.type === 'rfi' ? ['Fold', null, 'Raise'] : s.type === 'vsopen' ? ['Fold', 'Call', '3-bet'] : ['Fold', 'Call', '4-bet'];

  G.RG = { setSize, getSize, activeSeats, SEATS_BY, LIMPER, setMode, getMode, MODES, rankPct, HAND_ORDER, topPct, POS, RFI, VS_OPEN, VS_3BET, parsed, freqs, scenarioList, scenarioListAll, scName, scDesc, scLabels };
})(typeof window !== 'undefined' ? window : globalThis);
