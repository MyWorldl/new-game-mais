// P3-C (ng-modular-157): FLIP ao reordenar em "Organizar a Hoje" — os cards deslizam do lugar antigo para o novo.
// Uso: node hoje-reordenar-flip.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const waapi = id => { const e = document.getElementById(id); return e.getAnimations().filter(a => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    let { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(600);
    const ini = await p.evaluate(() => { const ids = ['hoje-humor', 'nivel-mini', 'cc-missoes', 'plano-porque-hoje', 'hoje-metricas', 'narrator-card', 'cc-semana']; return ids.filter(id => document.getElementById(id)).reduce((n, id) => n + (() => { const e = document.getElementById(id); return e.getAnimations().filter(a => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length; })(), 0); });
    t(L + 'na primeira montagem nenhum card é animado por FLIP', ini === 0, String(ini));
    await p.click('#hoje-organizar [data-ho="abrir"]'); await p.waitForTimeout(250);
    const r = await p.evaluate(async () => {
      const btn = document.querySelector('.ho-item [data-ho="desce"]'), a = btn.dataset.id;
      const itens = [...document.querySelectorAll('.ho-item [data-ho="desce"]')].map(x => x.dataset.id), bId = itens[1];
      const antesA = document.getElementById(a).getBoundingClientRect().top, antesB = document.getElementById(bId).getBoundingClientRect().top;
      btn.click();   // síncrono: lê as animações no mesmo instante
      const wa = [...document.getElementById(a).getAnimations(), ...document.getElementById(bId).getAnimations()].filter(x => !(x instanceof CSSAnimation) && !(x instanceof CSSTransition));
      const kf = wa.map(x => x.effect.getKeyframes().map(k => k.transform));
      await new Promise(rr => setTimeout(rr, 450));
      const dA = document.getElementById(a).getBoundingClientRect().top, dB = document.getElementById(bId).getBoundingClientRect().top;
      const fim = [...document.getElementById(a).getAnimations(), ...document.getElementById(bId).getAnimations()].filter(x => !(x instanceof CSSAnimation) && !(x instanceof CSSTransition)).length;
      return { n: wa.length, kf, trocou: dA > dB, desceuA: dA > antesA, subiuB: dB < antesB, fim, a, bId, nenhumQuebrado: !!document.getElementById(a).style.transform === false };
    });
    t(L + 'descer: os dois cards trocados animam (2 animações WAAPI)', r.n === 2, JSON.stringify(r.kf));
    t(L + 'FLIP: o card que desceu parte de cima (translateY < 0) e o que subiu parte de baixo (> 0)', r.kf.some(k => /translateY\(-/.test(k[0])) && r.kf.some(k => /translateY\([0-9.]/.test(k[0])) && r.kf.every(k => k[1] === 'none'), JSON.stringify(r.kf));
    t(L + 'o layout final já está no lugar certo (A abaixo de B)', r.trocou && r.desceuA && r.subiuB, JSON.stringify({ trocou: r.trocou }));
    t(L + 'as animações terminam sozinhas (≈260 ms) e não deixam transform preso', r.fim === 0 && r.nenhumQuebrado, String(r.fim));
    const rs = await p.evaluate(async () => { document.querySelector('[data-ho="restaura"]').click(); const n = [...document.querySelectorAll('#view-painel > *')].reduce((s, e) => s + e.getAnimations().filter(x => !(x instanceof CSSAnimation) && !(x instanceof CSSTransition)).length, 0); await new Promise(r => setTimeout(r, 400)); return n; });
    t(L + 'restaurar a ordem original também desliza', rs >= 2, String(rs));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
    // reduzir movimento
    ({ c, p } = await abre(b, w, 'dark', true));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(600);
    await p.click('#hoje-organizar [data-ho="abrir"]'); await p.waitForTimeout(250);
    const q = await p.evaluate(() => { const btn = document.querySelector('.ho-item [data-ho="desce"]'), a = btn.dataset.id, antes = [...document.getElementById('view-painel').children].map(e => e.id); btn.click(); const n = [...document.querySelectorAll('#view-painel > *')].reduce((s, e) => s + e.getAnimations().filter(x => !(x instanceof CSSAnimation) && !(x instanceof CSSTransition)).length, 0); const dep = [...document.getElementById('view-painel').children].map(e => e.id); return { n, mudou: antes.join() !== dep.join() }; });
    t(L + 'reduzir movimento: reordena sem animar', q.n === 0 && q.mudou, JSON.stringify(q));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
