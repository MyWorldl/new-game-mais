// Polimento das telas · Treino: seletores com indicador deslizante (períodos dos gráficos e ranking). Uso: node treino-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const tx = s => parseFloat((String(s).match(/matrix\(([^)]+)\)/) || [null, '0,0,0,0,0'])[1].split(',')[4]);
const info = sel => document.querySelector(sel) && (() => { const e = document.querySelector(sel); const cs = getComputedStyle(e, '::before'); return { slide: e.classList.contains('seg-slide'), op: cs.opacity, tr: cs.transform, n: e.querySelectorAll('button').length }; })();
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(1200);
    await p.evaluate(() => document.getElementById('subtab-treino-progresso').click()); await p.waitForTimeout(1500);
    for (const sel of ['#constancia-period', '#carga-period']) {
      if (sel === '#carga-period') { await p.evaluate(() => document.querySelector('[data-prog-b="cargas"]').click()); await p.waitForTimeout(800); }
      const a = await p.evaluate(info, sel);
      t(L + sel + ' tem indicador deslizante visível', a && a.slide && a.op === '1' && a.n >= 2, JSON.stringify(a));
      const alvo = await p.evaluate(sel => { const bs = [...document.querySelectorAll(sel + ' button')]; const i = bs.findIndex(x => !(x.classList.contains('active') || x.getAttribute('aria-pressed') === 'true')); return i + 1; }, sel);
      if (a && alvo > 0) {
        await p.click(sel + ' button:nth-of-type(' + alvo + ')'); await p.waitForTimeout(500);
        const a2 = await p.evaluate(info, sel);
        t(L + sel + ': clicar em outra opção move o indicador', Math.abs(tx(a2.tr) - tx(a.tr)) > 20, JSON.stringify([a.tr, a2.tr]));
      }
    }
    // nuvem simulada (como em ranking-amigos.js) para o quadro aparecer e o seletor de período existir
    await p.evaluate(() => {
      const agora = new Date().toISOString(); const base = { nivel: 2, sequencia: 3, treinos: 4, xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora };
      const linhas = [{ user_id: 'u-eu', apelido: 'teste.v4', xp: 500, ...base }, { user_id: 'u-a', apelido: 'Ana', xp: 900, ...base }, { user_id: 'u-b', apelido: 'Beto', xp: 300, ...base }];
      window.ngNuvem = { estado: () => ({ k: 'saved' }), client: { auth: { getSession: async () => ({ data: { session: { user: { id: 'u-eu' } } } }) }, rpc: async () => ({ data: 'ok', error: null }), from: () => ({ select: () => ({ limit: async () => ({ data: linhas, error: null }) }) }) } };
    });
    await p.evaluate(() => document.getElementById('subtab-treino-ranking').click()); await p.waitForTimeout(500);
    await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(1500);
    const r = await p.evaluate(info, '#rk-per');
    t(L + 'ranking: seletor de período com indicador deslizante', !!r && r.slide && r.op === '1', JSON.stringify(r));
    if (r) {
      const a0 = r; const alvoRk = await p.evaluate(() => [...document.querySelectorAll('#rk-per button')].findIndex(x => !x.classList.contains('active')) + 1);
      await p.click('#rk-per button:nth-of-type(' + alvoRk + ')'); await p.waitForTimeout(600);
      const a1 = await p.evaluate(info, '#rk-per');
      t(L + 'ranking: trocar o período move o indicador', !!a1 && Math.abs(tx(a1.tr) - tx(a0.tr)) > 20, JSON.stringify([a0.tr, a1 && a1.tr]));
    }
    const um = await p.evaluate(() => ({ cards: document.querySelectorAll('#view-treino [data-sub="ranking"]').length, sec: !!document.querySelector('#treino-ranking #treino-ranking-info'), priv: !!document.querySelector('#treino-ranking #rk-priv') }));
    t(L + 'ranking: um único cartão (com "O que aparece" dentro e atalho de privacidade)', um.cards === 1 && um.sec && um.priv, JSON.stringify(um));
    t(L + 'ranking: "O que aparece" começa recolhido', await p.evaluate(() => !document.getElementById('treino-ranking-info').open));
    await p.evaluate(() => document.getElementById('rk-priv').click()); await p.waitForTimeout(1200);
    const pv = await p.evaluate(() => { const e = document.getElementById('cfg-ranking-card'); const r = e && e.getBoundingClientRect(); return { vis: !!e && e.offsetParent !== null, dentro: !!r && r.top >= 0 && r.bottom <= innerHeight + 4, aba: document.getElementById('view-config') && !document.getElementById('view-config').hidden }; });
    t(L + 'ranking: o atalho leva à privacidade do ranking no Perfil (Configurações)', pv.vis && pv.dentro, JSON.stringify(pv));
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(500);
    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    await p.waitForTimeout(1500);   // espera as transições terminarem: o axe mede contraste e pega cores no meio da animação
    if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#view-treino', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t(L + 'axe sem violações no Treino', v.length === 0, v.join(',')); }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
