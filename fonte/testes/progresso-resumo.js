// PR P2-3: o que saiu da aba Hoje (números, gráfico de peso, ranking, "Ver mais") e o que foi para Treino › Progresso
// (Resumo dos meses com PDF e botões de período, Hall de recordes e recado da semana passada). Uso: node progresso-resumo.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark', w < 600);
    const go = async s => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(600); };
    await go('#tab-painel');
    const hoje = await p.evaluate(() => ({ ids: ['quick-stats', 'cc-vermais', 'hoje-ranking', 'weight-chart', 'cc-peso', 'cc-recordes', 'last-week-recap', 'btn-export-resumo-pdf'].filter(id => document.querySelector('#view-painel #' + id)), cards: [...document.querySelectorAll('#view-painel h2')].filter(h => h.offsetParent).map(h => h.textContent.trim()) }));
    t(L + 'Hoje não tem números rápidos, gráfico de peso, ranking, resumo, recordes nem "Ver mais"', hoje.ids.length === 0, JSON.stringify(hoje));
    await go('#tab-treino'); await go('#subtab-treino-progresso');
    const v = await p.evaluate(() => { const vis = id => { const e = document.getElementById(id); return !!e && e.offsetParent !== null; }; const sw = document.querySelectorAll('#weight-period button'); return { resumo: vis('cc-peso'), titulo: (document.getElementById('resumo-titulo') || {}).textContent, pdf: vis('btn-export-resumo-pdf'), recordes: vis('cc-recordes'), recBody: (document.getElementById('recordes-body') || {}).textContent.trim().length, grid: document.querySelectorAll('#resumo-mes-body > *').length, seg: sw.length, ativo: [...sw].filter(x => x.classList.contains('active')).map(x => x.dataset.p).join(), h2: document.querySelector('#cc-peso h2') && document.querySelector('#cc-peso h2').id, sw: document.documentElement.scrollWidth - innerWidth }; });
    t(L + 'Treino › Progresso mostra o Resumo dos meses (90 dias) com Baixar PDF e três períodos', v.resumo && /Resumo dos meses/.test(v.titulo) && v.pdf && v.seg === 3 && v.ativo === '90' && v.grid >= 3 && v.h2 === 'resumo-titulo', JSON.stringify(v));
    await go('[data-prog-b="cargas"]'); v.recordes = await p.evaluate(() => document.getElementById('cc-recordes').offsetParent !== null);
    t(L + 'Treino › Progresso mostra o Hall de recordes com conteúdo', v.recordes && v.recBody > 10, JSON.stringify(v));
    t(L + 'sem rolagem lateral', v.sw <= 0, v.sw);
    await go('#weight-period [data-p="30"]');
    const t30 = await p.evaluate(() => ({ titulo: document.getElementById('resumo-titulo').textContent, ativo: [...document.querySelectorAll('#weight-period button')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.p).join() }));
    t(L + 'trocar para 30 dias muda o título para "Resumo do mês" e marca o botão', /Resumo do mês/.test(t30.titulo) && t30.ativo === '30', JSON.stringify(t30));
    await go('#weight-period [data-p="90"]');
    await go('#subtab-treino-plano');
    t(L + 'em outra sub-aba o resumo e os recordes somem', await p.evaluate(() => ['cc-peso', 'cc-recordes'].every(id => document.getElementById(id).offsetParent === null)));
    await go('#tab-corpo');
    t(L + 'Corpo continua com o gráfico de evolução (peso) e os números de composição', await p.evaluate(() => !!document.getElementById('evolucao-chart') && /Peso/.test(document.getElementById('view-corpo').innerText) && /IMC/.test(document.getElementById('view-corpo').innerText)));
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  console.log(`\n${ok} ok / ${bad} falhas`); await b.close(); process.exit(bad ? 1 : 0);
})();
