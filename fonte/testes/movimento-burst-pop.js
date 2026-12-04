// ng-112 (PR-12, Movimento): burst (MOV-20), pop (MOV-05), pulso como componente (MOV-04) e gráfico grande que se desenha (MOV-24).
// Tudo só com movimento normal: com "Reduzir movimento" nada nasce / nada anima. Uso: node movimento-burst-pop.js http://localhost:8791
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
  const run = async rm => {
    const { c, p } = await mk({ checkins: { [SEG]: feito(SEG, 'seg') }, rm });
    await p.evaluate(() => { const w = document.createElement('div'); w.className = 'chart-wrap'; w.id = 'tw'; w.style.cssText = 'position:fixed;left:0;top:0;width:340px;height:120px;z-index:1'; w.innerHTML = '<svg class="chart" id="tsvg" viewBox="0 0 640 200"></svg>'; document.body.appendChild(w); });
    return { c, p };
  };
  const serie = (dash, y2 = 79) => [{ label: 'Peso', color: '#3b9', dash, points: [{ x: '2026-11-01', y: 80 }, { x: '2026-11-05', y: y2 }, { x: '2026-11-09', y: 78 }] }];
  const grafico = (p, dash, y2) => p.evaluate(([s]) => { __ngTest.drawLineChart(document.getElementById('tsvg'), s, 'kg', { digits: 1 }); const l = document.querySelector('#tsvg .chart-linha'), a = document.querySelector('#tsvg .chart-area'); return { d: document.getElementById('tsvg').dataset.desenha, an: getComputedStyle(l).animationName, pl: l.getAttribute('pathLength'), area: a ? getComputedStyle(a).animationName : 'sem-area' }; }, [serie(dash, y2)]);

  // ---------- A) movimento normal ----------
  let { c, p } = await run('no-preference');
  // MOV-20 burst
  const bu = await p.evaluate(() => { const b = document.querySelector('#week-dots .dot'); b.scrollIntoView({ block: 'center' }); __ngTest.spawnBurst(b, 12); const d = [...document.querySelectorAll('.burst-dot')]; return { n: d.length, an: d[0] && getComputedStyle(d[0]).animationName, fixo: d[0] && getComputedStyle(d[0]).position, ax: d[0] && d[0].getAttribute('aria-hidden') }; });
  t('burst: 12 pontos saem do botão, animados (burst), escondidos de leitor de tela', bu.n === 12 && bu.an === 'burst' && bu.fixo === 'fixed' && bu.ax === 'true', JSON.stringify(bu));
  await p.waitForTimeout(1100);
  t('burst: os pontos se removem sozinhos', await p.evaluate(() => document.querySelectorAll('.burst-dot').length === 0));
  const bc = await p.evaluate(() => { const b = document.querySelector('#week-dots .dot'); b.scrollIntoView({ block: 'center' }); __ngTest.celebrateProgress(__ngTest.captureCelebrationBaseline(), b, { xp: 5, burst: true }); const n1 = document.querySelectorAll('.burst-dot').length; return n1; });
  t('concluir (celebrateProgress com burst) dispara o burst; sem a opção não dispara', bc >= 12 && await p.evaluate(() => { document.querySelectorAll('.burst-dot').forEach(x => x.remove()); __ngTest.celebrateProgress(__ngTest.captureCelebrationBaseline(), document.querySelector('#week-dots .dot'), { xp: 5 }); return document.querySelectorAll('.burst-dot').length === 0; }), bc);
  // MOV-05 pop
  const po = await p.evaluate(() => { __ngTest.renderAchievements(); const A = __ngTest.ACHIEVEMENTS, k = A.findIndex(a => !a.check()), orig = A[k].check; A[k].check = () => true; __ngTest.renderAchievements(); const novo = document.querySelectorAll('.badge-item.pop').length; const an = getComputedStyle(document.querySelector('.badge-item.pop .badge-ic')).animationName; __ngTest.renderAchievements(); const dep = document.querySelectorAll('.badge-item.pop').length; A[k].check = orig; return { novo, an, dep }; });
  t('pop: só o selo recém-aberto pula (animação pop); ao redesenhar, nada se repete', po.novo === 1 && po.an === 'pop' && po.dep === 0, JSON.stringify(po));
  // MOV-04 pulso
  const pu = await p.evaluate(() => { const e = document.createElement('button'); e.className = 'micro-pulse'; document.body.appendChild(e); const a = getComputedStyle(e).animationName; const f = document.createElement('i'); f.className = 'pulso-anel'; f.style.setProperty('--pulso-vezes', '2'); document.body.appendChild(f); return { a, b: getComputedStyle(f).animationName, it: getComputedStyle(f).animationIterationCount }; });
  t('pulso: .micro-pulse e .pulso-anel usam o mesmo componente (pulso-anel), com repetições por variável', pu.a === 'pulso-anel' && pu.b === 'pulso-anel' && pu.it === '2', JSON.stringify(pu));
  // MOV-24 gráfico
  const g1 = await grafico(p, undefined, 79);
  t('gráfico grande: a linha se desenha (pathLength 1) e a área aparece depois', g1.d === '1' && g1.an === 'grafico-desenha' && g1.pl === '1' && g1.area === 'grafico-area', JSON.stringify(g1));
  const g2 = await grafico(p, undefined, 79);
  t('gráfico grande: novo desenho com os mesmos dados NÃO repete a animação', g2.d === '0' && g2.an === 'none', JSON.stringify(g2));
  const g3 = await grafico(p, undefined, 77);
  t('gráfico grande: com dados novos desenha de novo', g3.d === '1' && g3.an === 'grafico-desenha', JSON.stringify(g3));
  const g4 = await grafico(p, '5 4', 70);
  t('série tracejada não usa o desenho (não perde o tracejado)', g4.an === 'none' && g4.pl === null, JSON.stringify(g4));
  t('sem erros de página (A)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- B) "Reduzir movimento" ----------
  ({ c, p } = await run('reduce'));
  const rb = await p.evaluate(() => { document.querySelector('#week-dots .dot').scrollIntoView({ block: 'center' }); __ngTest.spawnBurst(document.querySelector('#week-dots .dot'), 12); const n = document.querySelectorAll('.burst-dot').length; const e = document.createElement('button'); e.className = 'micro-pulse'; document.body.appendChild(e); return { n, pulso: getComputedStyle(e).animationName }; });
  t('"Reduzir movimento": burst nem nasce e o pulso não anima', rb.n === 0 && rb.pulso === 'none', JSON.stringify(rb));
  const gr = await grafico(p, undefined, 79);
  t('"Reduzir movimento": o gráfico aparece pronto, sem desenhar', gr.an === 'none' && gr.area === 'none', JSON.stringify(gr));
  const pr = await p.evaluate(() => { __ngTest.renderAchievements(); const A = __ngTest.ACHIEVEMENTS, k = A.findIndex(a => !a.check()), orig = A[k].check; A[k].check = () => true; __ngTest.renderAchievements(); const x = getComputedStyle(document.querySelector('.badge-item.pop .badge-ic')).animationName; A[k].check = orig; return x; });
  t('"Reduzir movimento": o selo novo não pula', pr === 'none', pr);
  t('sem erros de página (B)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
