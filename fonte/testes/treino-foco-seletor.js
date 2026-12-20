// Foco (treino ao vivo): seletor dos exercícios do dia, teclado numérico em carga e repetições, ajuste − / +.
// Uso: SP=... node treino-foco-seletor.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
// PR-18: com o teclado do app ligado o campo vira type="text" + inputmode="none" (guarda o original em data-ngkb-*); o teste lê o original
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const ex = (n) => ({ nome: 'Ex ' + n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] });
const HOJE = '2026-11-11';
const rotina = { seg: { nome: 'A', ativo: true, exercicios: [ex(1), ex(2)] }, ter: { nome: 'B', ativo: true, exercicios: [ex(1), ex(2)] }, qua: { nome: 'Treino C', ativo: true, exercicios: [ex(1), ex(2), ex(3), ex(4), ex(5)] }, qui: { nome: 'D', ativo: true, exercicios: [ex(1), ex(2)] }, sex: { nome: 'Descanso', ativo: false, exercicios: [] }, sab: { nome: 'E', ativo: true, exercicios: [ex(1), ex(2)] }, dom: { nome: 'Descanso', ativo: false, exercicios: [] } };
const checkin = { data: HOJE, dia: 'qua', status: { 0: 'pulado' }, sets: { 1: [{ r: 10 }, { r: 10 }, { r: 10 }], 2: [{ r: 10 }] } };
(async () => {
  const b = await chromium.launch();
  const mk = async (w) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 800 });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([rotina, checkin]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
      await db.doc('checkins/' + '2026-11-11').set(checkin);
    }, [rotina, checkin]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((x) => x.remove()));
    return { c, p };
  };
  for (const w of [360, 430, 1280]) {
    const { c, p } = await mk(w);
    await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
    const sel = await p.evaluate(() => { const bs = [...document.querySelectorAll('.live-workout .lw-sel')]; return { n: bs.length, atual: bs.filter((x) => x.getAttribute('aria-current') === 'step').map((x) => x.textContent), dims: bs.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }), st: bs.map((x) => x.className.match(/st-(\w+)/)[1]), lab: bs.map((x) => x.getAttribute('aria-label')), head: document.querySelector('.lw-head').textContent }; });
    t(w + ' px: seletor com 5 botões (um por exercício) e o atual marcado (aria-current)', sel.n === 5 && sel.atual.length === 1 && sel.atual[0] === '1' && /Exercício 1 de 5/.test(sel.head), JSON.stringify([sel.n, sel.atual, sel.head]));
    t(w + ' px: botões do seletor com 44 x 44 px ou mais', sel.dims.every((d) => d[0] >= 44 && d[1] >= 44), JSON.stringify(sel.dims));
    t(w + ' px: estados corretos (pulado, concluído, em andamento, pendente) e dito no rótulo de acessibilidade', sel.st.join(',') === 'pulado,ok,andamento,pendente,pendente' && /pulado/.test(sel.lab[0]) && /concluído/.test(sel.lab[1]) && /em andamento/.test(sel.lab[2]) && /atual, pulado/.test(sel.lab[0]), JSON.stringify([sel.st, sel.lab[0]]));
    if (w === 360) {
      const inp = await p.evaluate(() => { const orig = (x) => ({ im: x.dataset.ngkbIm != null ? x.dataset.ngkbIm : x.getAttribute('inputmode'), tp: x.dataset.ngkbType || x.type }); return ({ carga: orig(document.getElementById('lw-carga-input')).im, tipo: orig(document.getElementById('lw-carga-input')).tp, reps: [...document.querySelectorAll('.live-workout input[data-slin]')].map((x) => orig(x).im) }); });
      t('teclado numérico: a carga é um campo numérico com inputmode decimal', inp.carga === 'decimal' && inp.tipo === 'number', JSON.stringify(inp));
      await p.fill('#lw-carga-input', '57.5'); await p.locator('#lw-carga-input').blur(); await p.waitForTimeout(500);
      const v1 = await p.inputValue('#lw-carga-input');
      t('digitar 57,5 na carga grava o valor', v1 === '57.5', v1);
      await p.click('.live-workout .cq-btn[data-cqd="2.5"]'); await p.waitForTimeout(500);
      t('o botão +2,5 soma 2,5 kg à carga digitada', (await p.inputValue('#lw-carga-input')) === '60', await p.inputValue('#lw-carga-input'));
      if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('.live-workout', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((x) => x.id + ':' + x.nodes.length)); t('axe: treino ao vivo com seletor sem violações', v.length === 0, v.join(',')); }
    }
    await p.click('.live-workout .lw-sel[data-lwgo="3"]'); await p.waitForTimeout(500);
    const j = await p.evaluate(() => ({ head: document.querySelector('.lw-head').textContent, nome: document.querySelector('.lw-name').textContent, atual: [...document.querySelectorAll('.live-workout .lw-sel')].filter((x) => x.getAttribute('aria-current') === 'step').map((x) => x.textContent) }));
    if (w === 360) { const reps = await p.evaluate(() => { const orig = (x) => ({ im: x.dataset.ngkbIm != null ? x.dataset.ngkbIm : x.getAttribute('inputmode'), tp: x.dataset.ngkbType || x.type }); return [...document.querySelectorAll('.live-workout input[data-slin]')].map((x) => [orig(x).im, orig(x).tp]); }); t('teclado numérico: as repetições são campo numérico com inputmode numeric (e − / + de 1 em 1)', reps.length === 1 && reps[0][0] === 'numeric' && reps[0][1] === 'number' && (await p.locator('.live-workout [data-slstep]').count()) === 2, JSON.stringify(reps)); }
    t(w + ' px: tocar no 4 leva ao exercício 4 ("Exercício 4 de 5")', /Exercício 4 de 5/.test(j.head) && j.nome === 'Ex 4' && j.atual[0] === '4', JSON.stringify(j));
    await p.click('[data-lwprev]'); await p.waitForTimeout(400);
    t(w + ' px: Anterior continua funcionando depois de pular pelo seletor', /Exercício 3 de 5/.test(await p.locator('.lw-head').textContent()));
    t(w + ' px: sem rolagem lateral e sem erros de JS', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) && p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  // um exercício só: sem seletor
  { const c = await b.newContext({ viewport: { width: 390, height: 900 } }); await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async (rot) => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'T', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' }); await db.doc('rotina/qua').set({ nome: 'Solo', ativo: true, exercicios: [rot] }); }, ex(1));
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((x) => x.remove()));
    await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(600);
    t('treino com um exercício só: sem seletor', (await p.locator('.lw-seletor').count()) === 0); await c.close(); }
  console.log(`\n${ok} ok / ${bad} falhas`); await b.close(); process.exit(bad ? 1 : 0);
})();
