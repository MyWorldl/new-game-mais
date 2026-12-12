// PR-45 (ng-modular-145): no fim da rolagem, nenhuma tela do celular deixa texto por baixo do botão "+".
// A régua: borda inferior do CONTEÚDO da tela (fim da seção menos o padding-bottom) tem de ficar acima do topo do botão.
// Uso: node fab-folga-fim.js http://localhost:8798
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const ir = async (p, id) => { await p.evaluate(i => { const e = document.getElementById(i); if (e) e.click(); }, id); await p.waitForTimeout(700); };
(async () => {
  const b = await chromium.launch();
  for (const largura of [360, 412]) {
    const { c, p } = await abre(b, largura, 'dark', true);
    const casos = [['tab-treino', 'view-treino'], ['tab-corpo', 'view-corpo'], ['tab-perfil', 'view-perfil'], ['subtab-recomendacoes', 'view-recomendacoes'], ['subtab-config', 'view-config'], ['subtab-sobre', 'view-sobre']];
    for (const [aba, vista] of casos) {
      await ir(p, aba.startsWith('subtab') ? 'tab-perfil' : aba);
      if (aba.startsWith('subtab')) await ir(p, aba);
      for (let k = 0; k < 6; k++) { const h0 = await p.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); return document.documentElement.scrollHeight; }); await p.waitForTimeout(900); if (h0 === await p.evaluate(() => document.documentElement.scrollHeight)) break; }   // telas que crescem ao rolar (Corpo): rola até a altura parar
      const r = await p.evaluate(v => {
        const el = document.getElementById(v), cs = getComputedStyle(el), f = document.getElementById('nav-fab').getBoundingClientRect();
        return { vis: !el.hidden, fim: Math.round(el.getBoundingClientRect().bottom - parseFloat(cs.paddingBottom)), fabTopo: Math.round(f.top), pad: cs.paddingBottom, fim_pagina: Math.round(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2 };
      }, vista);
      const L = `[${largura}px ${vista}] `;
      t(L + 'tela visível e rolada até o fim', r.vis && r.fim_pagina, JSON.stringify(r));
      t(L + 'o conteúdo termina acima do botão + (sobra ≥ 4 px)', r.fim <= r.fabTopo - 4, JSON.stringify(r));
    }
    await c.close();
  }
  await b.close(); console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
