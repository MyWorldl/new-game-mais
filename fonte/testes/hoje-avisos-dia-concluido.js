// Hoje: "Avisos em uma linha" (N avisos + prévia, abre ao tocar) e "Dia concluído" (fechamento do dia com Amanhã, Ver treino feito e Desfazer).
// Uso: SP=... node hoje-avisos-dia-concluido.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const ex = n => [{ nome: 'Ex ' + n + ' 1', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Ex ' + n + ' 2', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }];
const R = (nome, ativo = true, n = nome) => ({ nome, ativo, exercicios: ativo ? ex(n) : [] });
// hoje = quarta 11/11/2026; segunda feita, terça perdida, hoje = Treino C, quinta = Treino D
const HOJE = '2026-11-11', SEG = '2026-11-09';
const rot = (qui = true) => ({ seg: R('Treino A'), ter: R('Treino B'), qua: R('Treino C'), qui: R('Treino D', qui), sex: R('Descanso', false), sab: R('Treino E'), dom: R('Descanso', false) });
(async () => {
  const b = await chromium.launch();
  const mk = async ({ rotina, checkins = { [SEG]: { data: SEG, dia: 'seg', concluido: true } }, w = 360, aberto = null }) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 } });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript((aberto) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); if (aberto !== null && !sessionStorage.getItem('_ini')) { localStorage.setItem('ng_avisos_abertos', aberto); sessionStorage.setItem('_ini', '1'); } } catch (e) { } }, aberto);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([rotina, checkins]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
      for (const [d, ck] of Object.entries(checkins)) await db.doc('checkins/' + d).set(ck);
    }, [rotina, checkins]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    return { c, p };
  };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

  // 1) avisos recolhidos por padrão
  let { c, p } = await mk({ rotina: rot() });
  const r0 = await p.evaluate(() => { const rs = document.getElementById('hp-resumo'), li = document.getElementById('hp-lista'), card = document.getElementById('hoje-perdido'); return { ex: rs && rs.getAttribute('aria-expanded'), n: rs && rs.querySelector('.hp-n').textContent, prev: rs && rs.querySelector('.hp-previa').textContent, listaOculta: li && li.hidden, hRes: rs && Math.round(rs.getBoundingClientRect().height), hCard: Math.round(card.getBoundingClientRect().height), vis: !card.hidden }; });
  t('avisos: recolhidos por padrão, "1 aviso" e prévia com o título do primeiro', r0.vis && r0.ex === 'false' && r0.n === '1 aviso' && /Ontem ficou sem treino: Treino B/.test(r0.prev) && r0.listaOculta, JSON.stringify(r0));
  t('avisos: resumo com pelo menos 48 px e cartão compacto (menos de 80 px) a 360 px', r0.hRes >= 48 && r0.hCard < 80, r0.hRes + ' / ' + r0.hCard);
  const foco = await p.evaluate(() => { const bs = [...document.querySelectorAll('#hoje-perdido button')].filter((x) => x.checkVisibility()); return bs.map((x) => x.id || x.dataset.hp || x.textContent.trim()); });
  t('avisos: recolhido, só o resumo entra na ordem do Tab (botões Fazer hoje/Agora não ficam de fora)', foco.length === 1 && foco[0] === 'hp-resumo', JSON.stringify(foco));
  t('avisos: o botão de resumo tem rótulo de aviso (aria-controls aponta para a lista)', await p.evaluate(() => document.getElementById('hp-resumo').getAttribute('aria-controls') === 'hp-lista' && !!document.getElementById('hp-lista')));
  await p.click('#hp-resumo'); await p.waitForTimeout(200);
  const r1 = await p.evaluate(() => ({ ex: document.getElementById('hp-resumo').getAttribute('aria-expanded'), vis: [...document.querySelectorAll('#hoje-perdido [data-hp]')].filter((x) => x.checkVisibility()).length, alt: [...document.querySelectorAll('#hoje-perdido [data-hp]')].map((x) => Math.round(x.getBoundingClientRect().height)), ls: localStorage.getItem('ng_avisos_abertos') }));
  t('avisos: tocar abre (aria-expanded=true), mostra Fazer hoje e Agora não com 44 px ou mais e guarda a escolha', r1.ex === 'true' && r1.vis === 2 && r1.alt.every((a) => a >= 44) && r1.ls === '1', JSON.stringify(r1));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#hoje-perdido', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('axe: avisos abertos sem violações', v.length === 0, v.join(',')); }
  await p.reload(); await p.waitForTimeout(1500);
  t('avisos: a escolha "aberto" continua depois de recarregar', await p.evaluate(() => document.getElementById('hp-resumo').getAttribute('aria-expanded') === 'true'));
  await p.click('#hp-resumo'); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(1500);
  t('avisos: fechar de novo também continua depois de recarregar', await p.evaluate(() => document.getElementById('hp-resumo').getAttribute('aria-expanded') === 'false'));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#hoje-perdido', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('axe: avisos recolhidos sem violações', v.length === 0, v.join(',')); }
  t('avisos: sem rolagem lateral a 360 px', !(await sobrou(p)));
  t('sem erros de JS na tela Hoje', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // 2) Dia concluído
  ({ c, p } = await mk({ rotina: rot(), aberto: '0' }));
  const antes = await p.evaluate(() => ({ eb: document.getElementById('today-eyebrow').textContent, am: document.getElementById('today-amanha').hidden, des: document.getElementById('btn-desfazer-dia').hidden, ver: document.getElementById('btn-ver-rotina').textContent }));
  t('antes de concluir: "Quest de hoje", sem linha de amanhã, sem Desfazer, "Ver rotina"', antes.eb === 'Quest de hoje' && antes.am && antes.des && antes.ver === 'Ver rotina', JSON.stringify(antes));
  await p.click('#btn-quick-checkin'); await p.waitForTimeout(1800);
  const dc = await p.evaluate(() => ({ eb: document.getElementById('today-eyebrow').textContent, hint: document.getElementById('today-hint').textContent, am: document.getElementById('today-amanha').textContent, amVis: document.getElementById('today-amanha').checkVisibility(), des: document.getElementById('btn-desfazer-dia').checkVisibility(), desAlt: Math.round(document.getElementById('btn-desfazer-dia').getBoundingClientRect().height), ver: document.getElementById('btn-ver-rotina').textContent, verAlt: Math.round(document.getElementById('btn-ver-rotina').getBoundingClientRect().height), prim: document.getElementById('today-primary-label').textContent, primOff: document.getElementById('btn-treino-ao-vivo').disabled, ring: document.getElementById('today-ring-label').textContent, quick: document.getElementById('btn-quick-checkin').hidden }));
  t('Dia concluído: título do cartão vira "Dia concluído" e o botão principal diz "Treino concluído" (desligado)', dc.eb === 'Dia concluído' && /Treino conclu/.test(dc.prim) && dc.primOff, JSON.stringify([dc.eb, dc.prim, dc.primOff]));
  t('Dia concluído: mostra "N exercícios no dia" e o anel cheio', /^2 exercícios no dia/.test(dc.hint) && dc.ring === '2/2', dc.hint + ' | ' + dc.ring);
  t('Dia concluído: linha "Amanhã · Treino D · 2 exercícios"', dc.amVis && dc.am === 'Amanhã · Treino D · 2 exercícios', dc.am);
  t('Dia concluído: "Desfazer" e "Ver treino feito" visíveis, com 44 px ou mais; "marcar como feito" some', dc.des && dc.ver === 'Ver treino feito' && dc.desAlt >= 44 && dc.verAlt >= 44 && dc.quick, JSON.stringify(dc));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#today-hero', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('axe: Dia concluído sem violações', v.length === 0, v.join(',')); }
  t('Dia concluído: sem rolagem lateral a 360 px', !(await sobrou(p)));
  await p.click('#btn-ver-rotina'); await p.waitForTimeout(700);
  t('"Ver treino feito" abre a aba Treino', await p.evaluate(() => !document.getElementById('view-treino').hidden));
  await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(500);
  await p.click('#btn-desfazer-dia'); await p.waitForTimeout(900);
  const dd = await p.evaluate(() => ({ eb: document.getElementById('today-eyebrow').textContent, am: document.getElementById('today-amanha').hidden, des: document.getElementById('btn-desfazer-dia').hidden, quick: !document.getElementById('btn-quick-checkin').hidden, conc: !!(window.__ngTest.state().checkins['2026-11-11'] || {}).concluido, ver: document.getElementById('btn-ver-rotina').textContent }));
  t('Desfazer: volta a "Quest de hoje", o treino deixa de constar como concluído e "marcar como feito" volta', dd.eb === 'Quest de hoje' && dd.am && dd.des && dd.quick && !dd.conc && dd.ver === 'Ver rotina', JSON.stringify(dd));
  t('sem erros de JS no fechamento do dia', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // 3) amanhã é descanso
  ({ c, p } = await mk({ rotina: rot(false), aberto: '0' }));
  await p.click('#btn-quick-checkin'); await p.waitForTimeout(1800);
  t('Dia concluído: com amanhã sem treino, diz "Amanhã · Descanso planejado"', (await p.locator('#today-amanha').innerText()) === 'Amanhã · Descanso planejado', await p.locator('#today-amanha').innerText());
  await c.close();

  // 4) largura 430 e desktop
  for (const w of [430, 1280]) {
    ({ c, p } = await mk({ rotina: rot(), w, aberto: '0' }));
    await p.click('#btn-quick-checkin'); await p.waitForTimeout(1500);
    t('Hoje a ' + w + ' px (avisos + Dia concluído): sem rolagem lateral', !(await sobrou(p)));
    const z = await p.evaluate(() => [...document.querySelectorAll('#hoje-perdido .hp-n, #hoje-perdido .hp-previa, #today-amanha, #today-hint')].filter((e) => e.checkVisibility()).map((e) => parseFloat(getComputedStyle(e).fontSize)));
    t('textos novos com 12 px ou mais', z.length >= 2 && z.every((f) => f >= 12), z.join(','));
    await c.close();
  }
  console.log(`\n${ok} ok / ${bad} falhas`); await b.close(); process.exit(bad ? 1 : 0);
})();
