// ng-modular-193: visões repetidas juntadas (Hoje, Corpo, ranking, tutorial), fontes recolhidas e temas em grade. Uso: node visoes-juntas.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 360, 1280]) { const L = '[' + w + '] '; const { c, p } = await abre(b, w, 'dark', w < 768);
    const vai = async (tab, sub) => { await p.evaluate(i => document.getElementById(i).click(), tab); await p.waitForTimeout(350); if (sub) await p.evaluate(i => document.getElementById(i).click(), sub); await p.waitForTimeout(700); };
    await p.evaluate(async () => { const db = await window.claude.use('db'); const ds = '2026-12-09', d = await db.doc('checkins/' + ds).get(); const v = Object.assign({}, d.data()); delete v.hab; await db.doc('checkins/' + ds).set(v); }); await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove())); await vai('tab-painel');
    const h = await p.evaluate(() => ({ hab: !!document.getElementById('hoje-metricas'), cont: !!document.getElementById('wg-count'), pips: !!document.getElementById('wg-pips'), ajuste: !!document.getElementById('wg-plus'), anel: /de \d+ treinos da meta/.test(document.getElementById('ha-t-sem').textContent) }));
    t(L + 'Hoje: sem o cartão de hábitos repetido e a meta sem repetir o anel', !h.hab && !h.cont && !h.pips && h.ajuste && h.anel, JSON.stringify(h));
    await p.evaluate(() => document.querySelector('[data-hmi-go="hab"]').click()); await p.waitForTimeout(700);
    t(L + 'a missão de hábitos abre "Registros de hoje" na própria Hoje, com o foco em Sono', await p.evaluate(() => { const e = document.getElementById('rh-sono'), r = e.getBoundingClientRect(); return document.activeElement === e && r.height > 0 && r.top > 0 && r.bottom < innerHeight && document.getElementById('tab-painel').getAttribute('aria-selected') === 'true'; }));
    await vai('tab-treino', 'subtab-treino-ranking'); await p.evaluate(() => document.getElementById('rk-priv').click()); await p.waitForTimeout(1000);
    t(L + 'o atalho do ranking leva ao controle único, no Perfil', await p.evaluate(() => { const r = document.getElementById('perfil-rk-toggle').getBoundingClientRect(); return r.height > 0 && r.top > 0 && r.bottom < innerHeight && !document.getElementById('cfg-ranking'); }));
    await vai('tab-perfil', 'subtab-config');
    const cf = await p.evaluate(() => { const o = [...document.querySelectorAll('#view-config .theme-opt')].map(e => e.getBoundingClientRect()); return { n: o.length, cols: new Set(o.map(r => Math.round(r.left))).size, min: Math.round(Math.min(...o.map(r => r.height))), cabe: [...document.querySelectorAll('#view-config .theme-opt')].every(e => e.scrollWidth <= e.clientWidth + 1), tour: !!document.getElementById('cfg-tour-btn') }; });
    t(L + 'temas em grade de 3 colunas ou mais, sem cortar; tutorial em Configurações', cf.n === 6 && cf.cols >= 3 && cf.min >= 44 && cf.cabe && cf.tour, JSON.stringify(cf));
    await vai('tab-perfil', 'subtab-sobre');
    const s = await p.evaluate(() => { const g = [...document.querySelectorAll('.fontes-grupo')]; const f = g.every(x => !x.open), alt = document.getElementById('sobre-fontes').getBoundingClientRect().height; g[0].querySelector('summary').click(); return { n: g.length, f, alt: Math.round(alt), abre: g[0].open, links: document.querySelectorAll('.fontes-grupo a').length, tour: !!document.getElementById('sobre-tour') }; });
    t(L + 'fontes recolhidas por tema (abrem com toque) e nenhuma referência perdida', s.f && s.abre && s.n === 4 && s.links === 28 && s.alt < 700 && !s.tour, JSON.stringify(s));
    t(L + 'sem erros e sem rolagem lateral', p.errs.length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.errs.join('|')); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
