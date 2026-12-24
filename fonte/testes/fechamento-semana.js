// ng-modular-202 (F): no domingo a Hoje fecha a semana; na segunda mostra a semana que passou; nos outros dias não aparece. Uso: node fechamento-semana.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch(); const { c, p } = await abre(b, 360, 'dark', true);
  // anda o relógio da página até o dia pedido (0 = domingo), sem mexer no resto
  await c.addInitScript(() => { const R = Date, k = localStorage.getItem('t_dow'); if (k === null) return; const a = new R(); a.setHours(12, 0, 0, 0); const off = ((Number(k) - a.getDay() + 7) % 7) * 864e5 + (k === '1' ? 0 : 0); window.Date = class D extends R { constructor(...x) { if (x.length) super(...x); else super(R.now() + off); } static now() { return R.now() + off; } }; });
  const vai = async dow => { await p.evaluate(d => localStorage.setItem('t_dow', d), String(dow)); await p.reload(); await p.waitForTimeout(1500); };
  await vai(0);
  await p.evaluate(async () => { const db = await window.claude.use('db'); const M = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'], iso = n => { const x = new Date(Date.now() - n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    for (const k of M) await db.doc('rotina/' + k).set({ nome: 'T', ativo: k !== 'dom', exercicios: k === 'dom' ? [] : [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] }] });
    for (let i = 0; i < 100; i++) { try { await db.doc('checkins/' + iso(i)).delete(); } catch (e) { } } const s = await db.doc('config/settings').get(); const cur = (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; await db.doc('config/settings').set(Object.assign({}, cur, { metaSemanal: 3, pausas: [] }));
    const poe = (n, kg, extra) => db.doc('checkins/' + iso(n)).set(Object.assign({ data: iso(n), dia: M[new Date(iso(n) + 'T12:00:00').getDay()], concluido: true, sets: { 0: [{ r: 10, t: 'a', kg: 20 }, { r: 10 }, { r: 10 }] }, cargas: { 'Supino reto': kg } }, extra));
    for (const n of [11, 9]) await poe(n, 50); for (const n of [5, 3, 1]) await poe(n, 60, n === 3 ? { hab: { sono: 8 } } : {}); });
  const le = async dow => { await vai(dow); return p.evaluate(() => { const e = document.getElementById('hoje-fecho'); return { on: !!e && !e.hidden, t: e && !e.hidden ? e.innerText.replace(/\s+/g, ' ') : '', x: e && e.querySelector('button') ? Math.min(...[...e.querySelectorAll('button')].map(q => q.getBoundingClientRect().height)) : 0, sw: document.documentElement.scrollWidth <= innerWidth }; }); };
  let r = await le(0); // 3 treinos × 2 séries × 10 × 60 = 3.600 kg; semana anterior 2 × 2 × 10 × 50 = 2.000 → +80 %
  t('domingo: aparece o fechamento', r.on && /Fechamento da semana/.test(r.t), r.t); t('treinos da meta 3/3', /3\/3 treinos da meta/.test(r.t)); t('volume sem contar aquecimento e comparação', /3,6 t levantados \(\+80% na semana\)/.test(r.t), r.t); t('um recorde e um dia com hábitos', /1 recorde de carga/.test(r.t) && /1\/7 dias com hábitos/.test(r.t)); t('frase da meta batida', /Meta batida/.test(r.t)); t('botões com 44 px, sem rolagem lateral', r.x >= 43.5 && r.sw, r.x);
  await p.evaluate(() => document.querySelector('[data-fecho-x]').click()); await p.waitForTimeout(300); r = await le(0); t('fechou no X: não volta na mesma semana', !r.on);
  await p.evaluate(() => localStorage.removeItem('ng_fecho_visto')); r = await le(3); t('na quarta não aparece', !r.on); t('sem erros', p.errs.length === 0, p.errs.join('|'));
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
