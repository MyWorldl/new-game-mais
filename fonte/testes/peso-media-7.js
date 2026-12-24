// ng-modular-196 (I): Corpo › Evolução mostra a média de 7 dias do peso e o ritmo por semana. Uso: node peso-media-7.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch(); const { c, p } = await abre(b, 390, 'dark', true);
  const semeia = lista => p.evaluate(async lista => { const db = await window.claude.use('db'); const iso = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    for (let i = 0; i < 120; i++) { try { await db.doc('medicoes/' + iso(i)).delete(); } catch (e) { } } for (const [n, kg] of lista) await db.doc('medicoes/' + iso(n)).set({ pesoKg: kg }); }, lista);
  const ve = async () => { await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(900);
    return p.evaluate(() => { const m = document.querySelector('#evolucao-callout .ev-media'); return { media: m && m.textContent, linhas: document.querySelectorAll('#evolucao-chart .chart-linha').length, traco: document.querySelectorAll('#evolucao-chart .chart-linha.tracejada').length, leg: !document.getElementById('evolucao-legend').hidden, sw: document.documentElement.scrollWidth <= innerWidth }; }); };
  // 21 dias atrás: 80 e 82 (média 81); últimos 7 dias: 79, 81, 80 (média 80) → −1 kg em 20 dias = −0,35 → −0,4 kg por semana (o 1º dia com duas medições é 20 dias atrás)
  await semeia([[21, 80], [20, 82], [6, 79], [3, 81], [0, 80]]); let r = await ve();
  t('média de 7 dias correta', /Média de 7 dias: 80,0 kg/.test(r.media || ''), r.media); t('ritmo por semana correto', /[-−]0,(3|4) kg por semana desde/.test(r.media || ''), r.media);
  t('duas linhas: peso do dia tracejado e média cheia, com legenda', r.linhas === 2 && r.traco === 1 && r.leg, JSON.stringify(r)); t('sem rolagem lateral', r.sw);
  await semeia([[60, 85], [30, 84], [0, 83]]); r = await ve();
  t('quem pesa uma vez por mês continua com uma linha só, sem média', !r.media && r.linhas === 1 && !r.leg, JSON.stringify(r));
  await semeia([[3, 80], [2, 80.4], [0, 80.2]]); r = await ve();
  t('com menos de 10 dias mostra a média, sem inventar ritmo', /Média de 7 dias/.test(r.media || '') && !/por semana|estável/.test(r.media), r.media);
  await p.evaluate(() => { const x = [...document.querySelectorAll('#view-corpo button')].find(e => /Cintura/.test(e.textContent)); if (x) x.click(); }); await p.waitForTimeout(400);
  t('sem erros', p.errs.length === 0, p.errs.join('|'));
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
