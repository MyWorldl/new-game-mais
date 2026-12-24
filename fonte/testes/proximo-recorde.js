// ng-modular-201 (D): Treino › Progresso › Cargas mostra o próximo recorde do exercício escolhido. Uso: node proximo-recorde.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch(); const { c, p } = await abre(b, 360, 'dark', true);
  const caso = async (kg, sets, idade) => { await p.evaluate(async ([kg, sets, idade]) => { const db = await window.claude.use('db'); const M = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'], iso = n => { const x = new Date(Date.now() - n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
      const g = async k => { const s = await db.doc(k).get(); return (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; }; await db.doc('config/perfil').set(Object.assign({}, await g('config/perfil'), { idade }));
      for (const k of M) await db.doc('rotina/' + k).set({ nome: 'T', ativo: true, exercicios: [{ nome: 'Supino reto', series: 3, reps: '6-10', metaReps: 24, musculos: ['peito'] }] }); for (let i = 0; i < 95; i++) { try { await db.doc('checkins/' + iso(i)).delete(); } catch (e) { } }
      for (const i of [2, 1]) await db.doc('checkins/' + iso(i)).set({ data: iso(i), dia: M[new Date(iso(i) + 'T12:00:00').getDay()], concluido: true, sets: { 0: sets.map(r => ({ r })) }, cargas: { 'Supino reto': kg } }); }, [kg, sets, idade]);
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => { document.getElementById('tab-treino').click(); }); await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('subtab-treino-progresso').click(); document.querySelector('[data-prog-b="cargas"]').click(); }); await p.waitForTimeout(800);
    return p.evaluate(() => ({ t: (document.getElementById('carga-prox') || {}).innerText, r: (document.querySelector('.record-prox') || {}).textContent, sw: document.documentElement.scrollWidth <= innerWidth })); };
  let r = await caso(80, [8, 7, 7], 30); t('abaixo do topo da faixa: uma repetição a mais com a mesma carga', /Próximo recorde: 80 kg × 9/.test(r.t || ''), r.t); t('o quadro de recordes também mostra', /Próximo: 80 kg × 9/.test(r.r || ''), r.r); t('sem rolagem lateral', r.sw);
  r = await caso(80, [10, 10, 10], 30); t('no topo da faixa: sobe a carga e volta ao começo da faixa', /Próximo recorde: 82,5 kg × 6/.test(r.t || ''), r.t);
  r = await caso(40, [10, 10, 10], 16); t('16 anos: primeiro mais repetições, sem subir a carga', /Próximo recorde: 40 kg × 11/.test(r.t || ''), r.t);
  t('sem erros', p.errs.length === 0, p.errs.join('|')); await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
