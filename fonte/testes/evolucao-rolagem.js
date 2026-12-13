// P3-D (ng-modular-158): o gráfico de Corpo › Evolução se desenha conforme rola (animation-timeline: view()).
// Uso: node evolucao-rolagem.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const abreCorpo = async (p) => { await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(700); };
const le = () => {
  const l = document.querySelector('#evolucao-chart .chart-linha:not(.tracejada)'), a = document.querySelector('#evolucao-chart .chart-area');
  const g = e => e ? getComputedStyle(e) : null;
  return { tem: !!l, des: document.getElementById('evolucao-chart').dataset.desenha,
    tl: l ? g(l).animationTimeline : '', name: l ? g(l).animationName : '', dur: l ? g(l).animationDuration : '',
    areaTl: a ? g(a).animationTimeline : '', areaTem: !!a, off: l ? parseFloat(g(l).strokeDashoffset) : NaN };
};
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    let { c, p } = await abre(b, w, 'dark');
    await abreCorpo(p);
    const sup = await p.evaluate(() => CSS.supports('animation-timeline', 'view()'));
    t(L + 'o navegador do teste suporta view()', sup);
    let r = await p.evaluate(le);
    t(L + 'a linha do gráfico existe e foi marcada para desenhar', r.tem && r.des === '1', JSON.stringify(r));
    t(L + 'o desenho é guiado pela rolagem (não por tempo)', /ng-evo/.test(r.tl) && /grafico-desenha/.test(r.name), r.tl + ' | ' + r.name);
    t(L + 'a área (quando existe) também segue a rolagem', r.areaTl === '' || /ng-evo/.test(r.areaTl), r.areaTl);
    // fora da vista: linha escondida; depois de rolar até o gráfico: linha completa
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(150);
    const topo = await p.evaluate(() => { const s = document.getElementById('evolucao-chart'); return { y: s.getBoundingClientRect().top, vh: innerHeight, off: parseFloat(getComputedStyle(s.querySelector('.chart-linha:not(.tracejada)')).strokeDashoffset) }; });
    const meio = await p.evaluate(async () => { const s = document.getElementById('evolucao-chart'); s.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 250)); return parseFloat(getComputedStyle(s.querySelector('.chart-linha:not(.tracejada)')).strokeDashoffset); });
    const fim = await p.evaluate(async () => { const s = document.getElementById('evolucao-chart'); s.scrollIntoView({ block: 'start' }); window.scrollBy(0, 120); await new Promise(r => setTimeout(r, 250)); return parseFloat(getComputedStyle(s.querySelector('.chart-linha:not(.tracejada)')).strokeDashoffset); });
    t(L + 'abaixo da dobra a linha ainda não apareceu (dashoffset > 0 se o gráfico está fora da tela)', topo.y < topo.vh || topo.off > 0.5, JSON.stringify(topo));
    t(L + 'ao rolar até o gráfico a linha vai se completando (dashoffset diminui)', fim < 0.05 && meio <= (topo.y >= topo.vh ? topo.off : 1.02), 'topo ' + topo.off + ' meio ' + meio + ' fim ' + fim);
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
    // reduzir movimento: sem timeline de rolagem
    ({ c, p } = await abre(b, w, 'dark'));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await abreCorpo(p);
    r = await p.evaluate(le);
    t(L + 'reduzir movimento: o gráfico não usa timeline de rolagem', !/ng-evo|view/.test(r.tl) && !/ng-evo|view/.test(r.areaTl), r.tl + ' | ' + r.areaTl);
    t(L + 'reduzir movimento: a linha aparece inteira (dashoffset 0 ou sem dash)', r.off === 0 || isNaN(r.off) || r.name === 'none', JSON.stringify(r));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
