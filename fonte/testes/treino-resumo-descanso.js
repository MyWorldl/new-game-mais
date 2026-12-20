// Treino ao vivo: linha "Próxima" no descanso e resumo "O que mudou desde a última vez" ao concluir.
// Uso: SP=... node treino-resumo-descanso.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const ex = (n) => ({ nome: 'Ex ' + n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] });
const HOJE = '2026-11-11', ANT = '2026-11-04';
const dia = (nome, n) => ({ nome, ativo: true, exercicios: Array.from({ length: n }, (_, i) => ex(i + 1)) });
const rotina = { seg: dia('A', 2), ter: dia('B', 2), qua: dia('Treino C', 5), qui: dia('D', 2), sex: { nome: 'Descanso', ativo: false, exercicios: [] }, sab: dia('E', 2), dom: { nome: 'Descanso', ativo: false, exercicios: [] } };
const S = (...r) => r.map((x) => ({ r: x }));
(async () => {
  const b = await chromium.launch();
  const mk = async (w, checkins) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 } });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([rotina, checkins]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
      for (const [d, ck] of Object.entries(checkins)) await db.doc('checkins/' + d).set(ck);
    }, [rotina, checkins]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((x) => x.remove()));
    return { c, p };
  };
  const sobrou = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

  // A) linha "Próxima" durante o descanso
  let { c, p } = await mk(360, { [HOJE]: { data: HOJE, dia: 'qua', cargas: { 'Ex 1': 57.5, 'Ex 5': 20 }, sets: { 0: S(10), 4: S(10, 10, 10) } } });
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(600);
  t('sem descanso rodando, não há linha "Próxima"', (await p.locator('.rest-prox').count()) === 0);
  await p.click('.live-workout [data-rest="0"]'); await p.waitForTimeout(500);
  const px = await p.evaluate(() => { const e = document.querySelector('.live-workout .rest-prox'); return e ? { txt: e.textContent.replace(/\s+/g, ' ').trim(), fs: parseFloat(getComputedStyle(e).fontSize), live: !!e.closest('[aria-live]') } : null; });
  t('descanso rodando: "Próxima série 2 de 3 · 57,5 kg · 8-12 reps"', !!px && px.txt === 'Próxima série 2 de 3 · 57,5 kg · 8-12 reps', JSON.stringify(px));
  t('linha "Próxima" com 12 px ou mais e fora de região viva (sem anúncio a cada segundo)', !!px && px.fs >= 12 && !px.live, JSON.stringify(px));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('.live-workout', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((x) => x.id + ':' + x.nodes.length)); t('axe: descanso com "Próxima" sem violações', v.length === 0, v.join(',')); }
  await p.click('.live-workout [data-restcancel="0"]'); await p.waitForTimeout(300);
  await p.click('.live-workout .lw-sel[data-lwgo="4"]'); await p.waitForTimeout(500);
  await p.click('.live-workout [data-rest="4"]'); await p.waitForTimeout(400);
  const px2 = (await p.locator('.live-workout .rest-prox').innerText()).replace(/\s+/g, ' ').toLowerCase();
  t('último exercício com as séries feitas: "Próxima fim do treino de hoje"', /fim do treino de hoje/.test(px2), px2);
  await p.click('.live-workout [data-restcancel="4"]'); await p.waitForTimeout(200);
  await p.click('.live-workout .lw-sel[data-lwgo="2"]'); await p.waitForTimeout(400);
  await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('checkins/2026-11-11').set({ data: '2026-11-11', dia: 'qua', cargas: { 'Ex 1': 57.5, 'Ex 3': 30 }, sets: { 0: [{ r: 10 }, { r: 10 }, { r: 10 }], 2: [{ r: 10 }, { r: 10 }, { r: 10 }] } }); });
  t('sem rolagem lateral e sem erros de JS (descanso)', !(await sobrou(p)) && p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // B) resumo "O que mudou desde a última vez"
  ({ c, p } = await mk(360, {
    [ANT]: { data: ANT, dia: 'qua', concluido: true, cargas: { 'Ex 1': 50, 'Ex 2': 40 }, sets: { 0: S(10, 10, 10), 1: S(10, 10, 10) } },
    [HOJE]: { data: HOJE, dia: 'qua', cargas: { 'Ex 1': 52.5, 'Ex 2': 40 }, sets: { 0: S(10, 10, 10), 1: S(8, 8, 8) } },
  }));
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(600);
  for (let k = 0; k < 5; k++) { await p.click('.live-workout [data-lwnext]'); await p.waitForTimeout(250); }
  const m = await p.evaluate(() => { const s = document.querySelector('.lw-mudou'); return s ? { h: s.querySelector('h3').textContent, tot: s.querySelector('.lw-mudou-tot').textContent.replace(/\s+/g, ' '), linhas: [...s.querySelectorAll('li')].map((li) => li.querySelector('.lw-m-n').textContent + ':' + li.querySelector('.lw-m-s').textContent), titulo: document.querySelector('.lw-name').textContent } : null; });
  t('ao concluir aparece "O que mudou desde a última vez" na tela de treino concluído', !!m && m.h === 'O que mudou desde a última vez' && m.titulo === 'Treino concluído!', JSON.stringify(m));
  t('volume total e variação: 2.535 kg, −6,1% sobre a vez anterior, 1 recorde', !!m && /2\.535 kg de volume · −6,1% sobre a vez anterior · 1 recorde$/.test(m.tot), m && m.tot);
  t('linhas por exercício: Ex 1 = Recorde (52,5 > 50 kg); Ex 2 = Abaixo (mesma carga, menos volume)', !!m && m.linhas.join('|') === 'Ex 1:Recorde|Ex 2:Abaixo', m && m.linhas.join('|'));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('.live-workout', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((x) => x.id + ':' + x.nodes.length)); t('axe: resumo ao concluir sem violações', v.length === 0, v.join(',')); }
  t('resumo a 360 px: sem rolagem lateral e sem erros de JS', !(await sobrou(p)) && p.errs.length === 0, p.errs.join(' | '));
  const tam = await p.evaluate(() => [...document.querySelectorAll('.lw-mudou .lw-m-n, .lw-mudou .lw-m-s, .lw-mudou-tot')].map((e) => parseFloat(getComputedStyle(e).fontSize)));
  t('textos do resumo com 12 px ou mais', tam.length >= 3 && tam.every((f) => f >= 12), tam.join(','));
  await c.close();

  // C) sem registro anterior, sem resumo; e em tela larga
  ({ c, p } = await mk(1280, { [HOJE]: { data: HOJE, dia: 'qua', cargas: { 'Ex 1': 52.5 }, sets: { 0: S(10, 10, 10) } } }));
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(600);
  for (let k = 0; k < 5; k++) { await p.click('.live-workout [data-lwnext]'); await p.waitForTimeout(250); }
  t('sem treino anterior para comparar: a tela de concluído não mostra o resumo', (await p.locator('.lw-mudou').count()) === 0 && /Treino concluído!/.test(await p.locator('.lw-name').textContent()));
  t('1280 px: sem rolagem lateral', !(await sobrou(p))); await c.close();
  console.log(`\n${ok} ok / ${bad} falhas`); await b.close(); process.exit(bad ? 1 : 0);
})();
