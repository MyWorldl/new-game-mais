// PR-20 (ng-modular-120): o Treino do app igual ao protÃ³tipo v40 (topo, sub-abas, ordem dos blocos do Plano, cartÃ£o do treino, Modo Foco, lista de exercÃ­cios).
// Uso: node treino-prototipo-pr20.js http://localhost:8791
const { chromium } = require('playwright');
const { abre, abreSanfona } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vai = async (p, id) => { await p.evaluate(i => document.getElementById(i) && document.getElementById(i).click(), id); await p.waitForTimeout(600); };

async function prepara(b, w, px) {
  const { c, p } = await abre(b, w, 'dark', true);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.evaluate(async () => {
    const db = await window.claude.use('db');
    const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][d.getDay()];
    const ex = n => ({ nome: n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] });
    await db.doc('rotina/' + k).set({ nome: 'Peito e ombros', ativo: true, exercicios: ['Supino reto', 'Remada curvada', 'ElevaÃ§Ã£o lateral'].map(ex) });
    await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
  });
  await p.reload(); await p.waitForTimeout(1500);
  if (px) await p.evaluate(v => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + v + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
  await vai(p, 'tab-treino'); await vai(p, 'subtab-treino-plano');
  return { c, p };
}
const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

(async () => {
  const b = await chromium.launch();
  for (const [esc, px] of [['100%', 16], ['130%', 20.8]]) {
    const L = esc + ': ';
    const { c, p } = await prepara(b, 360, px);

    // ---------- 1) topo ----------
    const topo = await p.evaluate(() => { const g = document.getElementById('top-greet'), s = document.querySelector('.top-search'); return { olho: g && g.textContent.trim(), busca: s ? getComputedStyle(s).display : 'ausente', titulo: (document.getElementById('top-sec') || {}).textContent }; });
    t(L + 'topo: "Sua rotina" + tÃ­tulo Treino, sem a lupa no celular', topo.olho === 'Sua rotina' && /Treino/.test(topo.titulo || '') && topo.busca === 'none', JSON.stringify(topo));
    await vai(p, 'nav-fab');
    t(L + 'busca foi para o menu "+" ("Buscar ou ir paraâ€¦")', (await p.locator('#nav-acoes .na-tx b', { hasText: 'Buscar ou ir paraâ€¦' }).count()) === 1);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);

    // ---------- 2) sub-abas: pÃ­lula cheia, todas na mesma linha ----------
    const sub = await p.evaluate(() => {
      const abas = [...document.querySelectorAll('.subnav-host .subtabs-wrap .tab-btn')].filter(e => e.getClientRects().length);
      const sel = abas.find(e => e.getAttribute('aria-selected') === 'true');
      const wrap = document.querySelector('.subnav-host .subtabs-wrap');
      return { n: abas.length, tops: [...new Set(abas.map(e => Math.round(e.getBoundingClientRect().top)))].length, corte: abas.some(e => e.scrollWidth > e.clientWidth + 1), bg: sel && getComputedStyle(sel).backgroundColor, tt: abas[0] && getComputedStyle(abas[0]).textTransform, rolagem: wrap.scrollWidth > wrap.clientWidth + 1 };
    });
    t(L + 'sub-abas: 4 na mesma linha, sem texto cortado nem rolagem', sub.n === 4 && sub.tops === 1 && !sub.corte && !sub.rolagem, JSON.stringify(sub));
    t(L + 'sub-abas: aba ativa Ã© pÃ­lula cheia e o texto nÃ£o Ã© maiÃºsculo', sub.bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(sub.bg) && sub.tt === 'none', JSON.stringify(sub));

    // ---------- 3) ordem dos blocos do Plano ----------
    const ordem = await p.evaluate(() => ['treino-hoje-card', 'trilha-card', 'formato-card'].map(id => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : -1; }));
    t(L + 'Plano: Treino de hoje â†’ Trilha da semana â†’ Formato da semana', ordem.every(v => v >= 0) && ordem[0] < ordem[1] && ordem[1] < ordem[2], JSON.stringify(ordem));
    t(L + 'Formato da semana: botÃµes 3Ã—4 / 4Ã—3 / 5Ã—2 / 6Ã—1 e linha "Editar rotina"', (await p.locator('#fmt-seg .fmt-b').count()) === 4 && (await p.locator('#fmt-seg .fmt-b[aria-pressed="true"]').count()) <= 1 && (await p.locator('#btn-edit-rotina .er-chev').count()) === 1);
    await p.evaluate(() => document.getElementById('fmt-seg').scrollIntoView({ block: 'center' }));
    await p.waitForFunction(() => [...document.querySelectorAll('#fmt-seg .fmt-b')].every(e => e.offsetHeight > 0), null, { timeout: 4000 }).catch(() => { });
    await p.waitForTimeout(400);
    const fb = await p.evaluate(() => [...document.querySelectorAll('#fmt-seg .fmt-b')].map(e => ({ h: e.offsetHeight, disp: getComputedStyle(e).display, corte: e.scrollWidth > e.clientWidth + 1, linhas: e.querySelector('small').getClientRects().length })));
    t(L + 'Formato: alvos â‰¥ 44 px e rÃ³tulos sem quebra', fb.every(x => x.h >= 44 && !x.corte && x.linhas === 1), JSON.stringify(fb));

    // ---------- 4) cartÃ£o do treino ----------
    const cartao = await p.evaluate(() => { const e = document.getElementById('treino-hoje-card'); return { olho: (e.querySelector('.th-eye') || {}).textContent, nome: (e.querySelector('.th-nome') || {}).textContent, cont: (e.querySelector('.th-cont') || {}).textContent, barra: !!e.querySelector('.th-bar [role], .th-bar[role="progressbar"]'), seg: !!e.querySelector('.fc-seg'), tela: !!e.querySelector('#th-tela') }; });
    t(L + 'cartÃ£o: "Treino de hoje Â· dia", nome, "N de M exercÃ­cios resolvidos", barra e Lista|Foco', /^Treino de hoje Â· /.test(cartao.olho || '') && /Peito e ombros/i.test(cartao.nome || '') && /0 de 3 exercÃ­cios resolvidos/.test(cartao.cont || '') && cartao.barra && cartao.seg, JSON.stringify(cartao));
    t(L + 'cartÃ£o: sÃ©rie "0 de 6/9 sÃ©ries" e linha de tela ligada (quando o aparelho suporta)', /0 de 9 sÃ©ries/.test(await p.locator('#ql-series').textContent()));
    t(L + 'cartÃ£o: sem cronÃ´metro antes da 1Âª sÃ©rie', (await p.locator('#ql-tempo').count()) === 0);

    // ---------- 6) lista em sanfona ----------
    const san = await p.evaluate(() => [...document.querySelectorAll('#week-trail-detail .qc')].map(q => ({ acc: q.classList.contains('acc'), log: !!q.querySelector('.sl'), exp: q.querySelector('[data-qacc]').getAttribute('aria-expanded') })));
    t(L + 'sanfona: sÃ³ o 1Âº exercÃ­cio pendente abre sozinho (os outros sÃ³ com o cabeÃ§alho)', san.length === 3 && san[0].acc && san[0].log && san[0].exp === 'true' && !san[1].acc && !san[1].log && san[1].exp === 'false' && !san[2].log, JSON.stringify(san));
    const tab = await p.evaluate(() => { const ul = document.querySelector('#week-trail-detail .qc.acc .sl-tab'); return ul && { cab: ul.querySelector('.sl-th').textContent.trim(), linhas: ul.querySelectorAll('li').length, agora: ul.querySelectorAll('.sl-pend.agora').length }; });
    t(L + 'tabela de sÃ©ries: cabeÃ§alho + 3 linhas previstas, a da vez em destaque', tab && /SÃ©rie/.test(tab.cab) && tab.linhas === 4 && tab.agora === 1, JSON.stringify(tab));
    await p.click('#week-trail-detail [data-qacc="1"]'); await p.waitForTimeout(300);
    t(L + 'tocar no 2Âº cabeÃ§alho abre o 2Âº exercÃ­cio e o 1Âº continua aberto', await p.evaluate(() => document.querySelectorAll('#week-trail-detail .qc.acc').length) === 2);
    await p.click('#week-trail-detail [data-qacc="1"]'); await p.waitForTimeout(300);
    t(L + 'tocar de novo fecha', await p.evaluate(() => document.querySelectorAll('#week-trail-detail .qc.acc').length) === 1);
    // registrar a 1Âª sÃ©rie: linha vira registrada, cronÃ´metro e progresso
    await p.locator('#week-trail-detail .sl[data-sl="0"] [data-slok]').click(); await p.waitForTimeout(500);
    const apos = await p.evaluate(() => ({ chips: document.querySelectorAll('#week-trail-detail .sl-tab .sl-chip').length, ser: document.getElementById('ql-series').textContent.trim(), tempo: (document.getElementById('ql-tempo') || {}).textContent, barra: document.getElementById('th-barra').style.inlineSize }));
    t(L + 'apÃ³s a 1Âª sÃ©rie: 1 linha registrada, "1 de 9 sÃ©ries", cronÃ´metro e barra andam', apos.chips === 1 && /^1 de 9/.test(apos.ser) && /^\d+:\d\d$/.test(apos.tempo || '') && parseInt(apos.barra) > 0, JSON.stringify(apos));

    // ---------- descanso: botÃµes e barra fixa ----------
    await abreSanfona(p);
    await p.evaluate(() => document.querySelector('#week-trail-detail [data-qtoggle="0"]').click()); await p.waitForTimeout(500);
    const pres = await p.evaluate(() => [...document.querySelectorAll('.qc-sheet .rest-pre, .qc-panel .rest-pre')].filter(e => e.getClientRects().length).map(e => ({ s: e.dataset.restpre, on: e.getAttribute('aria-pressed'), h: Math.round(e.getBoundingClientRect().height), corte: e.scrollWidth > e.clientWidth + 1 })));
    t(L + 'descanso: 4 botÃµes (60, 90, 120, 180 s), um marcado, â‰¥ 44 px, sem corte', pres.length === 4 && pres.filter(x => x.on === 'true').length === 1 && pres.every(x => x.h >= 44 && !x.corte), JSON.stringify(pres));
    await p.evaluate(() => [...document.querySelectorAll('.rest-pre')].find(e => e.dataset.restpre === '120' && e.getClientRects().length).click());
    await p.evaluate(() => [...document.querySelectorAll('[data-rest="0"]')].find(e => e.getClientRects().length).click()); await p.waitForTimeout(1300);
    await p.evaluate(() => { const f = document.querySelector('.qc-sheet [data-qtoggle]'); if (f) f.click(); }); await p.waitForTimeout(400);
    const barra = await p.evaluate(() => { const e = document.getElementById('descanso-barra'); if (!e) return null; const r = e.getBoundingClientRect(); return { txt: e.querySelector('.db-tx b').textContent, bt: [...e.querySelectorAll('button')].map(x => x.textContent.trim() + ':' + Math.round(x.getBoundingClientRect().height)), dentro: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight }; });
    t(L + 'barra de descanso fixa com âˆ’15, +15 e Pular (â‰¥ 44 px), dentro da tela', barra && /^0?1:5\d$|^02:00$/.test(barra.txt) && barra.bt.length === 3 && barra.bt.every(x => parseInt(x.split(':')[1]) >= 44) && barra.dentro, JSON.stringify(barra));
    await p.locator('#descanso-barra [data-descanso-ajuste="15"]').click(); await p.waitForTimeout(200);
    const mais = await p.evaluate(() => document.querySelector('#descanso-barra .db-tx b').textContent);
    t(L + '+15 s soma ao descanso', /^02:0\d$|^02:1\d$|^02:00$/.test(mais) && mais !== barra.txt, barra && barra.txt + ' â†’ ' + mais);
    await p.locator('#descanso-barra [data-descanso-pula]').click(); await p.waitForTimeout(300);
    t(L + 'Pular encerra o descanso e a barra some', (await p.locator('#descanso-barra').count()) === 0);

    // ---------- 5) Modo Foco ----------
    await p.click('.fc-seg [data-vista="foco"]'); await p.waitForTimeout(500);
    const foco = await p.evaluate(() => { const d = [...document.querySelectorAll('.fc-dot')]; const r = d[0].getBoundingClientRect(); const cs = getComputedStyle(d[0]); return { n: d.length, quad: parseFloat(cs.borderRadius) < r.width / 2 - 2, pager: [...document.querySelectorAll('.fc-pager .btn')].map(x => x.textContent.trim()), ok: (document.querySelector('.fc-card .sl-ok') || {}).textContent, okH: Math.round(document.querySelector('.fc-card .sl-ok').getBoundingClientRect().height), step: (() => { const w = document.querySelector('.fc-card .sl-inwrap'); const bs = [...w.children].map(x => x.getBoundingClientRect()); return bs.length === 3 && Math.abs(bs[0].top - bs[1].top) < 12 && Math.abs(bs[2].top - bs[1].top) < 12; })() }; });
    t(L + 'Foco: pÃ­lulas numeradas quadradas (uma por exercÃ­cio)', foco.n === 3 && foco.quad, JSON.stringify(foco));
    t(L + 'Foco: sem "Anterior/PrÃ³ximo â†’"; botÃ£o enorme "SÃ©rie feita" (â‰¥ 56 px)', !foco.pager.some(x => /Anterior|PrÃ³ximo â†’/.test(x)) && /SÃ©rie feita/.test(foco.ok) && foco.okH >= 56, JSON.stringify(foco));
    t(L + 'Foco: passo de repetiÃ§Ãµes em linha (âˆ’ valor +)', foco.step);
    t(L + 'sem rolagem lateral no Plano', !(await sobrou(p)));
    // fechar o exercÃ­cio 1 pelo Foco â†’ "PrÃ³ximo exercÃ­cio"
    for (let k = 0; k < 3; k++) { const ok2 = p.locator('.fc-card [data-slok]').first(); if (!(await ok2.count())) break; await ok2.click(); await p.waitForTimeout(400); }
    t(L + 'Foco: exercÃ­cio completo mostra "PrÃ³ximo exercÃ­cio Â· Remada curvada"', (await p.locator('.fc-card [data-fcgo].sl-prox').count()) === 1 && /Remada curvada/.test(await p.locator('.fc-card .sl-prox').innerText()));
    await p.locator('.fc-card .sl-prox').click(); await p.waitForTimeout(400);
    t(L + 'e leva ao exercÃ­cio 2', await p.evaluate(() => /Remada/.test(document.querySelector('.fc-card .qc-name').textContent)));

    // ---------- trilha ----------
    await p.click('.fc-seg [data-vista="lista"]'); await p.waitForTimeout(400);
    const trilha = await p.evaluate(() => ({ sum: (document.getElementById('wk-sum').textContent || '').trim(), seg: document.querySelectorAll('#wk-sum .wk-seg i').length, painel: (document.getElementById('week-trail-pane').textContent || '').trim() }));
    t(L + 'trilha: resumo n/N com barrinhas e painel do dia escolhido', /\d+\/\d+/.test(trilha.sum) && trilha.seg > 0 && trilha.painel.length > 10, JSON.stringify(trilha));
    t(L + 'sem erros de pÃ¡gina', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`);
  process.exit(bad ? 1 : 0);
})();
