// ng-94: Voltar do Android fora da Hoje leva à Hoje (em vez de fechar o app); entradas de histórico em fila sem corrida.
// Uso: node voltar-aba.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const BASE = process.argv[2] || 'http://localhost:8791';
const voltar = async p => { await p.goBack().catch(() => null); await p.waitForTimeout(600); };
const est = p => p.evaluate(() => ({ c: window.ngVoltar.camadas(), hoje: !document.getElementById('view-painel').hidden, tab: (document.querySelector('.view:not([hidden])') || {}).id, s: history.state }));
const aberto = p => p.evaluate(() => !!document.querySelector('#modal-root .modal'));
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.goto(BASE + '/index.html'); await p.waitForTimeout(1500);
    const url0 = p.url();
    const toca = id => p.click('#' + id);
    // 1) várias trocas de aba = uma só entrada; Voltar leva à Hoje
    await toca('tab-treino'); await p.waitForTimeout(500); await toca('tab-dieta'); await p.waitForTimeout(500); await toca('tab-corpo'); await p.waitForTimeout(500);
    let e = await est(p);
    t(L + 'trocar de aba com toque real cria uma única entrada de histórico', e.c === 1 && !e.hoje, JSON.stringify(e));
    await voltar(p); e = await est(p);
    t(L + 'Voltar em Corpo leva à Hoje e fica no app', e.hoje && e.c === 0 && p.url() === url0, JSON.stringify(e));
    // 2) tocar na Hoje devolve a entrada
    await toca('tab-treino'); await p.waitForTimeout(500); await toca('tab-painel'); await p.waitForTimeout(700); e = await est(p);
    t(L + 'tocar em Hoje devolve a entrada (sem camada sobrando)', e.hoje && e.c === 0 && e.s === null, JSON.stringify(e));
    // 3) pop-up sobre uma aba: 1º Voltar fecha o pop-up, 2º leva à Hoje
    await toca('tab-treino'); await p.waitForTimeout(600);
    const tem = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /editar rotina/i.test(y.textContent) && y.getClientRects().length); if (x) x.click(); return !!x; }); await p.waitForTimeout(700);
    t(L + 'pop-up abre sobre a aba (2 camadas)', tem && (await aberto(p)) && (await est(p)).c === 2);
    await voltar(p); e = await est(p);
    t(L + '1º Voltar fecha só o pop-up e continua no Treino', !(await aberto(p)) && !e.hoje && e.c === 1, JSON.stringify(e));
    await voltar(p); e = await est(p);
    t(L + '2º Voltar leva à Hoje', e.hoje && e.c === 0 && p.url() === url0, JSON.stringify(e));
    // 4) menu "+" (celular): ação fecha o menu e troca de aba ao mesmo tempo, sem corrida
    if (w < 480) {
      await toca('nav-fab'); await p.waitForTimeout(500);
      await p.locator('#nav-acoes .na-item').nth(1).click(); await p.waitForTimeout(1500); e = await est(p);
      t(L + 'ação do menu "+" abre Corpo com uma só camada (a do menu foi devolvida)', e.tab === 'view-corpo' && e.c === 1, JSON.stringify(e));
      await voltar(p); e = await est(p);
      t(L + 'Voltar depois da ação leva à Hoje (não sai do app)', e.hoje && e.c === 0 && p.url() === url0, JSON.stringify(e));
    }
    t(L + 'sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
