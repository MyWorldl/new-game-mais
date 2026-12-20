// ng-modular-187: no celular a "Ficha de personagem" do Perfil começa recolhida (Perfil mais curto); abre com toque; no computador fica aberta.
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({ open: document.getElementById('ficha-card').open, alt: Math.round(document.getElementById('view-perfil').getBoundingClientRect().height), gridVis: document.getElementById('attrs-grid').getBoundingClientRect().height > 0, sum: document.querySelector('#ficha-card > summary').getBoundingClientRect().height }));
    t('[' + w + '] ficha começa recolhida e o Perfil fica abaixo de 3.600 px', !r.open && r.alt < 3600, JSON.stringify(r));
    t('[' + w + '] título da ficha com alvo de toque ≥ 44 px', r.sum >= 44, r.sum);
    await p.locator('#ficha-card > summary').click(); await p.waitForTimeout(400);
    t('[' + w + '] toque no título abre a ficha com os atributos', await p.evaluate(() => document.getElementById('ficha-card').open && document.getElementById('attrs-grid').getBoundingClientRect().height > 100));
    t('[' + w + '] sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  { const { c, p } = await abre(b, 1280, 'dark', false);
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1200);
    t('[1280] no computador a ficha fica aberta', await p.evaluate(() => document.getElementById('ficha-card').open));
    await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
