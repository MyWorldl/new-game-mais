// ng-modular-186: "Registros de hoje" (opcional, sem XP) começa recolhido no celular, abre pelo botão e sozinho se já há registro; no computador fica aberto.
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sel);
const abre = async (b, w, hab) => {
  const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: w < 768, isMobile: w < 768 });
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) {} });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async hab => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
    if (hab) await db.doc('checkins/2026-12-09').set({ data: '2026-12-09', dia: 'qua', hab: { sono: 7 } }); }, hab);
  await p.reload(); await p.waitForTimeout(1800);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
};
(async () => {
  const b = await chromium.launch();
  { const { c, p } = await abre(b, 390, false);
    t('[390] começa recolhido: campos escondidos, botão "Registrar" com aria-expanded=false', !(await vis(p, '#rh-sono')) && await p.evaluate(() => { const x = document.querySelector('#hoje-registros .reg-toggle'); return x.textContent === 'Registrar' && x.getAttribute('aria-expanded') === 'false' && x.getAttribute('aria-controls') === 'reg-campos'; }));
    await p.evaluate(() => document.querySelector('#hoje-registros .reg-toggle').click()); await p.waitForTimeout(300);
    t('[390] o botão abre: campos visíveis e texto "Recolher"', await vis(p, '#rh-sono') && await p.evaluate(() => document.querySelector('#hoje-registros .reg-toggle').textContent === 'Recolher'));
    await p.evaluate(() => document.querySelector('#hoje-registros .reg-toggle').click()); await p.waitForTimeout(300);
    t('[390] toca de novo e recolhe', !(await vis(p, '#rh-sono')));
    t('[390] botão com pelo menos 44 px de altura e sem erros', await p.evaluate(() => document.querySelector('#hoje-registros .reg-toggle').getBoundingClientRect().height >= 44) && p.errs.length === 0, p.errs.join('|'));
    await c.close(); }
  { const { c, p } = await abre(b, 390, true);
    t('[390] com sono já registrado hoje, abre sozinho', await vis(p, '#rh-sono') && await p.evaluate(() => document.getElementById('rh-sono').value === '7'));
    await c.close(); }
  { const { c, p } = await abre(b, 1280, false);
    t('[1280] no computador fica aberto e sem botão', await vis(p, '#rh-sono') && !(await vis(p, '#hoje-registros .reg-toggle')));
    await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
