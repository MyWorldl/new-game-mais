// ng-modular-211: a Temporada 1 começa em 28/12/2026 para quem já tinha conta, e na semana do cadastro para quem chega depois. Uso: node temporada-inicio.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  const caso = async (hojeISO, cadastro, treinos) => {
    const { c, p } = await abre(b, 360, 'dark', true);
    // gira o relógio da página para a data do caso, por cima do relógio fixo da bateria
    await c.addInitScript(off => { const R = Date; class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } } window.Date = D; }, Date.parse(hojeISO + 'T15:00:00Z') - Date.now());
    await p.evaluate(async ([cadastro, treinos]) => { const db = await window.claude.use('db'), M = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']; const g = async k => { const s = await db.doc(k).get(); return (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; };
      await db.doc('config/perfil').set(Object.assign({}, await g('config/perfil'), { criadoEm: cadastro })); await db.doc('config/settings').set(Object.assign({}, await g('config/settings'), { metaSemanal: 2 }));
      for (const d of treinos) await db.doc('checkins/' + d).set({ data: d, dia: M[new Date(d + 'T12:00:00').getDay()], concluido: true }); }, [cadastro, treinos]);
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-perfil').click(); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const e = document.getElementById('temporada-card'); return { t: e.hidden ? '' : e.innerText.replace(/\s+/g, ' '), cl: [...e.querySelectorAll('.temp-l li')].map(x => x.className).join(), selos: e.querySelectorAll('.temp-a li').length, xp: (document.querySelector('.top-xt') || {}).textContent }; }); r.errs = p.errs; await c.close(); return r; };
  let r = await caso('2026-12-29', '2026-11-13', []);
  t('conta de novembro, em 29/12: Temporada 1, semana 1 de 12', /Temporada 1/.test(r.t) && /semana 1 de 12/.test(r.t), r.t); t('o selo é possível', /para o selo de bronze/.test(r.t) && !/não dá mais/.test(r.t), r.t); t('termina em 21/03', /21\/03/.test(r.t), r.t); t('nenhuma semana antiga conta contra', r.cl.startsWith('t-atual,t-futura'), r.cl);
  r = await caso('2027-01-12', '2026-11-13', ['2026-12-28', '2026-12-30', '2027-01-04', '2027-01-06']);
  t('duas semanas depois: semana 3, com as duas primeiras batidas', /semana 3 de 12/.test(r.t) && r.cl.startsWith('t-ok,t-ok,t-atual'), r.t + r.cl);
  r = await caso('2027-01-12', '2027-01-06', []); t('quem se cadastra em 06/01 começa na própria semana: semana 2', /Temporada 1/.test(r.t) && /semana 2 de 12/.test(r.t), r.t);
  r = await caso('2027-03-23', '2026-11-13', []); t('a Temporada 2 começa em 22/03', /Temporada 2/.test(r.t) && /semana 1 de 12/.test(r.t), r.t); t('o XP dos treinos antigos continua', /[1-9]/.test(r.xp || ''), r.xp); t('sem erros', !r.errs.length, r.errs.join('|'));
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
