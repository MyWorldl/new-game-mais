// ng-93 e ng-modular-208: texto em rem com base de 16 px, sem seguir a letra do sistema; piso de 12 px, alvos de toque e atalhos do app.
// Uso: node texto-alvos.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const BASE = process.argv[2] || 'http://localhost:8791';
const telas = [['tab-painel'], ['tab-treino', 'subtab-treino-plano'], ['tab-treino', 'subtab-treino-progresso'], ['tab-treino', 'subtab-treino-ranking'], ['tab-corpo'], ['tab-dieta'], ['tab-perfil']];
const vai = async (p, [tab, sub]) => { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), tab); await p.waitForTimeout(500); if (sub) { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), sub); await p.waitForTimeout(500); } };
const escala = (p, e) => p.evaluate(e => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + 16 * e + 'px}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; }, e);
(async () => {
  const b = await chromium.launch();
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '360: ';
    // ng-modular-208 (decisão do Gabriel, 28/12): com a letra do celular aumentada, o app continua no tamanho normal. Quem liga o app à letra do sistema é o meta text-scale.
    t(L + 'sem meta text-scale: a letra aumentada do celular não muda o app', await p.evaluate(() => !document.querySelector('meta[name="text-scale"]')));
    t(L + 'text-size-adjust em 100 % (o Chrome não aumenta parágrafos por conta própria)', await p.evaluate(() => getComputedStyle(document.body).webkitTextSizeAdjust === '100%'));
    t(L + 'dá para ampliar com dois dedos (viewport sem trava de zoom)', await p.evaluate(() => !/user-scalable\s*=\s*(no|0)|maximum-scale/.test(document.querySelector('meta[name=viewport]').content)));
    await vai(p, ['tab-corpo']);
    const nota = await p.evaluate(() => { const a = parseFloat(getComputedStyle(document.getElementById('m-nota')).fontSize), r = document.getElementById('m-nota').getBoundingClientRect(); return { a, h: Math.round(r.height) }; });
    t(L + 'Observação da medição em tamanho de texto (16 px) e com 44 px de toque', nota.a === 16 && nota.h >= 44, JSON.stringify(nota));
    t(L + 'html não fixa font-size em px (base de 16 px)', await p.evaluate(() => { const f = getComputedStyle(document.documentElement).fontSize; return f === '16px' && !document.documentElement.style.fontSize; }));
    // piso de 12 px em todas as telas
    for (const tela of telas) {
      await vai(p, tela);
      const peq = await p.evaluate(() => {
        const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]') && !e.closest('[inert]'); };
        const out = {}; const w = document.createTreeWalker(document.querySelector('.app') || document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; const e = n.parentElement; if (!e || !vis(e)) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs > 0 && fs < 11.99) { const k = e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' ' + fs; out[k] = (out[k] || 0) + 1; } }
        return out;
      });
      t(L + tela.join('/') + ': nenhum texto abaixo de 12 px', Object.keys(peq).length === 0, JSON.stringify(peq));
    }
    // ng-96: o piso de 12 px do <small> não pode passar por cima do tamanho próprio de cada <small> ("dias seguidos", "kg", "kcal", "%")
    for (const tela of telas) {
      await vai(p, tela);
      const gr = await p.evaluate(() => [...document.querySelectorAll('.app small')].filter(e => e.getClientRects().length && !e.closest('[hidden]')).map(e => ({ n: (e.parentElement.id || e.parentElement.className || e.parentElement.tagName) + ' "' + e.textContent.trim().slice(0, 14) + '"', fs: Math.round(parseFloat(getComputedStyle(e).fontSize)) })).filter(x => x.fs > 24));
      t(L + tela.join('/') + ': nenhum <small> maior que 24 px', gr.length === 0, JSON.stringify(gr.slice(0, 5)));
    }
    await vai(p, telas[0]);
    const sq = await p.evaluate(() => { const s = document.querySelector('#streak-value small'), v = document.getElementById('streak-value'); return s && v ? { s: Math.round(parseFloat(getComputedStyle(s).fontSize)), v: Math.round(parseFloat(getComputedStyle(v).fontSize)) } : null; });
    t(L + '"dias seguidos" é pequeno ao lado do número da sequência', !!sq && sq.s <= 20 && sq.s * 3 < sq.v, JSON.stringify(sq));
    // área de toque dos botões de texto e dos dias do gráfico de cargas
    await vai(p, telas[0]);
    const lb = await p.evaluate(() => [...document.querySelectorAll('.link-btn')].filter(e => e.getClientRects().length && !e.closest('[hidden]')).map(e => Math.round(e.getBoundingClientRect().height)));
    t(L + 'botões de texto (.link-btn) na Hoje com 44 px ou mais', lb.length > 0 && lb.every(h => h >= 44), JSON.stringify(lb));
    await vai(p, telas[2]); await p.evaluate(() => { const g = document.querySelector('[data-prog-b="cargas"]'); if (g) g.click(); }); await p.waitForTimeout(600);
    const cd = await p.evaluate(() => { const e = document.querySelector('.carga-day:not(.off)') || document.querySelector('.carga-day'); if (!e) return null; const r = e.getBoundingClientRect(); const cx = r.left + r.width / 2; const pt = y => { const el = document.elementFromPoint(cx, y); return !!el && (el === e || e.contains(el)); }; const ps = getComputedStyle(e, '::after'); return { w: Math.round(r.width), h: Math.round(r.height), ps: ps.content !== 'none' ? ps.content : '', cima: pt(r.top - 3), baixo: pt(r.bottom + 3) }; });
    t(L + 'dias do gráfico de cargas: alvo com 24 px de largura (WCAG 2.2) e 44 px de altura, com área de toque estendida (::after)', !!cd && cd.w >= 24 && cd.h >= 44 && cd.ps === '""', JSON.stringify(cd));
    // texto a 150 % e 200 %: cresce e não estoura
    await vai(p, telas[0]);
    const antes = await p.evaluate(() => [...document.querySelectorAll('.humor-q,.tab-btn,.today-body h2,.mission-title,.hmi-tx b,.section-title,.card h2')].filter(e => e.getClientRects().length).slice(0, 8).map(e => parseFloat(getComputedStyle(e).fontSize)));
    await escala(p, 1.5); await p.waitForTimeout(300);
    const depois = await p.evaluate(() => [...document.querySelectorAll('.humor-q,.tab-btn,.today-body h2,.mission-title,.hmi-tx b,.section-title,.card h2')].filter(e => e.getClientRects().length).slice(0, 8).map(e => parseFloat(getComputedStyle(e).fontSize)));
    const cresceu = antes.filter((a, i) => depois[i] >= a * 1.4).length;
    t(L + 'a 150 % de fonte os títulos e rótulos crescem (rem)', antes.length >= 4 && cresceu >= antes.length - 1, JSON.stringify([antes, depois]));
    await escala(p, 2 / 1.5);   // acumula: 1,5 → 2 (html{font-size} do último vence; a folha nova substitui)
    await p.evaluate(() => { document.adoptedStyleSheets = []; const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:32px}'); document.adoptedStyleSheets = [sh]; });
    for (const tela of telas) {
      await vai(p, tela);
      const est = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth }));
      t(L + tela.join('/') + ' a 200 %: sem rolagem horizontal da página (cabe em 360 px)', est.sw <= 360, JSON.stringify(est));
    }
    // ng-95: rótulos de gráficos com 12 px na tela e anel de calorias que cresce com o texto
    await p.evaluate(() => { document.adoptedStyleSheets = []; });
    const grafs = {};
    for (const tela of [telas[0], telas[2], telas[4]]) {
      await vai(p, tela); if (tela === telas[2]) { await p.evaluate(() => { const g = document.querySelector('[data-prog-b="cargas"]'); if (g) g.click(); }); await p.waitForTimeout(600); }
      Object.assign(grafs, await p.evaluate(() => { const o = {}; document.querySelectorAll('svg.chart text').forEach(e => { if (e.closest('[hidden]') || !e.ownerSVGElement.getBoundingClientRect().width) return; const m = e.getScreenCTM(); const k = m ? Math.hypot(m.a, m.b) : 1; const f = Math.round(parseFloat(getComputedStyle(e).fontSize) * k * 10) / 10; const id = e.ownerSVGElement.id || 'svg'; o[id] = Math.min(o[id] || 99, f); }); return o; }));
    }
    t(L + 'rótulos dos gráficos (peso, cargas, evolução) com pelo menos 12 px renderizados', Object.keys(grafs).length >= 2 && Object.values(grafs).every(f => f >= 11.9), JSON.stringify(grafs));
    await escala(p, 1.3); await vai(p, telas[5]); await p.waitForTimeout(400);
    const anel = await p.evaluate(() => { const a = document.querySelector('.da-anel'), n = document.querySelector('.da-centro b'); if (!a || !n || !a.getClientRects().length) return null; const ra = a.getBoundingClientRect(), rn = n.getBoundingClientRect(); return { anel: Math.round(ra.width), numero: Math.round(rn.width), quadrado: Math.abs(ra.width - ra.height) < 1 }; });
    t(L + 'Dieta a 130%: o número do anel cabe dentro do traço (até 70% do diâmetro) e o anel segue quadrado', !!anel && anel.quadrado && anel.numero <= anel.anel * 0.7, JSON.stringify(anel));
    t(L + 'sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  // manifest e atalhos do app
  {
    const { c, p } = await abre(b, 360, 'dark', true);
    const man = await p.evaluate(() => fetch('manifest.webmanifest').then(r => r.json()));
    const sc = man.shortcuts || [];
    t('manifest: três atalhos (Começar treino, Registrar medição, Ver a dieta) dentro do escopo, com ícone', sc.length === 3 && sc.every(s => /^\.\/\?atalho=(treino|medicao|dieta)$/.test(s.url) && s.name && s.icons && s.icons.length), JSON.stringify(sc.map(s => [s.name, s.url])));
    await p.goto(BASE + '/index.html?atalho=medicao'); await p.waitForTimeout(3500);
    const m = await p.evaluate(() => ({ corpo: !document.getElementById('view-corpo').hidden, foco: document.activeElement && document.activeElement.id, q: location.search }));
    t('atalho ?atalho=medicao abre Corpo com o foco no campo de peso e limpa o endereço', m.corpo && m.foco === 'm-peso' && m.q === '', JSON.stringify(m));
    await p.goto(BASE + '/index.html?atalho=treino'); await p.waitForTimeout(3500);
    const tr = await p.evaluate(() => ({ q: location.search, treinoOuAoVivo: !document.getElementById('view-treino').hidden || !!document.querySelector('.live-workout, [id*="ao-vivo"]:not([hidden])') }));
    t('atalho ?atalho=treino leva ao treino de hoje (ou à aba Treino) e limpa o endereço', tr.q === '' && tr.treinoOuAoVivo, JSON.stringify(tr));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
