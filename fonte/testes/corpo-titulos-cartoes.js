// PR-31: os cartões da Corpo (Registrar, Composição corporal, Evolução, Histórico) têm o título do protótipo (Corpo.dc.html): Work Sans 16/600 com a barrinha verde de 3 × 16 (cantos 2, sem brilho);
// Composição e Histórico recolhíveis com cabeçalho de 52 px, sem linha embaixo do título, resumo 13/500 e seta de 18 px; os botões Medições/Fotos do Histórico e do Registrar têm ícones de 16 px.
// Uso: node corpo-titulos-cartoes.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500);
    const m = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps);
      const tit = ['registrar-card', 'comp-card', 'evolucao-card', 'historico-card'].map(id => { const h = document.getElementById(id).querySelector('h2'), s = cs(h), b4 = cs(h, '::before'); return [id, s.fontFamily.split(',')[0].replace(/"/g, ''), s.fontSize, s.fontWeight, s.letterSpacing, b4.width, b4.height, b4.borderRadius, b4.boxShadow, s.gap]; });
      const sums = ['comp-card', 'historico-card'].map(id => { const d = document.getElementById(id), sm = d.querySelector('summary'), s = cs(sm), r = sm.getBoundingClientRect(); const ch = sm.querySelector('.cc-chev').getBoundingClientRect(); return [id, Math.round(r.height), s.paddingLeft, s.paddingRight, s.borderBottomWidth, Math.round(ch.width), cs(sm.querySelector('.cc-chev')).transform !== 'none']; });
      const hs = [...document.querySelectorAll('#hist-seg > button')].map(x => { const i = x.querySelector('svg.ic'); const r = i && i.getBoundingClientRect(); return [x.textContent.trim(), !!i, r && Math.round(r.width), r && Math.round(r.height), i && i.querySelector('use').getAttribute('href'), i && !!document.querySelector(i.querySelector('use').getAttribute('href')) ]; });
      const rg = [...document.querySelectorAll('#registrar-card .reg-seg > button svg.ic')].map(i => Math.round(i.getBoundingClientRect().width));
      return { tit, sums, hs, rg, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'títulos dos 4 cartões: Work Sans 16/600, sem espaçamento extra, vão 10 até a barrinha', m.tit.every(x => x[1] === 'Work Sans' && x[2] === '16px' && x[3] === '600' && x[4] === 'normal' && x[9] === '10px'), JSON.stringify(m.tit));
    t(L + 'barrinha verde: 3 × 16, cantos 2, sem brilho', m.tit.every(x => x[5] === '3px' && x[6] === '16px' && x[7] === '2px' && x[8] === 'none'), JSON.stringify(m.tit.map(x => x.slice(5, 9))));
    t(L + 'cabeçalho de Composição e Histórico: 52 px, respiro 20, sem linha embaixo, seta de 18 px', m.sums.every(x => x[1] === 52 && x[2] === '20px' && x[3] === '20px' && x[4] === '0px' && x[5] === 18), JSON.stringify(m.sums));
    t(L + 'Medições/Fotos têm ícone de 16 px (balança e câmera) com o símbolo existente', m.hs.length === 2 && m.hs.every(x => x[1] && x[2] === 16 && x[3] === 16 && x[5]) && m.hs[0][4] === '#i-scale' && m.hs[1][4] === '#i-camera', JSON.stringify(m.hs));
    t(L + 'ícones do Registrar também de 16 px', m.rg.length === 2 && m.rg.every(x => x === 16), JSON.stringify(m.rg));
    t(L + 'sem rolagem horizontal', m.over <= 0, m.over);
    await p.evaluate(() => document.querySelector('#historico-card > summary').click()); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const d = document.getElementById('historico-card'), sm = d.querySelector('summary'); return { open: d.open, h: Math.round(sm.getBoundingClientRect().height), res: getComputedStyle(sm.querySelector('.sec-sum')).fontSize + '/' + getComputedStyle(sm.querySelector('.sec-sum')).fontWeight, txt: sm.querySelector('.sec-sum').textContent }; });
    t(L + 'Histórico fechado: cabeçalho de 52 px e resumo 13/500', !f.open && f.h === 52 && f.res === '13px/500' && /medições/.test(f.txt), JSON.stringify(f));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
