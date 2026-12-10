// PR-25: a barra do topo (logo, saudação, título, sincronização, cartão de XP com anel no avatar) e a faixa "Treino em andamento"
// têm as medidas do protótipo (TopBar.dc.html). Uso: node topo-prototipo-pr25.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 360) : '')); };
const vai = async (p, tab) => { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), tab); await p.waitForTimeout(600); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390, 430, 1280]) {
    const L = '[' + w + '] ', mobile = w < 768;
    const { c, p } = await abre(b, w, 'dark', mobile);
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(async () => {
      const db = await window.claude.use('db'); localStorage.setItem('ng_test_hooks', '1');
      const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][d.getDay()];
      const ex = (n, s) => ({ nome: n, series: s, reps: '8-12', metaReps: s * 10, musculos: ['peito'] });
      await db.doc('rotina/' + k).set({ nome: 'E · Costas e Bíceps', ativo: true, exercicios: [ex('Supino reto', 3), ex('Remada curvada', 3)] });
      await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
      localStorage.setItem('bff_treino_sessao', JSON.stringify({ iso, t0: Date.now() - 12 * 60000 - 5000 }));
    });
    await p.reload(); await p.waitForTimeout(1600);
    await vai(p, 'tab-painel'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
    const m = await p.evaluate(() => {
      const q = s => document.querySelector(s), cs = (s, ps) => getComputedStyle(q(s), ps), bb = s => { const r = q(s).getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
      const muted = (() => { const e = document.createElement('i'); e.style.color = 'var(--muted)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
      return { mark: bb('.brand > .mark'), markCs: [cs('.brand > .mark').borderRadius, cs('.brand > .mark').fontSize, cs('.brand > .mark').fontWeight, /Barlow/.test(cs('.brand > .mark').fontFamily)], markHit: [cs('.brand > .mark', '::after').content, cs('.brand > .mark', '::after').top],
        greet: [cs('.top-greet').fontSize, cs('.top-greet').fontWeight, /Plex Mono/.test(cs('.top-greet').fontFamily), cs('.top-greet').textTransform, cs('.top-greet').color === muted, cs('.top-greet').opacity],
        sec: [cs('.top-sec').fontSize, cs('.top-sec').fontWeight, /Barlow/.test(cs('.top-sec').fontFamily)],
        xu: bb('.top-xu'), xuCs: [cs('.top-xu').paddingLeft, cs('.top-xu').paddingRight, cs('.top-xu').columnGap, cs('.top-xu').borderTopWidth, cs('.top-xu').borderRadius],
        xb: [cs('.top-xt b').fontSize, cs('.top-xt b').fontWeight, /Barlow/.test(cs('.top-xt b').fontFamily)], xi: [cs('.top-xt i').fontSize, cs('.top-xt i').fontWeight, /Work Sans/.test(cs('.top-xt i').fontFamily)], xalign: cs('.top-xt').alignItems,
        av: bb('.top-avatar'), avCs: [cs('.top-avatar').borderTopWidth, cs('.top-avatar').boxShadow, cs('.top-avatar').fontSize, cs('.top-avatar').fontWeight], ring: cs('.top-avatar', '::after').top,
        lv: bb('.top-lv'), lvCs: [cs('.top-lv').fontSize, cs('.top-lv').fontWeight], sync: bb('.sync-pill'), row: bb('.brand'), sw: document.documentElement.scrollWidth - innerWidth };
    });
    if (mobile) {
      t(L + 'logo de 40 px, cantos 12, Barlow 17/700, com área de toque de 44 (::after)', m.mark.w === 40 && m.mark.h === 40 && m.markCs[0] === '12px' && m.markCs[1] === '17px' && m.markCs[2] === '700' && m.markCs[3] && m.markHit[0] === '""' && m.markHit[1] === '-2px', JSON.stringify([m.mark, m.markCs, m.markHit]));
      t(L + 'saudação em IBM Plex Mono 12 px, peso 400, sem caixa alta, cor "muted" e sem opacidade', m.greet[0] === '12px' && m.greet[1] === '400' && m.greet[2] && m.greet[3] === 'none' && m.greet[4] && m.greet[5] === '1', JSON.stringify(m.greet));
      t(L + 'título em Barlow Condensed ' + (w >= 380 ? '28' : '24') + ' px, peso 600', m.sec[0] === (w >= 380 ? '28px' : '24px') && m.sec[1] === '600' && m.sec[2], JSON.stringify(m.sec));
      t(L + 'sincronização é um círculo de 44 px', m.sync.w === 44 && m.sync.h === 44, JSON.stringify(m.sync));
      t(L + 'cartão de XP: mín. 48 px de altura, borda 1 px, pílula', m.xu.h >= 48 && m.xuCs[3] === '1px' && parseFloat(m.xuCs[4]) >= 24, JSON.stringify([m.xu, m.xuCs]));
      t(L + 'cartão de XP: ' + (w >= 380 ? 'recuo 13 e vão 10' : 'recuo 9 e vão 6') + ', texto à esquerda', (w >= 380 ? (m.xuCs[0] === '13px' && m.xuCs[2] === '10px') : (m.xuCs[0] === '9px' && m.xuCs[2] === '6px')) && m.xuCs[1] === '2px' && /start/.test(m.xalign), JSON.stringify([m.xuCs, m.xalign]));
      t(L + '"NG+" em Barlow 17/700 e o XP em Work Sans 12/500', m.xb[0] === '17px' && m.xb[1] === '700' && m.xb[2] && m.xi[0] === '12px' && m.xi[1] === '500' && m.xi[2], JSON.stringify([m.xb, m.xi]));
      t(L + 'avatar de 44 px com anel de XP na borda (::after rente) e rosto de 34 px (sombra interna de 5 px)', m.av.w === 44 && m.av.h === 44 && m.avCs[0] === '0px' && /inset/.test(m.avCs[1]) && /5px/.test(m.avCs[1]) && m.ring === '0px', JSON.stringify([m.av, m.avCs, m.ring]));
      t(L + 'inicial do avatar em Barlow 17/600', m.avCs[2] === '17px' && m.avCs[3] === '600', JSON.stringify(m.avCs));
      t(L + 'selo de nível de 20 px, 12 px/700, no canto de baixo à direita do avatar', m.lv.h === 20 && m.lv.w >= 20 && m.lvCs[0] === '12px' && m.lvCs[1] === '700' && Math.abs(m.lv.r - (m.av.r + 3)) <= 2 && Math.abs(m.lv.b - (m.av.b + 3)) <= 2, JSON.stringify([m.lv, m.av, m.lvCs]));
      t(L + 'a linha do topo cabe sem rolagem lateral e o cartão de XP não vaza da tela', m.sw <= 0 && m.xu.r <= w - 12, JSON.stringify([m.sw, m.xu.r]));
    }

    // ---- faixa de treino ----
    const f = await p.evaluate(() => {
      const e = document.getElementById('sessao-faixa'), cs = getComputedStyle(e), r = e.getBoundingClientRect(), br = document.querySelector('.topbar .brand').getBoundingClientRect(),
        corpo = e.querySelector('.sf-corpo'), cr = corpo.getBoundingClientRect(), num = document.getElementById('sf-tempo'), ncs = getComputedStyle(num), bar = document.getElementById('sf-barra').getBoundingClientRect(),
        ex = getComputedStyle(document.getElementById('sf-ex')), x = e.querySelector('[data-sf-fim]').getBoundingClientRect(), dot = e.querySelector('.sf-ponto').getBoundingClientRect(), seta = !!e.querySelector('.sf-seta');
      return { shown: r.width > 0, w: Math.round(r.width), l: Math.round(r.left), h: Math.round(r.height), radius: cs.borderTopLeftRadius, gap: Math.round(r.top - br.bottom), corpoW: Math.round(cr.width), corpoH: Math.round(cr.height), tag: corpo.tagName, retomar: corpo.hasAttribute('data-sf-retomar'),
        numFs: ncs.fontSize, numFw: ncs.fontWeight, numBarlow: /Barlow/.test(ncs.fontFamily), exFs: ex.fontSize, exFw: ex.fontWeight, barH: Math.round(bar.height), barW: Math.round(bar.width), barBottom: Math.round(r.bottom - bar.bottom), xW: Math.round(x.width), xH: Math.round(x.height), dot: Math.round(dot.width), seta, tempo: num.textContent, bg: cs.backgroundColor, bd: cs.borderBottomColor, sw: document.documentElement.scrollWidth - innerWidth, nome: e.querySelector('.sr-only') && e.querySelector('.sr-only').textContent };
    });
    if (mobile) {
      t(L + 'faixa rente à barra, de borda a borda (sem cartão arredondado)', f.shown && f.w === w && f.l === 0 && f.radius === '0px' && f.gap <= 10 && f.gap >= 0, JSON.stringify([f.w, f.l, f.radius, f.gap]));
      t(L + 'faixa com no mínimo 48 px e o corpo inteiro é um botão "Retomar" (tela cheia, ≥ 48 px de altura)', f.h >= 48 && f.tag === 'BUTTON' && f.retomar && f.corpoW >= w - 70 && f.corpoH >= 48, JSON.stringify([f.h, f.tag, f.retomar, f.corpoW, f.corpoH]));
      t(L + 'cronômetro em Barlow Condensed 22/600 à direita, com seta e ponto de 8 px', f.numBarlow && f.numFs === '22px' && f.numFw === '600' && f.seta && f.dot === 8 && /^12:\d\d$/.test(f.tempo), JSON.stringify([f.numFs, f.numFw, f.seta, f.dot, f.tempo]));
      t(L + 'exercício em 14 px/600; encerrar (X) com alvo de 44 px', f.exFs === '14px' && f.exFw === '600' && f.xW >= 44 && f.xH >= 44, JSON.stringify([f.exFs, f.exFw, f.xW, f.xH]));
      t(L + 'barra de progresso de 3 px, de ponta a ponta, colada embaixo', f.barH === 3 && f.barW === w && f.barBottom <= 1, JSON.stringify([f.barH, f.barW, f.barBottom]));
      t(L + 'leitor de tela ouve "Retomar treino" antes do nome do exercício e sem rolagem lateral', /Retomar treino/.test(f.nome || '') && f.sw <= 0, JSON.stringify([f.nome, f.sw]));
      // descanso: âmbar
      const ambar = await p.evaluate(async () => { const e = document.getElementById('sessao-faixa'), a = getComputedStyle(e).borderBottomColor, bg0 = getComputedStyle(e).backgroundColor; window.__ngTest.startRestTimer(1, 45, () => { }); window.__ngTest.atualizaFaixaSessao(); await new Promise(r => setTimeout(r, 1200)); const n = document.getElementById('sf-tempo'); return { d: e.dataset.descanso, a, a2: getComputedStyle(e).borderBottomColor, bg0, bg1: getComputedStyle(e).backgroundColor, txt: n.textContent, fs: getComputedStyle(n).fontSize, cor: getComputedStyle(n).color, barra: getComputedStyle(document.querySelector('#sf-barra i')).backgroundColor }; });
      t(L + 'no descanso a faixa e o número ficam âmbar (cor da linha, do fundo e da barra mudam) e o texto "Descanso" cabe', ambar.d === '1' && ambar.a !== ambar.a2 && ambar.bg0 !== ambar.bg1 && ambar.cor === ambar.barra && /^Descanso 0:4\d$/.test(ambar.txt) && ambar.fs === '18px', JSON.stringify(ambar));
      await p.evaluate(() => { window.__ngTest.cancelRestTimer(1); window.__ngTest.atualizaFaixaSessao(); });
    } else {
      t(L + 'no computador a faixa continua um cartão arredondado sob o topo, com o mesmo conteúdo', f.shown && parseFloat(f.radius) >= 12 && f.w < w && f.tag === 'BUTTON' && f.h >= 48, JSON.stringify([f.w, f.radius, f.tag, f.h]));
    }
    if (w === 360) {   // texto a 200 %: o humor (visível só em certos horários) e o cartão de peso do "Ver mais" não empurram a página para o lado
      await p.evaluate(() => { document.getElementById('hoje-humor').hidden = false; const d = document.getElementById('cc-vermais'); d.open = true; const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:32px}'); document.adoptedStyleSheets = [sh]; });
      await p.waitForTimeout(500);
      const sw2 = await p.evaluate(() => document.documentElement.scrollWidth);
      t(L + 'a 200 % de fonte, com humor visível e "Ver mais" aberto, a Hoje não ganha rolagem lateral', sw2 <= 360, sw2);
      await p.evaluate(() => { document.adoptedStyleSheets = []; document.getElementById('cc-vermais').open = false; });
    }
    await vai(p, 'tab-treino');
    const noTreino = await p.evaluate(() => getComputedStyle(document.getElementById('sessao-faixa')).display);
    t(L + 'dentro da aba Treino a faixa some', noTreino === 'none', noTreino);
    await c.close();
  }
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
