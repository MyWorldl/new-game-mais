// P3-A (ng-modular-155): véu atrás da barra inferior e dicas (placeholder) nas Calculadoras. Uso: node veu-calculadoras.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    await p.setViewportSize({ width: w, height: 760 });
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(600);
    const v = await p.evaluate(() => {
      const cs = getComputedStyle(document.body, '::after'), nav = document.getElementById('bottomnav'), nr = nav.getBoundingClientRect();
      const altura = parseFloat(cs.height), zn = parseInt(getComputedStyle(nav).zIndex, 10);
      document.documentElement.classList.add('kb-open'); const oculto = getComputedStyle(document.body, '::after').display === 'none'; document.documentElement.classList.remove('kb-open');
      return { pos: cs.position, z: parseInt(cs.zIndex, 10), zn, pe: cs.pointerEvents, altura, navH: nr.height, fresta: innerHeight - nr.bottom, bg: cs.backgroundImage.slice(0, 40), oculto };
    });
    t(L + 'véu: fixo na base, por trás da barra e sem capturar toque', v.pos === 'fixed' && v.z < v.zn && v.pe === 'none', JSON.stringify(v));
    t(L + 'véu: cobre a barra, a fresta de baixo e um pouco acima', v.altura >= v.navH + v.fresta + 12, v.altura + ' / ' + (v.navH + v.fresta));
    t(L + 'véu: é um degradê (não uma faixa sólida)', /linear-gradient/.test(v.bg), v.bg);
    t(L + 'véu: some com o teclado aberto (kb-open)', v.oculto);
    // Calculadoras
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.getElementById('subtab-treino-calculadoras'); if (b) b.click(); }); await p.waitForTimeout(500);
    const ph = await p.evaluate(() => [...document.querySelectorAll('#calc-1rm-peso, #calc-1rm-reps, #calc-plate-total, #calc-plate-bar, #calc-warmup-peso')].map(i => i.placeholder));
    t(L + 'Calculadoras: os 5 campos trazem exemplo "ex.: …"', ph.length === 5 && ph.every(x => /^ex\.: \d+/.test(x)), JSON.stringify(ph));
    const rot = await p.evaluate(() => document.getElementById('calc-1rm-reps').closest('label').textContent.trim());
    t(L + 'Calculadoras: o rótulo de repetições diz a faixa (1 a 20) e o exemplo cabe no campo', /1 a 20/.test(rot) && ph[1].length <= 10, rot + ' | ' + ph[1]);
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // desktop: sem véu
  const { c, p } = await abre(b, 1280, 'dark');
  const d = await p.evaluate(() => getComputedStyle(document.body, '::after').content);
  t('[1280] sem véu no desktop (a navegação é lateral)', d === 'none' || d === 'normal', d);
  await c.close(); await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
