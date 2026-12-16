// Celular (ng-modular-168): alvos de toque de 44 px, modo economia e atalho ?atalho=dieta.
// Uso: node mobile-economia-atalho.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const ex = (n) => ({ nome: 'Ex ' + n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] });
const HOJE = '2026-11-11';
const rotina = { seg: { nome: 'A', ativo: true, exercicios: [ex(1), ex(2)] }, ter: { nome: 'B', ativo: true, exercicios: [ex(1), ex(2)] }, qua: { nome: 'Treino C', ativo: true, exercicios: [ex(1), ex(2)] }, qui: { nome: 'D', ativo: true, exercicios: [ex(1)] }, sex: { nome: 'Descanso', ativo: false, exercicios: [] }, sab: { nome: 'E', ativo: true, exercicios: [ex(1)] }, dom: { nome: 'Descanso', ativo: false, exercicios: [] } };
(async () => {
  const b = await chromium.launch();
  const mk = async (o = {}) => {
    const query = o.query || '', ls = o.ls || {};
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript((ls) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); } catch (e) { } }, ls);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async (rotina) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
    }, rotina);
    await p.goto(URL_ + query); await p.waitForTimeout(1800);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((x) => x.remove()));
    return { c, p };
  };
  const pequenos = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 43.5 || r.height < 43.5); }).map((e) => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)), sel);
  const eco = (p) => p.evaluate(() => document.documentElement.getAttribute('data-economia'));

  let { c, p } = await mk();
  let q = await pequenos(p, '.brand > .mark, .week-progress .dots button.dot');
  t('Hoje: logo e dias da semana com 44 px', q.length === 0, JSON.stringify(q));
  await p.click('#btn-treino-ao-vivo'); await p.waitForTimeout(900);
  q = await pequenos(p, '.rest-pre, label.rest-auto');
  t('Treino ao vivo: atalhos de descanso e linha do interruptor com 44 px', q.length === 0, JSON.stringify(q));
  await c.close();

  ({ c, p } = await mk());
  t('economia: desligado por padrao', (await eco(p)) === '0');
  await p.evaluate(() => document.getElementById('tab-config').click()); await p.waitForTimeout(500);
  t('economia: interruptor existe em Configuracoes e comeca desligado', await p.evaluate(() => { const s = document.getElementById('cfg-economia'); return !!s && s.checked === false; }));
  await p.evaluate(() => document.getElementById('cfg-economia').click()); await p.waitForTimeout(200);
  t('economia: ligar marca data-economia=1 e guarda a escolha', await p.evaluate(() => document.documentElement.getAttribute('data-economia') === '1' && localStorage.getItem('ng_economia') === '1'));
  t('economia: sem linhas de tela no fundo', await p.evaluate(() => getComputedStyle(document.body).backgroundImage === 'none'));
  t('economia: animacoes desligadas', await p.evaluate(() => getComputedStyle(document.querySelector('.brand .mark')).animationName === 'none'));
  await c.close();
  ({ c, p } = await mk({ ls: { ng_economia: '1' } }));
  t('economia: escolha guardada vale ja ao abrir', (await eco(p)) === '1');
  await c.close();
  ({ c, p } = await mk({ ls: { ng_economia: '0' } }));
  t('economia: 0 guardado vence o Save-Data', await p.evaluate(() => { Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }); const p0 = localStorage.getItem('ng_economia'); return p0 === '0' && document.documentElement.getAttribute('data-economia') === '0'; }));
  await c.close();

  ({ c, p } = await mk({ query: '?atalho=dieta' })); await p.waitForTimeout(800);
  t('atalho=dieta abre a aba Dieta', await p.evaluate(() => { const v = document.getElementById('view-dieta'); return !!v && !v.hidden; }));
  t('atalho=dieta limpa o endereco', !(await p.evaluate(() => location.search)).includes('atalho'));
  await c.close();
  const m = JSON.parse(require('fs').readFileSync(__dirname + '/../../site/manifest.webmanifest', 'utf8'));
  t('manifest tem o atalho da Dieta', m.shortcuts.some((s) => s.url === './?atalho=dieta') && m.shortcuts.length === 3);

  await b.close();
  console.log('--- ' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
