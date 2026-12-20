// Hoje: o progresso da semana deixou de aparecer em vários cartões (ng-modular-150).
// Uso: node hoje-semana-unica.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const r = await p.evaluate(() => {
      const v = document.getElementById('view-painel'), vis = e => e && e.offsetParent !== null;
      const eyebrows = [...v.querySelectorAll('.hm-card .eyebrow')].filter(vis).map(e => e.textContent.trim().toLowerCase());
      const texto = v.innerText.replace(/\s+/g, ' ');
      const wl = document.getElementById('ha-t-sem'), ws = document.getElementById('week-status');
      return {
        eyebrows, semCartaoSemana: !v.querySelector('.hm-card[data-hm="sem"]'),
        faltamFechar: (texto.match(/Faltam? \d+ treinos? para fechar a meta/g) || []).length,
        label: wl.textContent.replace(/^Semana · /, ''), labelVisivel: vis(wl), status: ws.textContent, statusOculto: ws.hidden || !vis(ws),
        meta: document.getElementById('wg-val').textContent,
        pagina: document.documentElement.scrollWidth <= innerWidth + 1,
      };
    });
    t(L + 'o resumo de Hoje não tem mais o cartão "Treinos da semana"', r.semCartaoSemana && !r.eyebrows.includes('treinos da semana'), JSON.stringify(r.eyebrows));
    t(L + 'a frase "Faltam N treinos para fechar a meta" não aparece mais', r.faltamFechar === 0, r.faltamFechar);
    t(L + 'o texto do anel conta feitos ÷ meta ("N de K treinos da meta")', r.labelVisivel && new RegExp('^\\d+ de ' + r.meta + ' treinos da meta( · \\+\\d+ bônus)?$').test(r.label), r.label + ' | meta ' + r.meta);
    t(L + 'a linha de status da meta some quando não há nada novo a dizer (sem faixa vazia)', r.statusOculto || /Meta da semana batida|Nenhum treino/.test(r.status), JSON.stringify([r.status, r.statusOculto]));
    t(L + 'sem rolagem lateral', r.pagina);
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
