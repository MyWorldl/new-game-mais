// Meta semanal unificada (ng-modular-161): o anel, o texto, o cabeçalho da Hoje e o número grande do Treino contam "feitos ÷ meta";
// o formato A–F aparece à parte como "dias planejados". Uso: node hoje-meta-unica.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
const vai = async (p, id) => { await p.evaluate(i => document.getElementById(i) && document.getElementById(i).click(), id); await p.waitForTimeout(600); };
const le = p => p.evaluate(() => {
  const g = id => (document.getElementById(id) || {}).textContent || '';
  const sem = g('ha-t-sem').replace(/^Semana · /, ''), m = sem.match(/^(\d+) de (\d+) treinos da meta(?: · \+(\d+) bônus)?$/);
  const r = document.getElementById('semana-resumo');
  return {
    label: sem, pct: Math.round((1 - Number(document.getElementById('ha-sem').getAttribute('stroke-dashoffset')) / Number(document.getElementById('ha-sem').getAttribute('stroke-dasharray'))) * 100) + '%', resumo: g('semana-resumo'), count: g('wg-count').replace(/\s+/g, ''), meta: g('wg-val'),
    feitos: m ? +m[1] : -1, alvo: m ? +m[2] : -1, bonus: m ? +(m[3] || 0) : -1,
    barra: Math.round((1 - Number(document.getElementById('ha-sem').getAttribute('stroke-dashoffset')) / Number(document.getElementById('ha-sem').getAttribute('stroke-dasharray'))) * 100),
    cortado: r.scrollWidth > r.clientWidth + 1, pagina: document.documentElement.scrollWidth <= innerWidth + 1,
  };
});
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    // fonte a 130%, como no celular do Gabriel
    await p.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:130%}'); document.adoptedStyleSheets = [sh]; });
    await p.waitForTimeout(300);
    let r = await le(p);
    t(L + 'o texto do anel é "N de K treinos da meta" e K é a meta escolhida', r.alvo > 0 && String(r.alvo) === r.meta, JSON.stringify(r));
    const pctEsp = r.alvo > 0 ? Math.round(Math.min(r.feitos, r.alvo) / r.alvo * 100) : -1;
    t(L + 'o anel e a barra mostram feitos ÷ meta (' + pctEsp + '%)', r.pct === pctEsp + '%' && r.barra === pctEsp, r.pct + ' | barra ' + r.barra);
    t(L + 'o contador "Meta da semana" diz o mesmo número do anel (N/K)', r.count === Math.min(r.feitos, r.alvo) + '/' + r.alvo || r.count === r.feitos + '/' + r.alvo, r.count);
    t(L + 'o cabeçalho "Sua semana" é curto ("N de K na meta") e não corta a 130%', r.resumo === Math.min(r.feitos, r.alvo) + ' de ' + r.alvo + ' na meta' && !r.cortado, r.resumo + ' | cortado ' + r.cortado);
    // muda a meta para 1: se há ≥ 2 treinos feitos, o excedente vira bônus e o anel fica em 100%
    await p.evaluate(() => { const m = document.getElementById('wg-minus'); for (let i = 0; i < 8 && !m.disabled; i++) m.click(); });
    await p.waitForTimeout(400);
    r = await le(p);
    t(L + 'com a meta em 1 o anel acompanha: K = 1 e o excedente vira bônus', r.alvo === 1 && r.meta === '1' && r.pct === (r.feitos >= 1 ? '100%' : '0%') && (r.bonus === Math.max(0, r.feitos - 1) || r.feitos <= 1), JSON.stringify(r));
    t(L + 'sem rolagem lateral', r.pagina);
    // Treino › Plano: número grande = feitos ÷ meta, e os traços viram "dias planejados"
    await vai(p, 'tab-treino'); await vai(p, 'subtab-treino-plano');
    const tr = await p.evaluate(() => { const s = document.getElementById('wk-sum'); return s ? { big: s.querySelector('.big').textContent.replace(/\s+/g, ''), aria: s.querySelector('.wk-seg').getAttribute('aria-label'), tx: s.querySelector('.tx > span').textContent, meta: document.getElementById('wg-val') && document.getElementById('wg-val').textContent } : null; });
    t(L + 'Treino: o número grande é feitos/meta (…/1) e o texto fala da meta', !!tr && /\/1$/.test(tr.big) && /meta da semana/i.test(tr.tx), JSON.stringify(tr));
    t(L + 'Treino: os traços são descritos como "dias planejados"', !!tr && /dias planejados/.test(tr.aria), tr && tr.aria);
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
