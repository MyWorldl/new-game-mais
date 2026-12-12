// ng-modular-146: série em andamento do Treino no celular — alvos de toque e interruptor.
// Antes: botões − e + com 20–26 px de largura e 42 px de altura; "Escala 6–10 · trocar" com 32 px; interruptor "Descanso automático" virava um círculo de 24×24.
// Obs.: a série em andamento só aparece em dia com treino (seed: seg a sáb); fora disso o teste avisa e passa.
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 360, 390]) {
    const { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const med = s => [...document.querySelectorAll('#view-treino ' + s)].filter(x => x.getBoundingClientRect().width).map(x => { const q = x.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
      const sw = document.querySelector('#view-treino .rest-auto input'), lab = sw && sw.closest('label').getBoundingClientRect();
      const ths = [...document.querySelectorAll('#view-treino .tr-th')].filter(x => x.getBoundingClientRect().width).slice(0, 1).map(th => [...th.children].filter(k => k.textContent.trim()).map(k => { const g = document.createRange(); g.selectNodeContents(k); const q = g.getBoundingClientRect(); return { txt: k.textContent.trim(), fs: parseFloat(getComputedStyle(k).fontSize), l: q.left, r: q.right }; }));
      return { th: ths[0] || null, stp: med('.tr-stp button'), num: med('.tr-numin'), tb: med('.tr-tbtn'), esc: med('.tr-esc'), sw: sw ? [Math.round(sw.getBoundingClientRect().width), Math.round(sw.getBoundingClientRect().height)] : null, lab: lab ? Math.round(lab.height) : null };
    });
    if (!r.stp.length) { console.log('AVISO [' + w + ' px] sem série em andamento hoje; checagem de botões pulada'); }
    else {
      t('[' + w + ' px] botões − e + com ≥ 24 px de largura e 44 px de altura', r.stp.every(([a, h]) => a >= 24 && h >= 44), JSON.stringify(r.stp.slice(0, 4)));
      t('[' + w + ' px] campos numéricos com 44 px de altura', r.num.every(([a, h]) => h >= 44), JSON.stringify(r.num.slice(0, 3)));
      t('[' + w + ' px] botão do tipo da série com 44 px de altura', r.tb.every(([a, h]) => h >= 44), JSON.stringify(r.tb.slice(0, 3)));
    }
    if (r.th) {
      t('[' + w + ' px] cabeçalhos da tabela de séries com ≥ 12 px', r.th.every(k => k.fs >= 12), JSON.stringify(r.th.map(k => k.txt + ' ' + k.fs)));
      t('[' + w + ' px] cabeçalhos da tabela de séries sem texto sobreposto', r.th.every((k, i) => i === 0 || r.th[i - 1].r <= k.l + 0.5), JSON.stringify(r.th.map(k => [k.txt, Math.round(k.l), Math.round(k.r)])));
    }
    if (r.esc.length) t('[' + w + ' px] "Escala 6–10 · trocar" com 44 px de altura', r.esc.every(([a, h]) => h >= 44), JSON.stringify(r.esc));
    if (r.sw) {
      t('[' + w + ' px] interruptor "Descanso automático" tem forma de interruptor (48×28), não círculo', r.sw[0] === 48 && r.sw[1] === 28, JSON.stringify(r.sw));
      t('[' + w + ' px] o rótulo do interruptor tem ≥ 44 px de altura', r.lab >= 44, r.lab);
    }
    t('[' + w + ' px] sem erro de script', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
