// Tabelas que rolam para o lado (Corpo: histórico de medições; a tabela de macros da Dieta agora cabe sem rolar): sombra nas bordas indica que há mais conteúdo.
// Uso: SP=... node tabelas-sombra-rolagem.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const iso = k => { const d = new Date(Date.now() - k * 6 * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
(async () => {
  const b = await chromium.launch();
  const abre = async (w, tema = 'dark') => {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: tema });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async (ds) => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'T', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: '2026-01-01' }); let k = 0; for (const i of ds) { await db.doc('medicoes/' + i).set({ pesoKg: 80 - k * .3, cinturaCm: 90 - k, quadrilCm: 99, pescocoCm: 38, bracoCm: 33, coxaCm: 56 }); k++; } }, [0, 1, 2, 3, 4, 5].map(iso));
    await p.reload(); await p.waitForTimeout(1500);
    return { c, p };
  };
  const info = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return { img: (cs.backgroundImage.match(/gradient\(/g) || []).length, att: cs.backgroundAttachment, sw: e.scrollWidth, cw: e.clientWidth, role: e.getAttribute('role'), lab: e.getAttribute('aria-label'), tab: e.tabIndex }; }, sel);

  // 1) celular: Corpo
  let { c, p } = await abre(360);
  await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500); await p.evaluate(() => { const d = document.getElementById('med-tabela-det'); if (d) d.open = true; }); await p.waitForTimeout(400);
  const m = await info(p, '#med-scroll');
  t('Corpo 360: a tabela de medições rola para o lado (mais larga que a tela)', m && m.sw > m.cw + 20, JSON.stringify(m));
  t('Corpo 360: sombras de rolagem nas bordas (4 gradientes, 2 locais e 2 fixos)', m && m.img === 4 && m.att === 'local, local, scroll, scroll', JSON.stringify(m));
  t('Corpo 360: região rolável continua rotulada e focável pelo teclado', m && m.role === 'region' && /role para o lado/.test(m.lab || '') && m.tab === 0, JSON.stringify(m));
  t('Corpo 360: a página não ganha rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  // rolar até o fim: a sombra da direita some (o cobre "local" assume) — o scrollLeft chega ao máximo
  const fim = await p.evaluate(() => { const e = document.getElementById('med-scroll'); e.scrollLeft = e.scrollWidth; return e.scrollLeft + e.clientWidth >= e.scrollWidth - 1; });
  t('Corpo 360: dá para rolar até o fim da tabela', fim);
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#med-scroll', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('Corpo: axe sem violações na tabela de medições', v.length === 0, v.join(',')); }
  t('Corpo: sem erros de JavaScript', p.errs.length === 0, p.errs.join(' | ')); await c.close();

  // 2) Dieta: depois do polimento a tabela de macros (4 colunas, layout fixo) cabe sem rolar, então não precisa de região rolável nem de sombras
  ({ c, p } = await abre(360));
  await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(2200);
  const d = await p.evaluate(() => { const tb = document.querySelector('#dieta-calc .mxt'); const w = tb.closest('.table-scroll'); return { cabe: tb.scrollWidth <= tb.parentElement.clientWidth + 1, scroll: !!w, esc: document.documentElement.scrollWidth <= innerWidth }; });
  t('Dieta 360: a tabela de macros cabe sem rolar para o lado e a página não estoura', d.cabe && !d.scroll && d.esc, JSON.stringify(d));
  t('Dieta: sem erros de JavaScript', p.errs.length === 0, p.errs.join(' | ')); await c.close();

  // 3) claro e tablet/desktop: nada quebra
  for (const [w, tema] of [[768, 'light'], [1280, 'dark']]) {
    ({ c, p } = await abre(w, tema));
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500); await p.evaluate(() => { const d = document.getElementById('med-tabela-det'); if (d) d.open = true; }); await p.waitForTimeout(400);
    const e = await info(p, '#med-scroll');
    t(w + ' ' + tema + ': tabela de medições renderiza com as sombras e sem rolagem horizontal da página', e && e.img === 4 && await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), JSON.stringify(e));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
