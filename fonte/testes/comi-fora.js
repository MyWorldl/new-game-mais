// ng-modular-200 (H): "Comi fora" registra a refeição como estimativa, sem mudar o resto do dia; menor de 18 não vê tamanho. Uso: node comi-fora.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const idade of [30, 16]) { const L = '[' + idade + ' anos] '; const { c, p } = await abre(b, 360, 'dark', true);
    await p.evaluate(async idade => { const db = await window.claude.use('db'); const le = async k => { const s = await db.doc(k).get(); return (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; }; await db.doc('config/settings').set(Object.assign({}, await le('config/settings'), { cardapio: { configurado: true, jeito: 'omni', rotina: 'marmita' } })); await db.doc('config/perfil').set(Object.assign({}, await le('config/perfil'), { idade })); }, idade);
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('subtab-dieta-cardapio').click()); await p.waitForTimeout(1500);
    const le = () => p.evaluate(() => ({ sum: (document.querySelector('.cdp-hoje') || {}).innerText, kcal: [...document.querySelectorAll('.cdp-meal .cdp-mt')].map(x => Number(x.textContent.replace(/\D/g, ''))), bt: (document.querySelector('.cdp-comi') || {}).innerText, alt: Math.min(...[...document.querySelectorAll('.cdp-fora')].map(x => x.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth <= innerWidth }));
    const a = await le(); t(L + 'botão "Comi fora" com 44 px', a.alt >= 43 && a.sw, a.alt); await p.evaluate(() => document.querySelector('.cdp-fora').click()); await p.waitForTimeout(500);
    if (idade === 30) { t(L + 'pergunta o tamanho e avisa que não precisa compensar', await p.evaluate(() => document.querySelectorAll('.modal [data-fora]').length === 3 && /não precisa pular refeição/.test(document.querySelector('.modal').textContent))); await p.evaluate(() => document.querySelector('[data-fora="maior"]').click()); await p.waitForTimeout(700); }
    const d = await le(), esperado = Math.round(a.kcal[0] * (idade === 30 ? 1.4 : 1)), li = Number((/≈ ([\d.]+) de/.exec(d.sum || '') || [])[1]?.replace(/\./g, ''));
    t(L + 'entra no resumo como estimativa', /^1 de/.test(d.sum) && Math.abs(li - esperado) <= 2, d.sum + ' | esperado ' + esperado); t(L + 'as outras refeições continuam iguais', JSON.stringify(d.kcal) === JSON.stringify(a.kcal));
    t(L + 'botão mostra Comi fora' + (idade === 30 ? ' e o tamanho' : ', sem tamanho'), idade === 30 ? /Comi fora · maior/.test(d.bt) : d.bt.trim() === 'Comi fora', d.bt); if (idade === 16) t(L + 'sem janela de tamanho', await p.evaluate(() => !document.querySelector('.modal [data-fora]')));
    await p.evaluate(() => document.querySelector('.cdp-comi').click()); await p.waitForTimeout(400); t(L + 'tocar de novo desmarca', /^0 de/.test((await le()).sum)); t(L + 'sem erros', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
