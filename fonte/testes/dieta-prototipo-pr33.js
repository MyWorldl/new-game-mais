// PR-33: Dieta › Metas igual ao protótipo (Dieta.dc.html): cartões Calorias e macros e Meta de peso (padding/raio/título Work Sans 16/600 com barrinha 3 × 16),
// seletor de objetivo em 3 botões de 44 px com o ativo em lima, anel de 140 px com a lista ao lado, cores azul/âmbar/rosa das macros (sem fundo nos arcos do SVG),
// tabela de distribuição com barras, "Como calculamos" com 3 indicadores e "TDEE N kcal" no resumo, links de origem com seta, Meta de peso com anel e caixa da estimativa,
// ritmo real com selo da faixa e proteína com o visual do protótipo. Uso: node dieta-prototipo-pr33.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
const preparar = async p => {
  await p.evaluate(async () => { const db = await window.claude.use('db'); const d = await db.doc('config/perfil').get(); const v = (d && d.data) ? d.data() : d; await db.doc('config/perfil').set(Object.assign({}, v || {}, { pesoMetaKg: 68 })); });
  await p.reload(); await p.waitForTimeout(1800);
  await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(1500);
  await p.evaluate(() => { const b = document.querySelector('#seg-objetivo [data-v=superavit]'); if (b) b.click(); }); await p.waitForTimeout(800);
};
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await preparar(p);
    const m = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rgb = s => cs(q(s)).backgroundColor;
      const card = id => { const e = document.getElementById(id), s = cs(e), h = e.querySelector('h2'), hs = cs(h), b4 = cs(h, '::before'); return { pad: s.paddingLeft, rad: s.borderTopLeftRadius, fam: hs.fontFamily.split(',')[0].replace(/"/g, ''), fs: hs.fontSize, fw: hs.fontWeight, bw: b4.width, bh: b4.height }; };
      const seg = [...document.querySelectorAll('#seg-objetivo > button')].map(x => { const r = x.getBoundingClientRect(); return { h: Math.round(r.height), act: x.classList.contains('active') || x.getAttribute('aria-pressed') === 'true', bg: cs(x).backgroundColor, over: x.scrollWidth > x.clientWidth + 1 }; });
      const ring = q('#dieta-anel .da-anel'), lista = q('#dieta-anel .da-info'), rr = ring && ring.getBoundingClientRect(), lr = lista && lista.getBoundingClientRect();
      const arcos = ['p', 'c', 'g'].map(k => { const a = q('#dieta-anel .da-arco.da-' + k); return a ? [cs(a).stroke, cs(a).backgroundColor] : null; });
      const sw = ['p', 'c', 'g'].map(k => { const a = q('#dieta-calc .da-sw.da-' + k); return a ? cs(a).backgroundColor : null; });
      const barras = [...document.querySelectorAll('#macro-table .pb i')].map(i => cs(i).backgroundColor);
      const como = document.getElementById('dieta-como'), sum = como.querySelector('summary');
      const srcl = [...document.querySelectorAll('#dieta-calc .srcl, #dieta-meta .srcl')].map(a => [a.tagName, !!a.querySelector('svg.srcl-ch'), a.textContent.trim()]);
      const mr = q('#dieta-meta .metaring-svg'), mrr = mr && mr.getBoundingClientRect();
      const selo = q('#dieta-meta .ajuste-selo'), taxa = q('#dieta-meta .ajuste-rate');
      const prot = q('#dieta-proteina');
      return {
        calc: card('dieta-calc'), meta: card('dieta-meta'), seg, anelW: rr && Math.round(rr.width), esq: rr && lr && lr.left >= rr.right - 1, arcos, sw, barras,
        comoAberto: como.open, comoInd: como.querySelectorAll('.indic-item').length, comoSum: (document.getElementById('dieta-calc-sum') || {}).textContent, comoTxt: como.textContent, srcl,
        metaAnel: mrr && Math.round(mrr.width), selo: selo && [selo.textContent.trim(), selo.className], taxaFont: taxa && cs(taxa).fontFamily.split(',')[0].replace(/"/g, ''), protSum: prot && Math.round(prot.querySelector('summary').getBoundingClientRect().height), protRad: prot && cs(prot).borderTopLeftRadius,
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    const largo = w >= 380;
    t(L + 'Calorias e macros: raio 22' + (largo ? ' e respiro 20' : ' e respiro 14'), m.calc.rad === '22px' && m.calc.pad === (largo ? '20px' : '14px'), JSON.stringify(m.calc));
    t(L + 'Meta de peso: raio 18 e respiro 20', m.meta.rad === '18px' && m.meta.pad === '20px', JSON.stringify(m.meta));
    t(L + 'títulos dos dois cartões: Work Sans 16/600 com barrinha 3 × 16', [m.calc, m.meta].every(x => x.fam === 'Work Sans' && x.fs === '16px' && x.fw === '600' && x.bw === '3px' && x.bh === '16px'), JSON.stringify([m.calc, m.meta]));
    t(L + 'objetivo: 3 botões de 44 px, só o ativo com fundo de destaque, texto inteiro', m.seg.length === 3 && m.seg.every(x => x.h >= 44 && !x.over) && m.seg.filter(x => x.act).length === 1 && m.seg.filter(x => x.bg !== 'rgba(0, 0, 0, 0)').length === 1, JSON.stringify(m.seg));
    t(L + 'anel de 140 px' + (w >= 380 ? ' com a lista ao lado' : ''), m.anelW === 140 && (w < 380 || m.esq), JSON.stringify([m.anelW, m.esq]));
    t(L + 'macros em azul, âmbar e rosa: arcos, bolinhas e barras iguais', m.arcos.every(Boolean) && m.arcos.every((a, i) => a[0] === m.sw[i]) && m.arcos.every(a => a[1] === 'rgba(0, 0, 0, 0)') && m.barras.length === 3 && m.barras.every((x, i) => x === m.sw[i]) && new Set(m.sw).size === 3 && m.sw[0] === 'rgb(90, 169, 255)', JSON.stringify([m.arcos, m.sw, m.barras]));
    t(L + 'Como calculamos: fechado, 3 indicadores (sem "Meta calórica") e resumo "TDEE N kcal"', !m.comoAberto && m.comoInd === 3 && /^TDEE [\d.]+ kcal$/.test(m.comoSum || '') && !/Meta calórica/.test(m.comoTxt), JSON.stringify([m.comoAberto, m.comoInd, m.comoSum]));
    t(L + 'links de origem viram botões com seta (Peso vem de Corpo; Meta definida no Perfil)', m.srcl.length >= 2 && m.srcl.every(x => x[1]) && m.srcl.some(x => /Corpo/.test(x[2])) && m.srcl.some(x => /Perfil/.test(x[2])), JSON.stringify(m.srcl));
    t(L + 'Meta de peso: anel de 7 rem (112 px)', m.metaAnel === 112, m.metaAnel);
    t(L + 'ritmo real: selo de aviso ("Abaixo da faixa" ou, acima de 1%/semana, "Ritmo fora do comum") e taxa em Big Shoulders', !!m.selo && /Abaixo da faixa|Ritmo fora do comum/.test(m.selo[0]) && /warn/.test(m.selo[1]) && m.taxaFont === 'Big Shoulders Display', JSON.stringify([m.selo, m.taxaFont]));
    t(L + 'proteína: cabeçalho de 52 px e raio 18', m.protSum === 52 && m.protRad === '18px', JSON.stringify([m.protSum, m.protRad]));
    t(L + 'sem rolagem horizontal', m.over <= 0, m.over);
    await p.evaluate(() => { document.getElementById('dieta-como').open = true; }); await p.waitForTimeout(300);
    const a = await p.evaluate(() => { const g = [...document.querySelectorAll('#dieta-como .indic-item')].map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }); return { g, hint: [...document.querySelectorAll('#dieta-como .indic-item .hint')].length }; });
    t(L + 'Como calculamos aberto: 3 indicadores na mesma linha, cada um com a dica', a.g.length === 3 && a.g.every(x => x[1] === a.g[0][1]) && a.hint === 3, JSON.stringify(a));
    await c.close();
  }
  // estado vazio e paletas/modos: anel some sem perfil e a Dieta passa no axe AA
  if (axeSrc) {
    const { c, p } = await abre(b, 390, 'dark'); await preparar(p);
    const cenarios = [['jogo escuro', {}], ['rosa claro', { game: 'off', tema: 'rosa', modo: 'claro' }], ['azul escuro', { game: 'off', tema: 'azul', modo: 'escuro' }]];
    for (const [nome, cfg] of cenarios) {
      await p.evaluate(cfg => { const el = document.documentElement; if (cfg.tema) { el.dataset.game = cfg.game; el.dataset.tema = cfg.tema; el.dataset.modo = cfg.modo; } else { el.dataset.game = 'on'; el.removeAttribute('data-tema'); el.removeAttribute('data-modo'); } document.getElementById('dieta-como').open = true; }, cfg); await p.waitForTimeout(700);
      if (!(await p.evaluate(() => typeof axe !== 'undefined'))) await p.evaluate(axeSrc);
      const res = await p.evaluate(async () => { const r = await axe.run(document.getElementById('view-dieta'), { runOnly: ['color-contrast', 'button-name', 'aria-allowed-attr'] }); return r.violations.flatMap(x => x.nodes.map(n => x.id + ' ' + n.target.join(' '))); });
      t('axe AA em Calorias e macros / Meta de peso (' + nome + ')', res.length === 0, res.slice(0, 3).join(' | '));
    }
    await c.close();
  } else t('axe disponível', false, 'axe-core não encontrado em $SP/axe');
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
