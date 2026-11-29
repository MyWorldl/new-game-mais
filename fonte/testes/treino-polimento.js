// Polimento das telas · Treino: seletores com indicador deslizante (períodos dos gráficos e ranking). Uso: node treino-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const tx = s => parseFloat((String(s).match(/matrix\(([^)]+)\)/) || [null, '0,0,0,0,0'])[1].split(',')[4]);
const info = sel => document.querySelector(sel) && (() => { const e = document.querySelector(sel); const cs = getComputedStyle(e, '::before'); return { slide: e.classList.contains('seg-slide'), op: cs.opacity, tr: cs.transform, n: e.querySelectorAll('button').length }; })();
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(1200);
    await p.evaluate(() => document.getElementById('subtab-treino-progresso').click()); await p.waitForTimeout(1500);
    for (const sel of ['#constancia-period', '#carga-period']) {
      const a = await p.evaluate(info, sel);
      t(L + sel + ' tem indicador deslizante visível', a && a.slide && a.op === '1' && a.n >= 2, JSON.stringify(a));
      const alvo = await p.evaluate(sel => { const bs = [...document.querySelectorAll(sel + ' button')]; const i = bs.findIndex(x => !(x.classList.contains('active') || x.getAttribute('aria-pressed') === 'true')); return i + 1; }, sel);
      if (a && alvo > 0) {
        await p.click(sel + ' button:nth-of-type(' + alvo + ')'); await p.waitForTimeout(500);
        const a2 = await p.evaluate(info, sel);
        t(L + sel + ': clicar em outra opção move o indicador', Math.abs(tx(a2.tr) - tx(a.tr)) > 20, JSON.stringify([a.tr, a2.tr]));
      }
    }
    await p.evaluate(() => document.getElementById('subtab-treino-ranking').click()); await p.waitForTimeout(2000);
    const r = await p.evaluate(info, '#rk-per');
    if (r) t(L + 'ranking: seletor de período com indicador deslizante', r.slide && r.op === '1', JSON.stringify(r)); else console.log('SKIP ' + L + 'ranking sem seletor de período neste estado');
    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#view-treino', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t(L + 'axe sem violações no Treino', v.length === 0, v.join(',')); }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
