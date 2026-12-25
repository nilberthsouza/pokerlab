/* helpers de interface */
(function (G) {
  const C = { fold: '#3b82c4', call: '#3fb67a', raise: '#e5484d', allin: '#8a1c2b', check: '#3fb67a', empty: '#17171a', value: '#e5484d', bluff: '#3b82c4' };
  function el(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else e.append(c instanceof Node ? c : document.createTextNode(c)); };
    kids.forEach(add);
    return e;
  }
  const SU = PK.SU;
  function cardEl(id, small) {
    const s = SU[id & 3];
    return el('span', { class: 'pc su-' + s + (small ? ' s' : '') }, PK.RK[id >> 2].replace('T', '10'), el('small', {}, PK.SUIT_SYM[s]));
  }
  const cardsEl = (ids, small) => el('span', {}, ids.map((i) => cardEl(i, small)));
  const cardText = (id) => `<span class="su-${SU[id & 3]}">${PK.RK[id >> 2].replace('T', '10')}${PK.SUIT_SYM[SU[id & 3]]}</span>`;

  /* grade 13x13: update(fn) -> fn(key) = {segs:[[cor,frac]], dim, hl, title, text} */
  function makeGrid(opts) {
    opts = opts || {};
    const root = el('div', { class: 'rgrid' }), cells = {};
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) {
      const k = PK.gridKey(i, j);
      const c = el('div', { class: 'cell' + (opts.pick ? ' pick' : ''), 'data-key': k }, k);
      cells[k] = c; root.append(c);
    }
    function update(fn) {
      for (const k in cells) {
        const c = cells[k], d = fn(k) || {};
        let bg = C.empty;
        if (d.segs && d.segs.length) {
          let acc = 0; const st = [];
          for (const [col, f] of d.segs) { if (f <= 0.001) continue; st.push(`${col} ${acc * 100}% ${(acc + f) * 100}%`); acc += f; }
          if (acc < 0.999) st.push(`${C.empty} ${acc * 100}% 100%`);
          bg = st.length ? `linear-gradient(to right, ${st.join(',')})` : C.empty;
        }
        c.style.background = bg;
        c.classList.toggle('dim', !!d.dim); c.classList.toggle('hl', !!d.hl);
        c.title = d.title || '';
        c.firstChild.nodeValue = d.text || k;
      }
    }
    if (opts.onhover) root.addEventListener('mouseover', (e) => { const k = e.target.dataset && e.target.dataset.key; if (k) opts.onhover(k); });
    if (opts.paint) {
      let painting = false, val = 1;
      const hit = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.dataset && t.dataset.key; };
      root.addEventListener('pointerdown', (e) => { const k = hit(e); if (!k) return; painting = true; val = opts.paint.get(k) > 0 ? 0 : 1; opts.paint.set(k, val); e.preventDefault(); });
      root.addEventListener('pointermove', (e) => { if (!painting) return; const k = hit(e); if (k) opts.paint.set(k, val); });
      addEventListener('pointerup', () => { painting = false; });
    }
    return { el: root, update, cells };
  }
  const legend = (items) => el('div', { class: 'legend' }, items.map(([c, t]) => el('span', {}, el('i', { style: { background: c } }), t)));

  /* seletor de cartas: slots + baralho */
  function cardPicker(slotDefs, onChange) {
    const state = slotDefs.map(() => -1); let active = 0;
    const slotsEl = el('div', { class: 'slots' }), deckEl = el('div', { class: 'deck' });
    const slotEls = [], dk = {};
    slotDefs.forEach((d, i) => {
      if (d.sep) slotsEl.append(el('span', { class: 'sep' }));
      const s = el('div', { class: 'slot', title: d.name, onclick: () => { active = i; draw(); } }, d.name);
      slotEls[i] = s; slotsEl.append(s);
    });
    for (let r = 12; r >= 0; r--) for (let s = 3; s >= 0; s--) {
      const id = r * 4 + s;
      const d = el('div', { class: 'dk su-' + SU[s], onclick: () => pick(id) }, PK.RK[r].replace('T', '10') + PK.SUIT_SYM[SU[s]]);
      dk[id] = d; deckEl.append(d);
    }
    function pick(id) {
      const at = state.indexOf(id);
      if (at >= 0) { state[at] = -1; active = at; draw(); onChange && onChange(state); return; }
      if (state[active] >= 0) { const n = state.indexOf(-1); if (n >= 0) active = n; else return; }
      state[active] = id;
      const n = state.findIndex((x, i) => x < 0 && i > active); const n2 = state.indexOf(-1);
      active = n >= 0 ? n : n2 >= 0 ? n2 : active;
      draw(); onChange && onChange(state);
    }
    function draw() {
      slotEls.forEach((s, i) => {
        s.className = 'slot' + (i === active ? ' sel' : '') + (state[i] >= 0 ? ' full su-' + SU[state[i] & 3] : '');
        s.textContent = state[i] >= 0 ? PK.RK[state[i] >> 2].replace('T', '10') + PK.SUIT_SYM[SU[state[i] & 3]] : slotDefs[i].name;
      });
      for (const id in dk) dk[id].classList.toggle('used', state.includes(+id));
    }
    draw();
    return { el: el('div', {}, slotsEl, deckEl), state, set(arr) { arr.forEach((v, i) => (state[i] = v)); draw(); onChange && onChange(state); }, clear() { state.fill(-1); active = 0; draw(); onChange && onChange(state); } };
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pl_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pl_' + k, JSON.stringify(v)); } catch (e) {} },
  };
  const pct = (x, d = 1) => (100 * x).toFixed(d) + '%';
  const rnd = (n) => (Math.random() * n) | 0;
  const pick = (a) => a[rnd(a.length)];
  G.UI = { C, el, cardEl, cardsEl, cardText, makeGrid, legend, cardPicker, store, pct, rnd, pick };
  G.APP = { tabs: [] };
})(window);
