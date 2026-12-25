/* Aba Equity: mão vs range / mão vs mão, Monte Carlo */
(function () {
  const { el, C, makeGrid, cardPicker, pct, store } = UI;
  const PRESETS = [['Top 5%', 5], ['10%', 10], ['15%', 15], ['20%', 20], ['30%', 30], ['40%', 40], ['50%', 50], ['70%', 70], ['100%', 100]];
  const PROFILES = [['Nit (≈10%)', 10], ['Regular (≈22%)', 22], ['Iniciante solto (≈45%)', 45], ['Maníaco (≈60%)', 60]];
  function mount(root) {
    let vr = PK.parseRange('22+,A9s+,KTs+,QTs+,JTs,ATo+,KQo'), mode = 'range';
    const picker = cardPicker([{ name: 'H1' }, { name: 'H2' }, { name: 'F1', sep: 1 }, { name: 'F2' }, { name: 'F3' }, { name: 'T' }, { name: 'R' }, { name: 'V1', sep: 1 }, { name: 'V2' }], () => { }),
      out = el('div'), txt = el('textarea', { rows: 3, spellcheck: 'false', oninput: () => { vr = PK.parseRange(txt.value); drawGrid(false); } }), pctEl = el('div', { class: 'small mute' });
    const grid = makeGrid({ pick: 1, paint: { get: (k) => vr[k] || 0, set: (k, v) => { if (v) vr[k] = 1; else delete vr[k]; drawGrid(true); } } });
    function drawGrid(syncTxt) { grid.update((k) => ({ segs: vr[k] > 0 ? [[C.raise, vr[k]]] : [] })); if (syncTxt) txt.value = PK.rangeToString(vr); pctEl.textContent = `${PK.rangePct(vr).toFixed(1)}% das mãos (${Math.round(PK.rangePct(vr) * 13.26)} combos)`; }
    const setRange = (r) => { vr = r; drawGrid(true); };
    const modeSel = el('select', { onchange: () => { mode = modeSel.value; rangeBox.style.display = mode === 'range' ? '' : 'none'; handNote.style.display = mode === 'hand' ? '' : 'none'; } }, el('option', { value: 'range' }, 'Vilão: range'), el('option', { value: 'hand' }, 'Vilão: mão específica (V1, V2)'));
    const handNote = el('div', { class: 'small mute', style: { display: 'none' } }, 'Escolha as duas cartas do vilão nos slots V1 e V2.');
    const rangeBox = el('div', {}, el('div', { class: 'inl', style: { marginBottom: '8px' } }, PRESETS.map(([t, p]) => el('button', { class: 'btn sm', onclick: () => setRange(RG.topPct(p)) }, t))),
      el('div', { class: 'inl', style: { marginBottom: '8px' } }, el('span', { class: 'tiny mute' }, 'Perfis:'), PROFILES.map(([t, p]) => el('button', { class: 'btn sm', onclick: () => setRange(RG.topPct(p)) }, t)), el('button', { class: 'btn sm', onclick: () => setRange({}) }, 'Limpar')),
      grid.el, pctEl, el('div', { class: 'field', style: { marginTop: '8px' } }, el('label', {}, 'Texto do range (ex.: 77+,ATs+,KQo,A5s-A2s:0.5)'), txt));
    function calc() {
      const s = picker.state, hero = [s[0], s[1]], board = s.slice(2, 7).filter((x) => x >= 0);
      if (hero[0] < 0 || hero[1] < 0) return out.replaceChildren(el('div', { class: 'fb bad' }, 'Escolha as 2 cartas do herói (H1, H2).'));
      if (board.length === 1 || board.length === 2) return out.replaceChildren(el('div', { class: 'fb bad' }, 'O board precisa ter 0, 3, 4 ou 5 cartas.'));
      const dead = [...hero, ...board]; let vc;
      if (mode === 'hand') { if (s[7] < 0 || s[8] < 0) return out.replaceChildren(el('div', { class: 'fb bad' }, 'Escolha V1 e V2.')); vc = [{ a: s[7], b: s[8], w: 1 }]; }
      else vc = PK.rangeCombos(vr, dead);
      if (!vc.length) return out.replaceChildren(el('div', { class: 'fb bad' }, 'Range do vilão vazio.'));
      const h = [{ a: hero[0], b: hero[1], w: 1 }];
      const r = board.length === 5 && mode === 'range' ? Object.assign(PK.equityRiverExact(hero, vc, board), { n: vc.length }) : PK.equity(h, vc, board, 40000);
      const rows = mode === 'range' ? PRESETS.slice(0, 8).map(([t, p]) => { const q = PK.equity(h, PK.rangeCombos(RG.topPct(p), dead), board, 6000); return [t, q && q.eq]; }) : [];
      const cat = board.length >= 3 ? PK.CAT[PK.catOf(PK.evaluate([...hero, ...board]))] : null;
      out.replaceChildren(el('div', { class: 'panel gap' },
        el('div', { class: 'inl' }, el('span', { class: 'big' }, pct(r.eq)), el('span', { class: 'mute' }, 'equity do herói'), cat ? el('span', { class: 'tag g' }, 'Você tem: ' + cat) : null),
        el('div', { class: 'bar' }, el('div', { style: { width: r.win * 100 + '%', background: C.call } }, pct(r.win, 0)), el('div', { style: { width: r.tie * 100 + '%', background: '#9a9aa5' } }, r.tie > 0.04 ? pct(r.tie, 0) : ''), el('div', { style: { width: r.lose * 100 + '%', background: C.raise, color: '#fff' } }, pct(r.lose, 0))),
        el('div', { class: 'small mute' }, 'Verde = vitória · cinza = empate · vermelho = derrota. Para pagar uma aposta você precisa de equity ≥ aposta/(pote+2·aposta).'),
        rows.length ? el('div', {}, el('h3', {}, 'Sua mão contra ranges do vilão'), el('table', { class: 't' }, el('tr', {}, rows.map(([t]) => el('th', {}, t))), el('tr', {}, rows.map(([, e]) => el('td', {}, e == null ? '–' : pct(e, 0)))))) : null));
    }
    root.replaceChildren(el('h1', {}, 'Equity'), el('p', { class: 'sub' }, 'Calcule sua equity contra uma mão ou um range (Monte Carlo no navegador). Clique em um slot e depois nas cartas.'),
      el('div', { class: 'row' }, el('div', { class: 'col' }, el('div', { class: 'panel' }, el('h3', {}, 'Cartas'), el('div', { class: 'tiny mute' }, 'H = herói · F/T/R = flop/turn/river · V = vilão (opcional)'), picker.el,
        el('div', { class: 'inl', style: { marginTop: '10px' } }, el('button', { class: 'btn primary', onclick: calc }, 'Calcular'), el('button', { class: 'btn', onclick: () => { picker.clear(); out.replaceChildren(); } }, 'Limpar cartas')), )),
        el('div', { class: 'col' }, el('div', { class: 'panel' }, modeSel, el('div', { style: { height: '10px' } }), rangeBox, handNote)), ),
      el('div', { style: { marginTop: '14px' } }, out));
    drawGrid(true);
  }
  APP.tabs.push({ id: 'equity', label: 'Equity', mount });
})();
