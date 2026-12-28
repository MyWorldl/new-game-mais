// ng-modular-210: Plano e Progresso dão o mesmo conselho de carga; semana leve só depois de semanas cheias; meta do foco separa planejado de feito. Uso: node conselhos.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
(async () => {
  const b = await chromium.launch(); const { c, p } = await abre(b, 360, 'dark', true);
  // porSemana[i] = treinos feitos há i semanas (1 = semana passada); rpe e séries valem para todas as sessões
  const semeia = (o) => p.evaluate(async o => { const db = await window.claude.use('db'), M = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']; const f = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const g = async k => { const s = await db.doc(k).get(); return (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; };
    for (let i = 0; i < 130; i++) { const x = new Date(); x.setDate(x.getDate() - i); try { await db.doc('checkins/' + f(x)).delete(); } catch (e) { } }
    for (const k of M) await db.doc('rotina/' + k).set({ nome: 'T', ativo: k !== 'dom', exercicios: [{ nome: 'Supino reto', series: o.series || 2, reps: '6-10', metaReps: 20, musculos: ['peito'] }] });
    const seg = new Date(); seg.setHours(12, 0, 0, 0); seg.setDate(seg.getDate() - (seg.getDay() + 6) % 7); const dia = (s, d) => { const x = new Date(seg); x.setDate(x.getDate() - 7 * s + d); return x; };
    await db.doc('config/perfil').set(Object.assign({}, await g('config/perfil'), { criadoEm: f(dia(9, 0)), focos: ['peito'] })); await db.doc('config/settings').set(Object.assign({}, await g('config/settings'), { metaSemanal: 4, ultimoDeload: o.leve == null ? null : f(dia(o.leve, 0)) }));
    for (let s = 1; s < o.porSemana.length; s++) for (let d = 0; d < o.porSemana[s]; d++) { const x = dia(s, d); await db.doc('checkins/' + f(x)).set({ data: f(x), dia: M[x.getDay()], concluido: true, sets: { 0: o.sets.map(r => ({ r })) }, cargas: { 'Supino reto': 40 }, ...(o.rpe ? { rpe: { 0: o.rpe } } : {}) }); } }, o);
  const vai = async (tab, sub) => { await p.evaluate(([a, s]) => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById(a).click(); if (s) { const e = document.querySelector(s); if (e) e.click(); } }, [tab, sub]); await p.waitForTimeout(700); };
  const le = async () => { await p.reload(); await p.waitForTimeout(1500); await vai('tab-treino', '#subtab-treino-plano'); const plano = await p.evaluate(() => document.getElementById('view-treino').innerText.replace(/\s+/g, ' ')); await vai('tab-treino', '#subtab-treino-progresso'); await vai('tab-treino', '[data-prog-b="cargas"]');
    const prog = await p.evaluate(() => (document.getElementById('carga-prox') || {}).innerText || ''), rec = await p.evaluate(() => (document.querySelector('.record-prox') || {}).textContent || ''); await vai('tab-treino', '[data-prog-b="musculos"]'); const foco = await p.evaluate(() => (document.querySelector('.volA-foco-note') || {}).textContent || ''); await vai('tab-corpo', '#subtab-recomendacoes'); const dicas = await p.evaluate(() => document.getElementById('view-recomendacoes').textContent); return { sug: (/Sugest[ãa]o:? ?([\d,]+) kg/.exec(plano) || [])[1] || '', prog, rec, foco, dicas, sw: await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) }; };
  await semeia({ porSemana: [0, 4, 4, 4, 4, 4, 4], sets: [12, 9], rpe: 10 }); let r = await le();
  t('RPE 10 duas vezes: o Plano sugere 37,5 kg', r.sug === '37,5', r.sug); t('e o Progresso diz o mesmo, sem mandar subir', /Agora: 37,5 kg/.test(r.prog) && !/42,5|Próximo recorde/.test(r.prog), r.prog); t('o quadro de recordes não mostra um próximo alvo enquanto o Plano pede para reduzir', r.rec === '', r.rec);
  t('6 semanas cheias: sugere a semana leve', /considerar um deload/.test(r.dicas) && /6 semanas seguidas de treino cheio/.test(r.dicas)); t('sem rolagem lateral', r.sw);
  await semeia({ porSemana: [0, 1, 4, 4, 4, 4, 4, 4], sets: [10, 10], rpe: 8 }); r = await le();
  t('topo da faixa com folga: os dois mandam subir para 42,5 kg', r.sug === '42,5' && /Próximo recorde: 42,5 kg × 6/.test(r.prog), r.sug + ' | ' + r.prog); t('semana passada com 1 treino já foi descanso: não sugere semana leve', !/considerar um deload/.test(r.dicas));
  await semeia({ porSemana: [0, 4, 4, 4, 4, 4, 4, 4], sets: [12, 12], rpe: 9, leve: 3 }); r = await le();
  t('topo com esforço alto: os dois mantêm 40 kg e o alvo é uma repetição a mais', r.sug === '40' && /Próximo recorde: 40 kg × 13/.test(r.prog), r.sug + ' | ' + r.prog); t('semana leve há 3 semanas: ainda não sugere outra', !/considerar um deload/.test(r.dicas));
  t('meta do foco fala da rotina, e não que a meta foi atingida', /na rotina|a rotina cobre a meta/.test(r.foco) && !/atingida/.test(r.foco), r.foco);
  t('sem erros', p.errs.length === 0, p.errs.join('|')); await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
