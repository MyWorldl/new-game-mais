// ng-111 (PR-11, Hoje / HOJ-17 + MOV-22): as cápsulas da semana viram botões; tocar abre o painel do dia (feito / ficou para depois / próximo / descanso),
// com a ação "Fazer este treino hoje" nos dias perdidos, teclado, 130 % de fonte e animação só sem "Reduzir movimento".
// Uso: node hoje-painel-dia.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const ex = n => [{ nome: 'Ex ' + n + ' 1', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Ex ' + n + ' 2', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }];
const R = (nome, ativo = true, n = nome) => ({ nome, ativo, exercicios: ativo ? ex(n) : [] });
// hoje = quarta 11/11/2026. Semana: seg feita, ter (perdida ou feita), qua = hoje, qui próximo, sex descanso, sab treino, dom descanso.
const HOJE = '2026-11-11', SEG = '2026-11-09', TER = '2026-11-10';
const rot = { seg: R('Treino A'), ter: R('Treino B'), qua: R('Treino C'), qui: R('Treino D'), sex: R('Descanso', false), sab: R('Treino E'), dom: R('Descanso', false) };
const feito = (d, dia) => ({ data: d, dia, concluido: true });
(async () => {
  const b = await chromium.launch();
  const mk = async ({ checkins, w = 360, px = 16, rm = 'no-preference' }) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: rm });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([rotina, checkins]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
      for (const [d, ck] of Object.entries(checkins)) await db.doc('checkins/' + d).set(ck);
    }, [rot, checkins]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(px => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    return { c, p };
  };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const semana = { [SEG]: feito(SEG, 'seg') };
  const painel = p => p.evaluate(() => { const e = document.getElementById('week-day-panel'); const r = e.getBoundingClientRect(); return { vis: !e.hidden && r.height > 0, txt: e.innerText.replace(/\s+/g, ' ').trim(), recup: !!e.querySelector('[data-recup]'), ir: !!e.querySelector('[data-goto="treino"]'), cls: e.className, an: getComputedStyle(e).animationName, dir: r.right <= innerWidth + 0.5 }; });
  const dot = (p, i) => p.locator('#week-dots .dot').nth(i);

  let { c, p } = await mk({ checkins: semana });
  const ini = await p.evaluate(() => { const d = [...document.querySelectorAll('#week-dots .dot')]; return { n: d.length, tags: d.every(x => x.tagName === 'BUTTON'), h: Math.min(...d.map(x => x.getBoundingClientRect().height)), w: Math.min(...d.map(x => x.getBoundingClientRect().width)), exp: d.every(x => x.getAttribute('aria-expanded') === 'false'), lbl: d.every(x => /Toque para ver os detalhes/.test(x.getAttribute('aria-label'))) }; });
  t('as 7 cápsulas são botões com rótulo falado e alvo de toque 52 px de altura (largura limitada pelas 7 colunas)', ini.n === 7 && ini.tags && ini.h >= 44 && ini.w >= 30 && ini.exp && ini.lbl, JSON.stringify(ini));
  t('painel do dia começa fechado', !(await painel(p)).vis);

  await dot(p, 0).click();
  let q = await painel(p);
  t('segunda (feita): painel abre com "Concluído", nome do treino e a data', q.vis && /Concluído/.test(q.txt) && /Treino A/.test(q.txt) && /09\/11/.test(q.txt) && !q.recup && !q.ir, q.txt);
  t('aria-expanded true só na cápsula aberta', await p.evaluate(() => [...document.querySelectorAll('#week-dots .dot')].map(d => d.getAttribute('aria-expanded')).join() === 'true,false,false,false,false,false,false'));

  await dot(p, 1).click();
  q = await painel(p);
  t('terça (perdida): "Ficou para depois" + botão "Fazer este treino hoje"', q.vis && /Ficou para depois/.test(q.txt) && /Treino B/.test(q.txt) && q.recup && /Fazer este treino hoje/.test(q.txt), q.txt);
  await dot(p, 2).click();
  q = await painel(p);
  t('quarta (hoje): "Hoje" + botão "Ir para o treino"', q.vis && /Hoje/.test(q.txt) && /Treino C/.test(q.txt) && q.ir && !q.recup, q.txt);
  await dot(p, 3).click();
  q = await painel(p);
  t('quinta (próximo): "Próximo" sem botão', q.vis && /Próximo/.test(q.txt) && /Treino D/.test(q.txt) && !q.recup && !q.ir, q.txt);
  await dot(p, 4).click();
  q = await painel(p);
  t('sexta (descanso): "Descanso" e frase de recuperação', q.vis && /Descanso/.test(q.txt) && /recuperar/.test(q.txt) && q.dir, q.txt);
  await dot(p, 4).click();
  t('tocar de novo na mesma cápsula fecha o painel', !(await painel(p)).vis);

  // teclado
  await dot(p, 1).focus(); await p.keyboard.press('Enter');
  q = await painel(p);
  t('teclado: Enter na cápsula abre o painel do dia', q.vis && /Ficou para depois/.test(q.txt));
  // sobrevive a um novo desenho da tela e mantém o foco
  await p.evaluate(() => { try { render(); } catch (e) { } });
  await p.waitForTimeout(300);
  const surv = await p.evaluate(() => ({ vis: !document.getElementById('week-day-panel').hidden, sel: document.querySelectorAll('#week-dots .dot.sel').length, foco: document.activeElement && document.activeElement.dataset && document.activeElement.dataset.iso }));
  t('o painel aberto e o foco sobrevivem a um novo desenho da tela', surv.vis && surv.sel === 1 && surv.foco === '2026-11-10', JSON.stringify(surv));
  // animação com movimento normal
  await dot(p, 3).click(); await p.waitForTimeout(30);
  q = await painel(p);
  t('com movimento normal o painel anima (dpa/dpb)', /dp[ab]/.test(q.cls) && /^dp[ab]$/.test(q.an), q.cls + ' / ' + q.an);
  t('sem erros de página (A)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- B) "Reduzir movimento": painel abre, sem animação ----------
  ({ c, p } = await mk({ checkins: semana, rm: 'reduce' }));
  await dot(p, 3).click(); await p.waitForTimeout(30);
  q = await painel(p);
  t('"Reduzir movimento": painel abre mas sem animação', q.vis && q.an === 'none', q.cls + ' / ' + q.an);
  await c.close();

  // ---------- C) fonte 130 % a 360 px ----------
  ({ c, p } = await mk({ checkins: semana, w: 360, px: 20.8 }));
  await dot(p, 1).click(); await p.waitForTimeout(300);
  const g = await p.evaluate(() => { const pn = document.getElementById('week-day-panel').getBoundingClientRect(); const bt = document.querySelector('#week-day-panel .btn'); return { pn: pn.right <= innerWidth + 0.5 && pn.left >= -0.5, btn: bt ? bt.getBoundingClientRect().height : 0, dots: [...document.querySelectorAll('#week-dots .dot')].every(d => d.getBoundingClientRect().right <= innerWidth + 0.5) }; });
  t('fonte 130 % a 360 px: painel, botão (>= 44 px) e cápsulas cabem sem rolagem lateral', g.pn && g.btn >= 44 && g.dots && !(await sobrou(p)), JSON.stringify(g));
  await c.close();

  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
