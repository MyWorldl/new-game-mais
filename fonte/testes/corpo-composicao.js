// PR-28: o cartão Composição corporal da Corpo tem as medidas do protótipo (Corpo.dc.html): rosca 132 px com % em Big Shoulders 34/800, "gordura" em minúsculas,
// legenda com quadradinho e bolinha de 12 px, nota "Classificação: X." e linha cintura ÷ altura com o valor ao lado do rótulo e o selo verde de 28 px.
// Uso: node corpo-composicao.js http://localhost:8791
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
      const row = q('#comp-body .rce-row'), chip = q('#comp-body .rce-l'), val = q('#comp-body .rce-v'), lab = q('#comp-body .rce-k');
      const sw = all('#comp-body .bodyring-sw');
      return { ring: box(q('#comp-body .bodyring-svg')), track: cs(q('#comp-body .bodyring-svg circle')).stroke, big: f(q('#comp-body .bodyring-label b')), bigTxt: q('#comp-body .bodyring-label b').textContent,
        cap: [...f(q('#comp-body .bodyring-label span')), cs(q('#comp-body .bodyring-label span')).textTransform, q('#comp-body .bodyring-label span').textContent],
        sw: sw.map(e => [box(e).w, box(e).h, cs(e).borderRadius]), num: all('#comp-body .bodyring-li b').map(f), lbl: all('#comp-body .bodyring-li span:not(.bodyring-sw)').map(f),
        note: [...f(q('#comp-body .comp-note')), q('#comp-body .comp-note').textContent, f(q('#comp-body .comp-note b'))[2]],
        hint: q('#comp-body .comp-hint') ? f(q('#comp-body .comp-hint')) : null,
        row: [cs(row).borderTopWidth, cs(row).paddingTop, cs(row).columnGap, cs(row).rowGap], k: f(lab), v: f(val), vLeft: Math.abs(box(val).y - box(lab).y) < 20 && box(val).x >= box(lab).x + box(lab).w && box(val).x - (box(lab).x + box(lab).w) <= 24,
        chip: [box(chip).h, cs(chip).borderRadius, ...f(chip), cs(chip).color, cs(chip).borderTopColor], rn: f(q('#comp-body .rce-n')), rnTxt: q('#comp-body .rce-n').textContent,
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'rosca de 132 px, trilho na cor da legenda (massa magra)', m.ring.w === 132 && m.ring.h === 132 && m.track !== 'rgb(51, 67, 77)' && /^color\(|^rgb/.test(m.track), JSON.stringify([m.ring, m.track]));
    t(L + '% da rosca: Big Shoulders 34/800', /Big Shoulders/.test(m.big[0]) && m.big[1] === '34px' && m.big[2] === '800' && /%$/.test(m.bigTxt), JSON.stringify([m.big, m.bigTxt]));
    t(L + '"gordura" em minúsculas, 12/400', m.cap[1] === '12px' && m.cap[2] === '400' && m.cap[3] === 'none' && m.cap[4] === 'gordura', JSON.stringify(m.cap));
    t(L + 'legenda: quadradinho 12 px (cantos 4) e bolinha 12 px', m.sw.length === 2 && m.sw[0].join() === '12,12,4px' && m.sw[1].join() === '12,12,50%', JSON.stringify(m.sw));
    t(L + 'legenda: números Barlow 22/600 e rótulos 13/400', m.num.length === 2 && m.num.every(x => /Barlow/.test(x[0]) && x[1] === '22px' && x[2] === '600') && m.lbl.every(x => x[1] === '13px' && x[2] === '400'), JSON.stringify([m.num, m.lbl]));
    t(L + 'nota 13/400 termina em "Classificação: X." com a classe em negrito', m.note[1] === '13px' && /\(circunferências\)\. Classificação: \S+\.$/.test(m.note[3]) && m.note[4] === '700', JSON.stringify(m.note));
    t(L + 'linha cintura ÷ altura: borda 1 px, respiro 12 px, vão 6 × 12', m.row.join() === '1px,12px,12px,6px', JSON.stringify(m.row));
    t(L + 'rótulo 14/400, valor Barlow 22/600 ao lado do rótulo (logo depois do rótulo, não empurrado para a direita)', m.k[1] === '14px' && m.k[2] === '400' && /Barlow/.test(m.v[0]) && m.v[1] === '22px' && m.v[2] === '600' && m.vLeft, JSON.stringify([m.k, m.v, m.vLeft]));
    t(L + 'selo: 28 px, pílula, 12/600, verde #7fe6b4 com borda #1f5c45', m.chip[0] === 28 && m.chip[1] === '999px' && m.chip[3] === '12px' && m.chip[4] === '600' && m.chip[5] === 'rgb(127, 230, 180)' && m.chip[6] === 'rgb(31, 92, 69)', JSON.stringify(m.chip));
    t(L + 'aviso "Indicador, não diagnóstico" em 12/400', m.rn[1] === '12px' && m.rn[2] === '400' && /^Indicador, não diagnóstico/.test(m.rnTxt), JSON.stringify([m.rn, m.rnTxt]));
    t(L + 'sem rolagem horizontal', m.over <= 0, m.over);
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
