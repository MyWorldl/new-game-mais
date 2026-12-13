// P3-E (ng-modular-159): o card "Quest de hoje" (Hoje) vira o card "Treino de hoje" (Treino) com view-transition-name compartilhado.
// Uso: node treino-morph.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
// espião: registra, na chamada e depois da montagem, quem tem o nome; e se o navegador criou o grupo ::view-transition-group(vt-treino)
const espia = () => {
  window.__vt = [];
  const orig = document.startViewTransition.bind(document);
  const nomes = () => ({ hero: document.getElementById('today-hero').style.viewTransitionName, plano: (document.getElementById('treino-hoje-card') || {style:{}}).style.viewTransitionName });
  document.startViewTransition = (cb) => {
    const r = { antes: nomes(), depois: null, grupo: false };
    window.__vt.push(r);
    const vt = orig(() => { const x = cb(); r.depois = nomes(); return x; });
    vt.ready.then(() => { r.grupo = document.getAnimations().some(a => a.effect && a.effect.pseudoElement === '::view-transition-group(vt-treino)'); }).catch(() => { r.pronto = 'erro'; });
    vt.finished.finally(() => { r.fim = nomes(); r.terminou = true; });
    return vt;
  };
};
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    let { c, p } = await abre(b, w, 'dark');
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(600);
    await p.evaluate(espia);
    const antes = await p.evaluate(() => ({ hero: !!document.getElementById('today-hero').getClientRects().length, btn: !!document.getElementById('btn-ver-rotina').getClientRects().length }));
    t(L + 'o card da Hoje e o atalho "Ver rotina" estão na tela', antes.hero && antes.btn, JSON.stringify(antes));
    await p.click('#btn-ver-rotina'); await p.waitForFunction(() => window.__vt.length && window.__vt[0].terminou, null, { timeout: 5000 }).catch(() => {});
    let r = await p.evaluate(() => ({ vt: window.__vt[0] || null, treino: !document.getElementById('view-treino').hidden, vtnav: document.documentElement.classList.contains('vt-nav') }));
    t(L + '"Ver rotina": a transição roda e o nome fica só no card de origem antes da foto antiga', !!r.vt && r.vt.antes.hero === 'vt-treino' && !r.vt.antes.plano, JSON.stringify(r.vt));
    t(L + 'depois da tela nova montada o nome passa para o card de destino (nunca nos dois)', !!r.vt && r.vt.depois && r.vt.depois.plano === 'vt-treino' && !r.vt.depois.hero, JSON.stringify(r.vt && r.vt.depois));
    t(L + 'o navegador criou o grupo ::view-transition-group(vt-treino)', !!r.vt && r.vt.grupo === true, JSON.stringify(r.vt));
    await p.waitForTimeout(150);
    const fim = await p.evaluate(() => ({ hero: document.getElementById('today-hero').style.viewTransitionName, plano: document.getElementById('treino-hoje-card').style.viewTransitionName, treino: !document.getElementById('view-treino').hidden, vtnav: document.documentElement.classList.contains('vt-nav') }));
    t(L + 'no fim os nomes somem e a aba Treino está aberta', !!r.vt && r.vt.terminou && !fim.hero && !fim.plano && fim.treino && !fim.vtnav, JSON.stringify(fim));
    // tocar na aba Treino pela barra inferior NÃO usa o morph
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(700);
    await p.evaluate(() => { window.__vt.length = 0; });
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(900);
    r = await p.evaluate(() => window.__vt[0] || null);
    t(L + 'barra inferior: transição normal, sem nome compartilhado', !!r && r.antes.hero === '' && r.depois && !r.depois.plano, JSON.stringify(r));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
    // reduzir movimento: navega sem transição e sem nomes
    ({ c, p } = await abre(b, w, 'dark'));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(600);
    await p.evaluate(espia);
    await p.click('#btn-ver-rotina'); await p.waitForTimeout(500);
    r = await p.evaluate(() => ({ n: window.__vt.length, treino: !document.getElementById('view-treino').hidden, hero: document.getElementById('today-hero').style.viewTransitionName, plano: document.getElementById('treino-hoje-card').style.viewTransitionName }));
    t(L + 'reduzir movimento: vai ao Treino sem transição e sem nomes', r.n === 0 && r.treino && !r.hero && !r.plano, JSON.stringify(r));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
