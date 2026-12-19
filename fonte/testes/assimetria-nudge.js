// P3-B (ng-modular-156): tempos assimétricos (entra 280 ms, sai 160 ms) e nudge uma única vez. Uso: node assimetria-nudge.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const s = x => (x || '').split(',').map(v => v.trim()).map(v => /ms$/.test(v) ? parseFloat(v) / 1000 : parseFloat(v));
const hooks = async p => { await p.evaluate(() => localStorage.setItem('ng_test_hooks', '1')); await p.reload(); await p.waitForTimeout(1500); };
const monta = () => {
  const d = document.createElement('div'); d.id = 'fx';
  d.innerHTML = '<div class="ngs-layer is-sheet" id="fx-sheet"><div class="ngs-scrim"></div><div class="ngs-panel"></div></div>' +
    '<div class="ngs-layer is-pop" id="fx-pop"><div class="ngs-scrim"></div><div class="ngs-panel"></div></div>' +
    '<div class="modal" id="fx-modal"></div>' + '<p id="fx-nudge">aviso</p><p id="fx-nudge2">aviso 2</p>';
  document.body.appendChild(d);
};
const le = () => {
  const g = (sel, ps) => { const e = document.querySelector(sel); const c = getComputedStyle(e); return { d: c.transitionDuration, f: c.transitionTimingFunction }; };
  const nav = document.querySelector('.nav-acoes');
  const r = { navFecha: g('.nav-acoes') };
  nav.classList.add('on'); r.navAbre = g('.nav-acoes'); nav.classList.remove('on');
  const sheet = document.getElementById('fx-sheet'), pop = document.getElementById('fx-pop');
  r.sheetFecha = { p: getComputedStyle(sheet.querySelector('.ngs-panel')).transitionDuration, s: getComputedStyle(sheet.querySelector('.ngs-scrim')).transitionDuration };
  r.popFecha = getComputedStyle(pop.querySelector('.ngs-panel')).transitionDuration;
  sheet.classList.add('in'); pop.classList.add('in');
  r.sheetAbre = { p: getComputedStyle(sheet.querySelector('.ngs-panel')).transitionDuration, s: getComputedStyle(sheet.querySelector('.ngs-scrim')).transitionDuration, pf: getComputedStyle(sheet.querySelector('.ngs-panel')).transitionTimingFunction };
  r.popAbre = getComputedStyle(pop.querySelector('.ngs-panel')).transitionDuration;
  r.modal = getComputedStyle(document.getElementById('fx-modal')).transitionDuration;
  r.vars = [getComputedStyle(document.documentElement).getPropertyValue('--dur-entra').trim(), getComputedStyle(document.documentElement).getPropertyValue('--dur-sai').trim()];
  return r;
};
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    let { c, p } = await abre(b, w, 'dark');
    await p.setViewportSize({ width: w, height: 760 }); await hooks(p);
    await p.evaluate(monta); const r = await p.evaluate(le);
    t(L + 'tokens: entra 280 ms, sai 160 ms', r.vars[0] === '280ms' && r.vars[1] === '160ms', r.vars.join(' | '));
    t(L + 'menu "+": sai em 160 ms com ease-in', s(r.navFecha.d).every(x => x === 0.16) && /cubic-bezier\(0\.4, 0, 1, 1\)/.test(r.navFecha.f), JSON.stringify(r.navFecha));
    t(L + 'menu "+": entra em 280/280 ms (dur-2 do sistema), o painel com a mola', JSON.stringify(s(r.navAbre.d)) === JSON.stringify([0.28, 0.28]) && /linear\(/.test(r.navAbre.f), JSON.stringify(r.navAbre).slice(0, 160));
    t(L + 'sheet: sai em 160 ms e entra em 280 ms (painel e fundo)', s(r.sheetFecha.p)[0] === 0.16 && s(r.sheetFecha.s)[0] === 0.16 && s(r.sheetAbre.p)[0] === 0.28 && s(r.sheetAbre.s)[0] === 0.28, JSON.stringify([r.sheetFecha, r.sheetAbre.p, r.sheetAbre.s]));
    t(L + 'pop-up de seleção: sai em 160 ms e entra em 280 ms', s(r.popFecha)[0] === 0.16 && s(r.popAbre)[0] === 0.28, r.popFecha + ' | ' + r.popAbre);
    t(L + 'modal: a entrada do cartão leva 280 ms (era 380)', s(r.modal)[0] === 0.28, r.modal);
    // nudge: uma vez por aviso
    const n = await p.evaluate(async () => {
      const f = window.__ngTest && window.__ngTest.ngNudgeUmaVez; if (!f) return { sem: true };
      const a = document.getElementById('fx-nudge'), a2 = document.getElementById('fx-nudge2');
      f('t-a', a); const n1 = a.getAnimations().length;
      await new Promise(r => setTimeout(r, 420)); f('t-a', a); const n2 = a.getAnimations().length;
      f('t-b', a2); const n3 = a2.getAnimations().length;
      return { n1, n2, n3 };
    });
    t(L + 'nudge: anima ao aparecer, não repete a mesma chave e aceita outro aviso', n.n1 === 1 && n.n2 === 0 && n.n3 === 1, JSON.stringify(n));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
    // reduzir movimento
    ({ c, p } = await abre(b, w, 'dark')); await p.setViewportSize({ width: w, height: 760 });
    await hooks(p); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(monta);
    const q = await p.evaluate(le);
    t(L + 'reduzir movimento: menu, sheet, pop-up e modal sem duração perceptível', [s(q.navFecha.d), s(q.navAbre.d), [s(q.sheetAbre.p)[0]], [s(q.popAbre)[0]], [s(q.modal)[0]]].flat().every(x => x <= 0.02), JSON.stringify([q.navAbre.d, q.sheetAbre.p, q.popAbre, q.modal]));
    const m = await p.evaluate(() => { const f = window.__ngTest.ngNudgeUmaVez, e = document.getElementById('fx-nudge'); f('r-a', e); return e.getAnimations().length; });
    t(L + 'reduzir movimento: nudge não anima', m === 0, String(m));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
