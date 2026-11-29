// Polimento das telas · Corpo: "Registrar" (Medição | Hábitos), "Histórico" (Medições | Fotos) com 5 linhas por vez e indicador que desliza. Uso: node corpo-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; }, sel);
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark');
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500);
    const L = w + ': ';
    // Registrar
    const h = await p.evaluate(() => document.querySelector('#registrar-card h2').textContent.trim());
    t(L + 'cartão "Registrar" no lugar de "Nova medição"', h === 'Registrar' && !(await p.evaluate(() => /Nova medição/.test(document.getElementById('view-corpo').innerText))), h);
    t(L + 'abre em Medição: peso visível, hábitos escondidos', await vis(p, '#m-peso') && !(await vis(p, '#h-sono')));
    const pos0 = await p.evaluate(() => { const s = document.getElementById('reg-seg'); const cs = getComputedStyle(s, '::before'); return { op: cs.opacity, tr: cs.transform }; });
    await p.click('[data-reg=habitos]'); await p.waitForTimeout(500);
    const pos1 = await p.evaluate(() => { const s = document.getElementById('reg-seg'); const cs = getComputedStyle(s, '::before'); return { op: cs.opacity, tr: cs.transform, pr: [...s.querySelectorAll('button')].map(x => x.getAttribute('aria-pressed')).join() }; });
    t(L + 'Hábitos: campos de sono/passos visíveis e peso escondido', await vis(p, '#h-sono') && !(await vis(p, '#m-peso')), JSON.stringify(pos1));
    t(L + 'aria-pressed acompanha a escolha', pos1.pr === 'false,true', pos1.pr);
    const tx = s => parseFloat((String(s).match(/matrix\(([^)]+)\)/) || [])[1] ? String(s).match(/matrix\(([^)]+)\)/)[1].split(',')[4] : 0);
    t(L + 'o indicador deslizante está visível e andou para o 2º botão', pos0.op === '1' && pos1.op === '1' && tx(pos1.tr) > tx(pos0.tr) + 20, JSON.stringify([pos0, pos1]));
    // atalhos: o cartão de hábitos em "Hoje" abre o painel Hábitos; "Preencher medidas" volta ao painel Medição
    await p.click('[data-reg=medicao]'); await p.waitForTimeout(200);
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(900);
    const temCard = await p.evaluate(() => !!document.querySelector('.hm-card[data-hm="hab"], [data-hmi-go="hab"]'));
    if (temCard) { await p.evaluate(() => (document.querySelector('.hm-card[data-hm="hab"]') || document.querySelector('[data-hmi-go="hab"]')).click()); await p.waitForTimeout(1200); t(L + 'atalho de hábitos em Hoje abre o painel Hábitos', await vis(p, '#h-sono')); }
    else t(L + '(sem card de hábitos em Hoje neste seed: atalho não exercitado)', true);
    await p.evaluate(() => { const x = document.createElement('button'); x.setAttribute('data-goto-medidas', ''); document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(900);
    t(L + '"Preencher medidas" abre o painel Medição', await vis(p, '#m-cintura') && !(await vis(p, '#h-sono')));
    // Histórico
    const hh = await p.evaluate(() => ({ h2: document.querySelector('#historico-card h2').textContent.trim(), fotosEsc: !!document.querySelector('#hist-fotos[hidden]'), linhas: document.querySelectorAll('#tabela-medicoes tbody tr').length, total: parseInt(document.getElementById('med-count').textContent, 10), btn: document.getElementById('med-mais').textContent.trim(), hid: document.getElementById('med-mais').hidden }));
    t(L + 'Histórico mostra 5 medições e "Mostrar mais (n)"', hh.h2 === 'Histórico' && hh.linhas === 5 && hh.total > 5 && !hh.hid && hh.btn === 'Mostrar mais (' + (hh.total - 5) + ')' && hh.fotosEsc, JSON.stringify(hh));
    await p.click('#med-mais'); await p.waitForTimeout(300);
    const hm = await p.evaluate(() => ({ linhas: document.querySelectorAll('#tabela-medicoes tbody tr').length, btn: document.getElementById('med-mais').textContent.trim(), ex: document.getElementById('med-mais').getAttribute('aria-expanded'), total: parseInt(document.getElementById('med-count').textContent, 10) }));
    t(L + '"Mostrar mais" abre todas as medições e vira "Mostrar menos"', hm.linhas === hm.total && hm.btn === 'Mostrar menos' && hm.ex === 'true', JSON.stringify(hm));
    await p.click('#med-mais'); await p.waitForTimeout(300);
    t(L + '"Mostrar menos" volta para 5', await p.evaluate(() => document.querySelectorAll('#tabela-medicoes tbody tr').length) === 5);
    await p.click('[data-hist=fotos]'); await p.waitForTimeout(300);
    t(L + 'aba Fotos mostra as fotos e esconde a tabela', await vis(p, '#fotos-grid, #btn-add-foto') && !(await vis(p, '#med-scroll')));
    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    if (axeSrc) {
      await p.click('[data-hist=medicoes]'); await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => (await axe.run(['#registrar-card', '#historico-card'], { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length));
      t(L + 'axe sem violações em Registrar e Histórico', v.length === 0, v.join(','));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
