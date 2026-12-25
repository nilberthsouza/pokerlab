/* Aba Matemática: treino de pot odds / MDF / outs + calculadoras */
(function () {
  const { el, store, pick, rnd } = UI;
  const C2 = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  const fl = (n) => n; 
  const FR = [[0.25, '1/4 do pote'], [1 / 3, '1/3 do pote'], [0.5, '1/2 pote'], [2 / 3, '2/3 do pote'], [0.75, '3/4 do pote'], [1, 'pote'], [1.5, '1.5x pote'], [2, '2x pote']];
  const GEN = {
    potodds() {
      const P = pick([40, 60, 80, 100, 120, 200]), [f, nm] = pick(FR), B = Math.round(P * f);
      return { q: `Pote: <b>${P}</b>. O vilão aposta <b>${B}</b> (${nm}). Que equity mínima você precisa para pagar?`, ans: 100 * B / (P + 2 * B), tol: 2, unit: '%', why: `Pagar ${B} para ganhar ${P + B}: ${B} / (${P} + 2×${B}) = <b>${(100 * B / (P + 2 * B)).toFixed(1)}%</b>.` };
    },
    mdf() {
      const P = pick([40, 60, 80, 100, 120]), [f, nm] = pick(FR), B = Math.round(P * f);
      return { q: `Pote <b>${P}</b>, vilão aposta <b>${B}</b>. Qual a % da sua range que precisa continuar (MDF) para não ser explorado por blefes?`, ans: 100 * P / (P + B), tol: 2, unit: '%', why: `MDF = pote / (pote + aposta) = ${P}/${P + B} = <b>${(100 * P / (P + B)).toFixed(1)}%</b>. Contra iniciantes que quase não blefam, você pode (e deve) foldar mais que isso.` };
    },
    bluff() {
      const P = pick([40, 60, 80, 100]), [f, nm] = pick(FR.slice(0, 7)), B = Math.round(P * f);
      return { q: `River. Você aposta <b>${B}</b> no pote <b>${P}</b>. Que % das suas apostas pode ser blefe (GTO) para o vilão ficar indiferente?`, ans: 100 * B / (P + 2 * B), tol: 2, unit: '%', why: `Blefes / apostas = B / (P + 2B) = <b>${(100 * B / (P + 2 * B)).toFixed(1)}%</b>. Contra quem paga demais: use <b>menos</b> que isso (quase zero).` };
    },
    breakeven() {
      const P = pick([40, 60, 80, 100]), [f, nm] = pick(FR.slice(0, 7)), B = Math.round(P * f);
      return { q: `Blefe puro: você aposta <b>${B}</b> no pote <b>${P}</b> (sem equity se pagarem). Quanto o vilão precisa foldar para o blefe dar lucro?`, ans: 100 * B / (P + B), tol: 2, unit: '%', why: `Fold% mínimo = B / (P + B) = ${B}/${P + B} = <b>${(100 * B / (P + B)).toFixed(1)}%</b>. Se o amigo fold mais que isso, blefe; se paga tudo, nunca.` };
    },
    outs() {
      const N = 3 + rnd(13), flop = Math.random() < 0.5;
      const exact = flop ? 1 - C2(47 - N, 2) / C2(47, 2) : N / 46;
      return { q: `Você está no <b>${flop ? 'flop (2 cartas por vir)' : 'turn (1 carta por vir)'}</b> com <b>${N} outs</b>. Equity aproximada para fechar?`, ans: 100 * exact, tol: 3.5, unit: '%', why: `Regra do ${flop ? '4 (≈ ' + 4 * N + '%; acima de 8 outs subtraia ' + Math.max(0, N - 8) + ')' : '2 (≈ ' + 2 * N + '%)'}. Valor exato: <b>${(100 * exact).toFixed(1)}%</b>.` };
    },
  };
  const NAMES = { potodds: 'Pot odds', mdf: 'MDF', bluff: 'Proporção de blefe', breakeven: 'Fold% do blefe', outs: 'Outs → equity' };

  function mount(root) {
    let mode = store.get('math_mode', 'train');
    const body = el('div');
    const tabs = el('div', { class: 'tabs2' }, [['train', 'Treino'], ['calc', 'Calculadoras']].map(([m, t]) => el('button', { class: m === mode ? 'on' : '', onclick: () => { mode = m; store.set('math_mode', m); mount(root); } }, t)));
    root.replaceChildren(el('h1', {}, 'Matemática'), el('p', { class: 'sub' }, 'Pot odds, MDF, outs e blefes: automatize os números para decidir rápido na mesa. Responda em % (pode usar decimais).'), tabs, body);
    mode === 'calc' ? calc(body) : train(body);
  }

  function train(body) {
    const st = store.get('math_stats', {});
    const kinds = Object.keys(GEN); let q = null, kind = 'potodds', mix = true, answered = false;
    const qEl = el('div'), fb = el('div'), stat = el('div', { class: 'small mute' });
    const inp = el('input', { type: 'number', step: '0.1', placeholder: '%', style: { width: '120px' }, onkeydown: (e) => { if (e.key === 'Enter') { answered ? next() : check(); } } });
    const sel = el('select', { onchange: () => { mix = sel.value === 'mix'; kind = mix ? kind : sel.value; next(); } }, el('option', { value: 'mix' }, 'Todos (misto)'), kinds.map((k) => el('option', { value: k }, NAMES[k])));
    function showStat() { stat.innerHTML = kinds.map((k) => { const s = st[k]; return s && s[1] ? `${NAMES[k]}: <b>${Math.round(100 * s[0] / s[1])}%</b> (${s[1]})` : null; }).filter(Boolean).join(' · ') || 'Sem histórico ainda.'; }
    function next() { answered = false; fb.replaceChildren(); if (mix) kind = pick(kinds); q = GEN[kind](); qEl.innerHTML = `<div class="panel"><div class="tag g">${NAMES[kind]}</div><p style="font-size:17px;margin:10px 0">${q.q}</p></div>`; inp.value = ''; inp.focus(); }
    function check() {
      if (inp.value === '') return; answered = true; const v = parseFloat(inp.value), ok = Math.abs(v - q.ans) <= q.tol;
      const s = st[kind] || (st[kind] = [0, 0]); s[1]++; if (ok) s[0]++; store.set('math_stats', st); showStat();
      fb.replaceChildren(el('div', { class: 'fb ' + (ok ? 'ok' : 'bad') }, el('b', {}, ok ? '✔ Correto' : `✘ Resposta: ${q.ans.toFixed(1)}%`), el('div', { class: 'small', html: q.why }), el('div', { style: { marginTop: '10px' } }, el('button', { class: 'btn primary', onclick: next }, 'Próxima ⏎'))));
    }
    body.append(el('div', { class: 'gap', style: { maxWidth: '640px' } }, el('div', { class: 'field' }, el('label', {}, 'Tipo'), sel), qEl, el('div', { class: 'inl' }, inp, el('button', { class: 'btn primary', onclick: () => (answered ? next() : check()) }, 'Responder')), fb, stat));
    showStat(); next();
  }

  function calc(body) {
    const num = (v, d) => el('input', { type: 'number', value: v, step: 'any', style: { width: '110px' }, oninput: upd, 'data-k': d });
    const mk = (label, v, k) => el('div', { class: 'field' }, el('label', {}, label), num(v, k));
    const o1 = el('div'), o2 = el('div'), o3 = el('div'), o4 = el('div');
    const p1 = el('div', { class: 'panel' }, el('h3', {}, 'Pot odds / MDF / blefe'), el('div', { class: 'inl' }, mk('Pote', 100, 'P'), mk('Aposta', 66, 'B')), o1);
    const p2 = el('div', { class: 'panel' }, el('h3', {}, 'EV de um blefe contra o seu amigo'), el('div', { class: 'inl' }, mk('Pote', 100, 'P2'), mk('Aposta', 66, 'B2'), mk('Ele folda (%)', 30, 'F'), mk('Equity se pagar (%)', 10, 'E')), o2);
    const p3 = el('div', { class: 'panel' }, el('h3', {}, 'Outs'), el('div', { class: 'inl' }, mk('Outs', 9, 'N')), o3);
    const p4 = el('div', { class: 'panel' }, el('h3', {}, 'SPR (stack-to-pot)'), el('div', { class: 'inl' }, mk('Stack efetivo', 90, 'S'), mk('Pote', 12, 'P4')), o4);
    function v(k) { return parseFloat(body.querySelector(`[data-k="${k}"]`).value) || 0; }
    function upd() {
      const P = v('P'), B = v('B');
      o1.innerHTML = `<table class="t"><tr><th>Equity mínima p/ pagar</th><td><b>${(100 * B / (P + 2 * B)).toFixed(1)}%</b></td></tr><tr><th>MDF (quanto defender)</th><td><b>${(100 * P / (P + B)).toFixed(1)}%</b></td></tr><tr><th>Blefes na sua range de aposta (GTO)</th><td><b>${(100 * B / (P + 2 * B)).toFixed(1)}%</b></td></tr><tr><th>Fold% para blefe puro dar lucro</th><td><b>${(100 * B / (P + B)).toFixed(1)}%</b></td></tr></table>`;
      const P2 = v('P2'), B2 = v('B2'), F = v('F') / 100, E = v('E') / 100;
      const ev = F * P2 + (1 - F) * (E * (P2 + B2) - (1 - E) * B2);
      o2.innerHTML = `<table class="t"><tr><th>EV da aposta</th><td><b style="color:${ev >= 0 ? 'var(--accent)' : '#ff7378'}">${ev >= 0 ? '+' : ''}${ev.toFixed(1)}</b> (vs. check = 0)</td></tr><tr><th>Fold% mínimo (c/ essa equity)</th><td>${(() => { const X = E * (P2 + B2) - (1 - E) * B2; return X >= 0 ? '0% (já é +EV)' : (100 * -X / (P2 - X)).toFixed(1) + '%'; })()}</td></tr></table>`;
      const N = v('N'), fl = 1 - C2(47 - N, 2) / C2(47, 2);
      o3.innerHTML = `<table class="t"><tr><th>Flop → river (2 cartas)</th><td><b>${(100 * fl).toFixed(1)}%</b> (regra do 4: ${Math.min(100, 4 * N - Math.max(0, N - 8))}%)</td></tr><tr><th>Turn → river (1 carta)</th><td><b>${(100 * N / 46).toFixed(1)}%</b> (regra do 2: ${2 * N}%)</td></tr></table>`;
      const S = v('S'), P4 = v('P4'), spr = P4 ? S / P4 : 0;
      o4.innerHTML = `<table class="t"><tr><th>SPR</th><td><b>${spr.toFixed(1)}</b></td></tr></table><div class="small mute" style="margin-top:6px">${spr < 3 ? 'SPR baixo: top pair+ já está comprometida. Jogue por valor e evite blefes grandes.' : spr < 8 ? 'SPR médio: par forte / dois pares jogam 2 ruas; blefes precisam de equity.' : 'SPR alto: só mãos fortes e draws fortes entram em stacks; implied odds valem muito.'}</div>`;
    }
    body.append(el('div', { class: 'grid2' }, p1, p2, p3, p4)); upd();
  }
  APP.tabs.push({ id: 'math', label: 'Matemática', mount });
})();
