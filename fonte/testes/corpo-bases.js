// Corpo (ng-modular-163): toda variação diz de onde parte, o gráfico de Evolução termina de se desenhar quando entra na tela
// e os seletores de 4 opções passam para 2 x 2 com letra grande. Uso: node corpo-bases.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:130%}'); document.adoptedStyleSheets = [sh]; });
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const tx = s => [...document.querySelectorAll(s)].filter(e => e.offsetParent).map(e => e.textContent.trim().replace(/\s+/g, ' '));
      const cols = id => { const e = document.getElementById(id); return e ? getComputedStyle(e).gridTemplateColumns.split(' ').length : -1; };
      return { dl: tx('#evolucao-tabs .metric-tab:not([data-metric="comparar"]) .dl'), chip: tx('.mu-chip'), ev: tx('.ev-chip'), colsPeriodo: cols('evolucao-period'), colsOrdem: cols('med-ordem'),
        estoura: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    t(L + 'cada tile da Evolução com variação escreve a base ("… desde 7 out")', r.dl.length >= 3 && r.dl.filter(x => /[▲▼]/.test(x)).every(x => /desde \d+ \w{3}$/.test(x)) && r.dl.some(x => /desde/.test(x)), JSON.stringify(r.dl));
    t(L + 'o peso de cima diz "desde a última medição (dd mmm)"', r.chip.length >= 1 && r.chip.every(x => /desde a última medição \(\d+ \w{3}\)$|igual à última medição/.test(x)), JSON.stringify(r.chip));
    t(L + 'o selo do gráfico mantém "desde dd mmm" (1ª medição do período) e o tile de peso usa a mesma data', r.ev.length >= 1 && (m => !!m && r.dl.some(x => x.endsWith(m[1])))(r.ev[0].match(/(desde \d+ \w{3})$/)), JSON.stringify([r.ev, r.dl]));
    t(L + 'com letra grande, período da Evolução e "Ordenar por" ficam em 2 colunas', r.colsPeriodo === 2 && r.colsOrdem === 2, r.colsPeriodo + ' / ' + r.colsOrdem);
    t(L + 'sem rolagem lateral', !r.estoura);
    // gráfico: com o gráfico inteiro na parte de baixo da tela (página sem mais para rolar), a linha já está completa
    const off = await p.evaluate(async () => {
      const s = document.getElementById('evolucao-chart'), wrap = s.parentElement;
      wrap.scrollIntoView({ block: 'end' }); await new Promise(r => setTimeout(r, 500));
      const l = s.querySelector('.chart-linha:not(.tracejada)'), r = wrap.getBoundingClientRect();
      return { off: parseFloat(getComputedStyle(l).strokeDashoffset), dentro: r.top >= 0 && r.bottom <= innerHeight + 1, y: Math.round(r.top), vh: innerHeight };
    });
    t(L + 'gráfico todo dentro da tela, rente à borda de baixo: a linha está completa (dashoffset 0)', off.dentro && off.off < 0.02, JSON.stringify(off));
    // letra a 150 % e 200 %: o chip do peso quebra de linha em vez de empurrar a página para o lado
    for (const pct of [150, 200]) {
      await p.evaluate(pct => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + pct + '%}'); document.adoptedStyleSheets = [sh]; }, pct);
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
      const e = await p.evaluate(() => { const c = document.querySelector('.mu-chip'); const r = c && c.getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, chipDir: r ? Math.round(r.right) : null }; });
      t(L + 'letra a ' + pct + ' %: sem rolagem lateral e o chip do peso cabe na tela', e.sw <= e.iw + 1 && e.chipDir !== null && e.chipDir <= e.iw, JSON.stringify(e));
    }
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
