// PR-24: "Seu ritmo", "Registros de hoje", os quatro números e "Ver mais" da Hoje têm a estrutura do protótipo
// (Main.dc.html #ritmo, #registros, .k4 e o cartão "Ver mais" com o Ranking dentro). Uso: node hoje-prototipo-pr24.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 360) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ', desk = w >= 900;
    const { c, p } = await abre(b, w, 'dark', true);
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(async () => {
      const db = await window.claude.use('db'); const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom','seg','ter','qua','qui','sex','sab'][d.getDay()];
      const ex = (n, s) => ({ nome: n, series: s, reps: '8-12', metaReps: s * 10, musculos: ['costas'] });
      await db.doc('rotina/' + k).set({ nome: 'E · Costas e Bíceps', ativo: true, exercicios: [ex('A', 4), ex('B', 4), ex('C', 3)] });
      await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
      const ant = x => { const e = new Date(d.getTime() - x * 86400000); return e.getFullYear() + '-' + pad(e.getMonth() + 1) + '-' + pad(e.getDate()); };
      await db.doc('checkins/' + ant(20)).set({ data: ant(20), dia: 'seg', concluido: false, cargas: { 'Puxada frontal': 52.5 } });
      await db.doc('checkins/' + ant(2)).set({ data: ant(2), dia: 'qua', concluido: false, cargas: { 'Puxada frontal': 55 } });
    });
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-painel').click(); }); await p.waitForTimeout(900);

    // ---- Seu ritmo ----
    const r = await p.evaluate(() => {
      const e = document.getElementById('hoje-ritmo'), cs = getComputedStyle(e), g = getComputedStyle(document.getElementById('ritmo-grid'));
      const cel = [...e.querySelectorAll('.ritmo-c')], big = cel.map(c => getComputedStyle(c.querySelector('.ritmo-big'))), tx = getComputedStyle(cel[0].querySelector('.ritmo-tx'));
      const y = cel.map(c => Math.round(c.getBoundingClientRect().top));
      return { vis: !e.hidden, pad: cs.paddingTop + ' ' + cs.paddingLeft, n: cel.length, fs: big.map(x => x.fontSize), fam: /Big Shoulders/.test(big[0].fontFamily), cor2: big[1].color !== big[0].color, txfs: tx.fontSize, cols: g.gridTemplateColumns.split(' ').length, mesmaLinha: new Set(y).size === 1, hint: e.querySelector('.hint').textContent, fecho: document.getElementById('ritmo-fecho').textContent, c2: cel[1].innerText.replace(/\s+/g, ' ') };
    });
    t(L + 'Seu ritmo: cartão de 20 px, três números de 38 px em Big Shoulders e frase de 13 px', r.vis && r.pad === '20px 20px' && r.n === 3 && r.fs.every(f => f === '38px') && r.fam && r.txfs === '13px', JSON.stringify(r));
    t(L + 'Seu ritmo: ' + (desk ? 'três colunas lado a lado' : 'uma coluna no celular') + ', o 2º número em destaque, legenda "Comparado só com você mesmo"', (desk ? (r.cols === 3 && r.mesmaLinha) : (r.cols === 1 && !r.mesmaLinha)) && r.cor2 && r.hint === 'Comparado só com você mesmo', JSON.stringify({ cols: r.cols, linha: r.mesmaLinha, cor2: r.cor2 }));
    t(L + 'Seu ritmo: ganho de carga real (Puxada frontal 52,5 → 55 kg) e frase final "Sem comparar com ninguém."', /^\+2,5 kg na carga de Puxada frontal em \d semanas? \(52,5 → 55 kg\)\.$/.test(r.c2) && /Sem comparar com ninguém\.$/.test(r.fecho), r.c2 + ' | ' + r.fecho);

    // ---- Registros de hoje ----
    const g = await p.evaluate(() => {
      const e = document.getElementById('hoje-registros'), cs = getComputedStyle(e), ln = [...e.querySelectorAll('.reg-linha')], bx = ln.map(l => l.querySelector('.reg-box').getBoundingClientRect());
      const y = ln.map(l => Math.round(l.getBoundingClientRect().top)), rod = getComputedStyle(e.querySelector('.reg-rodape')).display;
      return { pad: cs.paddingTop + ' ' + cs.paddingLeft, n: ln.length, h: ln.map(l => Math.round(l.getBoundingClientRect().height)), box: bx.map(x => Math.round(x.width)), rot: ln.map(l => l.querySelector('.reg-rot').textContent), ph: ln.map(l => l.querySelector('input').placeholder), mesmaLinha: new Set(y).size === 1, rod, hint: e.querySelector('.hint').textContent, brd: getComputedStyle(ln[0]).borderTopWidth, raio: getComputedStyle(ln[0]).borderTopLeftRadius };
    });
    t(L + 'Registros: três linhas (Sono, Passos, Cárdio) de 60 px com caixa de 28 px, borda de 1 px e raio 12', g.n === 3 && g.rot.join() === 'Sono,Passos,Cárdio' && g.h.every(h => h >= 60) && g.box.every(x => x === 28) && g.brd === '1px' && g.raio === '12px' && g.pad === '20px 20px', JSON.stringify(g));
    t(L + 'Registros: ' + (desk ? 'lado a lado' : 'empilhadas') + ', cada uma com "REGISTRAR" e legenda do protótipo; Salvar escondido sem nada novo', (desk ? g.mesmaLinha : !g.mesmaLinha) && g.ph.every(x => x === 'Registrar') && g.rod === 'none' && g.hint === 'Opcional: não vale XP nem mexe na sequência', JSON.stringify(g));
    await p.fill('#rh-passos', '8000'); await p.waitForTimeout(450);
    const cx = await p.evaluate(() => { const l = document.getElementById('rh-passos').closest('.reg-linha'), bx = l.querySelector('.reg-box'), sv = l.querySelector('.reg-box svg'); return { fundo: getComputedStyle(bx).backgroundColor, ck: getComputedStyle(sv).opacity, rod: getComputedStyle(document.querySelector('#hoje-registros .reg-rodape')).display, btn: Math.round(document.getElementById('rh-salvar').getBoundingClientRect().height), outra: getComputedStyle(document.getElementById('rh-sono').closest('.reg-linha').querySelector('.reg-box svg')).opacity }; });
    t(L + 'Registros: preencher marca a caixa com ✓ e mostra o botão Salvar (≥44 px); as outras linhas ficam vazias', cx.ck === '1' && cx.outra === '0' && cx.rod !== 'none' && cx.btn >= 44 && cx.fundo !== 'rgba(0, 0, 0, 0)', JSON.stringify(cx));
    await p.fill('#rh-passos', '');

    // ---- números rápidos ----
    const q = await p.evaluate(() => {
      const el = [...document.querySelectorAll('#quick-stats > .stat-v2')], cs = getComputedStyle(el[0]), top = el.map(x => x.querySelector('.stat-v2-top')), ic = el.map(x => getComputedStyle(x.querySelector('.stat-v2-ic')));
      const x = el.map(e => Math.round(e.getBoundingClientRect().left)), v = getComputedStyle(el[0].querySelector('.value')), tr = getComputedStyle(el[0].querySelector('.stat-v2-trend')), br = getComputedStyle(el[0], '::before');
      const kids = [...el[0].children].map(c => c.className);
      return { n: el.length, pad: cs.paddingTop + ' ' + cs.paddingRight + ' ' + cs.paddingBottom + ' ' + cs.paddingLeft, ic: ic.map(i => i.width + '/' + i.height), verde: ic[0].color === ic[3].color && ic[1].color === ic[2].color && ic[0].color !== ic[1].color, topo: top.every(t => t.children.length === 2 && t.children[0].classList.contains('stat-v2-ic') && t.children[1].classList.contains('eyebrow')), fs: v.fontSize, fam: v.fontFamily.split(',')[0], tfs: tr.fontSize, tbrd: tr.borderTopWidth, tpad: tr.paddingTop, barra: br.width + ' ' + br.top + ' ' + br.bottom, cols: new Set(x).size, kids, gap: parseFloat(getComputedStyle(document.getElementById('quick-stats')).columnGap), bl: cs.borderLeftColor === cs.borderTopColor };
    });
    t(L + 'Números: quatro cartões com padding 16 16 16 18, ícone de 28 px, ícones verde/âmbar alternados, ícone e rótulo na primeira linha', q.n === 4 && q.pad === '16px 16px 16px 18px' && q.ic.every(i => i === '28px/28px') && q.verde && q.topo, JSON.stringify(q));
    t(L + 'Números: valor de 42 px em Barlow Condensed, nota de 12 px com filete e 8 px de respiro, barra lateral de 3 px, ' + (desk ? '4 colunas' : '2 colunas') + ', espaço de 16 px', q.fs === '42px' && /Barlow Condensed/.test(q.fam) && q.tfs === '12px' && q.tbrd === '1px' && q.tpad === '8px' && /^3px 10px 10px$/.test(q.barra) && q.cols === (desk ? 4 : 2) && q.gap === 16 && q.bl && q.kids.map(k => k.split(' ')[0]).join('|') === 'stat-v2-top|value|stat-v2-trend', JSON.stringify(q));

    // ---- Ver mais ----
    const vm = await p.evaluate(() => {
      const d = document.getElementById('cc-vermais'), s = d.querySelector(':scope > summary'), cs = getComputedStyle(d), ss = getComputedStyle(s), h = s.getBoundingClientRect().height, rk = document.getElementById('hoje-ranking');
      return { pad: cs.paddingTop, raio: cs.borderTopLeftRadius, brd: cs.borderTopWidth, sumH: Math.round(h), sumPad: ss.paddingLeft, hint: s.querySelector('.hint').textContent, rankDentro: !!rk && d.contains(rk), rankFilhoDireto: rk && rk.parentElement.id === 'view-painel', corpo: !!d.querySelector(':scope > .vm-corpo'), sumBorda: ss.borderTopWidth, aberto: d.open };
    });
    t(L + 'Ver mais: um cartão só (borda de 1 px, raio 18) com título de 56 px, legenda "resumo, recordes e ranking" e o Ranking dentro', vm.pad === '0px' && vm.raio === '18px' && vm.brd === '1px' && vm.sumH >= 56 && vm.sumPad === '20px' && vm.hint === 'resumo, recordes e ranking' && vm.rankDentro && !vm.rankFilhoDireto && vm.corpo && vm.sumBorda === '0px', JSON.stringify(vm));
    await p.click('#cc-vermais > summary'); await p.waitForTimeout(500);
    const ab = await p.evaluate(() => { const d = document.getElementById('cc-vermais'), c = d.querySelector('.vm-corpo'), cs = getComputedStyle(c), r = c.getBoundingClientRect(), dr = d.getBoundingClientRect(); return { aberto: d.open, pad: cs.paddingTop + ' ' + cs.paddingLeft + ' ' + cs.paddingBottom, gap: cs.rowGap, dentro: r.left >= dr.left && r.right <= dr.right + 0.5, sw: document.documentElement.scrollWidth - innerWidth }; });
    t(L + 'Ver mais aberto: corpo com padding 4 20 20 e 16 px entre os blocos, sem rolagem lateral', ab.aberto && ab.pad === '4px 20px 20px' && ab.gap === '16px' && ab.dentro && ab.sw <= 0, JSON.stringify(ab));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
