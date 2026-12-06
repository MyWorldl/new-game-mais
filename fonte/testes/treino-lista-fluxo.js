// ng-102 (PR-4a, Treino em Lista): linha ao vivo (séries + cronômetro), "Usar a anterior", "− série", próximo exercício que entra sozinho
// e exercício concluído com o esforço (RPE) recolhido + botão "Próximo exercício". Uso: node treino-lista-fluxo.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const HOJE = '2026-11-11';   // quarta
const exs = [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] },
             { nome: 'Remada curvada', series: 2, reps: '8-12', metaReps: 20, musculos: ['costas'] },
             { nome: 'Desenvolvimento', series: 2, reps: '8-12', metaReps: 20, musculos: ['ombros'] }];
(async () => {
  const b = await chromium.launch();
  const mk = async ({ w = 360, px = 16, vista } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript((vista) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); if (vista) localStorage.setItem('ng_treino_vista', vista); } catch (e) { } }, vista || null);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async (exs) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
    }, exs);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(px => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; document.getElementById('tab-treino').click(); }, px);
    await p.waitForTimeout(800);
    return { c, p };
  };
  const box = (p, i) => p.locator('#week-trail-detail .sl[data-sl="' + i + '"]');
  const serie = async (p, i, reps, kg) => { const bx = box(p, i); await bx.locator('[data-slin]').fill(String(reps)); await bx.locator('[data-slkg]').fill(kg == null ? '' : String(kg)); await bx.locator('[data-slok]').click(); await p.waitForTimeout(350); };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const dump = p => p.evaluate(async (h) => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + h).get(); return d && (typeof d.data === 'function' ? d.data() : d); }, HOJE);
  const ativoEm = p => p.evaluate(() => { const a = document.activeElement; const s = a && a.closest && a.closest('.sl'); return { cls: a && a.className, sl: s ? s.dataset.sl : null }; });

  // ---------- A) fluxo completo na Lista ----------
  let { c, p } = await mk();
  const l0 = await p.evaluate(() => { const e = document.getElementById('ql-series'); return e && { tx: e.textContent.replace(/\s+/g, ' ').trim(), tempo: !!document.getElementById('ql-tempo') }; });
  t('linha ao vivo no cartão: "0 de 6 séries" e ainda sem cronômetro', l0 && /^0 de 6 séries$/.test(l0.tx) && !l0.tempo, JSON.stringify(l0));
  t('antes da 1ª série: sem "Usar a anterior" nem "− série"', (await p.locator('[data-slusar]').count()) === 0 && (await p.locator('[data-slmenos]').count()) === 0);
  await serie(p, 0, 10, 50);
  const l1 = await p.evaluate(() => ({ tx: document.getElementById('ql-series').textContent.replace(/\s+/g, ' ').trim(), tempo: (document.getElementById('ql-tempo') || {}).textContent, ses: !!localStorage.getItem('bff_treino_sessao') }));
  t('1ª série na Lista: contador "1 de 6 séries" e o cronômetro começa (m:ss)', /^1 de 6 séries/.test(l1.tx) && /^\d+:\d\d$/.test(l1.tempo || '') && l1.ses, JSON.stringify(l1));
  const usar = box(p, 0).locator('[data-slusar]');
  t('"Usar a anterior (10 × 50 kg)" aparece depois da 1ª série', (await usar.count()) === 1 && /10 × 50 kg/.test(await usar.innerText()), await usar.count() ? await usar.innerText() : '');
  await box(p, 0).locator('[data-slin]').fill('7'); await box(p, 0).locator('[data-slkg]').fill('20');
  await usar.click(); await p.waitForTimeout(300);
  t('"Usar a anterior" copia repetições e carga para os campos (sem registrar)', (await box(p, 0).locator('[data-slin]').inputValue()) === '10' && (await box(p, 0).locator('[data-slkg]').inputValue()) === '50' && /^1 de 6/.test(await p.locator('#ql-series').textContent()));
  const foc = await ativoEm(p);
  t('foco volta para o campo de repetições depois de "Usar a anterior"', foc.sl === '0' && /sl-in/.test(foc.cls || ''), JSON.stringify(foc));
  // − série + desfazer
  await box(p, 0).locator('[data-slmenos]').click(); await p.waitForTimeout(400);
  let ck = await dump(p);
  t('"− série" remove a última série registrada', !ck || !ck.sets || !ck.sets[0] || ck.sets[0].length === 0, JSON.stringify(ck && ck.sets));
  t('contador volta a "0 de 6 séries"', /^0 de 6/.test(await p.locator('#ql-series').textContent()));
  await p.locator('#toast').getByRole('button', { name: 'Desfazer' }).click(); await p.waitForTimeout(400);
  ck = await dump(p);
  t('Desfazer devolve a série (10 reps, 50 kg)', ck && ck.sets && ck.sets[0] && ck.sets[0].length === 1 && ck.sets[0][0].r === 10 && ck.sets[0][0].kg === 50, JSON.stringify(ck && ck.sets));
  // fecha o exercício 0
  await serie(p, 0, 9, 50);
  const f1 = await ativoEm(p);
  t('ao fechar a última série, o foco vai para o próximo exercício (contador de séries do 2º)', f1.sl === '1' && /sl-count/.test(f1.cls || ''), JSON.stringify(f1));
  const vis1 = await p.evaluate(() => { const r = document.querySelector('#week-trail-detail .qc[data-qi="1"]').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 100; });
  t('e a tela rola até o 2º exercício (topo dele visível)', vis1);
  t('exercício concluído: a pergunta de esforço fica recolhida (botão "Como foi?")', (await box(p, 0).locator('.sl-rpe').count()) === 0 && (await box(p, 0).locator('[data-slrpe-abre]').count()) === 1);
  const px = box(p, 0).locator('[data-slproximo]');
  t('exercício concluído tem "Próximo exercício · Remada curvada"', (await px.count()) === 1 && /Próximo exercício · Remada curvada/.test(await px.innerText()));
  t('ex. 0 concluído também oferece "− série" e "+ Série extra"', (await box(p, 0).locator('[data-slmenos]').count()) === 1 && (await box(p, 0).locator('[data-slextra]').count()) === 1);
  await box(p, 0).locator('[data-slrpe-abre]').click(); await p.waitForTimeout(300);
  t('"Como foi?" abre as 4 opções de esforço e leva o foco para elas', (await box(p, 0).locator('[data-slrpe]').count()) === 4 && await p.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-slrpe')));
  await box(p, 0).locator('[data-slrpe="8"]').click(); await p.waitForTimeout(300);
  ck = await dump(p);
  t('responder grava o RPE do exercício', ck.rpe && Number(ck.rpe[0]) === 8, JSON.stringify(ck.rpe));
  await box(p, 0).locator('[data-slproximo]').click(); await p.waitForTimeout(400);
  const f2 = await ativoEm(p);
  t('"Próximo exercício" leva ao 2º exercício', f2.sl === '1' && /sl-count/.test(f2.cls || ''), JSON.stringify(f2));
  // alvos de toque e rolagem lateral
  const alvos = await p.evaluate(() => [...document.querySelectorAll('#week-trail-detail [data-slusar], #week-trail-detail [data-slmenos], #week-trail-detail [data-slproximo], #week-trail-detail [data-slrpe-abre]')].map(e => Math.round(e.getBoundingClientRect().height)));
  t('botões novos têm pelo menos 44 px de altura', alvos.length >= 2 && Math.min(...alvos) >= 44, JSON.stringify(alvos));
  t('sem rolagem lateral (360 px)', !(await sobrou(p)));
  // fecha ex. 1 → ex. 2 entra; fecha ex. 2 → treino concluído e a sessão acaba
  await serie(p, 1, 10, 40); await serie(p, 1, 10, 40);
  const f3 = await ativoEm(p);
  t('fechando o 2º exercício, o foco vai para o 3º', f3.sl === '2', JSON.stringify(f3));
  await serie(p, 2, 10, 30); await serie(p, 2, 10, 30); await p.waitForTimeout(500);
  ck = await dump(p);
  const fim = await p.evaluate(() => ({ live: !!document.getElementById('ql-series'), ses: !!localStorage.getItem('bff_treino_sessao') }));
  t('último exercício fecha o treino do dia e encerra a sessão (sem linha ao vivo)', ck && ck.concluido === true && !fim.live && !fim.ses, JSON.stringify([ck && ck.concluido, fim]));
  t('sem erros de página (Lista)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- B) a 130% de fonte e 320 px ----------
  ({ c, p } = await mk({ w: 320, px: 21 }));
  await serie(p, 0, 10, 50); await serie(p, 0, 9, 50);
  t('130% / 320 px: sem rolagem lateral com "Próximo exercício" visível', !(await sobrou(p)) && (await box(p, 0).locator('[data-slproximo]').count()) === 1);
  const lbl = await p.evaluate(() => { const e = document.querySelector('#week-trail-detail [data-slproximo]'); return e.scrollWidth <= e.clientWidth + 1; });
  t('130% / 320 px: o texto do botão "Próximo exercício" cabe', lbl);
  await c.close();

  // ---------- C) Foco não ganha os botões da Lista ----------
  ({ c, p } = await mk({ vista: 'foco' }));
  await serie(p, 0, 10, 50);
  t('no Foco: sem "Usar a anterior" e sem "− série" (isso é da Lista)', (await p.locator('[data-slusar]').count()) === 0 && (await p.locator('[data-slmenos]').count()) === 0);
  await serie(p, 0, 9, 50);
  t('no Foco: exercício concluído mantém a pergunta de esforço aberta', (await p.locator('#week-trail-detail .sl-rpe').count()) === 1 && (await p.locator('[data-slproximo]').count()) === 0);
  await c.close();

  console.log('\n' + ok + ' ok / ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
