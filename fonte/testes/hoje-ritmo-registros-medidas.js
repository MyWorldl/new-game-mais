// PR-24: "Seu ritmo", "Registros de hoje", da Hoje têm a estrutura do protótipo
// (Main.dc.html #ritmo, #registros). Uso: node hoje-ritmo-registros-medidas.js http://localhost:8791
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
    await p.evaluate(() => { const b = document.querySelector('#hoje-registros .reg-toggle'); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); }); await p.waitForTimeout(200);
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

    // ---- o que saiu da Hoje (mora em Corpo e Treino) ----
    const fora = await p.evaluate(() => ({ nums: !!document.getElementById('quick-stats'), vm: !!document.getElementById('cc-vermais'), rk: !!document.getElementById('hoje-ranking'), graf: !!document.getElementById('weight-chart'), nosTreino: ['cc-peso', 'cc-recordes', 'last-week-recap'].every(id => { const e = document.getElementById(id); return e && e.closest('#view-treino') && e.dataset.sub === 'progresso'; }), naHoje: ['cc-peso', 'cc-recordes', 'last-week-recap'].some(id => { const e = document.getElementById(id); return e && e.closest('#view-painel'); }) }));
    t(L + 'Hoje sem números rápidos, sem "Ver mais", sem ranking e sem gráfico de peso; resumo dos meses, recordes e recado da semana estão em Treino › Progresso', !fora.nums && !fora.vm && !fora.rk && !fora.graf && fora.nosTreino && !fora.naHoje, JSON.stringify(fora));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
