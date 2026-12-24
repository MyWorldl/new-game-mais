// ng-modular-198 (E): pausa para viagem ou doença guarda a sequência e a meta, e dá para voltar antes. Uso: node pausa-viagem.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch(); const { c, p } = await abre(b, 360, 'dark', true);
  const semeia = pausas => p.evaluate(async pausas => { const db = await window.claude.use('db'); const M = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'], iso = n => { const x = new Date(Date.now() - n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    for (const k of M) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: [{ nome: 'Supino reto', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }] });
    for (let i = 0; i < 95; i++) { try { await db.doc('checkins/' + iso(i)).delete(); } catch (e) { } }
    for (let i = 25; i > 10; i--) await db.doc('checkins/' + iso(i)).set({ data: iso(i), dia: M[new Date(iso(i) + 'T12:00:00').getDay()], concluido: true });
    const s = await db.doc('config/settings').get(); const cur = (s && (typeof s.data === 'function' ? s.data() : s.data)) || {}; await db.doc('config/settings').set(Object.assign({}, cur, { pausas: pausas.map(([a, z]) => ({ de: iso(a), ate: iso(z) })) })); }, pausas);
  const abreApp = async () => { await p.reload(); await p.waitForTimeout(1600); };
  const le = () => p.evaluate(() => ({ streak: Number(document.getElementById('streak-value').textContent.match(/\d+/)[0]), titulo: document.getElementById('today-title').textContent, dica: document.getElementById('today-hint').textContent, msg: document.getElementById('streak-msg').textContent, volta: !document.getElementById('btn-hoje-pausa').hidden, pausar: (document.querySelector('.wk-pausa') || {}).textContent, perdido: !document.getElementById('hoje-perdido').hidden, sw: document.documentElement.scrollWidth <= innerWidth }));
  // 15 treinos seguidos até 11 dias atrás e nada depois: sem pausa a sequência zera; com pausa dos 10 dias parados até hoje, fica em 15
  await semeia([]); await abreApp(); let r = await le(); t('sem pausa, dez dias parados zeram a sequência', r.streak === 0, r.streak); t('botão para pausar na semana', /Pausar/.test(r.pausar || '') && !r.volta, r.pausar);
  await semeia([[10, -3]]); await abreApp(); r = await le();
  t('em pausa a sequência continua em 15', r.streak === 15, r.streak); t('Hoje avisa a pausa e até quando', /Em pausa até/.test(r.titulo) && /guardadas/.test(r.dica) && /15 treinos/.test(r.msg), JSON.stringify([r.titulo, r.msg])); t('nenhum treino da pausa aparece como perdido', !r.perdido); t('mostra Voltar da pausa', r.volta); t('sem rolagem lateral', r.sw);
  const mes = await p.evaluate(() => document.getElementById('ha-t-mes').textContent); t('a meta do mês desconta só os 12 dias parados de dezembro (6 por semana × 19 dias ÷ 7 = 16)', /de 16 treinos/.test(mes), mes);
  await p.evaluate(() => document.getElementById('btn-hoje-pausa').click()); await p.waitForTimeout(900); r = await le();
  t('voltar encerra a pausa ontem: treino de hoje aberto e sequência em 15', r.streak === 15 && !/pausa/i.test(r.titulo) && !r.volta, JSON.stringify(r));
  await p.evaluate(() => document.querySelector('.wk-pausa').click()); await p.waitForTimeout(500);
  t('logo depois de uma pausa, avisa a partir de quando dá para pausar de novo', await p.evaluate(() => /pausar de novo a partir de/.test((document.querySelector('.modal') || {}).textContent || ''))); await p.evaluate(() => document.querySelector('[data-pausa-fecha]').click()); await p.waitForTimeout(400);
  await semeia([]); await abreApp(); await p.evaluate(() => document.querySelector('.wk-pausa').click()); await p.waitForTimeout(500);
  const m = await p.evaluate(() => { const h = [...document.querySelectorAll('.modal button')].filter(x => x.checkVisibility()).map(x => x.getBoundingClientRect().height); document.querySelector('[data-pausa-dias="3"]').click(); return { min: Math.min(...h), txt: document.getElementById('pausa-ate').textContent }; });
  t('janela: botões com 44 px e o dia em que a pausa termina', m.min >= 43.5 && /De hoje até/.test(m.txt), JSON.stringify(m)); await p.evaluate(() => document.querySelector('[data-pausa-ok]').click()); await p.waitForTimeout(900); r = await le(); t('pausar por 3 dias liga a pausa', /Em pausa até/.test(r.titulo), r.titulo);
  t('sem erros', p.errs.length === 0, p.errs.join('|'));
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
