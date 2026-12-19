// ng-modular-181 (DS etapa 4, 6/8): topo sem o chip "Comandos Ctrl K", com a linha de 2 px do progresso do dia; Ctrl K continua abrindo a paleta.
// Uso: node topo-dia-progresso.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: w < 600 });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); } catch (e) {} });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const r = await p.evaluate(() => {
      const chip = document.getElementById('cmdk-open'), l = document.getElementById('tb-dia'), s = document.getElementById('top-search');
      const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
      const o = { chip: vis(chip), linha: !!l, role: l && l.getAttribute('role'), h: l && Math.round(l.getBoundingClientRect().height), lb: l && Math.round(l.getBoundingClientRect().bottom), tb: Math.round(document.querySelector('.topbar').getBoundingClientRect().bottom), busca: vis(s) };
      window.ngTopoDia(1, 4, false); o.v25 = [l.getAttribute('aria-valuenow'), l.style.getPropertyValue('--p'), l.firstElementChild.getBoundingClientRect().width / l.getBoundingClientRect().width];
      window.ngTopoDia(4, 4, true); o.v100 = l.getAttribute('aria-valuenow'); window.ngTopoDia(0, 0, false); o.v0 = l.getAttribute('aria-valuenow');
      return o;
    });
    t('[' + w + '] chip "Comandos Ctrl K" não aparece e a busca fica disponível no ícone (telas largas)', r.chip === false && (w < 768 || r.busca), JSON.stringify(r));
    t('[' + w + '] a linha do dia existe (progressbar de 2 px) e fica colada na borda de baixo do topo', r.linha && r.role === 'progressbar' && r.h === 2 && Math.abs(r.lb - r.tb) <= 1, JSON.stringify(r));
    t('[' + w + '] 1 de 4 = 25 %, 4 de 4 = 100 %, sem treino = 0 %', r.v25[0] === '25' && r.v25[1] === '25%' && r.v100 === '100' && r.v0 === '0', JSON.stringify([r.v25, r.v100, r.v0]));
    await p.keyboard.press('Control+k'); await p.waitForTimeout(500);
    const aberta = await p.evaluate(() => { const l = document.getElementById('cmdk-list'); const d = l && l.closest('dialog, [role=dialog], .cmdk, .modal'); return !!d && (d.open === true || getComputedStyle(d).display !== 'none') && d.getBoundingClientRect().width > 0; });
    t('[' + w + '] Ctrl K continua abrindo a paleta de comandos', aberta);
    t('[' + w + '] sem erros de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
