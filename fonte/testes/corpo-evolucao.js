// PR-29: o cartão Evolução da Corpo tem as medidas do protótipo (Corpo.dc.html): cartão com respiro 20 e vão 14, tiles de 96 px com minigráfico de 58 px,
// tile "Comparar %" de 60 px com texto 12/400, seletor de período plano (44 px, ativo em verde com texto #06080a), destaque com valor em Big Shoulders 34/800,
// selo "▲/▼ X desde DD mmm", linha "Menor … · maior … · N medições em N dias" e gráfico limpo (rótulos com unidade, só primeiro e último dia, bolinha de 12 px no fim, sem área nem pontos).
// Uso: node corpo-evolucao.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500);
    const m = await p.evaluate(() => {
      const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
      const cs = e => getComputedStyle(e), box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; };
      const f = e => { const s = cs(e); return [s.fontFamily.split(',')[0].replace(/"/g, ''), s.fontSize, s.fontWeight]; };
      const card = q('#evolucao-card'), tiles = all('#evolucao-tabs .mtl:not(.wide)'), wide = q('#evolucao-tabs .mtl.wide'), seg = q('#evolucao-period'), sb = all('#evolucao-period > button');
      const act = q('#evolucao-period > button.active'), big = q('#evolucao-callout .ev-big'), chip = q('#evolucao-callout .ev-chip'), hint = q('#evolucao-callout .ev-hint');
      const svg = q('#evolucao-chart'), tx = [...svg.querySelectorAll('text')].map(e => e.textContent), fim = svg.querySelector('.chart-fim');
      const esc = svg.getBoundingClientRect().width / 640;
      return { card: [cs(card).paddingTop, cs(card).paddingLeft, cs(card).rowGap], tile: tiles.map(e => [box(e).h, cs(e).paddingTop, cs(e).paddingLeft, cs(e).borderRadius]),
        sp: box(tiles[0].querySelector('.sp')).w, spH: box(tiles[0].querySelector('.sp')).h, wide: [box(wide).h, cs(wide).paddingTop, f(wide.querySelector('.t'))],
        seg: [cs(seg).paddingTop, cs(seg).borderRadius, cs(seg).borderTopWidth, box(seg).h, getComputedStyle(seg, '::before').display], sbh: sb.map(e => box(e).h), sbr: cs(sb[0]).borderRadius, sbf: f(sb[0]),
        act: [cs(act).backgroundColor, cs(act).color, cs(act).boxShadow], big: [...f(big), big.textContent], chip: [box(chip).h, cs(chip).borderRadius, ...f(chip), cs(chip).color, chip.textContent],
        hint: [...f(hint), hint.textContent], tx, area: !!svg.querySelector('.chart-area'), dots: svg.querySelectorAll('circle:not(.cx-dot)').length, fim: fim ? [Math.round(+fim.getAttribute('r') * 2 * esc * 10) / 10] : null,
        cur: (() => { const e = q('#evolucao-card .chart-current-chip'); return !e || cs(e).display === 'none'; })(), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'cartão com respiro 20 e vão 14', m.card[0] === '20px' && m.card[1] === '20px' && m.card[2] === '14px', JSON.stringify(m.card));
    t(L + 'tiles de 96 px com respiro 12 e cantos 12', m.tile.length === 6 && m.tile.every(x => Math.round(x[0]) >= 96 && x[1] === '12px' && x[2] === '12px' && x[3] === '12px'), JSON.stringify(m.tile));
    t(L + 'minigráfico na linha própria (22 px de altura, largura do tile)', Math.round(m.spH) === 22 && m.sp >= 60, [m.sp, m.spH]);
    t(L + 'tile "Comparar %": 60 px, respiro 12, texto 12/400', Math.round(m.wide[0]) >= 60 && m.wide[1] === '12px' && m.wide[2][1] === '12px' && m.wide[2][2] === '400', JSON.stringify(m.wide));
    t(L + 'seletor de período: respiro 3, cantos 12, borda 1, com indicador deslizante', m.seg[0] === '3px' && m.seg[1] === '12px' && m.seg[2] === '1px' && m.seg[4] === 'block', JSON.stringify(m.seg));
    t(L + 'botões do período: 44 px, cantos 9, 13/600', m.sbh.length === 4 && m.sbh.every(h => h === 44) && m.sbr === '9px' && m.sbf[1] === '13px' && m.sbf[2] === '600', JSON.stringify([m.sbh, m.sbr, m.sbf]));
    t(L + 'período ativo: fundo transparente (o indicador deslizante fica atrás), texto #06080a, sem sombra', m.act[0] === 'rgba(0, 0, 0, 0)' && m.act[1] === 'rgb(6, 8, 10)' && m.act[2] === 'none', JSON.stringify(m.act));
    t(L + 'destaque: Big Shoulders 34/800 com unidade', /Big Shoulders/.test(m.big[0]) && m.big[1] === '34px' && m.big[2] === '800' && /kg$/.test(m.big[3]), JSON.stringify(m.big));
    t(L + 'selo: 28 px, pílula, 12/600, "▲/▼ X kg desde D mmm"', m.chip[0] === 28 && m.chip[1] === '999px' && m.chip[3] === '12px' && m.chip[4] === '600' && m.chip[5] === 'rgb(212, 223, 214)' && /^[▲▼] [\d,]+ kg desde \d+ [a-z]{3}$/.test(m.chip[6]), JSON.stringify(m.chip));
    t(L + 'linha "Menor … · maior … · N medições em N dias" em 12/400', m.hint[1] === '12px' && m.hint[2] === '400' && /^Menor [\d,]+ kg · maior [\d,]+ kg · \d+ medições em \d+ dias?$/.test(m.hint[3]), JSON.stringify(m.hint));
    t(L + 'gráfico: rótulos do eixo com unidade e só dois dias ("8 out")', m.tx.filter(s => /kg$/.test(s)).length === 3 && m.tx.filter(s => /^\d+ [a-z]{3}$/.test(s)).length === 2 && m.tx.length === 5, JSON.stringify(m.tx));
    t(L + 'gráfico: sem área, só a bolinha de 12 px no fim e sem selo "atual"', !m.area && m.dots === 1 && m.fim && (m.fim[0] === 12 || (+(m.fim[0]) > 12 && w > 640)) && m.cur, JSON.stringify([m.area, m.dots, m.fim, m.cur]));
    t(L + 'sem rolagem horizontal', m.over <= 0, m.over);
    // outra medida e o modo comparar mantêm o novo desenho
    await p.evaluate(() => document.querySelector('#evolucao-tabs [data-metric="rcq"]').click()); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({ big: document.querySelector('#evolucao-callout .ev-big').textContent, tx: [...document.querySelectorAll('#evolucao-chart text')].map(e => e.textContent), chip: document.querySelector('#evolucao-callout .ev-chip').textContent }));
    t(L + 'RCQ: valor sem unidade, rótulos sem unidade, selo com "desde"', /^\d,\d\d$/.test(r.big) && r.tx.slice(0, 3).every(s => /^\d,\d\d$/.test(s)) && / desde /.test(r.chip), JSON.stringify(r));
    await p.evaluate(() => document.querySelector('#evolucao-tabs [data-metric="comparar"]').click()); await p.waitForTimeout(400);
    const cp = await p.evaluate(() => ({ chips: [...document.querySelectorAll('#evolucao-callout .ev-chip')].map(e => e.textContent), lines: document.querySelectorAll('#evolucao-chart .chart-linha').length, fim: document.querySelectorAll('#evolucao-chart .chart-fim').length }));
    t(L + 'Comparar %: três selos de variação e três linhas com bolinha no fim', cp.chips.length === 3 && cp.chips.every(s => /%$/.test(s)) && cp.lines === 3 && cp.fim === 3, JSON.stringify(cp));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
