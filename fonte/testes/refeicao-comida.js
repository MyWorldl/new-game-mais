// ng-modular-199 (G): Dieta › Cardápio abre no dia de hoje e cada refeição pode ser marcada como comida. Uso: node refeicao-comida.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch(); const { c, p } = await abre(b, 360, 'dark', true);
  await p.evaluate(async () => { const db = await window.claude.use('db'); const s = await db.doc('config/settings').get(); const cur = (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; await db.doc('config/settings').set(Object.assign({}, cur, { cardapio: { configurado: true, jeito: 'omni', rotina: 'marmita' } })); });
  const vai = async () => { await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('subtab-dieta-cardapio').click()); await p.waitForTimeout(1500); };
  const le = () => p.evaluate(() => ({ dia: (document.querySelector('.cdp-day[aria-pressed="true"]') || {}).dataset.hoje, sum: (document.querySelector('.cdp-hoje') || {}).innerText, n: document.querySelectorAll('.cdp-meal').length, bt: [...document.querySelectorAll('.cdp-comi')].map(x => [x.getAttribute('aria-pressed'), x.innerText.trim(), Math.round(x.getBoundingClientRect().height)]), sw: document.documentElement.scrollWidth <= innerWidth }));
  await vai(); let r = await le();
  t('o cardápio abre no dia de hoje', r.dia === '1', r.dia); t('cada refeição tem o botão "Já comi" com 44 px', r.bt.length === r.n && r.n >= 3 && r.bt.every(x => x[0] === 'false' && x[1] === 'Já comi' && x[2] >= 43), JSON.stringify(r.bt)); t('resumo começa em zero', /^0 de \d refeições hoje/.test(r.sum || ''), r.sum);
  const kcal = await p.evaluate(() => Number(document.querySelector('.cdp-meal .cdp-mt').textContent.replace(/\D/g, '')));
  await p.evaluate(() => document.querySelector('.cdp-comi').click()); await p.waitForTimeout(500); r = await le();
  t('marcar uma refeição soma as calorias dela', /^1 de \d/.test(r.sum) && r.sum.includes(kcal.toLocaleString('pt-BR') + ' de'), r.sum + ' | ' + kcal); t('o botão vira "Comida"', r.bt[0][0] === 'true' && r.bt[0][1] === 'Comida'); t('o foco fica no botão', await p.evaluate(() => document.activeElement.classList.contains('cdp-comi')));
  await vai(); r = await le(); t('a marcação fica salva', /^1 de/.test(r.sum), r.sum);
  await p.evaluate(() => document.querySelector('.cdp-day[data-hoje="0"]').click()); await p.waitForTimeout(500); r = await le(); t('nos outros dias não há o que marcar', r.bt.length === 0 && !r.sum, JSON.stringify(r.sum));
  await p.evaluate(() => document.querySelector('.cdp-day[data-hoje="1"]').click()); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.cdp-comi.on').click()); await p.waitForTimeout(400); r = await le(); t('tocar de novo desmarca', /^0 de/.test(r.sum), r.sum);
  t('sem rolagem lateral e sem erros', r.sw && p.errs.length === 0, p.errs.join('|')); await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
