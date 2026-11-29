// Polimento das telas · Perfil: seções recolhíveis (Ficha, Próximos marcos, Conquistas) e campo numérico com − e + no editor. Uso: node perfil-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark');
    const L = w + ': ';
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1500);
    const s0 = await p.evaluate(() => ['ficha-card', 'marcos-card', 'conquistas-card'].map(id => { const d = document.getElementById(id); return { id, tag: d.tagName, open: d.open, h2: d.querySelector('summary h2').textContent.trim(), alt: d.querySelector('summary').getBoundingClientRect().height }; }));
    t(L + '3 seções são <details> abertos por padrão, com título no resumo e alvo ≥ 44 px', s0.every(x => x.tag === 'DETAILS' && x.open && x.alt >= 44), JSON.stringify(s0));
    await p.click('#conquistas-card > summary'); await p.waitForTimeout(300);
    const s1 = await p.evaluate(() => { const d = document.getElementById('conquistas-card'); const g = document.getElementById('achievements-grid'); return { open: d.open, vis: g.checkVisibility({ contentVisibilityAuto: true, checkVisibilityCSS: true }) }; });
    t(L + 'tocar no título recolhe Conquistas (a grade some)', !s1.open && !s1.vis, JSON.stringify(s1));
    await p.focus('#conquistas-card > summary'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    t(L + 'Enter no título reabre (teclado)', await p.evaluate(() => document.getElementById('conquistas-card').open));
    // editor: steppers
    await p.evaluate(() => document.getElementById('btn-edit-perfil').click()); await p.waitForTimeout(500);
    const r0 = await p.evaluate(() => ({ n: document.querySelectorAll('.stp').length, idade: document.getElementById('p-idade').value, alt: document.getElementById('p-altura').value, rot: [...document.querySelectorAll('.stp-b')].map(x => x.getAttribute('aria-label')).join('|'), tam: Math.min(...[...document.querySelectorAll('.stp-b')].map(x => x.getBoundingClientRect().height)) }));
    t(L + 'idade, altura e peso meta ganham botões − e + rotulados, com alvo ≥ 44 px', r0.n === 3 && /Diminuir idade\|Aumentar idade/.test(r0.rot) && r0.tam >= 44, JSON.stringify(r0));
    await p.click('.stp:has(#p-idade) .stp-b:last-child'); await p.click('.stp:has(#p-idade) .stp-b:last-child'); await p.click('.stp:has(#p-idade) .stp-b:first-child');
    const r1 = await p.evaluate(() => document.getElementById('p-idade').value);
    t(L + '+ + − muda a idade em +1', Number(r1) === Number(r0.idade) + 1, r0.idade + ' → ' + r1);
    await p.evaluate(() => { const i = document.getElementById('p-meta'); i.value = ''; });
    await p.click('.stp:has(#p-meta) .stp-b:last-child');
    const m1 = await p.evaluate(() => document.getElementById('p-meta').value);
    t(L + 'campo vazio: + parte do mínimo seguro, sem NaN', /^\d+(\.\d)?$/.test(m1) && Number(m1) >= 0, m1);
    await p.fill('#p-altura', '171'); await p.click('.stp:has(#p-altura) .stp-b:last-child');
    t(L + 'digitar continua funcionando e + soma 1 cm', await p.evaluate(() => document.getElementById('p-altura').value) === '172');
    t(L + 'editor sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => (await axe.run('#modal-root', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length));
      t(L + 'axe sem violações no editor', v.length === 0, v.join(','));
    }
    t(L + 'sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
