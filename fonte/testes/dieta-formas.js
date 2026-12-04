// PR-6a (DMT-03): macros com forma própria além da cor (proteína = círculo, carboidrato = quadrado, gordura = triângulo) no anel, na lista e na tabela.
// Uso: node dieta-formas.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const [w, modo] of [[320, 'dark'], [390, 'light'], [1280, 'dark']]) {
    const { c, p } = await abre(b, w, modo);
    await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(2200);
    const r = await p.evaluate(() => {
      const card = document.getElementById('dieta-calc');
      const forma = e => { const s = getComputedStyle(e); return { rad: s.borderTopLeftRadius, clip: s.clipPath, cor: s.backgroundColor, w: e.getBoundingClientRect().width }; };
      const lista = [...card.querySelectorAll('.da-lista .da-sw')].map(forma);
      const tabela = [...card.querySelectorAll('#macro-table .da-sw')].map(forma);
      const marcas = [...card.querySelectorAll('.da-anel svg .da-marca')].map(g => ({ cls: g.getAttribute('class'), tag: g.firstElementChild && g.firstElementChild.tagName.toLowerCase() }));
      const arcos = card.querySelectorAll('.da-anel svg .da-arco').length;
      return { lista, tabela, marcas, arcos, esc: document.documentElement.scrollWidth <= innerWidth };
    });
    const ehCirculo = f => f.rad.startsWith('7px') || f.rad.includes('50%'), ehTri = f => /polygon/.test(f.clip), ehQuad = f => !ehTri(f) && !ehCirculo(f);
    for (const [nome, l] of [['lista', r.lista], ['tabela', r.tabela]]) {
      t(w + ' ' + modo + ': ' + nome + ' tem 3 marcadores', l.length === 3, l.length);
      t(w + ' ' + modo + ': ' + nome + ': proteína é círculo, carboidrato quadrado, gordura triângulo', l.length === 3 && ehCirculo(l[0]) && ehQuad(l[1]) && ehTri(l[2]), JSON.stringify(l.map(f => [f.rad, f.clip])));
      t(w + ' ' + modo + ': ' + nome + ': marcadores de 14 px com 3 cores distintas', l.length === 3 && l.every(f => Math.round(f.w) === 14) && new Set(l.map(f => f.cor)).size === 3, JSON.stringify(l.map(f => f.cor)));
    }
    t(w + ' ' + modo + ': o anel tem as 3 formas (círculo, quadrado, triângulo) sobre os arcos', r.arcos === 3 && r.marcas.map(m => m.tag).join() === 'circle,rect,polygon', JSON.stringify(r.marcas));
    t(w + ' ' + modo + ': sem rolagem horizontal e sem erro de página', r.esc && p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
