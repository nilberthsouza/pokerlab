/* helpers de interface */
(function (G) {
  const C = { fold: '#3b82c4', call: '#3fb67a', raise: '#e8573f', allin: '#8f2a1f', check: '#3fb67a', empty: '#17171a', value: '#e8573f', bluff: '#3b82c4', villain: '#b4b8c6' };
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

  /* ---------- veredito ---------- */
  const GLY = { ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', bad: '<path d="M6 6l12 12M18 6L6 18"/>', mid: '<path d="M5 9.5c2-2 4-2 7 0s5 2 7 0M5 15.5c2-2 4-2 7 0s5 2 7 0"/>' };
  const glyph = (k, cls) => { const s = document.createElement('span'); s.className = cls + ' ' + k; s.innerHTML = `<svg viewBox="0 0 24 24">${GLY[k]}</svg>`; return s; };
  /* marca os botões de ação: escolhido (ring + selo), melhor ("melhor"), resto apagado */
  function markActions(bar, chosen, best, kind) {
    bar.querySelectorAll('.abtn').forEach((b) => {
      const a = b.dataset.a; b.disabled = true;
      if (a === chosen) { b.classList.add('chosen'); b.append(glyph(kind, 'pin')); }
      else if (a === best && kind === 'bad') { b.append(el('span', { class: 'best' }, 'melhor')); }
      else b.classList.add('dimmed');
    });
  }
  /* barra de frequências com marcador do que você escolheu */
  function freqBar(items, chosen) {
    const bar = el('div', { class: 'fbar' }), mk = el('div', { class: 'fmk' }); let acc = 0, has = false;
    for (const it of items) {
      if (it.f < 0.005) continue;
      bar.append(el('div', { style: { width: it.f * 100 + '%', background: it.color } }, it.f > 0.12 ? `${it.label} ${Math.round(it.f * 100)}%` : Math.round(it.f * 100) + '%'));
      if (it.key === chosen) { mk.append(el('i', { style: { left: (acc + it.f / 2) * 100 + '%' } }, 'você')); has = true; }
      acc += it.f;
    }
    if (!has) { const it = items.find((x) => x.key === chosen); mk.append(el('i', { class: 'none' }, `você escolheu ${it ? it.label : chosen}: 0% na solução`)); }
    return el('div', {}, bar, mk);
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pl_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pl_' + k, JSON.stringify(v)); } catch (e) {} },
  };
  const pct = (x, d = 1) => (100 * x).toFixed(d) + '%';
  const rnd = (n) => (Math.random() * n) | 0;
  const pick = (a) => a[rnd(a.length)];

  /* ---------- ícones (traço 1.6) ---------- */
  const ICONS = {
    home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
    preflop: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
    math: '<path d="M5 8h6M8 5v6M14 8h5M5 17h6M14 15.5h5M14 18.5h5"/>',
    spots: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>',
    equity: '<path d="M12 4a8 8 0 1 0 8 8h-8z"/><path d="M15 3.2A8 8 0 0 1 20.8 9H15z"/>',
    solver: '<circle cx="12" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M12 7v4m0 0-6 6m6-6 6 6"/>',
    friends: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.5-3.4 2.7-5 5.5-5s5 1.6 5.5 5"/><path d="M16 5.8a3 3 0 0 1 0 5.4M17.5 14.3c1.8.5 3 2 3.3 4.7"/>',
    spade: '<path d="M12 3C8 8 4.5 10.5 4.5 14a3.7 3.7 0 0 0 6.3 2.6c-.1 1.6-.7 3-1.8 4.4h6c-1.1-1.4-1.7-2.8-1.8-4.4A3.7 3.7 0 0 0 19.5 14C19.5 10.5 16 8 12 3z" fill="currentColor" stroke="none"/>',
  };
  const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = ICONS[n] || ''; return s; };
  const ph = (title, sub, right) => el('div', { class: 'ph' }, el('div', {}, el('h1', {}, title), sub ? el('p', {}, sub) : null), right || null);
  const today = () => new Date().toISOString().slice(0, 10);
  function track(key, n) {
    const d = store.get('daily', {});
    if (d.d !== today()) { for (const k in d) delete d[k]; d.d = today(); }
    d[key] = (d[key] || 0) + (n || 1); store.set('daily', d);
  }
  const daily = () => { const d = store.get('daily', {}); return d.d === today() ? d : { d: today() }; };

  /* ---------- mesa 6-max em SVG ---------- */
  /* ficha: pilha de discos (cor e altura pelo valor) + valor em destaque */
  const CS = 1.35;
  function chipDims(val) {
    const amt = parseFloat(String(val).replace(',', '.')) || 0, txt = String(val).replace('bb', '').replace('.', ',');
    return { amt, txt, n: amt < 1 ? 1 : amt < 3 ? 2 : amt < 9 ? 3 : amt < 15 ? 4 : 5, w: 14 + txt.length * 9.2 + 17 };
  }
  /* retângulos (stack e valor) para checar colisão */
  function chipRects(bx, by, d, left) {
    const s = CS, lx = 22 * s, ll = left ? bx - lx - d.w * s : bx + lx, lt = by + (-d.n * 3.6 / 2 + 2) * s - 12 * s;
    return [[bx - 15 * s, by - d.n * 3.6 * s - 6 * s, bx + 15 * s, by + 9 * s], [ll, lt, ll + d.w * s, lt + 24 * s]];
  }
  function chipStack(x, y, val, left) {
    const d = chipDims(val), amt = d.amt, txt = d.txt, n = d.n, w = d.w;
    const tier = amt < 1 ? ['#e6e8ee', '#9aa0b0', '#3a3f4d'] : amt < 5 ? ['#e0483f', '#9c2a24', '#ffffff'] : amt < 15 ? ['#2f9d63', '#1c6a41', '#ffffff'] : ['#5a5a6c', '#2c2c38', '#e9b44c'];
    const rx = 13, ry = 5.2, h = 3.6;
    let s = `<g transform="translate(${x},${y}) scale(${CS})"><ellipse cx="0" cy="${ry + 2}" rx="${rx + 2}" ry="${ry + 1}" fill="#000" opacity=".35"/>`;
    for (let i = 0; i < n; i++) {
      const cy = -i * h;
      s += `<path d="M${-rx} ${cy} v${h} a${rx} ${ry} 0 0 0 ${2 * rx} 0 v${-h}z" fill="${tier[1]}"/><ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="${tier[0]}"/>`;
      s += `<ellipse cx="0" cy="${cy}" rx="${rx - 3.4}" ry="${ry - 1.5}" fill="none" stroke="${tier[2]}" stroke-width="1.1" stroke-dasharray="3 2.6" opacity=".85"/>`;
    }
    const lx = rx + 9;
    s += `<g transform="translate(${left ? -lx - w : lx},${-n * h / 2 + 2})"><rect x="0" y="-12" width="${w}" height="24" rx="7" fill="#08080a" stroke="#4a4a56" stroke-width="1"/><text x="9" y="5.5" font-size="15" font-weight="750" fill="#fff" font-family="ui-monospace,Consolas,monospace" style="font-variant-numeric:tabular-nums">${txt}</text><text x="${9 + txt.length * 9.2 + 2}" y="5.5" font-size="10.5" font-weight="600" fill="#9a9aa6" font-family="Inter,system-ui,sans-serif">bb</text></g></g>`;
    return s;
  }
  const ORDER = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'];
  function table(o) {
    const W = 600, H = 440, cx = 300, cy = 200, rx = 240, ry = 140, hero = o.hero, seats = o.seats || {};
    const circ = ORDER.filter((p) => !o.active || o.active.includes(p)), n = circ.length, pt = (pos, k) => { const i = (circ.indexOf(pos) - circ.indexOf(hero) + n) % n, a = (90 + i * (360 / n)) * Math.PI / 180; return [cx + (rx + 6) * k * Math.cos(a) * 1.0, cy + (ry + 40) * k * Math.sin(a) + (i === 0 ? 32 * k : 0)]; };
    let g = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0a1310" stroke="#1c2b24" stroke-width="2"/><ellipse cx="${cx}" cy="${cy}" rx="${rx - 14}" ry="${ry - 12}" fill="none" stroke="#12201a" stroke-width="1"/>`;
    const seatR = {}; circ.forEach((p) => { const [sx, sy] = pt(p, 1); seatR[p] = [sx - 40, sy - 17, sx + 40, sy + 17]; });
    const wide = Array.isArray(o.mid) && o.mid.length > 1;
    const bn = wide && o.mid[0] && o.mid[0].childElementCount ? o.mid[0].childElementCount : 3, bw = Math.max(bn * 49, 130) / 2 + 12;
    const potTxt = (Array.isArray(o.mid) ? o.mid[o.mid.length - 1] : o.mid), potLen = potTxt && potTxt.textContent ? potTxt.textContent.length : 8, potHalf = (48 + potLen * 17) / 2 + 8;
    const fixed = [wide ? [cx - bw, 112, cx + bw, 232] : [cx - potHalf, 122, cx + potHalf, 178]];
    if (o.cards) fixed.push([255, 310, 345, 399]);
    if (circ.includes('BTN')) { const [bx0, by0] = pt('BTN', 1); fixed.push([bx0 - 62, by0 - 11, bx0 - 38, by0 + 11]); }
    const placed = [], hit = (a, b) => !(a[2] + 4 <= b[0] || a[0] - 4 >= b[2] || a[3] + 4 <= b[1] || a[1] - 4 >= b[3]);
    const onFelt = (bx, by) => ((bx - cx) / (rx - 14)) ** 2 + ((by - 6 - cy) / (ry - 8)) ** 2 <= 1;
    const rs0 = chipRects;
    function placeChip(pos, val) {
      const d = chipDims(val), [x, y] = pt(pos, 1), hero0 = pos === hero, out = x > cx, cands = [];
      const dirs = Math.abs(x - cx) > 100 ? (out ? [false, true] : [true, false]) : [false, true];
      const [ax, ay] = hero0 ? (o.cards ? [x + 80, y - 88] : [x + 6, y - 96]) : pt(pos, 0.72);
      for (let gx = 70; gx <= 530; gx += 10) for (let gy = 40; gy <= 380; gy += 8) for (const l of dirs) cands.push([gx, gy, l, Math.hypot(gx - ax, gy - ay)]);
      cands.sort((p, q) => p[3] - q[3]);
      let best = null, bs = 1e9;
      for (const [bx, by, l, dist] of cands) {
        const rs = chipRects(bx, by, d, l); let sc = dist / 250;
        if (!onFelt(bx, by)) sc += 50;
        { const lr = rs0(bx, by, d, l)[1]; if (!onFelt((lr[0] + lr[2]) / 2, (lr[1] + lr[3]) / 2)) sc += 6; }
        for (const r of rs) { if (r[0] < 4 || r[2] > W - 4 || r[1] < 4 || r[3] > H - 4) sc += 100; for (const p of circ) if (hit(r, seatR[p])) sc += 20; for (const f of fixed) if (hit(r, f)) sc += 20; for (const q of placed) if (hit(r, q)) sc += 20; }
        if (sc < bs) { bs = sc; best = [bx, by, l, rs]; if (sc < 0.6) break; }
      }
      placed.push(...best[3]);
      return chipStack(best[0], best[1], val, best[2]);
    }
    for (const pos of circ) {
      const st = pos === hero ? 'hero' : (seats[pos] && seats[pos].st) || 'idle', [x, y] = pt(pos, 1);
      const sty = { hero: ['#0f2a1e', '#3ddc97', '#3ddc97'], villain: ['#1b1c22', '#b4b8c6', '#e3e6f0'], fold: ['#0c0c0f', '#1d1d23', '#4a4a53'], idle: ['#15151a', '#2a2a32', '#b4b4bd'] }[st];
      g += `<g transform="translate(${x},${y})"><rect x="-37" y="-14" width="74" height="28" rx="14" fill="${sty[0]}" stroke="${sty[1]}" stroke-width="1.4"/><text y="4.5" text-anchor="middle" font-size="12.5" font-weight="650" fill="${sty[2]}" font-family="Inter,system-ui,sans-serif">${pos}</text></g>`;
      if (pos === 'BTN') { g += `<g transform="translate(${x - 50},${y})"><circle r="9" fill="#ececf0"/><text y="4" text-anchor="middle" font-size="10.5" font-weight="800" fill="#000">D</text></g>`; }
    }
    for (const pos of circ) { const chip = seats[pos] && seats[pos].chip; if (chip) g += placeChip(pos, chip); }
    const root = el('div', { class: 'table' });
    root.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mesa">${g}</svg>`;
    if (o.mid) root.append(el('div', { class: 'mid' + (wide ? ' w' : '') }, o.mid));
    if (o.cards) root.append(el('div', { class: 'hc' }, o.cards.map((c) => cardEl(c))));
    return root;
  }
  G.UI = { glyph, markActions, freqBar, ICONS, icon, ph, track, daily, table,  C, el, cardEl, cardsEl, cardText, makeGrid, legend, cardPicker, store, pct, rnd, pick };
  G.APP = { tabs: [] };
})(window);
