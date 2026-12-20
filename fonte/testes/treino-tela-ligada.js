// Treino ao vivo: a tela fica ligada (Screen Wake Lock) enquanto o treino está aberto, com interruptor e saídas seguras.
// Uso: SP=... node treino-tela-ligada.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const ex = (n) => ({ nome: 'Ex ' + n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] });
const HOJE = '2026-11-11';
const rotina = { seg: { nome: 'A', ativo: true, exercicios: [ex(1), ex(2)] }, ter: { nome: 'B', ativo: true, exercicios: [ex(1), ex(2)] }, qua: { nome: 'Treino C', ativo: true, exercicios: [ex(1), ex(2)] }, qui: { nome: 'D', ativo: true, exercicios: [ex(1)] }, sex: { nome: 'Descanso', ativo: false, exercicios: [] }, sab: { nome: 'E', ativo: true, exercicios: [ex(1)] }, dom: { nome: 'Descanso', ativo: false, exercicios: [] } };
// simulacao do navegador: conta pedidos, bloqueios ativos e liberacoes
const MOCK = () => {
  const w = { req: 0, rel: 0, ativos: 0, falha: false };
  window.__wl = w;
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async (tipo) => { w.req++; w.tipo = tipo; if (w.falha) throw new DOMException('negado', 'NotAllowedError'); w.ativos++; const l = {}; let solto = false; const f = []; l.release = async () => { if (!solto) { solto = true; w.ativos--; w.rel++; f.forEach((x) => x()); } }; l.addEventListener = (n, fn) => { if (n === 'release') f.push(fn); }; l.__soltaDoSistema = () => { if (!solto) { solto = true; w.ativos--; f.forEach((x) => x()); } }; w.ultimo = l; return l; } } });
};
(async () => {
  const b = await chromium.launch();
  const mk = async ({ w = 360, mock = true, off = false } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 800 });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(([off]) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); if (off) localStorage.setItem('ng_tela_ligada', '0'); } catch (e) { } }, [off]);
    if (mock) await c.addInitScript(MOCK);
    else await c.addInitScript(() => { try { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined }); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async (rotina) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
    }, rotina);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((x) => x.remove()));
    return { c, p };
  };
  const wl = (p) => p.evaluate(() => ({ req: window.__wl.req, rel: window.__wl.rel, ativos: window.__wl.ativos, tipo: window.__wl.tipo }));

  // 1) abre o treino: pede a tela ligada uma vez; fechar solta
  let { c, p } = await mk();
  t('antes do treino: nenhum pedido de tela ligada', (await wl(p)).req === 0);
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
  let s = await wl(p);
  t('abrir o treino ao vivo: pede o bloqueio de tela uma vez (tipo screen)', s.req === 1 && s.ativos === 1 && s.tipo === 'screen', JSON.stringify(s));
  const tg = await p.evaluate(() => { const e = document.getElementById('lw-tela'); const r = e && e.getBoundingClientRect(); return e && { pr: e.getAttribute('aria-pressed'), tx: e.textContent, h: Math.round(r.height), w: Math.round(r.width) }; });
  t('o interruptor aparece, ligado (Sim), com 44 px ou mais de altura', tg && tg.pr === 'true' && /Manter a tela ligada no treino/.test(tg.tx) && /Sim/.test(tg.tx) && tg.h >= 44, JSON.stringify(tg));
  await p.click('[data-lwnext]'); await p.waitForTimeout(500);
  s = await wl(p);
  t('mudar de exercício não pede de novo nem solta', s.req === 1 && s.ativos === 1, JSON.stringify(s));
  // 2) desligar pelo interruptor
  await p.click('#lw-tela'); await p.waitForTimeout(300);
  s = await wl(p);
  const tg2 = await p.evaluate(() => ({ pr: document.getElementById('lw-tela').getAttribute('aria-pressed'), tx: document.getElementById('lw-tela').textContent, ls: localStorage.getItem('ng_tela_ligada') }));
  t('desligar no interruptor solta a tela, mostra Não e guarda a escolha', s.ativos === 0 && s.rel === 1 && tg2.pr === 'false' && /Não/.test(tg2.tx) && tg2.ls === '0', JSON.stringify([s, tg2]));
  await p.click('#lw-tela'); await p.waitForTimeout(300);
  s = await wl(p);
  t('ligar de novo pede o bloqueio outra vez', s.ativos === 1 && s.req === 2, JSON.stringify(s));
  // 3) sair do app e voltar: o sistema solta, o app pede de novo ao voltar
  await p.evaluate(() => { window.__wl.ultimo.__soltaDoSistema(); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(200);
  s = await wl(p);
  t('app em segundo plano: não pede bloqueio', s.ativos === 0 && s.req === 2, JSON.stringify(s));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(300);
  s = await wl(p);
  t('ao voltar para o app com o treino aberto: pede de novo', s.ativos === 1 && s.req === 3, JSON.stringify(s));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('.live-workout', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('axe sem violações no treino ao vivo com o interruptor', v.length === 0, v.join(',')); }
  // 4) fechar o treino solta
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  s = await wl(p);
  t('fechar o treino solta a tela (na aba Hoje)', s.ativos === 0 && s.rel >= 2 && (await p.evaluate(() => !document.querySelector('#modal-root .modal'))), JSON.stringify(s));
  // 4b) PR-20: com a sessão em andamento, a aba Treino (cartão do Plano) também mantém a tela ligada, e o cartão tem o botão para desligar
  await p.evaluate(() => { document.getElementById('tab-treino').click(); }); await p.waitForTimeout(700);
  s = await wl(p);
  t('sessão em andamento + aba Treino: pede a tela ligada de novo', s.ativos === 1 && s.req === 4, JSON.stringify(s));
  const tb = await p.evaluate(() => { const b = document.getElementById('th-tela'); return b && { pr: b.getAttribute('aria-pressed'), tx: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height) }; });
  t('cartão do Treino de hoje mostra "Desligar" (aria-pressed=true, ≥ 44 px)', tb && tb.pr === 'true' && /Desligar/.test(tb.tx) && tb.h >= 44, JSON.stringify(tb));
  await p.click('#th-tela'); await p.waitForTimeout(300);
  s = await wl(p);
  t('Desligar no cartão solta a tela e vira "Ligar"', s.ativos === 0 && (await p.evaluate(() => /^Ligar$/.test(document.getElementById("th-tela").textContent.trim())) ), JSON.stringify(s));
  await p.click('#th-tela'); await p.waitForTimeout(300);
  s = await wl(p);
  t('Manter ligada pede de novo', s.ativos === 1, JSON.stringify(s));
  await p.evaluate(() => { document.getElementById('tab-painel').click(); }); await p.waitForTimeout(500);
  s = await wl(p);
  t('sair da aba Treino solta a tela', s.ativos === 0, JSON.stringify(s));
  await p.evaluate(() => { localStorage.removeItem('bff_treino_sessao'); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(300);
  t('sem erros de JavaScript', p.errs.length === 0, p.errs.join(' | ')); await c.close();

  // 5) terminar o treino solta a tela (tela de treino concluído)
  ({ c, p } = await mk());
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
  await p.click('[data-lwnext]'); await p.waitForTimeout(400); await p.click('[data-lwnext]'); await p.waitForTimeout(600);
  const fim = await p.evaluate(() => ({ nome: (document.querySelector('.live-workout .lw-name') || {}).textContent, fim: !!document.querySelector('.live-workout.lw-fim'), tela: !!document.getElementById('lw-tela') }));
  s = await wl(p);
  t('treino concluído: a tela é solta e o interruptor some', /Treino concluído/.test(fim.nome) && fim.fim && !fim.tela && s.ativos === 0, JSON.stringify([fim, s]));
  await c.close();

  // 6) escolha "desligado" guardada: não pede nada
  ({ c, p } = await mk({ off: true }));
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
  s = await wl(p);
  const tg3 = await p.evaluate(() => document.getElementById('lw-tela').getAttribute('aria-pressed'));
  t('com a opção desligada: abre o treino sem pedir bloqueio e o interruptor mostra Não', s.req === 0 && tg3 === 'false', JSON.stringify([s, tg3]));
  await c.close();

  // 7) pedido recusado pelo navegador: o treino segue normal
  ({ c, p } = await mk());
  await p.evaluate(() => { window.__wl.falha = true; });
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
  s = await wl(p);
  t('navegador recusa o bloqueio: sem erro na tela e o treino abre normalmente', s.req === 1 && s.ativos === 0 && (await p.evaluate(() => !!document.querySelector('.live-workout .lw-name'))) && p.errs.length === 0, JSON.stringify([s, p.errs]));
  await c.close();

  // 8) navegador sem Wake Lock: o interruptor não aparece e nada quebra
  ({ c, p } = await mk({ mock: false }));
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
  t('sem suporte a Wake Lock: sem interruptor, treino abre e sem erros', (await p.evaluate(() => !document.getElementById('lw-tela') && !!document.querySelector('.live-workout .lw-name'))) && p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // 9) desktop e rolagem horizontal
  ({ c, p } = await mk({ w: 1280 }));
  await p.evaluate(() => window.ngApp.abrirTreinoAoVivo()); await p.waitForTimeout(700);
  t('1280 px: interruptor presente e a página sem rolagem horizontal', await p.evaluate(() => !!document.getElementById('lw-tela') && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await c.close();
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
