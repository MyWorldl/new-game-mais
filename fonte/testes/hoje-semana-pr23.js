// PR-23: "Sua semana" na Hoje tem a estrutura do protótipo (Main.dc.html #semana): painel da sequência chanfrado, sete cápsulas com ícone,
// "Treino de hoje", anel de 104 px com duas barras e "Meta da semana" com − / +. Uso: node hoje-semana-pr23.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const R = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, r: r.right, b: r.bottom + scrollY }; }, sel);
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ', desk = w >= 900;
    const { c, p } = await abre(b, w, 'dark', true);
    await p.evaluate(async () => {
      const db = await window.claude.use('db'); const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom','seg','ter','qua','qui','sex','sab'][d.getDay()];
      const ex = (n, s) => ({ nome: n, series: s, reps: '8-12', metaReps: s * 10, musculos: ['costas'] });
      await db.doc('rotina/' + k).set({ nome: 'E · Costas e Bíceps', ativo: true, exercicios: [ex('A', 4), ex('B', 4), ex('C', 3)] });
      await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
    });
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-painel').click(); }); await p.waitForTimeout(800);
    const card = await R(p, '#cc-semana'), sc = await R(p, '#streak-card'), wp = await R(p, '#cc-semana .week-progress');
    t(L + (desk ? 'sequência (340 px) ao lado da semana' : 'sequência em cima, semana embaixo'), desk ? (Math.abs(sc.w - 340) < 2 && wp.x > sc.r - 1 && Math.abs(wp.y - sc.y) < 3) : (wp.y >= sc.b - 1 && sc.w > card.w - 50), JSON.stringify({ sc, wp }));
    const sq = await p.evaluate(() => { const s = document.getElementById('streak-card'), cs = getComputedStyle(s), v = getComputedStyle(s.querySelector('.value')), fl = s.querySelector('.flame-badge').getBoundingClientRect(), nb = document.querySelector('#cc-semana .week-progress'), nbs = getComputedStyle(nb); return { clip: cs.clipPath.startsWith('polygon'), fs: v.fontSize, fam: v.fontFamily.split(',')[0], flame: Math.round(fl.width), semCard: nbs.backgroundImage === 'none' && nbs.borderTopWidth === '0px' }; });
    t(L + 'painel da sequência: cantos chanfrados, número de 84 px em Big Shoulders, chama em círculo de 44 px', sq.clip && sq.fs === '84px' && /Big Shoulders/.test(sq.fam) && sq.flame === 44, JSON.stringify(sq));
    t(L + 'a coluna da semana não é um cartão dentro de cartão', sq.semCard);
    const ord = await p.evaluate(() => { const y = s => document.querySelector(s).getBoundingClientRect().top; return [y('#streak-msg'), y('#streak-bonus'), y('.streak-milestone'), y('.streak-stats'), y('#btn-share-streak')]; });
    t(L + 'ordem do painel: texto, selo de bônus, próxima meta, três números, compartilhar', ord.every((v, i) => i === 0 || v > ord[i - 1]), JSON.stringify(ord));
    const tx = await p.evaluate(() => ({ msg: document.getElementById('streak-msg').textContent, bn: document.getElementById('streak-bonus').textContent.replace(/\s+/g, ' '), mile: document.getElementById('streak-milestone-label').textContent }));
    t(L + 'textos do protótipo: "Mais um treino e a sua sequência chega a N dias…", "Nx bônus de XP", "Próxima meta: N dias"', /^(Mais um treino e a sua sequência chega a \d+ dias\. Dia de descanso planejado não conta como falta\.|Sua sequência foi protegida|Você já chegou|Conclua a quest|Ainda dá tempo)/.test(tx.msg) && /^\d+(,\d)?x\s*bônus de XP/.test(tx.bn) && /^Próxima meta: \d+ dias$/.test(tx.mile), JSON.stringify(tx));
    const dd = await p.evaluate(() => { const ds = [...document.querySelectorAll('#week-dots .dot')]; return { n: ds.length, h: ds.map(d => Math.round(d.getBoundingClientRect().height)), cols: new Set(ds.map(d => Math.round(d.getBoundingClientRect().top))).size, hoje: ds.filter(d => d.querySelector('.d-hoje')).length, leg: document.getElementById('wk-legenda').getBoundingClientRect().width <= 2 }; });
    t(L + 'sete cápsulas de 76 px ou mais, numa linha, com um anel em hoje e a legenda fora da tela', dd.n === 7 && dd.h.every(h => h >= 76) && dd.cols === 1 && dd.hoje === 1 && dd.leg, JSON.stringify(dd));
    await p.click('#week-dots .dot >> nth=0'); await p.waitForTimeout(300);
    t(L + 'tocar num dia abre o painel do dia e levanta a cápsula', await p.evaluate(() => { const d = document.querySelector('#week-dots .dot.sel'); return !!d && !document.getElementById('week-day-panel').hidden && getComputedStyle(d).transform !== 'none'; }));
    await p.click('#week-dots .dot >> nth=0'); await p.waitForTimeout(200);
    const nx = await p.evaluate(() => { const n = document.getElementById('wk-next'), l = n.querySelector('.wk-next-l'), b = n.querySelector('b'), s = n.querySelector('small'); return { vis: !n.hidden, l: l.textContent, b: b.textContent, s: s.textContent, mesmaLinha: !n.hidden && Math.abs(l.getBoundingClientRect().top - s.getBoundingClientRect().top) < 30 }; });
    t(L + '"Treino de hoje · dia — nome · N exercícios" em uma faixa', nx.vis && /Treino de hoje/.test(nx.l) && / — /.test(nx.b) && /exerc/.test(nx.s), JSON.stringify(nx));
    const an = await p.evaluate(() => { const w = document.querySelector('#cc-semana .rings-wrap').getBoundingClientRect(), sw = [...document.querySelectorAll('#cc-semana .wk-li .sw')].map(e => Math.round(e.getBoundingClientRect().width)), bars = [...document.querySelectorAll('#cc-semana .wk-bar')].map(e => Math.round(e.getBoundingClientRect().height)); return { w: Math.round(w.width), sw, bars }; });
    t(L + 'anel de 104 px, marcadores de 8 px e barras de 6 px', an.w === 104 && an.sw.every(x => x === 8) && an.bars.every(x => x === 6), JSON.stringify(an));
    const mt = await p.evaluate(() => { const g = document.getElementById('week-goal'), st = document.querySelector('#cc-semana .wg-step'), b = [...st.querySelectorAll('button')].map(x => Math.round(x.getBoundingClientRect().height)), pips = [...document.querySelectorAll('#wg-pips > *')].map(x => Math.round(x.getBoundingClientRect().height)); return { borda: getComputedStyle(g).borderTopWidth, btn: b, pips: pips.length, h: pips[0], val: getComputedStyle(document.getElementById('wg-val')).fontSize }; });
    t(L + 'Meta da semana: linha de separação, − e + de 44 px, barrinhas de 8 px e número de 24 px', mt.borda === '1px' && mt.btn.every(h => h === 44) && mt.pips >= 4 && mt.h === 8 && mt.val === '24px', JSON.stringify(mt));
    const st = await p.evaluate(() => document.getElementById('week-status').textContent);
    const stOculto = await p.evaluate(() => document.getElementById('week-status').hidden);
    t(L + 'frase final: a frase "Faltam N treinos..." saiu (repetia o contador da meta); sobra só a de meta batida, e some quando vazia', !/Faltam? \d+ treinos?/.test(st) && (/Meta da semana batida/.test(st) || (st === '' && stOculto)), st + '|' + stOculto);
    const f = await p.evaluate(() => [...document.querySelectorAll('#cc-semana .eyebrow, #cc-semana .dot .d-n, #cc-semana .streak-card .value, #cc-semana .wg-count')].every(e => /rem|px/.test(getComputedStyle(e).fontSize)) && document.documentElement.scrollWidth <= innerWidth + 1);
    t(L + 'sem rolagem lateral', f);
    t(L + 'sem erros de script', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // texto a 150 %: nada vaza, o anel e os números crescem
  {
    const { c, p } = await abre(b, 360, 'dark', true);
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(600);
    const a = await p.evaluate(() => ({ ring: document.querySelector('#cc-semana .rings-wrap').getBoundingClientRect().width, fs: parseFloat(getComputedStyle(document.querySelector('#streak-card .value')).fontSize), meta: parseFloat(getComputedStyle(document.getElementById('wg-val')).fontSize) }));
    await p.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:24px}'); document.adoptedStyleSheets = [sh]; }); await p.waitForTimeout(400);
    const z = await p.evaluate(() => { const so = e => e.scrollWidth > e.clientWidth + 1; return { ring: document.querySelector('#cc-semana .rings-wrap').getBoundingClientRect().width, fs: parseFloat(getComputedStyle(document.querySelector('#streak-card .value')).fontSize), meta: parseFloat(getComputedStyle(document.getElementById('wg-val')).fontSize), pag: document.documentElement.scrollWidth <= innerWidth + 1, cortes: [...document.querySelectorAll('#cc-semana .dot, #cc-semana .streak-stat, #cc-semana .wg-step button')].filter(so).length }; });
    t('[360 · texto 150%] o anel e os números crescem; nada corta nem vaza', z.ring > a.ring * 1.2 && z.fs > a.fs * 1.4 && z.meta > a.meta * 1.4 && z.pag && z.cortes === 0, JSON.stringify([a, z]));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
