(function () {
  const { el, icon } = UI;
  const GROUPS = [[null, ['home']], ['Treino', ['preflop', 'math', 'spots']], ['Ferramentas', ['equity', 'solver']], ['Mesa', ['friends']]];
  const nav = document.getElementById('nav'), view = document.getElementById('view'), btns = {};
  const byId = (id) => APP.tabs.find((t) => t.id === id);
  const brand = el('div', { class: 'brand' }, icon('spade'), 'PokerLab');
  nav.append(brand);
  const size = UI.store.get('size', 6); RG.setSize(size);
  const sizeBox = el('div', { class: 'sizebox' }, el('div', { class: 'nav-label', style: { padding: '0 2px 6px' } }, 'Mesa'), el('div', { class: 'seg' }, [4, 5, 6].map((n) => el('button', { class: n === size ? 'on' : '', onclick: () => { UI.store.set('size', n); RG.setSize(n); sizeBox.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.n === n)); route(); }, 'data-n': n }, n + '-max'))));
  nav.append(sizeBox);
  GROUPS.forEach(([label, ids]) => {
    if (label) nav.append(el('div', { class: 'nav-label' }, label));
    ids.forEach((id) => { const t = byId(id); if (!t) return; const b = el('button', { class: 'nav-i', onclick: () => { location.hash = id; } }, icon(id), t.label); btns[id] = b; nav.append(b); });
  });
  nav.append(el('div', { class: 'side-foot' }, 'Roda 100% no navegador. Seus dados ficam só neste aparelho.'));
  function route() {
    const id = location.hash.replace('#', '') || 'home', t = byId(id) || byId('home');
    for (const k in btns) btns[k].classList.toggle('on', k === t.id);
    const box = el('div'); view.replaceChildren(box);
    try { t.mount(box); } catch (e) { console.error(e); box.textContent = 'Erro: ' + e.message; }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route); route();
})();
