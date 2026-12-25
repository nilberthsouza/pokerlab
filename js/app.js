(function () {
  const order = ['home', 'preflop', 'math', 'spots', 'equity', 'solver', 'friends'];
  const tabs = order.map((id) => APP.tabs.find((t) => t.id === id)).filter(Boolean);
  const nav = document.getElementById('nav'), view = document.getElementById('view');
  const btns = {};
  tabs.forEach((t) => { const b = UI.el('button', { onclick: () => { location.hash = t.id; } }, t.label); btns[t.id] = b; nav.append(b); });
  function route() {
    const id = location.hash.replace('#', '') || 'home', t = tabs.find((x) => x.id === id) || tabs[0];
    for (const k in btns) btns[k].classList.toggle('on', k === t.id);
    const box = UI.el('div'); view.replaceChildren(box);
    try { t.mount(box); } catch (e) { console.error(e); box.textContent = 'Erro: ' + e.message; }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route); route();
})();
