// ng-modular-183 (DS etapa 4, 8/8): ng-anim — ao abrir uma tela os cartões entram em cascata, só com deslocamento; desligado em movimento reduzido e Modo economia.
// Uso: node ng-anim-telas.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const modo of ['normal', 'reduzido', 'economia']) {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: modo === 'reduzido' ? 'reduce' : 'no-preference' });
    await c.addInitScript((modo) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); if (modo === 'economia') localStorage.setItem('ng_economia', '1'); } catch (e) {} }, modo);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()) });
    if (modo === 'economia') await p.evaluate(() => { document.documentElement.dataset.economia = '1'; });
    else await p.evaluate(() => { delete document.documentElement.dataset.economia; });
    await p.evaluate(() => document.getElementById('tab-corpo').click());
    await p.waitForTimeout(60);
    const r = await p.evaluate(() => {
      const v = document.querySelector('.view:not([hidden])'); const cards = [...v.querySelectorAll(':scope > .card, :scope > section')];
      const an = cards.slice(0, 4).map(e => { const s = getComputedStyle(e); return { n: s.animationName, d: s.animationDelay, op: s.opacity }; });
      return { cls: v.classList.contains('ng-anim'), an, id: v.id };
    });
    if (modo === 'normal') {
      t('[normal] a tela que abriu ganha ng-anim', r.cls, JSON.stringify(r));
      t('[normal] os cartões usam ng-rise-t, com atraso crescente, e ficam 100 % opacos', r.an.length >= 2 && r.an.every(a => a.n === 'ng-rise-t' && a.op === '1') && parseFloat(r.an[1].d) > parseFloat(r.an[0].d) - 0.001, JSON.stringify(r.an));
      await p.waitForTimeout(1200);
      const fim = await p.evaluate(() => document.querySelector('.view:not([hidden])').classList.contains('ng-anim'));
      t('[normal] a classe sai depois da entrada (a tela fica parada)', fim === false);
    } else {
      t('[' + modo + '] sem animação nos cartões', r.an.every(a => a.n === 'none'), JSON.stringify(r.an));
    }
    t('[' + modo + '] sem erros de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
