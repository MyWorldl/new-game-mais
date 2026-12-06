// PR-21 (Treino › Plano igual ao protótipo): fluxo completo na Lista em sanfona — tabela de séries com carga e repetições por linha,
// "Anterior · usar", "+ série / − série", "Repetir", próximo exercício que abre sozinho, esforço (RPE), desfazer — e o Foco compacto.
// Uso: node treino-lista-fluxo.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const HOJE = '2026-11-11';   // quarta
const ANT = '2026-11-04';    // quarta passada
const exs = [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] },
             { nome: 'Remada curvada', series: 2, reps: '8-12', metaReps: 20, musculos: ['costas'] },
             { nome: 'Desenvolvimento', series: 2, reps: '8-12', metaReps: 20, musculos: ['ombros'] }];
(async () => {
  const b = await chromium.launch();
  const mk = async ({ w = 360, px = 16, vista, ant = true } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript((vista) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); if (vista) localStorage.setItem('ng_treino_vista', vista); } catch (e) { } }, vista || null);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ({ exs, ANT, ant }) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
      if (ant) await db.doc('checkins/' + ANT).set({ data: ANT, dia: 'qua', concluido: true, cargas: { 'Supino reto': 40 }, sets: { 0: [{ r: 8, kg: 40 }, { r: 8, kg: 40 }] }, progresso: { 0: 35 } });
    }, { exs, ANT, ant });
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(px => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; document.getElementById('tab-treino').click(); }, px);
    await p.waitForTimeout(800);
    return { c, p };
  };
  const item = (p, i) => p.locator('#week-trail-detail .qc[data-qi="' + i + '"]');
  const serie = async (p, i, reps, kg) => { const ag = item(p, i).locator('.tr-row.agora'); await ag.locator('[data-slin]').fill(String(reps)); await ag.locator('[data-slkg]').fill(kg == null ? '' : String(kg)); await ag.locator('[data-slok]').click(); await p.waitForTimeout(350); };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const dump = p => p.evaluate(async (h) => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + h).get(); return d && (typeof d.data === 'function' ? d.data() : d); }, HOJE);
  const ativoEm = p => p.evaluate(() => { const a = document.activeElement; const q = a && a.closest && a.closest('.qc'); return { cls: a && a.className, qi: q ? q.dataset.qi : null, prev: a && a.hasAttribute && a.hasAttribute('data-trprev') }; });

  // ---------- A) fluxo completo na Lista ----------
  let { c, p } = await mk();
  const l0 = await p.evaluate(() => { const e = document.getElementById('ql-series'); return !e || { tx: e.textContent.replace(/\s+/g, ' ').trim(), tempo: !!document.getElementById('ql-tempo') }; });
  t('antes da 1ª série: sem linha ao vivo e sem cronômetro', l0 === true || (l0 && !l0.tempo), JSON.stringify(l0));
  t('só o 1º exercício começa aberto (sanfona) e ele mostra a tabela com 2 linhas previstas', (await p.locator('#week-trail-detail .qc.acc').count()) === 1 && (await item(p, 0).locator('.tr-row').count()) === 2 && (await item(p, 1).locator('.tr-row').count()) === 0);
  const ini = await p.evaluate(() => { const q = document.querySelector('#week-trail-detail .qc[data-qi="0"]'); return { menos: q.querySelector('[data-trdel]').getAttribute('aria-disabled'), rep: q.querySelector('[data-trrep]').getAttribute('aria-disabled'), skip: q.querySelector('[data-trskip]').textContent.trim() }; });
  t('antes da 1ª série: "− série" e "Repetir" desativados e o link é "Pular exercício"', ini.menos === 'true' && ini.rep === 'true' && ini.skip === 'Pular exercício', JSON.stringify(ini));
  const prev = item(p, 0).locator('[data-trprev="0"]');
  t('"Anterior: 40 kg × 8 · usar" aparece na linha da vez', (await prev.count()) === 1 && /Anterior: 40 kg × 8/.test(await prev.innerText()), await prev.count() ? await prev.innerText() : '');
  await item(p, 0).locator('.tr-row.agora [data-slin]').fill('3'); await item(p, 0).locator('.tr-row.agora [data-slkg]').fill('20');
  await prev.click(); await p.waitForTimeout(300);
  t('"usar" copia repetições e carga da última vez para a linha (sem registrar)', (await item(p, 0).locator('.tr-row.agora [data-slin]').inputValue()) === '8' && (await item(p, 0).locator('.tr-row.agora [data-slkg]').inputValue()) === '40' && /^0 de 6/.test(await p.locator('#ql-series').textContent()));
  const foc = await ativoEm(p);
  t('o foco volta para o botão "usar" depois de usar', foc.qi === '0' && foc.prev, JSON.stringify(foc));
  await item(p, 0).locator('[data-tradd]').click(); await p.waitForTimeout(300);
  t('"+ série" acrescenta uma linha', (await item(p, 0).locator('.tr-row').count()) === 3);
  await item(p, 0).locator('[data-trdel]').click(); await p.waitForTimeout(300);
  t('"− série" tira só a linha extra', (await item(p, 0).locator('.tr-row').count()) === 2);
  await serie(p, 0, 10, 50);
  const l1 = await p.evaluate(() => ({ tx: document.getElementById('ql-series').textContent.replace(/\s+/g, ' ').trim(), tempo: (document.getElementById('ql-tempo') || {}).textContent, ses: !!localStorage.getItem('bff_treino_sessao') }));
  t('1ª série na Lista: contador "1 de 6 séries" e o cronômetro começa (m:ss)', /^1 de 6 séries/.test(l1.tx) && /^\d+:\d\d$/.test(l1.tempo || '') && l1.ses, JSON.stringify(l1));
  const rep1 = await item(p, 0).locator('[data-trrep]').evaluate(e => ({ off: e.getAttribute('aria-disabled'), tx: e.textContent.trim() }));
  t('depois da 1ª série: "Repetir 50 kg × 10" ativo e o link vira "Encerrar aqui"', rep1.off === 'false' && /Repetir 50 kg × 10/.test(rep1.tx) && /Encerrar aqui/.test(await item(p, 0).locator('[data-trskip]').innerText()), JSON.stringify(rep1));
  t('linha seguinte já vem com 50 kg × 10 (valor da linha de cima)', (await item(p, 0).locator('.tr-row.agora [data-slkg]').inputValue()) === '50' && (await item(p, 0).locator('.tr-row.agora [data-slin]').inputValue()) === '10');
  // desmarcar + desfazer
  await item(p, 0).locator('.tr-row.feito [data-trok]').click(); await p.waitForTimeout(400);
  let ck = await dump(p);
  t('tocar de novo na série marcada a remove', !ck || !ck.sets || !ck.sets[0] || ck.sets[0].length === 0, JSON.stringify(ck && ck.sets));
  await p.locator('#toast').getByRole('button', { name: 'Desfazer' }).click(); await p.waitForTimeout(400);
  ck = await dump(p);
  t('Desfazer devolve a série (10 reps, 50 kg)', ck && ck.sets && ck.sets[0] && ck.sets[0].length === 1 && ck.sets[0][0].r === 10 && ck.sets[0][0].kg === 50, JSON.stringify(ck && ck.sets));
  // fecha o exercício 0 com "Repetir"
  await item(p, 0).locator('[data-trrep]').click(); await p.waitForTimeout(500);
  ck = await dump(p);
  t('"Repetir" registra a 2ª série igual à anterior', ck && ck.sets[0].length === 2 && ck.sets[0][1].r === 10 && ck.sets[0][1].kg === 50, JSON.stringify(ck && ck.sets));
  const f1 = await ativoEm(p);
  t('ao fechar a última série, o próximo exercício abre sozinho e recebe o foco', f1.qi === '1' && /qc-head/.test(f1.cls || ''), JSON.stringify(f1));
  t('o 1º exercício fecha (sanfona de um só aberto) e o 2º mostra a tabela', (await item(p, 0).locator('.tr-row').count()) === 0 && (await item(p, 1).locator('.tr-row').count()) === 2 && (await p.locator('#week-trail-detail .qc.acc').count()) === 1);
  const vis1 = await p.evaluate(() => { const r = document.querySelector('#week-trail-detail .qc[data-qi="1"]').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 100; });
  t('e a tela rola até o 2º exercício (topo dele visível)', vis1);
  const cab0 = await item(p, 0).locator('.tr-cnt').innerText();
  t('o cabeçalho do 1º mostra 2/2 e o círculo vira ✓', /2\/2/.test(cab0) && (await item(p, 0).locator('.tr-n.ok').count()) === 1, cab0);
  // reabre o 0 e dá o esforço
  await item(p, 0).locator('[data-qacc="0"]').click(); await p.waitForTimeout(300);
  t('tocar no cabeçalho abre o exercício concluído com as 5 notas de esforço (6–10)', (await item(p, 0).locator('[data-trrpe]').count()) === 5);
  await item(p, 0).locator('[data-trrpe="8"]').click(); await p.waitForTimeout(300);
  ck = await dump(p);
  t('responder grava o RPE do exercício', ck.rpe && Number(ck.rpe[0]) === 8, JSON.stringify(ck.rpe));
  t('sem rolagem lateral (360 px)', !(await sobrou(p)));
  // fecha ex. 1 → ex. 2 entra; fecha ex. 2 → treino concluído e a sessão acaba
  await item(p, 1).scrollIntoViewIfNeeded().catch(() => { });
  await item(p, 1).locator('[data-qacc="1"]').evaluate(e => e.getAttribute('aria-expanded') === 'false' && e.click()); await p.waitForTimeout(300);
  await serie(p, 1, 10, 40); await serie(p, 1, 10, 40);
  const f3 = await ativoEm(p);
  t('fechando o 2º exercício, o foco vai para o 3º', f3.qi === '2', JSON.stringify(f3));
  await serie(p, 2, 10, 30); await serie(p, 2, 10, 30); await p.waitForTimeout(500);
  ck = await dump(p);
  const fim = await p.evaluate(() => ({ live: !!document.getElementById('ql-series'), ses: !!localStorage.getItem('bff_treino_sessao') }));
  t('último exercício fecha o treino do dia e encerra a sessão (sem linha ao vivo)', ck && ck.concluido === true && !fim.live && !fim.ses, JSON.stringify([ck && ck.concluido, fim]));
  t('sem erros de página (Lista)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- B) a 130% de fonte e 320 px ----------
  ({ c, p } = await mk({ w: 320, px: 21 }));
  await serie(p, 0, 10, 50);
  const ag = await p.evaluate(() => { const r = document.querySelector('#week-trail-detail .tr-row.agora'); const cs = [...r.querySelectorAll('.tr-numin')]; return { cortou: cs.some(e => e.scrollWidth > e.clientWidth + 1), largura: cs.map(e => Math.round(e.getBoundingClientRect().width)) }; });
  t('130% / 320 px: sem rolagem lateral e os campos de carga/repetições mostram o valor inteiro', !(await sobrou(p)) && !ag.cortou && Math.min(...ag.largura) >= 24, JSON.stringify(ag));
  const rb = await p.evaluate(() => { const e = document.querySelector('#week-trail-detail [data-trrep]'); return e.scrollWidth <= e.clientWidth + 1; });
  t('130% / 320 px: o texto do botão "Repetir" cabe', rb);
  await c.close();

  // ---------- C) Foco compacto ----------
  ({ c, p } = await mk({ vista: 'foco', ant: false }));
  const fc = await p.evaluate(() => ({ pills: document.querySelectorAll('#week-trail-detail .tr-pills button').length, cards: document.querySelectorAll('#week-trail-detail .tr-focard').length, linhas: document.querySelectorAll('#week-trail-detail .tr-row').length, h: Math.round(document.querySelector('#week-trail-detail .tr-focard').getBoundingClientRect().height) }));
  t('Foco: 3 pílulas, um cartão, nenhuma tabela e cartão compacto (< 700 px)', fc.pills === 3 && fc.cards === 1 && fc.linhas === 0 && fc.h < 700, JSON.stringify(fc));
  const fg = async (reps, kg) => { await p.locator('.tr-foco [data-slin]').fill(String(reps)); await p.locator('.tr-foco [data-slkg]').fill(String(kg)); await p.locator('.tr-foco [data-slok]').click(); await p.waitForTimeout(350); };
  await fg(10, 50);
  t('Foco: depois de 1 série, o cartão passa para "série 2 de 2"', /série 2 de 2/i.test(await p.locator('.tr-focard .tr-eye').first().innerText()));
  await fg(9, 50);
  t('Foco: exercício concluído abre a pergunta de esforço e oferece "Próximo exercício"', (await p.locator('#week-trail-detail .tr-focard.ok [data-trrpe]').count()) === 5 && (await p.locator('#week-trail-detail .tr-focard.ok [data-fcgo].acc').count()) === 1);
  await p.locator('#week-trail-detail .tr-focard.ok [data-fcgo].acc').click(); await p.waitForTimeout(400);
  t('Foco: "Próximo exercício" leva ao 2º (pílula 2 atual)', (await p.locator('.tr-pills [aria-current="step"]').innerText()).trim() === '2');
  t('sem erros de página (Foco)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  console.log('\n' + ok + ' ok / ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
