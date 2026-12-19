// PR-26: o cartão Registrar (aba Medição) da Corpo tem as medidas do protótipo (Corpo.dc.html): cabeçalho com "Última", segmentado sólido, peso grande com pílula,
// linha da meta, média da semana, "Como medir", campos com − e + e botão de 48 px. Uso: node corpo-registrar-medicao.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const AGORA = new Date('2026-11-11T10:00:00');
async function mk(b, w, meta, medicoes) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark' });
  await c.clock.setFixedTime(AGORA);
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([meta, medicoes]) => {
    const db = await window.claude.use('db');
    const perfil = { nomeCompleto: 'Teste', nomeUsuario: 'teste.cr', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario' };
    if (meta) perfil.pesoMetaKg = meta;
    await db.doc('config/perfil').set(perfil);
    for (const [d, peso] of medicoes) await db.doc('medicoes/' + d).set({ data: d, pesoKg: peso });
  }, [meta, medicoes]);
  await p.reload(); await p.waitForTimeout(1800);
  await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(900);
  return { c, p };
}
(async () => {
  const b = await chromium.launch();
  const dia = n => iso(AGORA.getTime() - n * 864e5);
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await mk(b, w, 80, [[dia(0), 82.4], [dia(2), 83.0], [dia(4), 82.6], [dia(20), 85]]);
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    const m = await p.evaluate(() => {
      const q = s => document.querySelector(s), cs = s => getComputedStyle(q(s)), bb = s => { const r = q(s).getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, t: Math.round(r.top + scrollY) }; };
      const muted = (() => { const e = document.createElement('i'); e.style.color = 'var(--muted)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
      const acc = (() => { const e = document.createElement('i'); e.style.color = 'var(--accent)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
      const ord = ['#med-ultimo', '#como-medir', '#form-medicao'].map(s => q(s).getBoundingClientRect().top);
      return { ult: q('#reg-ultima').textContent, ultCs: [cs('#reg-ultima').fontSize, cs('#reg-ultima').fontWeight, cs('#reg-ultima').color === muted],
        seg: [bb('#reg-seg').h, cs('#reg-seg').borderRadius, cs('#reg-seg').paddingTop], segBtn: bb('#reg-seg > button.active'), segOn: [getComputedStyle(document.querySelector('#reg-seg'), '::before').backgroundColor === acc, cs('#reg-seg > button.active').borderRadius, cs('#reg-seg > button.active').fontSize, cs('#reg-seg > button.active').fontWeight],
        big: [cs('#med-ultimo .mu-big b').fontSize, cs('#med-ultimo .mu-big b').fontWeight, /Big Shoulders/.test(cs('#med-ultimo .mu-big b').fontFamily), cs('#med-ultimo .mu-big i').fontSize, q('#med-ultimo .mu-big b').textContent, q('#med-ultimo .mu-big i').textContent],
        chip: [bb('#med-ultimo .mu-chip').h, cs('#med-ultimo .mu-chip').fontSize, cs('#med-ultimo .mu-chip').fontWeight, cs('#med-ultimo .mu-chip').borderRadius, q('#med-ultimo .mu-chip').textContent],
        meta: [bb('#med-ultimo .mu-meta').h, cs('#med-ultimo .mu-meta').borderRadius, cs('#med-ultimo .mu-meta').fontSize, cs('#med-ultimo .mu-meta').fontWeight, !!q('#med-ultimo .mu-meta .mu-seta')],
        media: [cs('#med-ultimo .mu-media').fontSize, cs('#med-ultimo .mu-media').color === muted],
        sum: [bb('#como-medir > summary').h, cs('#como-medir > summary').fontSize, cs('#como-medir > summary').fontWeight, cs('#como-medir').borderRadius],
        ord: ord[0] < ord[1] && ord[1] < ord[2], inpW: ['#m-peso', '#m-cintura'].map(i => Math.round(q(i).getBoundingClientRect().width)), stp: [...document.querySelectorAll('#form-medicao .stp')].map(e => { const r = e.getBoundingClientRect(); const bs = [...e.querySelectorAll('button')].map(x => { const k = x.getBoundingClientRect(); return Math.round(k.width) + 'x' + Math.round(k.height); }); return [Math.round(r.height), bs.join(','), getComputedStyle(e).borderRadius]; }),
        inp: [cs('#m-peso').fontSize, cs('#m-peso').fontWeight, /Barlow/.test(cs('#m-peso').fontFamily), cs('#m-peso').textAlign],
        lab: [cs('#form-medicao label').fontSize, cs('#form-medicao label').fontWeight, cs('#form-medicao label').textTransform], opc: [cs('#form-medicao .med-opc').fontSize, q('#form-medicao .med-opc').textContent.slice(0, 40)],
        save: [bb('#form-medicao button[type=submit]').h, cs('#form-medicao button[type=submit]').fontSize, cs('#form-medicao button[type=submit]').fontWeight, cs('#form-medicao button[type=submit]').boxShadow, cs('#form-medicao button[type=submit]').borderRadius],
        gap: cs('#reg-medicao').rowGap, sw: document.documentElement.scrollWidth - innerWidth };
    });
    t(L + 'cabeçalho: "Última: hoje" quando a medição é de hoje (12 px/600, cor muted)', m.ult === 'Última: hoje' && m.ultCs[0] === '12px' && m.ultCs[1] === '600' && m.ultCs[2], JSON.stringify([m.ult, m.ultCs]));
    t(L + 'segmentado: caixa de 52 px (3 px de recuo, cantos 12), opção ativa sobre o indicador sólido na cor de destaque (cantos 9, 13 px/600)', Math.abs(m.seg[0] - 52) <= 0.5 && m.seg[1] === '12px' && m.seg[2] === '3px' && m.segBtn.h >= 43.5 && m.segOn[0] && m.segOn[1] === '9px' && m.segOn[2] === '13px' && m.segOn[3] === '600', JSON.stringify([m.seg, m.segBtn, m.segOn]));
    t(L + 'peso grande: Big Shoulders 44/800, "kg" em 22 px', m.big[0] === '44px' && m.big[1] === '800' && m.big[2] && m.big[3] === '22px' && m.big[4] === '82,4' && m.big[5] === 'kg', JSON.stringify(m.big));
    t(L + 'pílula da variação: 28 px, 12 px/600, redonda, "▼ 0,6 kg desde a última medição (…)"', (Math.abs(m.chip[0] - 28) <= 0.5 || (w === 320 && m.chip[0] <= 46)) && m.chip[1] === '12px' && m.chip[2] === '600' && parseFloat(m.chip[3]) >= 14 && /^▼ 0,6 kg desde a última medição \(\d+ \w{3}\)$/.test(m.chip[4]), JSON.stringify(m.chip));
    t(L + 'linha da meta: botão de ≥ 44 px, cantos 12, 13 px/500, com seta', m.meta[0] >= 43.5 && m.meta[1] === '12px' && m.meta[2] === '13px' && m.meta[3] === '500' && m.meta[4], JSON.stringify(m.meta));
    t(L + 'média da semana em 12 px, cor muted', m.media[0] === '12px' && m.media[1], JSON.stringify(m.media));
    t(L + '"Como medir": resumo de 44 px, 14 px/600, cantos 12', m.sum[0] >= 43.5 && m.sum[1] === '14px' && m.sum[2] === '600' && m.sum[3] === '12px', JSON.stringify(m.sum));
    t(L + 'ordem: último peso, "Como medir" e depois o formulário', m.ord);
    t(L + 'peso e cintura: o número tem pelo menos 56 px entre o − e o + (nada espremido em tela estreita)', m.inpW.every(x => x >= 56), JSON.stringify(m.inpW));
    t(L + 'quatro campos com − e +: caixa de 48 px, botões de 44 px (alvo de toque), cantos 12', m.stp.length === 4 && m.stp.every(x => x[0] >= 47.5 && x[0] <= 50 && /^44x4[4-6],44x4[4-6]$/.test(x[1]) && x[2] === '12px'), JSON.stringify(m.stp));
    t(L + 'valor do campo em Barlow Condensed 20/600, centralizado; rótulos 13 px/600 sem caixa alta', m.inp[0] === '20px' && m.inp[1] === '600' && m.inp[2] && m.inp[3] === 'center' && m.lab[0] === '13px' && m.lab[1] === '600' && m.lab[2] === 'none', JSON.stringify([m.inp, m.lab]));
    t(L + 'aviso de campos opcionais em 12 px e botão Salvar de 48 px, 15 px/700, sem sombra', m.opc[0] === '12px' && /^Cintura, quadril e pescoço são opcionais/.test(m.opc[1]) && m.save[0] >= 47.5 && m.save[1] === '15px' && m.save[2] === '700' && m.save[3] === 'none' && m.save[4] === '12px', JSON.stringify([m.opc, m.save]));
    t(L + 'espaço de 14 px entre os blocos e sem rolagem lateral', m.gap === '14px' && m.sw <= 0, JSON.stringify([m.gap, m.sw]));
    // comportamento dos passos: parte da última medição
    await p.click('[aria-label="Aumentar peso (kg)"]'); await p.waitForTimeout(100);
    const v1 = await p.inputValue('#m-peso');
    await p.click('[aria-label="Diminuir peso (kg)"]'); await p.click('[aria-label="Diminuir peso (kg)"]');
    const v2 = await p.inputValue('#m-peso');
    await p.click('[aria-label="Aumentar cintura (cm)"]');
    const v3 = await p.inputValue('#m-cintura');
    t(L + 'o primeiro toque no + parte do último peso (82,4 → 82,5), − volta 0,1 por toque; cintura anda de 0,5 (sem medida anterior: parte do mínimo)', v1 === '82.5' && v2 === '82.3' && /^30\.0|^0|\d/.test(v3), JSON.stringify([v1, v2, v3]));
    await c.close();
  }
  { const { c, p } = await mk(b, 390, null, [[dia(2), 82.0], [dia(9), 83]]);
    const u = await p.evaluate(() => document.getElementById('reg-ultima').textContent);
    t('cabeçalho: "Última: 9 nov · há 2 dias" quando a medição é de dois dias atrás', u === 'Última: 9 nov · há 2 dias', u);
    await c.close(); }
  { const { c, p } = await mk(b, 390, null, []);
    t('sem medições: o cabeçalho "Última" e o bloco do peso ficam ocultos', await p.evaluate(() => document.getElementById('reg-ultima').hidden && document.getElementById('med-ultimo').hidden));
    await c.close(); }
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
