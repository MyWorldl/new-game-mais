// Ranking (ng-modular-77): rótulo "Nível N · X XP" e barra fixa "Sua posição" (posição, quanto falta para o lugar de cima, barra) que aparece ao rolar a lista.
// A nuvem é simulada (cliente falso). Uso: node ranking-posicao-fixa.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const agora = new Date().toISOString();
const linhas = (xpEu, seqEu) => [{ user_id: 'u-eu', apelido: 'teste.v4', xp: xpEu, nivel: 2, sequencia: seqEu, volume_kg: 0, atualizado_em: agora }].concat(
  Array.from({ length: 24 }, (_, i) => ({ user_id: 'u-' + i, apelido: 'Pessoa ' + (i + 1), xp: 3000 - i * 100, nivel: 4, sequencia: 20 - (i % 10), volume_kg: 0, atualizado_em: agora })));
async function instala(p, l) {
  await p.evaluate(([l]) => {
    window.__rk = { linhas: l };
    window.ngNuvem = { estado: () => ({ k: 'saved' }), client: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u-eu' } } } }) },
      rpc: async () => ({ data: 'ok', error: null }),
      from: () => ({ select: () => ({ limit: async () => ({ data: window.__rk.linhas, error: null }) }) })
    } };
  }, [l]);
}
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390, 1280]) {
    const L = '[' + w + '] ', mobile = w < 768;
    const { c, p } = await abre(b, w, 'dark', mobile);
    const go = async s => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(500); };
    await instala(p, linhas(1450, 3));
    await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(500);
    await go('#tab-treino'); await go('#subtab-treino-ranking'); await p.waitForTimeout(400);
    const topo = await p.evaluate(() => ({ val: document.querySelector('#rk-t-lista .rk-eu .rk-val').textContent, fixaHidden: document.getElementById('rk-fixa').hidden, sw: document.documentElement.scrollWidth - innerWidth }));
    t(L + 'rótulo "Nível N · X XP" (sem "Nv.")', /^Nível 2 · 1\.450 XP$/.test(topo.val), topo.val);
    t(L + 'no topo da tela a barra fixa fica escondida (o resumo já mostra)', topo.fixaHidden === true);
    t(L + 'sem rolagem lateral', topo.sw <= 0, topo.sw);
    await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(600);
    const f = await p.evaluate(() => { const e = document.getElementById('rk-fixa'), r = e.getBoundingClientRect(), tb = document.querySelector('.topbar').getBoundingClientRect(), bn = document.getElementById('bottomnav'); return { hidden: e.hidden, txt: e.textContent.replace(/\s+/g, ' ').trim(), top: Math.round(r.top), h: Math.round(r.height), tbBottom: Math.round(tb.bottom), bottom: Math.round(r.bottom), bnTop: bn && getComputedStyle(bn).position === 'fixed' ? Math.round(bn.getBoundingClientRect().top) : null, l: Math.round(r.left), r: Math.round(r.right), vw: innerWidth, role: e.getAttribute('role'), bar: e.querySelector('.rk-fixa-barra i').style.inlineSize }; });
    t(L + 'ao rolar a lista a barra "Sua posição" aparece', f.hidden === false, JSON.stringify(f));
    // 25 pessoas; eu tenho 1450 XP: acima de mim a pessoa com 1500 (i=15 → posição 16, eu fico em 17º)
    t(L + 'mostra posição e quanto falta para o lugar de cima', /^17º de 25 faltam 50 XP para o 16º lugar$/.test(f.txt), f.txt);
    t(L + 'a barra de progresso reflete o quanto já foi (1450 de 1500 = 97%)', f.bar === '97%', f.bar);
    t(L + 'fica abaixo do topo e dentro da tela', f.top >= f.tbBottom && f.l >= 0 && f.r <= f.vw, JSON.stringify([f.top, f.tbBottom, f.l, f.r, f.vw]));
    if (mobile && f.bnTop != null) t(L + 'não cobre a barra inferior', f.bottom <= f.bnTop, JSON.stringify([f.bottom, f.bnTop]));
    t(L + 'altura de pelo menos 44 px e anunciada como status', f.h >= 44 && f.role === 'status', f.h);
    // outra métrica: sequência
    await p.evaluate(() => document.querySelector('[data-rk="seq"]').click()); await p.waitForTimeout(400);
    await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(500);
    const f2 = await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return { hidden: e.hidden, txt: e.textContent.replace(/\s+/g, ' ').trim() }; });
    t(L + 'na métrica Sequência a unidade vira dias', !f2.hidden && /faltam \d+ dias? para o \d+º lugar/.test(f2.txt), f2.txt);
    // líder
    await p.evaluate(() => { window.__rk.linhas[0].xp = 9999; window.__rk.linhas[0].sequencia = 99; ngRanking.atualizar(true); }); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelector('[data-rk="xp"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(500);
    const f3 = await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return { hidden: e.hidden, txt: e.textContent.replace(/\s+/g, ' ').trim() }; });
    t(L + 'quem lidera vê "Você está na frente"', !f3.hidden && /^1º de 25 Você está na frente$/.test(f3.txt), f3.txt);
    // trocar de tela esconde
    await go('#tab-painel');
    t(L + 'em outra tela a barra não aparece', await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return !e || e.hidden || e.getBoundingClientRect().height === 0; }));   // (offsetParent é sempre null em elemento fixo: não prova nada)
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
