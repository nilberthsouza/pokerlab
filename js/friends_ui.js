/* Aba Amigos: arquétipos + perfis salvos com recomendações de exploit */
(function () {
  const { el, store } = UI;
  const ARCH = {
    station: { name: 'Calling station', t: { vpip: 5, agg: 1, call: 5, bluff: 1, f3b: 4, limp: 4 }, rec: 'Limpa, paga tudo até o river, quase não aposta/aumenta.', ex: ['Valor, valor, valor: aposte top pair e até segundo par em 3 ruas.', 'Zero blefe de river; blefe só com draws no flop/turn.', 'Aposte maior com valor (75–100% pote): ele paga igual.'], dont: 'Blefes elaborados e "histórias".' },
    nit: { name: 'Nit / Rocha', t: { vpip: 1, agg: 2, call: 2, bluff: 1, f3b: 1, limp: 1 }, rec: 'Joga 10% das mãos, folda muito, aposta = tem.', ex: ['Roube os blinds dele toda vez que der.', 'Fold quando ele mostra força (3-bet, aposta de turn/river).', 'C-bet pequeno e muito: ele só continua com par+.'], dont: 'Pagar apostas grandes dele com par médio.' },
    maniac: { name: 'Maníaco', t: { vpip: 5, agg: 5, call: 4, bluff: 5, f3b: 3, limp: 1 }, rec: 'Aumenta tudo, aposta todas as ruas, pressão constante.', ex: ['Pague mais largo: check-call com par médio/blefe-catchers.', 'Deixe ele se enforcar: slowplay mãos fortes, deixe ele blefar.', '3-bet/4-bet por valor mais largo; evite blefar contra ele.'], dont: 'Blefar de volta sem equity ou foldar todos os pares médios.' },
    passive: { name: 'Passivo medroso', t: { vpip: 3, agg: 1, call: 2, bluff: 1, f3b: 2, limp: 3 }, rec: 'Check-call/fold; só aposta ou aumenta com monstro.', ex: ['Aposta dele (principalmente aumento) = nuts: fold.', 'Quando ele checa duas ruas, aposte: ele folda mãos médias.', 'Pegue pots pequenos com apostas de ~1/3 pote.'], dont: 'Pagar raises dele "só pra ver".' },
    limper: { name: 'Limper / fit-or-fold', t: { vpip: 4, agg: 1, call: 2, bluff: 1, f3b: 1, limp: 5 }, rec: 'Entra de limp com tudo e folda para pressão no flop.', ex: ['Isole com 3–4bb + 1bb por limper em posição.', 'C-bet quase 100% — ele não acerta e folda.', 'Overlimp com mãos especulativas só se o pote for multiway.'], dont: 'Isolar sem posição com mãos fracas.' },
    reg: { name: 'Jogador razoável', t: { vpip: 3, agg: 3, call: 3, bluff: 3, f3b: 3, limp: 1 }, rec: 'Sem vazamentos grandes: aperta, aposta com sentido.', ex: ['Jogue perto do GTO contra ele: ranges dos charts, sizing consistente.', 'Evite grandes potes sem mão; ganhe do resto da mesa.'], dont: 'Gastar energia tentando exploitar quem não tem leak.' },
  };
  const TR = [['vpip', 'Entra em mãos', 'Aperta (10%)', 'Solto (60%+)'], ['agg', 'Agressividade', 'Passivo', 'Agressivo'], ['call', 'Paga apostas', 'Folda muito', 'Paga tudo'], ['bluff', 'Blefa', 'Nunca', 'Muito'], ['f3b', 'Contra 3-bet', 'Folda sempre', 'Paga sempre'], ['limp', 'Limpa (limp)', 'Nunca', 'Sempre']];
  function advice(t) {
    const g = { 'Pré-flop': [], 'Pós-flop': [], 'River': [] };
    if (t.vpip >= 4) g['Pré-flop'].push('Isole com raise de 4–5bb: ele paga e você tem posição/mão melhor.', '3-bet por valor mais largo (JJ+, AQ, AJs, KQs): ele paga com mãos dominadas. Menos 3-bets de blefe.');
    if (t.vpip <= 2) g['Pré-flop'].push('Ataque os blinds dele (BTN/SB) e as aberturas dele quando ele está nos blinds.', 'Se ele abre de posição inicial ou dá 3-bet: respeite, solte AJo/KQo/pares pequenos.');
    if (t.limp >= 4) g['Pré-flop'].push('Isole limpers: 3–4bb + 1bb por limper, em posição, com mãos jogáveis. Fora de posição, aperte.');
    if (t.f3b <= 2) g['Pré-flop'].push('3-bet de blefe contra as aberturas dele (A5s, KJs, suited connectors): ele folda e você rouba o pote.');
    if (t.f3b >= 4) g['Pré-flop'].push('3-bet só por valor; 4-bet com QQ+/AK — ele paga e depois você joga com a melhor mão.');
    if (t.agg <= 2) g['Pós-flop'].push('Aposta/raise dele = força: foldar par médio para aposta grande não é medo, é exploit.', 'Quando ele checa, aposte: mãos médias e blefes pegam o pote.');
    if (t.agg >= 4) g['Pós-flop'].push('Deixe ele blefar: check-call com par médio/top pair fraco; slowplay mão forte.', 'Não blefe contra quem aumenta tudo.');
    if (t.call >= 4) g['Pós-flop'].push('Aposte valor fino em 3 ruas (par médio, segundo par). Dimensione maior.', 'Só blefe com draws fortes; sem equity, não aposta.');
    if (t.call <= 2) g['Pós-flop'].push('C-bet pequeno (33%) em quase todo flop — ele folda para qualquer pressão.', 'Barrel de turn depois de ele pagar o flop só com par fraco.');
    if (t.bluff >= 4) g['River'].push('Pague blefe-catchers (par médio, segundo par) no river: ele blefa demais.');
    if (t.bluff <= 2) g['River'].push('Aposta de river dele = valor: fold com par médio/top pair fraco, principalmente em aposta grande.');
    if (t.call >= 4) g['River'].push('Nada de blefe no river: valor sempre, blefe nunca.');
    if (t.call <= 2) g['River'].push('Blefe no river com tamanho grande quando o board deu força e ele só pagou ruas anteriores com mão fraca.');
    return g;
  }
  function mount(root) {
    let list = store.get('friends', []), cur = { name: '', notes: '', t: { vpip: 3, agg: 3, call: 3, bluff: 3, f3b: 3, limp: 2 } };
    const nameI = el('input', { placeholder: 'Nome do amigo', style: { width: '220px' }, oninput: () => (cur.name = nameI.value) });
    const notes = el('textarea', { rows: 3, placeholder: 'Anotações (tells, histórias, mãos que viu...)', oninput: () => (cur.notes = notes.value) });
    const sliders = TR.map(([k, t, lo, hi]) => { const r = el('input', { type: 'range', min: 1, max: 5, value: cur.t[k], style: { width: '100%' }, 'data-k': k, oninput: () => { cur.t[k] = +r.value; render(); } }); return el('div', { class: 'field' }, el('label', {}, `${t}: ${lo} ⟷ ${hi}`), r); });
    const out = el('div'), saved = el('div');
    const archBtns = Object.entries(ARCH).map(([k, a]) => el('button', { class: 'btn sm', onclick: () => { cur.t = Object.assign({}, a.t); if (!nameI.value) { } sync(); render(); } }, a.name));
    function sync() { sliders.forEach((f) => { const r = f.querySelector('input'); r.value = cur.t[r.dataset.k]; }); nameI.value = cur.name; notes.value = cur.notes; }
    function render() {
      const g = advice(cur.t), items = Object.entries(g).filter(([, v]) => v.length);
      out.replaceChildren(el('div', { class: 'panel gap' }, el('h3', {}, 'Plano de exploit' + (cur.name ? ' contra ' + cur.name : '')), items.length ? items.map(([k, v]) => el('div', {}, el('span', { class: 'tag g' }, k), el('ul', { class: 'l small' }, v.map((x) => el('li', {}, x))))) : el('div', { class: 'mute small' }, 'Perfil neutro: jogue perto do GTO e procure vazamentos antes de se desviar.'), el('div', { class: 'tiny mute' }, 'Mude uma coisa por vez e confirme a leitura em ~20 mãos antes de se comprometer.')));
    }
    function renderSaved() {
      saved.replaceChildren(el('h3', {}, 'Amigos salvos (neste navegador)'), list.length ? list.map((p, i) => el('div', { class: 'panel', style: { marginBottom: '8px' } }, el('div', { class: 'inl' }, el('b', {}, p.name || 'Sem nome'), el('button', { class: 'btn sm', onclick: () => { cur = JSON.parse(JSON.stringify(p)); sync(); render(); } }, 'Abrir'), el('button', { class: 'btn sm', onclick: () => { list.splice(i, 1); store.set('friends', list); renderSaved(); } }, 'Apagar')), p.notes ? el('div', { class: 'small mute', style: { marginTop: '6px' } }, p.notes) : null)) : el('div', { class: 'mute small' }, 'Nenhum ainda.'));
    }
    const save = el('button', { class: 'btn primary', onclick: () => { if (!cur.name.trim()) { nameI.focus(); return; } const i = list.findIndex((p) => p.name === cur.name); const c = JSON.parse(JSON.stringify(cur)); if (i >= 0) list[i] = c; else list.push(c); store.set('friends', list); renderSaved(); } }, 'Salvar amigo');
    root.replaceChildren(el('h1', {}, 'Perfis dos amigos'), el('p', { class: 'sub' }, 'Monte o perfil de cada adversário e receba ajustes de exploit. Vale anotar depois de cada sessão.'),
      el('div', { class: 'row' }, el('div', { class: 'col gap' }, el('div', { class: 'panel' }, el('div', { class: 'inl', style: { marginBottom: '10px' } }, nameI, save), el('div', { class: 'tiny mute', style: { marginBottom: '6px' } }, 'Começar de um modelo:'), el('div', { class: 'inl', style: { marginBottom: '12px' } }, archBtns), sliders, notes), saved),
        el('div', { class: 'col gap' }, out, el('div', { class: 'panel' }, el('h3', {}, 'Arquétipos comuns em jogos de amigos'), Object.values(ARCH).map((a) => el('div', { style: { marginBottom: '12px' } }, el('b', {}, a.name), el('div', { class: 'small mute' }, 'Como reconhecer: ' + a.rec), el('ul', { class: 'l small' }, a.ex.map((x) => el('li', {}, x))), el('div', { class: 'tiny' }, el('span', { class: 'tag r' }, 'Evite'), a.dont))))))); 
    render(); renderSaved();
  }
  APP.tabs.push({ id: 'friends', label: 'Amigos', mount });
})();
