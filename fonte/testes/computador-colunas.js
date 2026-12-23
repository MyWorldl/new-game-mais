// ng-modular-194: no computador (1100 px ou mais) o conteúdo curto fica em duas colunas e seletores e selos não esticam. Uso: node computador-colunas.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const lado = (a, b) => Math.abs(a.top - b.top) < 3 && b.left >= a.right - 1;
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1024, 1280, 1440]) { const L = '[' + w + '] ', dois = w >= 1100; const { c, p } = await abre(b, w, 'dark', w < 768);
    const vai = async (tab, sub, parte) => { await p.evaluate(i => document.getElementById(i).click(), tab); await p.waitForTimeout(350); if (sub) await p.evaluate(i => document.getElementById(i).click(), sub); if (parte) await p.evaluate(k => document.querySelector('[data-prog-b="' + k + '"]').click(), parte); await p.waitForTimeout(800); };
    const R = ids => p.evaluate(ids => ids.map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, w: r.width, h: r.height }; }), ids);
    await vai('tab-treino', 'subtab-treino-progresso', 'constancia'); let r = await R(['#view-treino > .card[data-prog="constancia"]', '#cc-peso']);
    t(L + 'Constância e Resumo ' + (dois ? 'lado a lado' : 'empilhados'), lado(r[0], r[1]) === dois, JSON.stringify(r));
    const seg = await p.evaluate(() => Math.max(...[...document.querySelectorAll('#view-treino .card .seg')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect().width))); t(L + 'seletores dentro dos cartões com até 560 px no computador', !dois || seg <= 561, seg);
    await vai('tab-treino', 'subtab-treino-progresso', 'cargas'); r = await R(['#analise-treino-card', '#cc-recordes']); t(L + 'Análise e Recordes ' + (dois ? 'lado a lado' : 'empilhados'), lado(r[0], r[1]) === dois, JSON.stringify(r));
    await vai('tab-perfil', 'subtab-perfil'); r = await R(['#perfil-dados-card', '#nivel-card', '#marcos-card', '#conquistas-card', '.ach-grid .badge-item']); t(L + 'Perfil: dados e patente, marcos e conquistas ' + (dois ? 'lado a lado' : 'empilhados'), lado(r[0], r[1]) === dois && lado(r[2], r[3]) === dois, JSON.stringify(r));
    t(L + 'selo de conquista entre 44 e ' + (dois ? 81 : 130) + ' px', r[4].w >= 40 && r[4].w <= (dois ? 81 : 130), r[4].w);
    t(L + 'sem erros e sem rolagem lateral', p.errs.length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.errs.join('|')); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
