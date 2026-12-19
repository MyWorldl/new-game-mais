// Seletores segmentados (.seg-slide): o destaque é um indicador único que ANDA até a opção escolhida; o botão ativo não pinta fundo próprio.
// Seletores que o app redesenha por inteiro ao clicar (Lista/Foco, abas de conquistas) trocam o nó e não têm como animar: só se confere a posição.
// Uso: node seletores-deslizam.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  const { c, p } = await abre(b, 360, 'dark');
  const medidos = []; let animados = 0;
  for (const tab of ['painel', 'treino', 'dieta', 'corpo', 'perfil']) {
    await p.evaluate(x => document.getElementById('tab-' + x).click(), tab); await p.waitForTimeout(800);
    const lista = await p.evaluate(async () => {
      const out = [];
      const todos = [...document.querySelectorAll('.seg.seg-slide')].filter(e => e.offsetParent && e.getBoundingClientRect().width > 100 && getComputedStyle(e, '::before').display !== 'none' && e.querySelectorAll(':scope > button').length >= 2);
      for (const s0 of todos) {
        const sel = s0.id ? '#' + s0.id : '[aria-label="' + s0.getAttribute('aria-label') + '"]';
        let s = s0; s.scrollIntoView({ block: 'center' });
        const bs = [...s.querySelectorAll(':scope > button')]; const on = () => bs.findIndex(x => x.classList.contains('active') || x.getAttribute('aria-pressed') === 'true');
        const a0 = on(); if (a0 < 0) continue;
        const alvo = bs[(a0 + 1) % bs.length]; const idx = (a0 + 1) % bs.length;
        const am = []; const t0 = performance.now(); alvo.click();
        await new Promise(res => { const f = () => { const cur = document.querySelector(sel) || s; am.push(Math.round(new DOMMatrix(getComputedStyle(cur, '::before').transform).m41)); if (performance.now() - t0 < 600) requestAnimationFrame(f); else res(); }; f(); });
        const cur = document.querySelector(sel); if (!cur) continue;
        const cs = getComputedStyle(cur, '::before'); const nb = [...cur.querySelectorAll(':scope > button')][idx];
        const sr = cur.getBoundingClientRect(), br = nb.getBoundingClientRect();
        const ini = sr.left + parseFloat(getComputedStyle(cur).borderLeftWidth) + parseFloat(cs.insetInlineStart);
        const x = new DOMMatrix(cs.transform).m41;
        const volta = [...cur.querySelectorAll(':scope > button')][a0]; const resultado = { sel, trocouNo: cur !== s0, passos: new Set(am).size, alinha: Math.abs(ini + x - br.left) < 2, fundoBotao: getComputedStyle(nb).backgroundColor, indicador: cs.backgroundColor, op: cs.opacity };
        volta.click(); await new Promise(r => setTimeout(r, 700)); out.push(resultado); continue;
        out.push({ sel, trocouNo: cur !== s0, passos: new Set(am).size, alinha: Math.abs(ini + x - br.left) < 2, fundoBotao: getComputedStyle(nb).backgroundColor, indicador: cs.backgroundColor, op: cs.opacity });
      }
      return out;
    });
    for (const r of lista) {
      medidos.push(r.sel); const L = '360 ' + tab + ' ' + r.sel + ': ';
      if (r.trocouNo) t(L + 'app redesenha o seletor ao clicar; indicador na posição certa', r.alinha && r.op === '1', JSON.stringify(r));
      else { animados++; t(L + 'o indicador anda em vários passos e para no botão escolhido', r.passos >= 4 && r.alinha, JSON.stringify(r)); }
      t(L + 'quem pinta o destaque é o indicador (botão ativo sem fundo próprio)', /rgba\(0, 0, 0, 0\)|transparent/.test(r.fundoBotao) && r.op === '1' && !/rgba\(0, 0, 0, 0\)/.test(r.indicador), JSON.stringify(r));
    }
  }
  t('pelo menos 5 seletores medidos nas telas visíveis (' + medidos.length + ')', medidos.length >= 5, medidos.join(','));
  t('pelo menos 5 deles animam o deslize (' + animados + ')', animados >= 5);
  t('sem erro de console', p.errs.length === 0, p.errs.join(' | '));
  await c.close(); await b.close();
  console.log(ok + ' passaram, ' + bad + ' falharam'); process.exit(bad ? 1 : 0);
})();
