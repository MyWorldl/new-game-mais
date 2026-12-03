// ng-97: controles compactos e cartões a 100 %, 130 % e 200 % de fonte do sistema (360 px de largura).
// Uso: node escala-controles.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vai = async (p, [tab, sub]) => { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), tab); await p.waitForTimeout(450); if (sub) { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), sub); await p.waitForTimeout(450); } };
const rolaTudo = async p => { const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 500) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(50); } await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); };
const caixas = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length && !e.closest('[hidden]')).map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height, sw: e.scrollWidth, cw: e.clientWidth, fs: parseFloat(getComputedStyle(e).fontSize), tx: e.textContent.trim().slice(0, 16) }; }), sel);
(async () => {
  const b = await chromium.launch();
  for (const [esc, px] of [['100%', 16], ['130%', 20.8], ['200%', 32]]) {
    const { c, p } = await abre(b, 360, 'dark', true); const L = esc + ': ';
    await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    // 1. barra inferior: o rótulo cabe dentro do botão com folga e não passa de ~13 px
    await vai(p, ['tab-painel']);
    const nav = await caixas(p, '#bottomnav .tab-btn');
    t(L + 'barra inferior: rótulos com 12–13,5 px', nav.length >= 4 && nav.every(x => x.fs >= 11.99 && x.fs <= 13.5), JSON.stringify(nav.map(x => x.fs)));
    t(L + 'barra inferior: rótulo não corta nem encosta nas bordas do botão', nav.every(x => x.sw <= x.cw), JSON.stringify(nav.map(x => [x.sw, x.cw])));
    // 2. trilha da semana: rótulos dos dias não se sobrepõem
    let achou = false;
    for (const tela of [['tab-painel'], ['tab-treino', 'subtab-treino-plano']]) {
      await vai(p, tela); const lb = (await caixas(p, '.week-trail-lbl')).sort((a, b) => a.l - b.l);
      if (lb.length < 5) continue; achou = true;
      t(L + 'trilha da semana: rótulos com 12–13,5 px', lb.every(x => x.fs >= 11.99 && x.fs <= 13.5), JSON.stringify(lb.map(x => x.fs)));
      const sob = lb.some((x, i) => i && Math.abs(x.t - lb[i - 1].t) < 6 && x.l < lb[i - 1].r - 0.5);
      t(L + 'trilha da semana: rótulos vizinhos não se tocam', !sob);
      break;
    }
    t(L + 'trilha da semana encontrada em alguma tela', achou);
    // 3. Dieta: abas de objetivo numa linha só e número do anel proporcional
    await vai(p, ['tab-dieta', 'subtab-dieta-metas']); await rolaTudo(p);
    const seg = await caixas(p, '#seg-objetivo button');
    if (px <= 20.8) t(L + 'Dieta: Emagrecimento · Manutenção · Hipertrofia na mesma linha', seg.length === 3 && seg.every(x => Math.abs(x.t - seg[0].t) < 3), JSON.stringify(seg.map(x => Math.round(x.t))));
    t(L + 'Dieta: nenhuma aba de objetivo cortada', seg.every(x => x.sw <= x.cw + 1));
    const anel = await p.evaluate(() => { const a = document.querySelector('.da-anel'), n = document.querySelector('.da-centro b'); if (!a || !n || !a.getClientRects().length) return null; return { a: a.getBoundingClientRect().width, n: n.getBoundingClientRect().width, fs: parseFloat(getComputedStyle(n).fontSize) }; });
    t(L + 'Dieta: número de calorias cabe no anel (≤ 70 % da largura)', !!anel && anel.n <= anel.a * 0.7, JSON.stringify(anel));
    // 4. Corpo: campos lado a lado só quando cabem (rótulo em no máximo 2 linhas)
    await vai(p, ['tab-corpo']); await rolaTudo(p);
    const rot = await p.evaluate(() => [...document.querySelectorAll('.field-row label')].filter(e => e.getClientRects().length && !e.closest('[hidden]')).map(e => { const r = e.getBoundingClientRect(), lh = parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.3; return { w: r.width, linhas: Math.round(r.height / lh), tx: e.textContent.trim().slice(0, 14) }; }));
    t(L + 'Corpo: rótulos dos campos em no máximo 2 linhas', rot.length > 0 && rot.every(x => x.linhas <= 2), JSON.stringify(rot.filter(x => x.linhas > 2)));
    t(L + 'Corpo: campos com pelo menos 120 px de largura', rot.every(x => x.w >= 120 || x.w === 0), JSON.stringify(rot.map(x => Math.round(x.w))));
    // 5. sub-abas rolam: quando há conteúdo escondido, a borda fica esmaecida (máscara)
    await vai(p, ['tab-treino', 'subtab-treino-plano']);
    const sub = await p.evaluate(() => { const n = document.getElementById('treino-subnav'); if (!n) return null; const cs = getComputedStyle(n); return { rola: n.scrollWidth > n.clientWidth + 2, mask: cs.maskImage || cs.webkitMaskImage || 'none' }; });
    if (sub && sub.rola) t(L + 'sub-abas do Treino: borda esmaecida quando a lista rola', /gradient/.test(sub.mask), JSON.stringify(sub));
    else t(L + 'sub-abas do Treino cabem sem rolar (nada a esmaecer)', !!sub, JSON.stringify(sub));
    t(L + 'sem erros de console', !(p.errs && p.errs.length), JSON.stringify(p.errs));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
