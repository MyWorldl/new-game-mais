// Garante o relógio fixo da bateria (relogio-fixo.js): o Node e a página enxergam a mesma data, o tempo continua correndo
// e todo caminho de abertura de página (newPage, newContext) recebe o deslocamento. Sem NG_DATA o teste pula.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8791';
const alvo = process.env.NG_DATA;
if (!alvo) { console.log('SKIP data-fixa: sem NG_DATA, a bateria usa o dia real'); process.exit(0); }
let ok = 0, falhas = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log('ok   ' + nome); } else { falhas++; console.log('FAIL ' + nome + (extra ? '  ' + extra : '')); } };
(async () => {
  const esperado = new Date(alvo).toISOString().slice(0, 10);
  t('Node enxerga a data fixa', new Date().toISOString().slice(0, 10) === esperado, new Date().toISOString());
  const b = await chromium.launch();
  const p1 = await b.newPage();                               // caminho newPage
  const c = await b.newContext(); const p2 = await c.newPage(); // caminho newContext
  for (const [nome, p] of [['newPage', p1], ['newContext', p2]]) {
    await p.goto(URL + '/index.html', { waitUntil: 'domcontentloaded' });
    const d = await p.evaluate(() => ({ iso: new Date().toISOString(), dia: new Date().getDay(), ms: Date.now() }));
    t('página (' + nome + ') enxerga a mesma data', d.iso.slice(0, 10) === esperado, d.iso);
    t('página (' + nome + ') e Node com o mesmo dia da semana', d.dia === new Date().getDay(), d.dia + ' x ' + new Date().getDay());
    await p.waitForTimeout(600);
    const ms2 = await p.evaluate(() => Date.now());
    t('o tempo da página (' + nome + ') continua correndo', ms2 - d.ms >= 500 && ms2 - d.ms < 3000, String(ms2 - d.ms));
  }
  await b.close();
  console.log(ok + ' ok, ' + falhas + ' falhas');
  process.exit(falhas ? 1 : 0);
})();
