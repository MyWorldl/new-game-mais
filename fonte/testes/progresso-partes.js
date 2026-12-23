// ng-modular-192: Treino › Progresso em três partes, volume num bloco só, conta nova com um cartão, "progredindo" pela tendência. Uso: node progresso-partes.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vis = p => p.evaluate(() => ({ h: [...document.querySelectorAll('#view-treino > *')].filter(e => e.checkVisibility()).map(e => e.id || (e.querySelector('h2') || {}).textContent || e.className), alt: Math.round(document.getElementById('view-treino').getBoundingClientRect().height), on: [...document.querySelectorAll('[data-prog-b]')].map(b => b.getAttribute('aria-pressed')).join() }));
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 1280]) { const L = '[' + w + '] '; const { c, p } = await abre(b, w, 'dark', w < 768);
    const parte = async k => { await p.evaluate(k => document.querySelector('[data-prog-b="' + k + '"]').click(), k); await p.waitForTimeout(900); return vis(p); };
    await p.evaluate(() => { document.getElementById('tab-treino').click(); document.getElementById('subtab-treino-progresso').click(); }); await p.waitForTimeout(800);
    const a = await vis(p); t(L + 'abre em Constância: só constância e resumo', a.on === 'true,false,false' && a.h.includes('cc-peso') && !a.h.includes('analise-treino-card') && !a.h.includes('volume-card') && a.alt < 2200, JSON.stringify(a));
    const g = await parte('cargas'); t(L + 'Cargas: progressão, análise e recordes', g.on === 'false,true,false' && g.h.includes('analise-treino-card') && g.h.includes('cc-recordes') && !g.h.includes('cc-peso') && g.alt < 3000, JSON.stringify(g));
    t(L + 'o gráfico de cargas desenha ao abrir a parte', await p.evaluate(() => { const l = document.querySelector('#carga-chart-svg path'); return !!l && l.getAttribute('d').length > 20; }));
    t(L + 'a Análise não repete mais o volume por músculo', await p.evaluate(() => !document.querySelector('#analise-treino-card .an-vol')));
    const m = await parte('musculos'); t(L + 'Músculos: só o volume', m.on === 'false,false,true' && m.h.includes('volume-card') && m.h.length <= 3 && m.alt < 3000, JSON.stringify(m));
    await p.waitForTimeout(800);
    const v = await p.evaluate(() => ({ mapa: document.querySelectorAll('.vmap-item').length, nums: document.querySelectorAll('.vmap-num').length, refs: [...document.querySelectorAll('.volA-ref')].map(e => e.textContent), rows: document.querySelectorAll('.volA-row').length, vazios: document.querySelectorAll('.vmap-item.nada').length }));
    t(L + 'o mapa virou índice (sem números) e cada barra traz mínimo, ideal e teto', v.mapa === 10 && v.nums === 0 && v.rows === 10 && v.refs.length === 10 && v.refs.every(x => /mínimo \d+ · ideal \d+ · teto \d+/.test(x)) && v.vazios === 9, JSON.stringify(v));
    await p.evaluate(() => { document.getElementById('subtab-treino-plano').click(); document.getElementById('subtab-treino-progresso').click(); }); await p.waitForTimeout(600);
    t(L + 'ao voltar, lembra a parte aberta', (await vis(p)).on === 'false,false,true');
    t(L + 'sem erros e sem rolagem lateral', p.errs.length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.errs.join('|')); await c.close(); }
  // conta nova
  { const c = await b.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });
    await c.addInitScript(() => { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); });
    const p = await c.newPage(); await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'Novo', nomeUsuario: 'novo', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'hipertrofia', experiencia: 'iniciante', criadoEm: '2026-12-08' }); });
    await p.reload(); await p.waitForTimeout(1600); await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-treino').click(); document.getElementById('subtab-treino-progresso').click(); }); await p.waitForTimeout(800);
    const n = await vis(p); t('conta nova: um cartão só, tela curta (era ~7.100 px)', n.h.includes('prog-vazio') && !n.h.includes('cc-peso') && n.alt < 700, JSON.stringify(n));
    await p.evaluate(() => document.querySelector('[data-prog-b="musculos"]').click()); await p.waitForTimeout(700); const q = await vis(p); t('conta nova: Músculos mostra o plano', q.h.includes('volume-card') && !q.h.includes('prog-vazio'), JSON.stringify(q.h));
    await p.evaluate(() => { document.querySelector('[data-prog-b="cargas"]').click(); }); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('prog-vazio-ir').click()); await p.waitForTimeout(600);
    t('o botão do cartão leva ao Plano', await p.evaluate(() => document.getElementById('subtab-treino-plano').getAttribute('aria-selected') === 'true')); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
