// PR-32: Corpo › Histórico › Fotos igual ao protótipo (Corpo.dc.html): contagem + "Adicionar foto", "Comparar" (Antes/Depois), "Como mostrar as fotos" e linha do tempo em 3 colunas;
// ordem da Corpo = Registrar → Composição → Evolução → Histórico, e os extras do app (4 números, hábitos, músculos) ficam DEPOIS do Histórico.
// Uso: SP=... node corpo-historico-fotos.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const isoDe = n => { const x = new Date(Date.now() - n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const semear = (p, fotos) => p.evaluate(async fotos => {
  const db = await window.claude.use('db');
  const mk = (txt, cor, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '60px sans-serif'; g.fillText(txt, 30, h / 2); return c.toDataURL('image/png'); };
  for (let i = 0; i < fotos.length; i++) await db.doc('fotos/f' + i).set({ iso: fotos[i], criadoEm: 1000 + i, localUrl: mk('Foto ' + (i + 1), ['#345', '#543', '#354'][i % 3], 600, 800) });
}, fotos);
const irFotos = async p => {
  await p.evaluate(() => { document.getElementById('tab-corpo').click(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const bn = document.querySelector('.bottomnav'); if (bn) bn.style.display = 'none'; const d = document.getElementById('historico-card'); d.open = true; document.querySelector('[data-hist=fotos]').click(); }); await p.waitForTimeout(700);
};
(async () => {
  const b = await chromium.launch();
  const antiga = isoDe(300), meio = isoDe(40), recente = isoDe(5);
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    // ---- ordem dos cartões e extras depois do Histórico
    let { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => { document.getElementById('tab-corpo').click(); }); await p.waitForTimeout(1500);
    const ord = await p.evaluate(() => {
      const pos = id => { const e = document.getElementById(id); return e ? e.getBoundingClientRect().top + scrollY : null; };
      const ids = ['registrar-card', 'comp-card', 'evolucao-card', 'historico-card', 'corpo-kpis', 'habitos-card', 'musculos-card'];
      const dom = ids.map(id => document.getElementById(id)); const seq = dom.every((e, i) => !i || !!(dom[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
      return { seq, tops: ids.map(pos), ext: !!document.getElementById('corpo-extras').contains(document.getElementById('corpo-kpis')) && document.getElementById('corpo-extras').contains(document.getElementById('musculos-card')) };
    });
    t(L + 'ordem: Registrar → Composição → Evolução → Histórico → (extras) 4 números → Hábitos → Músculos', ord.seq && ord.ext, JSON.stringify(ord));
    await c.close();

    // ---- sem fotos
    ({ c, p } = await abre(b, w, 'dark')); await irFotos(p);
    const v = await p.evaluate(() => {
      const vis = id => { const e = document.getElementById(id); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; };
      const bt = document.getElementById('btn-add-foto'), r = bt.getBoundingClientRect(), s = getComputedStyle(bt), vz = document.getElementById('fotos-vazio');
      return { info: document.getElementById('fotos-info').textContent.trim(), btn: bt.textContent.trim(), h: Math.round(r.height), fs: s.fontSize, fw: s.fontWeight, rad: s.borderRadius, ic: Math.round(bt.querySelector('svg').getBoundingClientRect().width), note: document.querySelector('#hist-fotos .fo-note').textContent.trim(), vazio: vis('fotos-vazio'), vtxt: vz.textContent.replace(/\s+/g, ' '), vb: getComputedStyle(vz).borderTopStyle, cmp: vis('foto-cmp'), fit: vis('fotos-fit-row'), linha: vis('fotos-linha'), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'sem fotos: "Nenhuma foto" + botão Adicionar foto (44 px, 13/500, câmera de 16)', v.info === 'Nenhuma foto' && v.btn === 'Adicionar foto' && v.h >= 44 && v.fs === '13px' && v.fw === '500' && v.rad === '12px' && v.ic === 16, JSON.stringify(v));
    t(L + 'sem fotos: nota "Mesmo ângulo, mesma luz…" e estado vazio tracejado com o convite', /^Mesmo ângulo, mesma luz, intervalos regulares: é o complemento visual das suas medições\.$/.test(v.note) && v.vazio && v.vb === 'dashed' && /Nenhuma foto ainda/.test(v.vtxt) && /Tire a primeira/.test(v.vtxt), JSON.stringify(v));
    t(L + 'sem fotos: sem comparador, sem "Como mostrar" e sem linha do tempo; sem rolagem lateral', !v.cmp && !v.fit && !v.linha && v.over <= 0, JSON.stringify(v));
    await c.close();

    // ---- com fotos
    ({ c, p } = await abre(b, w, 'dark')); await semear(p, [antiga, meio, recente]); await p.reload(); await p.waitForTimeout(1800); await irFotos(p);
    const f = await p.evaluate(() => {
      const r = e => { const x = e.getBoundingClientRect(); return { w: x.width, h: x.height, l: x.left, t: x.top }; };
      const grid = document.getElementById('fotos-grid'), gs = getComputedStyle(grid), phs = [...grid.querySelectorAll('.ph')];
      const th = phs[0].querySelector('.th'), ths = getComputedStyle(th), tr = r(th);
      const cmp = document.getElementById('foto-cmp');
      const seg = [...document.querySelectorAll('#fotos-encaixe > button')];
      return {
        info: document.getElementById('fotos-info').textContent.trim(),
        cols: gs.gridTemplateColumns.split(' ').length, gap: gs.columnGap, n: phs.length, ladoLado: new Set(phs.map(x => Math.round(r(x).t))).size,
        thAsp: Math.round(tr.w / tr.h * 100) / 100, thRad: ths.borderTopLeftRadius, thBorda: ths.borderTopWidth,
        datas: phs.map(x => x.querySelector('b.num').textContent.trim()), pesos: phs.map(x => x.querySelector('.hint').textContent.trim()),
        dataFs: getComputedStyle(phs[0].querySelector('b.num')).fontSize,
        cmpVis: !cmp.hidden, seg: seg.map(x => [x.textContent.trim(), x.getAttribute('aria-pressed'), Math.round(x.getBoundingClientRect().height)]),
        dica: document.getElementById('fotos-fit-hint').textContent.trim(), over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        rm: r(phs[0].querySelector('.rm')), rmi: r(phs[0].querySelector('.rmi')), zm: r(phs[0].querySelector('.zm'))
      };
    });
    t(L + 'com fotos: "3 fotos · última em DD mmm" (dia com zero à esquerda)', /^3 fotos · última em \d{2} [a-z]{3}$/.test(f.info), f.info);
    t(L + 'linha do tempo: 3 colunas, vão 10, miniaturas 3:4 com cantos 12 e borda 2, lado a lado', f.cols === 3 && f.gap === '10px' && f.ladoLado === 1 && f.thAsp === 0.75 && f.thRad === '12px' && f.thBorda === '2px', JSON.stringify([f.cols, f.gap, f.ladoLado, f.thAsp, f.thRad, f.thBorda]));
    t(L + 'cada foto mostra "DD mmm" (16 px) e o peso da época ("sem peso" antes da 1ª medição)', f.datas.every(d => /^\d{2} [a-z]{3}$/.test(d)) && f.dataFs === '16px' && f.pesos[0] === 'sem peso' && /^\d+,\d kg$/.test(f.pesos[1]) && /^\d+,\d kg$/.test(f.pesos[2]), JSON.stringify([f.datas, f.pesos, f.dataFs]));
    t(L + '"Como mostrar as fotos": Preencher (marcado) e Foto inteira, botões de 36 px, com a explicação', f.seg.length === 2 && f.seg[0][0] === 'Preencher' && f.seg[0][1] === 'true' && f.seg[1][0] === 'Foto inteira' && f.seg[1][1] === 'false' && f.seg.every(x => x[2] === 36) && /Nenhuma das duas estica a imagem\./.test(f.dica), JSON.stringify([f.seg, f.dica]));
    t(L + 'X de remover: área de toque 44 × 44 com círculo de 28; lupa extra com círculo de 28', Math.round(f.rm.w) === 44 && Math.round(f.rm.h) === 44 && Math.round(f.rmi.w) === 28 && Math.round(f.zm.w) === 28, JSON.stringify([f.rm, f.rmi, f.zm]));
    t(L + 'sem rolagem lateral com fotos', f.over <= 0, f.over);

    // ---- seleção (tocar em duas fotos)
    const cl = n => p.click('#fotos-grid [data-fotopick] >> nth=' + n);
    await cl(0); await p.waitForTimeout(250);
    let s = await p.evaluate(() => ({ cmp: !document.getElementById('foto-cmp').hidden, badges: [...document.querySelectorAll('#fotos-grid .sb')].map(x => x.textContent), pr: [...document.querySelectorAll('#fotos-grid [data-fotopick]')].map(x => x.getAttribute('aria-pressed')), borda: getComputedStyle(document.querySelector('#fotos-grid .ph.on .th')).borderTopColor, foco: document.activeElement && document.activeElement.dataset.fotopick != null }));
    t(L + '1ª foto: selo "1", marcada, borda de destaque e o foco continua nela (o comparador só aparece com 2)', JSON.stringify(s.badges) === '["1"]' && s.pr.join() === 'true,false,false' && s.foco, JSON.stringify(s));
    await cl(1); await p.waitForTimeout(250);
    s = await p.evaluate(() => {
      const box = document.getElementById('foto-cmp'), cfs = [...box.querySelectorAll('.cf')], r = e => e.getBoundingClientRect();
      const lim = box.querySelector('[data-fotolimpa]'), bx = r(box);
      return { vis: !box.hidden, titulo: box.querySelector('.cx-top b').textContent, tfs: getComputedStyle(box.querySelector('.cx-top b')).fontSize, dica: box.querySelector('.cx-top .hint').textContent,
        rots: [...box.querySelectorAll('.cx-slot > .fo-eb2')].map(x => x.textContent), badges: [...document.querySelectorAll('#fotos-grid .sb')].map(x => x.textContent),
        imgs: cfs.map(x => !!x.querySelector('img')), asp: cfs.map(x => Math.round(r(x).width / r(x).height * 100) / 100), rad: getComputedStyle(cfs[0]).borderTopLeftRadius,
        datas: [...box.querySelectorAll('.cx-slot > b.num')].map(x => x.textContent), pesos: [...box.querySelectorAll('.cx-slot > .hint')].map(x => x.textContent),
        txt: box.querySelector('.cx-txt').textContent, limH: Math.round(r(lim).height), limTxt: lim.textContent.trim(), padd: getComputedStyle(box).padding, rb: getComputedStyle(box).borderTopLeftRadius,
        dentro: bx.left >= 0 && bx.right <= innerWidth, sob: !!box.querySelector('details.cx-sob:not([open]) .foto-cmp-stage'), pr: [...document.querySelectorAll('#fotos-grid [data-fotopick]')].map(x => x.getAttribute('aria-pressed')).join() };
    });
    t(L + 'com 2 fotos: caixa "Comparar" (15 px) com Antes/Depois, molduras 3:4 cantos 12 e a dica "Pronto para comparar."', s.vis && s.titulo === 'Comparar' && s.tfs === '15px' && s.rots.join() === 'Antes,Depois' && s.dica === 'Pronto para comparar.' && s.asp.every(a => a === 0.75) && s.rad === '12px' && s.imgs.every(Boolean) && s.padd === '12px' && s.rb === '12px' && s.dentro, JSON.stringify(s));
    t(L + 'com 2 fotos: datas "DD mmm AAAA", "N dias entre as fotos", selos Antes/Depois e botão "Limpar seleção" de 44 px', s.datas.every(d => /^\d{2} [a-z]{3} \d{4}$/.test(d)) && /^\d+ dias entre as fotos/.test(s.txt) && s.badges.join() === 'Antes,Depois' && s.limTxt === 'Limpar seleção' && s.limH >= 44, JSON.stringify([s.datas, s.txt, s.badges, s.limH]));
    t(L + 'com 2 fotos: a sobreposição deslizante do app fica recolhida, fora do caminho', s.sob, JSON.stringify(s.sob));
    await cl(2); await p.waitForTimeout(250);
    s = await p.evaluate(() => ({ pr: [...document.querySelectorAll('#fotos-grid [data-fotopick]')].map(x => x.getAttribute('aria-pressed')).join(), badges: [...document.querySelectorAll('#fotos-grid .sb')].map(x => x.textContent).join() }));
    t(L + '3º toque tira a escolha mais antiga (máximo 2)', s.pr === 'false,true,true' && s.badges === 'Antes,Depois', JSON.stringify(s));
    await p.click('[data-fotolimpa]'); await p.waitForTimeout(250);
    s = await p.evaluate(() => ({ cmp: !document.getElementById('foto-cmp').hidden, n: document.querySelectorAll('#fotos-grid .sb').length, dica: document.querySelector('#foto-cmp .cx-top .hint').textContent, vz: document.querySelectorAll('#foto-cmp .cf.vz').length, bar: !!document.querySelector('#foto-cmp .cx-bar') }));
    t(L + '"Limpar seleção" desmarca tudo e a caixa volta ao convite "Toque em duas fotos da linha do tempo."', s.cmp && s.n === 0 && s.vz === 2 && !s.bar && s.dica === 'Toque em duas fotos da linha do tempo.', JSON.stringify(s));

    // ---- encaixe das fotos
    await p.click('#fotos-encaixe [data-fit=contain]'); await p.waitForTimeout(250);
    const fi = await p.evaluate(() => ({ of: getComputedStyle(document.querySelector('#fotos-grid .th img')).objectFit, pr: [...document.querySelectorAll('#fotos-encaixe > button')].map(x => x.getAttribute('aria-pressed')).join(), bg: getComputedStyle(document.querySelector('#fotos-grid .th')).backgroundColor, ls: (() => { try { return localStorage.getItem('ng_foto_encaixe'); } catch (e) { return 'x'; } })() }));
    t(L + '"Foto inteira": a imagem não é cortada (contain), fundo mais escuro, escolha lembrada', fi.of === 'contain' && fi.pr === 'false,true' && fi.bg === 'rgb(10, 14, 17)' && fi.ls === 'contain', JSON.stringify(fi));
    await p.click('#fotos-encaixe [data-fit=cover]'); await p.waitForTimeout(250);
    t(L + '"Preencher": volta a preencher a moldura (cover)', await p.evaluate(() => getComputedStyle(document.querySelector('#fotos-grid .th img')).objectFit) === 'cover');

    // ---- remover com Desfazer
    await p.click('#fotos-grid [data-fotorm] >> nth=1'); await p.waitForTimeout(400);
    const rm = await p.evaluate(() => ({ n: document.querySelectorAll('#fotos-grid .ph').length, toast: (document.querySelector('.toast, #toast, [role=status].show') || {}).textContent || '', desf: !![...document.querySelectorAll('button')].find(x => /Desfazer/.test(x.textContent) && x.getBoundingClientRect().height > 0) }));
    t(L + 'remover mostra aviso com "Desfazer" e tira a foto', rm.n === 2 && rm.desf, JSON.stringify(rm));
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x => /Desfazer/.test(x.textContent) && x.getBoundingClientRect().height > 0).click()); await p.waitForTimeout(700);
    t(L + '"Desfazer" traz a foto de volta', await p.evaluate(() => document.querySelectorAll('#fotos-grid .ph').length) === 3);
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }

  // ---- contraste (axe) na aba Fotos com 2 fotos escolhidas: escuro e claro, temas do jogo e pastéis
  if (axeSrc) {
    for (const [modo, tema, nome] of [['dark', null, 'jogo escuro'], ['light', null, 'claro'], ['light', ['rosa', 'claro'], 'rosa claro'], ['dark', ['azul', 'escuro'], 'azul escuro']]) {
      const { c, p } = await abre(b, 390, modo); await semear(p, [antiga, meio, recente]); await p.reload(); await p.waitForTimeout(1800);
      if (tema) await p.evaluate(([a, m]) => { document.documentElement.dataset.tema = a; document.documentElement.dataset.modo = m; document.documentElement.dataset.game = 'off'; }, tema);
      await irFotos(p); await p.click('#fotos-grid [data-fotopick] >> nth=1'); await p.click('#fotos-grid [data-fotopick] >> nth=2'); await p.waitForTimeout(400);
      await p.evaluate(axeSrc);
      const vi = await p.evaluate(async () => (await axe.run('#hist-fotos', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length + ':' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join('|')));
      t('axe na aba Fotos (' + nome + ') sem violações', vi.length === 0, vi.join(' ; '));
      await c.close();
    }
  } else t('(axe pulado: defina SP)', false, 'SP ausente');
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
