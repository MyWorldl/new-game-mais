// PR-18 (ng-modular-118): achados da revisão no celular real (S21 FE, fonte 1,3, 360 px).
// 1) teclado numérico: o campo vira type="text" enquanto o teclado do app está ligado (o do Samsung ignora inputmode="none" em type="number")
// 2) barra fixa "Sua posição" do Ranking não vaza para outras telas  3) Ranking: nome e cartões a 130 %  4) "Refazer formulário"
// 5) Treino › Foco: nome inteiro, placeholder da carga cabe, descanso legível  6) topo com o cartão completo "NG+ · XP" a 130 %
// Uso: node revisao-celular-pr18.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const { abreCardapio } = require('./cardapio-ajuda.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const agora = new Date().toISOString();
const linhas = () => [{ user_id: 'u-eu', apelido: 'Ryujin', xp: 1450, nivel: 2, sequencia: 3, volume_kg: 0, atualizado_em: agora }].concat(
  Array.from({ length: 24 }, (_, i) => ({ user_id: 'u-' + i, apelido: 'Pessoa ' + (i + 1), xp: 3000 - i * 100, nivel: 4, sequencia: 20 - (i % 10), volume_kg: 0, atualizado_em: agora })));
const escala = (p, px) => p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
const go = async (p, s) => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(500); };
async function instala(p) {
  await p.evaluate(l => {
    window.__rk = { linhas: l };
    window.ngNuvem = { estado: () => ({ k: 'saved' }), client: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u-eu' } } } }) },
      rpc: async () => ({ data: 'ok', error: null }),
      from: () => ({ select: () => ({ limit: async () => ({ data: window.__rk.linhas, error: null }) }) })
    } };
  }, linhas());
  await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(500);
}
(async () => {
  const b = await chromium.launch();

  // ---------- 1. teclado numérico ----------
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[teclado] ';
    const r = await p.evaluate(() => { const e = document.getElementById('m-peso'); return { tipo: e.type, orig: e.dataset.ngkbType, im: e.getAttribute('inputmode') }; });
    t(L + 'campo de peso já nasce type="text" + inputmode="none" (guarda o tipo original)', r.tipo === 'text' && r.orig === 'number' && r.im === 'none', JSON.stringify(r));
    // campo que o app desenha depois também é preparado antes do primeiro toque
    await p.evaluate(() => { const i = document.createElement('input'); i.id = 'pr18-n'; i.type = 'number'; i.step = '0.1'; i.max = '300'; i.setAttribute('data-ngkb', ''); i.style.cssText = 'position:fixed;top:110px;left:20px;width:140px;z-index:5'; document.body.appendChild(i); });
    await p.waitForTimeout(200);
    const r2 = await p.evaluate(() => { const e = document.getElementById('pr18-n'); return { tipo: e.type, orig: e.dataset.ngkbType, im: e.getAttribute('inputmode') }; });
    t(L + 'campo criado depois também troca para text antes do toque', r2.tipo === 'text' && r2.orig === 'number' && r2.im === 'none', JSON.stringify(r2));
    await p.tap('#pr18-n'); await p.waitForTimeout(500);
    t(L + 'ao tocar, a folha do app abre', await p.locator('.ngkb').count() === 1);
    for (const k of ['7', '2', 'virg', '5']) await p.click('.ngkb [data-k="' + k + '"]');
    const v = await p.evaluate(() => document.getElementById('pr18-n').value);
    t(L + 'teclas gravam "72.5" (ponto) como se o campo ainda fosse number', v === '72.5', v);
    await p.click('.ngkb [data-k="ok"]'); await p.waitForTimeout(300);
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    // desligado: nada muda
    await p.evaluate(() => localStorage.setItem('ng_teclado', 'off')); await p.reload(); await p.waitForTimeout(1500);
    const off = await p.evaluate(() => { const e = document.getElementById('m-peso'); return { tipo: e.type, orig: e.dataset.ngkbType || null, im: e.getAttribute('inputmode') }; });
    t(L + 'com o teclado do app desligado o campo continua type="number" e com inputmode original', off.tipo === 'number' && off.orig === null && off.im === 'decimal', JSON.stringify(off));
    await c.close();
  }

  // ---------- 2 e 3. Ranking ----------
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[ranking 130%] ';
    await escala(p, 20.8);
    await instala(p);
    await go(p, '#tab-treino'); await go(p, '#subtab-treino-ranking'); await p.waitForTimeout(400);
    const nomes = await p.evaluate(() => [...document.querySelectorAll('#rk-t-lista .rk-item:not(.rk-comb)')].slice(0, 6).concat([...document.querySelectorAll('#rk-t-lista .rk-eu')]).map(li => {
      const n = li.querySelector('.rk-nome'), v = li.querySelector('.rk-val'), rn = n.getBoundingClientRect(), rv = v.getBoundingClientRect(), lh = parseFloat(getComputedStyle(n).lineHeight) || parseFloat(getComputedStyle(n).fontSize) * 1.25;
      return { w: Math.round(rn.width), linhas: Math.round(rn.height / lh), vAbaixo: rv.top >= rn.bottom - 2, txt: n.textContent.trim().slice(0, 20) }; }));
    t(L + 'nome com coluna larga (≥ 120 px) e no máximo 2 linhas (sem "Ryuj/in")', nomes.length > 0 && nomes.every(n => n.w >= 120 && n.linhas <= 2), JSON.stringify(nomes.slice(-1)));
    t(L + 'a métrica ("Nível N · X XP") fica abaixo do nome em tela estreita', nomes.every(n => n.vAbaixo), JSON.stringify(nomes.slice(-1)));
    const tiles = await p.evaluate(() => { const cs = [...document.querySelectorAll('.rk-resumo .rk-res-c')]; const box = document.querySelector('.rk-resumo').getBoundingClientRect();
      return { n: cs.length, dentro: cs.every(c => { const r = c.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1; }), semCorte: cs.every(c => [...c.children].every(x => x.scrollWidth <= x.clientWidth + 1)),
        rotulo1: cs.every(c => { const r = c.querySelector('.rk-res-r'), lh = parseFloat(getComputedStyle(r).lineHeight) || parseFloat(getComputedStyle(r).fontSize) * 1.3; return r.getBoundingClientRect().height <= lh * 1.6; }),
        larg: cs.map(c => Math.round(c.getBoundingClientRect().width)) }; });
    t(L + 'cartões Participantes / Sua posição / Sua patente: 3 cartões, dentro da caixa, sem texto cortado', tiles.n === 3 && tiles.dentro && tiles.semCorte, JSON.stringify(tiles));
    t(L + 'rótulo do cartão ("Participantes") em uma linha, sem quebrar a palavra', tiles.rotulo1, JSON.stringify(tiles));
    // barra fixa não vaza
    await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(600);
    const aparece = await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; });
    t(L + 'rolando a lista a barra "Sua posição" aparece', aparece);
    for (const [tab, nome] of [['#tab-painel', 'Hoje'], ['#tab-dieta', 'Dieta'], ['#tab-perfil', 'Perfil']]) {
      await go(p, '#tab-treino'); await go(p, '#subtab-treino-ranking'); await p.waitForTimeout(300);
      await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(500);
      await go(p, tab); await p.waitForTimeout(500);
      const vis = await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; });
      t(L + 'depois de rolar o Ranking e ir para ' + nome + ' a barra fixa NÃO fica na tela', vis === false);
    }
    await go(p, '#tab-treino'); await go(p, '#subtab-treino-ranking'); await p.waitForTimeout(300);
    await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(600);
    t(L + 'voltando ao Ranking e rolando a barra reaparece', await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; }));
    // sub-aba: Ranking → Progresso (a caixa some, a barra também)
    await go(p, '#subtab-treino-progresso'); await p.waitForTimeout(500);
    t(L + 'trocando a sub-aba do Treino a barra some', await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return !e || e.hidden || e.getBoundingClientRect().height === 0; }));
    // cartão do Ranking na Hoje
    await go(p, '#tab-painel'); await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(400);
    const hoje = await p.evaluate(() => [...document.querySelectorAll('#rk-h-lista .rk-item')].map(li => { const n = li.querySelector('.rk-nome'), rn = n.getBoundingClientRect(), lh = parseFloat(getComputedStyle(n).lineHeight) || 20; return { w: Math.round(rn.width), linhas: Math.round(rn.height / lh) }; }));
    t(L + 'cartão de Ranking na Hoje: nomes em até 2 linhas e coluna larga', hoje.length > 0 && hoje.every(n => n.w >= 120 && n.linhas <= 2), JSON.stringify(hoje));
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }

  // ---------- 4. Cardápio ----------
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[cardápio 130%] ';
    await escala(p, 20.8);
    await abreCardapio(p, { espera: 2200 });
    const r = await p.evaluate(() => { const bt = [...document.querySelectorAll('.cdp-edit-btn')].find(x => /Refazer/.test(x.textContent)); if (!bt) return null; const sp = bt.querySelector('span'), cs = getComputedStyle(sp);
      const m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + cs.font; m.textContent = 'formulário'; document.body.appendChild(m); const w = m.getBoundingClientRect().width; m.remove();
      return { palavra: Math.round(w), caixa: Math.round(sp.clientWidth), sw: document.documentElement.scrollWidth - innerWidth }; });
    t(L + 'a palavra "formulário" cabe inteira no botão (não quebra no meio)', !!r && r.palavra <= r.caixa + 1, JSON.stringify(r));
    t(L + 'sem rolagem lateral', !!r && r.sw <= 0, JSON.stringify(r));
    await c.close();
  }

  // ---------- 5. Treino › Foco ----------
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[foco 130%] ';
    await p.evaluate(async () => { const db = await window.claude.use('db'); const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom','seg','ter','qua','qui','sex','sab'][d.getDay()]; const ex = n => ({ nome: n, series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }); await db.doc('rotina/' + k).set({ nome: 'Treino de teste', ativo: true, exercicios: [ex('Puxada na polia alta com pegada aberta'), ex('Remada curvada'), ex('Elevação lateral')] }); await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} }); });
    await p.reload(); await p.waitForTimeout(1500); await escala(p, 20.8);
    await go(p, '#tab-treino'); await go(p, '#subtab-treino-plano');
    await p.click('.fc-seg [data-vista="foco"]'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const nm = document.querySelector('.fc-card .qc-name'), kg = document.querySelector('.fc-card .sl-kg-in'), val = document.querySelector('.fc-card .ngs .ngs-val');
      let ph = null; if (kg) { const cs = getComputedStyle(kg, '::placeholder'), m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + cs.fontWeight + ' ' + cs.fontSize + ' ' + getComputedStyle(kg).fontFamily; m.textContent = kg.placeholder; document.body.appendChild(m); ph = { texto: kg.placeholder, w: Math.round(m.getBoundingClientRect().width), caixa: Math.round(kg.clientWidth - parseFloat(getComputedStyle(kg).paddingInlineStart) - parseFloat(getComputedStyle(kg).paddingInlineEnd)) }; m.remove(); }
      return { nome: nm && { txt: nm.textContent.trim(), cheio: nm.scrollHeight <= nm.clientHeight + 1, clamp: getComputedStyle(nm).webkitLineClamp }, ph, desc: val ? { sw: val.scrollWidth, cw: val.clientWidth, txt: val.textContent.trim() } : (() => { const ps = [...document.querySelectorAll('.fc-card .rest-pre')]; return ps.length ? { sw: Math.max(...ps.map(x => x.scrollWidth)), cw: Math.min(...ps.map(x => x.clientWidth)) - 0, txt: ps.map(x => x.textContent.trim()).join('|'), pre: ps.length, cabe: ps.every(x => x.scrollWidth <= x.clientWidth + 1) } : null; })(), sw: document.documentElement.scrollWidth - innerWidth };
    });
    t(L + 'nome do exercício aparece inteiro ("Puxada na polia alta com pegada aberta")', !!r.nome && r.nome.cheio && r.nome.clamp === 'none', JSON.stringify(r.nome));
    t(L + 'placeholder do campo de carga cabe', !!r.ph && r.ph.w <= r.ph.caixa, JSON.stringify(r.ph));
    t(L + 'seletor de descanso mostra o valor inteiro (não "9…")', !!r.desc && (r.desc.pre ? r.desc.cabe : r.desc.sw <= r.desc.cw + 1), JSON.stringify(r.desc));
    t(L + 'sem rolagem lateral', r.sw <= 0, r.sw);
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }

  // ---------- 6. topo a 130 % ----------
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[topo 130%] ';
    await escala(p, 20.8); await p.waitForTimeout(400);
    for (const [tab, nome] of [['#tab-painel', 'Hoje'], ['#tab-treino', 'Treino'], ['#tab-dieta', 'Dieta'], ['#tab-corpo', 'Corpo'], ['#tab-perfil', 'Perfil']]) {
      await go(p, tab); await p.waitForTimeout(300);
      const r = await p.evaluate(() => { const s = document.getElementById('top-sec'), xt = document.querySelector('.top-xt'), xu = document.querySelector('.top-xu'), tb = document.querySelector('.topbar').getBoundingClientRect(), x = xu.getBoundingClientRect();
        return { sec: s.textContent, cabe: s.scrollWidth <= s.clientWidth + 1, xtVisivel: getComputedStyle(xt).display !== 'none' && xt.getBoundingClientRect().width > 0, xp: document.getElementById('top-xp').textContent, dentro: x.right <= innerWidth && x.left >= 0 && tb.right <= innerWidth + 1, sw: document.documentElement.scrollWidth - innerWidth }; });
      t(L + nome + ': título inteiro, cartão "NG+ · XP" visível e dentro da tela, sem rolagem lateral', r.cabe && r.xtVisivel && /XP$/.test(r.xp) && r.dentro && r.sw <= 0, JSON.stringify(r));
    }
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }

  // ---------- 6b. telas abaixo de 360 px: sem o texto do XP, o título continua legível ----------
  {
    const { c, p } = await abre(b, 320, 'dark', true); const L = '[topo 320] ';
    const r = await p.evaluate(() => ({ xt: getComputedStyle(document.querySelector('.top-xt')).display, titulo: Math.round(document.getElementById('top-sec').getBoundingClientRect().width), sw: document.documentElement.scrollWidth - innerWidth }));
    t(L + 'abaixo de 360 px o texto do XP some (só avatar com o nível) e o título tem mais de 40 px', r.xt === 'none' && r.titulo > 40 && r.sw <= 0, JSON.stringify(r));
    await c.close();
  }

  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
