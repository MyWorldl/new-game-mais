// PR-40: Conquistas igual ao protótipo (Perfil.dc.html): contador em pílula + barra, abas Todas/Desbloqueadas/Bloqueadas,
// cartão "Mais perto de desbloquear" que troca ao tocar num selo (sem abrir janela) e grade compacta de 6 colunas.
// As categorias (PER-14) ficam num "Filtrar por categoria" recolhido. Uso: node perfil-conquistas-prototipo.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 420) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1600);
    const snap = () => p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect();
      const g = q('#achievements-grid'), grid = g.querySelector('.ach-grid'), cel = [...grid.children], pill = g.querySelector('.ach-pill'), bar = g.querySelector('.ach-bar-total'), abas = [...g.querySelectorAll('.ach-abas button')], sel = g.querySelector('.ach-sel');
      const ordem = [pill, bar, g.querySelector('.ach-abas'), g.querySelector('.ach-cats'), sel, grid].map(x => rr(x).top);
      return {
        pill: pill.textContent.replace(/\s+/g, ' ').trim(), pillH: Math.round(rr(pill).height), pillRad: cs(pill).borderTopLeftRadius,
        barH: Math.round(rr(bar).height), barW: Math.round(rr(bar).width), gW: Math.round(rr(g).width),
        abas: abas.map(x => x.textContent.replace(/\s+/g, ' ').trim()), abasH: Math.min(...abas.map(x => rr(x).height)), abasOn: abas.map(x => x.getAttribute('aria-pressed')),
        ordem: ordem.every((v, i) => i === 0 || v >= ordem[i - 1]),
        cats: { aberto: g.querySelector('.ach-cats').open, vis: g.querySelector('.ach-filtros').checkVisibility() },
        sel: { tag: sel.querySelector('.ach-sel-tag').textContent, nome: sel.querySelector('.ach-sel-nome').textContent.trim(), prog: sel.querySelector('.ach-sel-prog').textContent.trim(), live: sel.getAttribute('aria-live'), minH: Math.round(rr(sel).height), rad: cs(sel).borderTopLeftRadius },
        grid: { cols: cs(grid).gridTemplateColumns.split(' ').length, gap: cs(grid).columnGap, n: cel.length, minH: Math.min(...cel.map(x => rr(x).height)), minW: Math.min(...cel.map(x => rr(x).width)), seg: cel.filter(x => x.classList.contains('sel')).length,
          nomesOcultos: cel.every(x => rr(x.querySelector('.badge-name')).width <= 1), todosComRotulo: cel.every(x => /: (desbloqueada|bloqueada)/.test(x.getAttribute('aria-label'))), glifo: cel.every(x => x.querySelector('.badge-cat svg')),
          bloqCinza: cel.filter(x => x.classList.contains('locked')).every(x => cs(x).opacity === '0.85') },
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    const a = await snap();
    t(L + 'pílula "N de 34 desbloqueadas" com ícone de troféu, 28 px e cantos redondos', /^\d+ de 34 desbloqueadas$/.test(a.pill) && a.pillH === 28 && parseFloat(a.pillRad) >= 14, JSON.stringify([a.pill, a.pillH, a.pillRad]));
    t(L + 'barra fina de 4 px na largura toda', a.barH === 4 && a.barW >= a.gW - 2, JSON.stringify([a.barH, a.barW, a.gW]));
    t(L + 'abas: Todas (34) | Desbloqueadas (N) | Bloqueadas (M), Todas ativa, alvo ≥ 44 px', a.abas.length === 3 && a.abas[0] === 'Todas (34)' && /^Desbloqueadas \(\d+\)$/.test(a.abas[1]) && /^Bloqueadas \(\d+\)$/.test(a.abas[2]) && a.abasOn.join() === 'true,false,false' && a.abasH >= 44, JSON.stringify([a.abas, a.abasOn, a.abasH]));
    t(L + 'ordem na tela: pílula, barra, abas, categorias, cartão, grade', a.ordem);
    t(L + 'categorias ficam recolhidas ("fora do caminho") e abrem ao tocar', !a.cats.aberto && !a.cats.vis, JSON.stringify(a.cats));
    t(L + 'cartão começa em "Mais perto de desbloquear", aria-live=polite, com progresso "N de M … Faltam X"', a.sel.tag === 'Mais perto de desbloquear' && a.sel.live === 'polite' && /\d+ de \d+.*Faltam \d+/.test(a.sel.prog) && a.sel.minH >= 92 && parseFloat(a.sel.rad) === 12, JSON.stringify(a.sel));
    t(L + 'grade de 6 colunas, gap 8, uma célula selecionada, todas ≥ 44 px', a.grid.cols === 6 && a.grid.gap === '8px' && a.grid.n === 34 && a.grid.seg === 1 && a.grid.minH >= 44, JSON.stringify(a.grid));
    t(L + 'selos só com ícone (nome fica só para leitor de tela), com rótulo "desbloqueada/bloqueada" e ícone da categoria', a.grid.nomesOcultos && a.grid.todosComRotulo && a.grid.glifo, JSON.stringify([a.grid.nomesOcultos, a.grid.todosComRotulo, a.grid.glifo]));
    t(L + 'sem rolagem horizontal', a.over <= 0, a.over);
    // toque num selo feito → cartão "Desbloqueada", sem janela
    await p.evaluate(() => document.querySelector('#achievements-grid .ach-grid .badge-item:not(.locked)').click()); await p.waitForTimeout(300);
    const f = await snap();
    t(L + 'tocar num selo feito troca o cartão para "Desbloqueada" e não abre janela', f.sel.tag === 'Desbloqueada' && /Conquista desbloqueada/.test(f.sel.prog) && await p.evaluate(() => !document.querySelector('#modal-root .modal')), JSON.stringify(f.sel));
    // aba Bloqueadas
    await p.evaluate(() => document.querySelector('#achievements-grid [data-ach-aba="2"]').click()); await p.waitForTimeout(300);
    const bl = await p.evaluate(() => { const g = document.querySelector('#achievements-grid'); return { n: g.querySelectorAll('.ach-grid .badge-item').length, todosBloq: [...g.querySelectorAll('.ach-grid .badge-item')].every(x => x.classList.contains('locked')), on: g.querySelector('[data-ach-aba="2"]').getAttribute('aria-pressed'), foco: document.activeElement.getAttribute('data-ach-aba') }; });
    t(L + 'aba Bloqueadas mostra só as bloqueadas e mantém o foco na aba', bl.n > 0 && bl.n < 34 && bl.todosBloq && bl.on === 'true' && bl.foco === '2', JSON.stringify(bl));
    await p.evaluate(() => document.querySelector('#achievements-grid [data-ach-aba="1"]').click()); await p.waitForTimeout(300);
    const dz = await p.evaluate(() => { const g = document.querySelector('#achievements-grid'); const it = [...g.querySelectorAll('.ach-grid .badge-item')]; return { n: it.length, todosFeitos: it.every(x => !x.classList.contains('locked')), soma: it.length + (Number(g.querySelector('[data-ach-aba="2"]').textContent.match(/\((\d+)\)/)[1])) }; });
    t(L + 'aba Desbloqueadas mostra só as feitas e as abas somam 34', dz.n > 0 && dz.todosFeitos && dz.soma === 34, JSON.stringify(dz));
    // categorias ainda funcionam
    await p.evaluate(() => document.querySelector('#achievements-grid [data-ach-aba="0"]').click()); await p.waitForTimeout(200);
    await p.evaluate(() => { document.querySelector('#achievements-grid .ach-cats').open = true; }); await p.waitForTimeout(100);
    await p.click('#achievements-grid [data-ach-f="seq"]'); await p.waitForTimeout(300);
    const cat = await p.evaluate(() => ({ n: document.querySelectorAll('#achievements-grid .ach-grid .badge-item').length, aberto: document.querySelector('#achievements-grid .ach-cats').open, resumo: document.querySelector('#achievements-grid .ach-cats > summary').textContent.trim() }));
    t(L + 'filtro de categoria continua: Sequência = 8 selos, painel aberto e resumo mostra a categoria', cat.n === 8 && cat.aberto && /Sequência/.test(cat.resumo), JSON.stringify(cat));
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const r = await axe.run(document.getElementById('conquistas-card'), { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ': ' + x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' ; ')); });
      t(L + 'axe sem violações em Conquistas', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
