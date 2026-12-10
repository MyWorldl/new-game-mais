// Polimento 2 · Dieta › Cardápio: "Como você come" recolhido com resumo, botões (pílulas) em vez de listas e alvos de toque.
// Uso: node cardapio-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark', w < 600);
    await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(600);
    await p.evaluate(() => document.getElementById('subtab-dieta-cardapio').click()); await p.waitForTimeout(1200);
    const f = p.locator('[data-form="salvar"]'); if (await f.count()) { await f.evaluate(e => e.click()); await p.waitForTimeout(1200); }
    await p.waitForSelector('.cdp-cfg', { timeout: 20000 });
    const est = () => p.evaluate(() => { const g = document.querySelector('details.cdp-cfg'); return { aberto: g.open, resumo: g.querySelector('[data-r="cfgresumo"]').textContent, vis: getComputedStyle(g.querySelector('[data-r="cfgresumo"]')).display !== 'none' }; });
    const e0 = await est();
    t(L + 'começa recolhido, com o resumo "jeito · rotina" na linha', !e0.aberto && e0.vis && /^.+ · .+$/.test(e0.resumo) && !/refeiç/.test(e0.resumo), JSON.stringify(e0));
    const altura = await p.evaluate(() => Math.round(document.querySelector('.cdp-cfg').getBoundingClientRect().height));
    t(L + 'recolhido ocupa uma linha (≤ 72 px)', altura <= 72, altura + ' px');
    await p.click('.cdp-cfg > summary'); await p.waitForTimeout(300);
    const g = await p.evaluate(() => ({ jeito: document.querySelectorAll('[data-cdp="jeito"]').length, rotina: document.querySelectorAll('[data-cdp="rotina"]').length, nref: document.querySelectorAll('[data-cdp="nref"]').length, marcados: [...document.querySelectorAll('.cdp-pills')].map(x => x.querySelectorAll('[aria-pressed="true"]').length).join(), selOculto: [...document.querySelectorAll('select[data-cdp-sel]')].every(s => s.hidden), alvo: Math.min(...[...document.querySelectorAll('.cdp-pill')].map(x => Math.round(x.getBoundingClientRect().height))), ov: document.documentElement.scrollWidth > innerWidth }));
    t(L + 'aberto: 5 jeitos, 5 rotinas, 4 refeições, uma opção marcada por grupo', g.jeito === 5 && g.rotina === 5 && g.nref === 4 && g.marcados === '1,1,1', JSON.stringify(g));
    t(L + 'botões com alvo ≥ 44 px, listas suspensas ocultas e sem rolagem lateral', g.alvo >= 44 && g.selOculto && !g.ov, JSON.stringify(g));
    // escolher rotina "corrido": 4 refeições liberadas; "marmita": refeições travadas em 5
    await p.click('[data-cdp="rotina"][data-v="corrido"]'); await p.waitForTimeout(700);
    const r1 = await p.evaluate(() => ({ on: document.querySelector('[data-cdp="rotina"][data-v="corrido"]').getAttribute('aria-pressed'), val: document.querySelector('[data-cdp-sel="rotina"]').value, resumo: document.querySelector('[data-r="cfgresumo"]').textContent, nrefLivre: ![...document.querySelectorAll('[data-cdp="nref"]')].some(x => x.disabled), aberto: document.querySelector('details.cdp-cfg').open }));
    t(L + 'clicar em "Dia corrido" marca o botão, atualiza o valor e mantém o grupo aberto', r1.on === 'true' && r1.val === 'corrido' && r1.nrefLivre && r1.aberto && /Dia corrido/.test(r1.resumo), JSON.stringify(r1));
    await p.click('[data-cdp="nref"][data-v="4"]'); await p.waitForTimeout(700);
    t(L + 'escolher 4 refeições mostra 4 refeições no dia', await p.locator('.cdp-meal').count() === 4);
    await p.click('[data-cdp="rotina"][data-v="marmita"]'); await p.waitForTimeout(700);
    const r2 = await p.evaluate(() => ({ trav: [...document.querySelectorAll('[data-cdp="nref"]')].every(x => x.disabled), cinco: document.querySelector('[data-cdp="nref"][data-v="5"]').getAttribute('aria-pressed'), meals: document.querySelectorAll('.cdp-meal').length }));
    t(L + 'Marmita da semana trava as refeições em 5', r2.trav && r2.cinco === 'true' && r2.meals === 5, JSON.stringify(r2));
    await p.click('[data-cdp="jeito"][data-v="vegan"]'); await p.waitForTimeout(700);
    const r3 = await p.evaluate(() => ({ on: document.querySelector('[data-cdp="jeito"][data-v="vegan"]').getAttribute('aria-pressed'), antes: document.querySelector('[data-cdp="jeito"][data-v="omni"]').getAttribute('aria-pressed'), resumo: document.querySelector('[data-r="cfgresumo"]').textContent }));
    t(L + 'trocar o jeito de comer move a marcação e o resumo', r3.on === 'true' && r3.antes === 'false' && /Vegano/.test(r3.resumo), JSON.stringify(r3));
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(500);
    await p.evaluate(() => document.getElementById('subtab-dieta-cardapio').click()); await p.waitForTimeout(1500);
    const e1 = await est();
    t(L + 'depois de recarregar, a escolha continua e o grupo volta recolhido', !e1.aberto && /Vegano/.test(e1.resumo) && /Marmita/.test(e1.resumo), JSON.stringify(e1));
    t(L + 'sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    if (axeSrc) {
      await p.click('.cdp-cfg > summary'); await p.waitForTimeout(1500); await p.evaluate(axeSrc);   // espera as transições terminarem (contraste medido no meio da animação dá falso alerta)
      const v = await p.evaluate(async () => (await axe.run(document.getElementById('cardapio-card'), { runOnly: ['wcag2a', 'wcag2aa'] })).violations.flatMap(x => x.nodes.map(n => x.id + ' ' + n.target.join(' '))));
      t(L + 'axe sem violações no cartão do cardápio (aberto)', v.length === 0, v.slice(0, 3).join(' | '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
