// ng-modular-180 (DS etapa 4, 5/8): medalhas da Lista vêm dos tokens do sistema; "?" do RPE com alvo de 44 px; campo de carga maior.
// Uso: node lista-medalhas-sistema.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const tema of ['escuro', 'claro']) {
    const c = await b.newContext({ viewport: { width: 390, height: 800 } });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); } catch (e) {} });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    const r = await p.evaluate((tema) => {
      if (tema === 'claro') document.documentElement.dataset.modo = 'claro';
      const root = document.documentElement, rs = getComputedStyle(root);
      const mk = (cls, tag = 'i') => { const e = document.createElement(tag); e.className = cls; document.body.appendChild(e); return e; };
      const out = {};
      for (const [k, tok] of [['sl-ouro', '--medal-1'], ['sl-prata', '--medal-2'], ['sl-bronze', '--medal-3']]) {
        const e = mk('sl-dot ' + k); const tmp = document.createElement('i'); tmp.style.color = 'var(' + tok + ')'; document.body.appendChild(tmp);
        out[k] = { dot: getComputedStyle(e).backgroundColor, tok: getComputedStyle(tmp).color, def: !!rs.getPropertyValue(tok).trim() };
        e.remove(); tmp.remove();
      }
      const q = mk('sl-rpe-q', 'div'); const tip = document.createElement('button'); tip.className = 'info-tip'; tip.textContent = '?'; q.appendChild(tip);
      const tr = tip.getBoundingClientRect(); out.tip = [Math.round(tr.width), Math.round(tr.height)]; q.remove();
      return out;
    }, tema);
    for (const k of ['sl-ouro', 'sl-prata', 'sl-bronze']) t('[' + tema + '] ' + k + ' usa o token de medalha do sistema', r[k].def && r[k].dot === r[k].tok, JSON.stringify(r[k]));
    t('[' + tema + '] "?" do RPE com alvo ≥ 44 px', r.tip[0] >= 44 && r.tip[1] >= 44, JSON.stringify(r.tip));
    t('[' + tema + '] sem erros de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
