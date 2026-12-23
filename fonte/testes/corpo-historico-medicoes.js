// PR-30: o Histórico (aba Medições) da Corpo tem as medidas do protótipo (Corpo.dc.html): Medições/Fotos e período em controles planos de 44 px, resumo em 3 cartões
// (Peso, Cintura, Quadril), contagem + Exportar CSV, "Ordenar por" (Data/Peso/Cintura/Gordura), lista de medições com chips, "Mostrar mais N (restam M)" e "Ver tabela completa" recolhida.
// Uso: node corpo-historico-medicoes.js http://localhost:8791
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
    await p.evaluate(() => { document.querySelector('#med-periodo [data-p="365"]').click(); document.getElementById('historico-card').scrollIntoView(); }); await p.waitForTimeout(900);   // em "Tudo" o resumo não aparece (193)
    const m = await p.evaluate(() => {
      const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
      const cs = e => getComputedStyle(e), box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; };
      const f = e => { const s = cs(e); return [s.fontFamily.split(',')[0].replace(/"/g, ''), s.fontSize, s.fontWeight]; };
      const segs = ['#hist-seg', '#med-periodo', '#med-ordem'].map(id => { const e = q(id), bt = [...e.querySelectorAll('button')]; return [cs(e).paddingTop, cs(e).borderRadius, cs(e).borderTopWidth, bt.map(x => Math.round(box(x).h)), cs(bt[0]).borderRadius, ...f(bt[0]).slice(1), box(e).h]; });
      const ativo = q('#med-periodo button.active');
      const tiles = all('#med-resumo .mr-i'), r0 = q('#med-lista .hrw'), kv = q('#med-lista .kv');
      const dl = q('#med-lista .dl');
      return { segs, ativo: [cs(ativo).backgroundColor, cs(ativo).color], nt: tiles.length, tile: [cs(tiles[0]).padding, cs(tiles[0]).borderRadius, cs(tiles[0]).borderTopWidth, f(tiles[0].querySelector('.mr-l')), f(tiles[0].querySelector('b')), f(tiles[0].querySelector('.mr-d'))],
        tileTxt: tiles.map(x => x.querySelector('.mr-l').textContent), cols: new Set(tiles.map(x => Math.round(x.getBoundingClientRect().left))).size,
        count: [...f(q('#med-count')), q('#med-count').textContent], csv: [box(q('#med-csv')).h, cs(q('#med-csv')).borderRadius, ...f(q('#med-csv')).slice(1), q('#med-csv').textContent.trim()],
        lista: [cs(q('#med-lista')).borderRadius, cs(q('#med-lista')).borderTopWidth], nl: all('#med-lista .hrw').length, row: [cs(r0).paddingTop, cs(r0).paddingLeft, cs(r0).columnGap],
        hd: f(r0.querySelector('.hd')), hdy: f(r0.querySelector('.hd small')), pe: f(r0.querySelector('.hw .num')), pk: f(r0.querySelector('.hw .num small')), dl: dl ? [...f(dl).slice(1), cs(dl).color, dl.textContent] : null,
        kv: [cs(kv).borderRadius, cs(kv).paddingTop, cs(kv).paddingLeft, ...f(kv).slice(1), box(kv).h, f(kv.querySelector('small')).slice(1)],
        pager: [box(q('#med-mais')).h, cs(q('#med-mais')).borderRadius, ...f(q('#med-mais')).slice(1), q('#med-mais').textContent.trim()],
        det: [q('#med-tabela-det').open, box(q('#med-tabela-det > summary')).h, ...f(q('#med-tabela-det > summary')).slice(1), f(q('#med-tabela-det .hint')).slice(1), q('#med-tabela-det > summary').textContent.replace(/\s+/g, ' ').trim()],
        tbodyRows: all('#tabela-medicoes tbody tr').length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'controles Medições/Fotos, período e ordem: respiro 3, cantos 12, borda 1, botões de 44 px com cantos 9 e 13/600', m.segs.every(s => s[0] === '3px' && s[1] === '12px' && s[2] === '1px' && s[3].every(h => h === 44) && s[4] === '9px' && s[5] === '13px' && s[6] === '600'), JSON.stringify(m.segs));
    t(L + 'botão ativo: fundo transparente (indicador verde atrás) e texto #06080a', m.ativo[0] === 'rgba(0, 0, 0, 0)' && m.ativo[1] === 'rgb(6, 8, 10)', JSON.stringify(m.ativo));
    t(L + 'resumo: 3 cartões (Peso, Cintura, Quadril) na mesma linha', m.nt === 3 && m.tileTxt.join() === 'Peso,Cintura,Quadril' && m.cols === 3, JSON.stringify([m.tileTxt, m.cols]));
    t(L + 'cartão do resumo: respiro 12, cantos 12, rótulo 12/600, valor Barlow 22/600, variação 12/400', m.tile[0] === '12px' && m.tile[1] === '12px' && m.tile[2] === '1px' && m.tile[3][1] === '12px' && m.tile[3][2] === '600' && /Barlow/.test(m.tile[4][0]) && m.tile[4][1] === '22px' && m.tile[4][2] === '600' && m.tile[5][1] === '12px' && m.tile[5][2] === '400', JSON.stringify(m.tile));
    t(L + 'contagem 12/600 e botão Exportar CSV de 44 px (cantos 12, 13/500)', m.count[1] === '12px' && m.count[2] === '600' && /medições$/.test(m.count[3]) && m.csv[0] === 44 && m.csv[1] === '12px' && m.csv[2] === '13px' && m.csv[3] === '500' && m.csv[4] === 'Exportar CSV', JSON.stringify([m.count, m.csv]));
    t(L + 'lista: moldura de 18 px, 5 medições, linhas com respiro 12 × 14 e vão 10', m.lista[0] === '18px' && m.lista[1] === '1px' && m.nl === 5 && m.row.join() === '12px,14px,10px', JSON.stringify([m.lista, m.nl, m.row]));
    t(L + 'linha: data Barlow 17/600 com ano 12/400, peso Barlow 24/600 com "kg" 13/600', /Barlow/.test(m.hd[0]) && m.hd[1] === '17px' && m.hd[2] === '600' && m.hdy[1] === '12px' && m.hdy[2] === '400' && /Barlow/.test(m.pe[0]) && m.pe[1] === '24px' && m.pe[2] === '600' && m.pk[1] === '13px' && m.pk[2] === '600', JSON.stringify([m.hd, m.hdy, m.pe, m.pk]));
    t(L + 'variação do peso: 12/600 com "▲/▼ X kg"', m.dl && m.dl[0] === '12px' && m.dl[1] === '600' && /^[▲▼] [\d,]+ kg$/.test(m.dl[3]), JSON.stringify(m.dl));
    t(L + 'chips: pílula, respiro 3 × 8, 13/600, rótulo 12/400', m.kv[0] === '99px' && m.kv[1] === '3px' && m.kv[2] === '8px' && m.kv[3] === '13px' && m.kv[4] === '600' && m.kv[6][0] === '12px' && m.kv[6][1] === '400', JSON.stringify(m.kv));
    t(L + '"Mostrar mais N (restam M)": 44 px, cantos 12, 13/500', m.pager[0] === 44 && m.pager[1] === '12px' && m.pager[2] === '13px' && m.pager[3] === '500' && /^Mostrar mais \d+ \(restam \d+\)$/.test(m.pager[4]), JSON.stringify(m.pager));
    t(L + '"Ver tabela completa": recolhida, 44 px, 14/600, dica "todas as colunas" 12/600; a tabela guarda todas as medições', m.det[0] === false && m.det[1] === 44 && m.det[2] === '14px' && m.det[3] === '600' && m.det[4][0] === '12px' && m.det[4][1] === '600' && /^Ver tabela completa todas as colunas/.test(m.det[5]) && m.tbodyRows > 5, JSON.stringify(m.det) + ' linhas=' + m.tbodyRows);
    t(L + 'sem rolagem horizontal', m.over <= 0, m.over);
    // comportamento
    await p.click('#med-ordem [data-ord="peso"]'); await p.waitForTimeout(500);
    const o1 = await p.evaluate(() => ({ txt: document.querySelector('#med-ordem [data-ord="peso"]').textContent, pesos: [...document.querySelectorAll('#med-lista .hrw .hw .num')].map(e => parseFloat(e.textContent.replace(',', '.'))), th: document.querySelector('#tabela-medicoes th:nth-child(2)').getAttribute('aria-sort') }));
    t(L + 'ordenar por Peso: seta ▼, maior primeiro e cabeçalho da tabela acompanha', o1.txt === 'Peso ▼' && o1.pesos.every((v, i, a) => !i || a[i - 1] >= v) && o1.th === 'descending', JSON.stringify(o1));
    await p.click('#med-ordem [data-ord="peso"]'); await p.waitForTimeout(500);
    const o2 = await p.evaluate(() => ({ txt: document.querySelector('#med-ordem [data-ord="peso"]').textContent, pesos: [...document.querySelectorAll('#med-lista .hrw .hw .num')].map(e => parseFloat(e.textContent.replace(',', '.'))) }));
    t(L + 'tocar de novo inverte: seta ▲ e menor primeiro', o2.txt === 'Peso ▲' && o2.pesos.every((v, i, a) => !i || a[i - 1] <= v), JSON.stringify(o2));
    await p.click('#med-mais'); await p.waitForTimeout(400);
    const pg = await p.evaluate(() => ({ n: document.querySelectorAll('#med-lista .hrw').length, menos: !document.getElementById('med-menos').hidden }));
    t(L + '"Mostrar mais" acrescenta 5 e mostra "Mostrar menos"', pg.n > 5 && pg.n <= 10 && pg.menos, JSON.stringify(pg));
    await p.click('#med-menos'); await p.waitForTimeout(300);
    t(L + '"Mostrar menos" volta para 5', await p.evaluate(() => document.querySelectorAll('#med-lista .hrw').length) === 5);
    await p.evaluate(() => { document.querySelector('#med-tabela-det > summary').click(); }); await p.waitForTimeout(500);
    t(L + 'abrir "Ver tabela completa" mostra a tabela com as 7 colunas', await p.evaluate(() => { const e = document.getElementById('med-scroll'); return e.getBoundingClientRect().height > 40 && document.querySelectorAll('#tabela-medicoes thead th').length === 7; }));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
