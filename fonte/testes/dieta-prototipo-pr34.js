// PR-34: Dieta › Cardápio (parte 1) igual ao protótipo (Dieta.dc.html): proteína também na aba Cardápio, cartão "Cardápio da semana" (raio 22, respiro 20, título Work Sans 16/600 com barrinha),
// "Ajustar cardápio" como acordeão liso com resumo e seta, jeito/rotina em cartões com emoji, refeições por dia em segmento 3|4|5|6, botão "Trocar ou escolher alimentos" em linha própria,
// barra de dias (treino/folga, hoje com ponto, ativo em lima, fixa ao rolar) e cartão do dia com kcal grande, meta do dia e Proteína/Carboidrato/Gordura em azul/âmbar/rosa.
// Uso: node dieta-prototipo-pr34.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const { abreCardapio, abreAjustar } = require('./cardapio-ajuda.js');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const c = await b.newContext({ viewport: { width: w, height: w > 600 ? 900 : 844 } });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    const hoje = iso(Date.now());
    await p.evaluate(async hoje => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.p34', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', pesoMetaKg: 80, experiencia: 'intermediario', local: 'academia' });
      await db.doc('medicoes/' + hoje).set({ data: hoje, pesoKg: 82.4, cinturaCm: 90, quadrilCm: 100 });
    }, hoje);
    await p.reload(); await p.waitForTimeout(1800);
    await abreCardapio(p);
    const g = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), fam = e => cs(e).fontFamily.split(',')[0].replace(/["']/g, '');
      const vis = e => !!e && e.getClientRects().length > 0;
      const top = q('.cdp-top'), h2 = top.querySelector('h2'), sub = top.querySelector('.cdp-sub'), cfg = q('details.cdp-cfg'), sum = cfg.querySelector('summary');
      const prot = q('#cardapio-proteina'), protMetas = q('#dieta-proteina');
      const lbl = sum.querySelector('.cdp-lbl'), val = sum.querySelector('.cdp-cfg-val'), chev = sum.querySelector('.cdp-cfg-chev');
      const main = q('.cdp-edit-main'), hint = q('.cdp-hint'), bar = q('.cdp-daybar'), days = [...document.querySelectorAll('.cdp-day')];
      const dc = q('.cdp-daycard'), dh = dc.querySelector('.cdp-dn'), chip = dc.querySelector('.cdp-dchip');
      const kc = dc.querySelector('.cdp-kcal'), kcs = kc.querySelector('strong'), kci = kc.querySelector('i'), kbar = kc.querySelector('.cdp-tbar-f');
      const mac = ['p', 'c', 'g'].map(k => { const e = dc.querySelector('.cdp-m-' + k); return { lab: e.querySelector('b').textContent.trim(), fam: fam(e.querySelector('strong')), fs: cs(e.querySelector('strong')).fontSize, fw: cs(e.querySelector('strong')).fontWeight, bar: Math.round(e.querySelector('.cdp-tbar-f').getBoundingClientRect().height), cor: cs(e.querySelector('.cdp-tbar-f'), '::before').backgroundColor }; });
      const hoje = days.find(d => d.getAttribute('data-hoje') === '1'), ativo = days.filter(d => d.getAttribute('aria-pressed') === 'true');
      const rr = e => e.getBoundingClientRect();
      return {
        protAntes: !!prot && vis(prot) && !!(prot.compareDocumentPosition(top) & Node.DOCUMENT_POSITION_FOLLOWING), protTxt: prot ? prot.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : '', protMetasOculta: !vis(protMetas),
        top: { rad: cs(top).borderTopLeftRadius, pad: cs(top).paddingLeft, fam: fam(h2), fs: cs(h2).fontSize, fw: cs(h2).fontWeight, bw: cs(h2, '::before').width, bh: cs(h2, '::before').height, subFs: cs(sub).fontSize, subTxt: sub.textContent },
        sum: { h: Math.round(rr(sum).height), bd: cs(cfg).borderTopWidth, bg: cs(cfg).backgroundColor, lblFs: cs(lbl).fontSize, lblFw: cs(lbl).fontWeight, valFs: cs(val).fontSize, valTxt: val.textContent, valDir: rr(val).left > rr(lbl).right && Math.abs((rr(val).top + rr(val).height / 2) - (rr(lbl).top + rr(lbl).height / 2)) < 6, chev: !!chev && !!chev.querySelector('svg') },
        main: { txt: main.textContent.trim(), h: Math.round(rr(main).height), rad: cs(main).borderTopLeftRadius, larg: Math.round(rr(main).width), topW: Math.round(rr(top).width), fs: cs(main).fontSize, abaixo: rr(main).top >= rr(sum).bottom - 1 }, hint: hint.textContent.trim(), hintFs: cs(hint).fontSize,
        bar: { pos: cs(bar).position, n: days.length, mesmaLinha: Math.max(...days.map(d => Math.round(rr(d).top))) - Math.min(...days.map(d => Math.round(rr(d).top))) <= 2, minH: Math.min(...days.map(d => Math.round(rr(d).height))), rad: cs(days[0]).borderTopLeftRadius, small: days.map(d => { const s = d.querySelector('small'); return [s.textContent.trim(), cs(s).fontSize, rr(s).height > 8 && rr(s).width > 8]; }), bFam: fam(days[0].querySelector('b')), bFs: cs(days[0].querySelector('b')).fontSize,
          hoje: hoje ? { w: cs(hoje, '::after').width, rad: cs(hoje, '::after').borderRadius, cont: cs(hoje, '::after').content } : null, ativo: ativo.length, ativoBd: ativo[0] ? cs(ativo[0]).borderTopColor : '', outroBd: cs(days.find(d => d.getAttribute('aria-pressed') !== 'true')).borderTopColor },
        dc: { rad: cs(dc).borderTopLeftRadius, pad: cs(dc).paddingLeft, dn: dh.textContent.trim(), dnFam: fam(dh), dnFs: cs(dh).fontSize, chip: chip.textContent.trim(), chipH: Math.round(rr(chip).height), chipRad: cs(chip).borderTopLeftRadius,
          kFam: fam(kcs), kFs: cs(kcs).fontSize, kFw: cs(kcs).fontWeight, kHint: kci.textContent.trim(), kBar: Math.round(rr(kbar).height), mac, esc: rr(dc).left >= rr(top).left - 1 },
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    t(L + 'proteína também na aba Cardápio, antes do cartão, e a da aba Metas some', g.protAntes && /Como distribuir a proteína/.test(g.protTxt) && g.protMetasOculta, JSON.stringify([g.protAntes, g.protTxt, g.protMetasOculta]));
    t(L + 'cartão do topo: raio 22 e respiro 20; título Work Sans 16/600 com barrinha 3 × 16', g.top.rad === '22px' && g.top.pad === '20px' && g.top.fam === 'Work Sans' && g.top.fs === '16px' && g.top.fw === '600' && g.top.bw === '3px' && g.top.bh === '16px', JSON.stringify(g.top));
    t(L + 'texto de apoio: 13 px e só a frase dos 7 dias (sem objetivo extra)', g.top.subFs === '13px' && /^7 dias que fecham sua meta de [\d.]+ kcal e \d+ g de proteína por dia\.$/.test(g.top.subTxt.trim()), g.top.subTxt);
    t(L + '"Ajustar cardápio": acordeão liso de 52 px (sem caixa), rótulo 13/600 e resumo à direita na mesma linha, com seta', g.sum.h >= 52 && g.sum.bd === '0px' && g.sum.bg === 'rgba(0, 0, 0, 0)' && g.sum.lblFs === '13px' && g.sum.lblFw === '600' && g.sum.valFs === '13px' && /^.+ · .+$/.test(g.sum.valTxt) && g.sum.valDir && g.sum.chev, JSON.stringify(g.sum));
    t(L + '"Trocar ou escolher alimentos": 48 px, raio 12, largura total, abaixo do acordeão; dica "nenhuma troca · alimentos: automático" 12 px', g.main.txt === 'Trocar ou escolher alimentos' && g.main.h === 48 && g.main.rad === '12px' && g.main.larg >= g.main.topW - 44 && g.main.abaixo && /^nenhuma troca · alimentos: automático$/.test(g.hint) && g.hintFs === '12px', JSON.stringify([g.main, g.hint, g.hintFs]));
    t(L + 'barra de dias: 7 botões numa linha, raio 12, 56 px ou mais, número Barlow Condensed e "treino"/"folga" visível em 12 px', g.bar.n === 7 && g.bar.mesmaLinha && g.bar.minH >= 56 && g.bar.rad === '12px' && g.bar.bFam === 'Barlow Condensed' && g.bar.small.every(s => /^(treino|folga)$/.test(s[0]) && s[1] === '12px' && s[2]), JSON.stringify(g.bar));
    t(L + 'barra de dias: um dia ativo com borda de destaque; hoje com ponto de 6 px; barra fixa ao rolar', g.bar.ativo === 1 && g.bar.ativoBd !== g.bar.outroBd && g.bar.hoje && g.bar.hoje.w === '6px' && g.bar.hoje.rad === '50%' && g.bar.hoje.cont !== 'none' && g.bar.pos === 'sticky', JSON.stringify(g.bar));
    t(L + 'cartão do dia: raio 18, respiro 20, nome do dia por extenso em Work Sans 16 e chip "Dia de treino|Dia de folga" de 28 px', g.dc.rad === '18px' && g.dc.pad === '20px' && /^(Segunda|Terça|Quarta|Quinta|Sexta|Sábado|Domingo)$/.test(g.dc.dn) && g.dc.dnFam === 'Work Sans' && g.dc.dnFs === '16px' && /^Dia de (treino|folga)$/.test(g.dc.chip) && g.dc.chipH >= 28 && g.dc.chipRad === '999px', JSON.stringify(g.dc));
    t(L + 'kcal do dia: Big Shoulders 800 de 40 px, "meta do dia N kcal" e barra de 8 px', /Big Shoulders/.test(g.dc.kFam) && g.dc.kFs === '40px' && g.dc.kFw === '800' && /^meta do dia [\d.]+ kcal$/.test(g.dc.kHint) && g.dc.kBar === 8, JSON.stringify([g.dc.kFam, g.dc.kFs, g.dc.kFw, g.dc.kHint, g.dc.kBar]));
    const cores = g.dc.mac.map(m => m.cor);
    t(L + 'Proteína/Carboidrato/Gordura: rótulos por extenso, número Barlow Condensed 22/600, barras de 4 px em três cores (proteína azul)', g.dc.mac.map(m => m.lab).join('|') === 'Proteína|Carboidrato|Gordura' && g.dc.mac.every(m => m.fam === 'Barlow Condensed' && m.fs === '22px' && m.fw === '600' && m.bar === 4) && new Set(cores).size === 3 && (m => m[2] > m[0])(cores[0].match(/\d+/g).map(Number)), JSON.stringify(g.dc.mac));
    t(L + 'sem rolagem lateral', g.over <= 0, g.over);
    // acordeão aberto: jeito/rotina em cartões com emoji, refeições por dia em segmento, restrições em caixa de 44 px
    await abreAjustar(p);
    const o = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), rr = e => e.getBoundingClientRect();
      const grade = s => { const g = document.querySelector(s), bs = [...g.querySelectorAll('.cdp-pill')]; return { n: bs.length, cols: cs(g).gridTemplateColumns.split(' ').length, h: Math.min(...bs.map(x => Math.round(rr(x).height))), rad: cs(bs[0]).borderTopLeftRadius, emo: bs.every(x => !!x.querySelector('.cdp-em')), on: bs.filter(x => x.getAttribute('aria-pressed') === 'true').length, ck: bs.filter(x => x.getAttribute('aria-pressed') === 'true').every(x => cs(x, '::after').content !== 'none'), onBd: cs(bs.find(x => x.getAttribute('aria-pressed') === 'true')).borderTopColor, offBd: cs(bs.find(x => x.getAttribute('aria-pressed') !== 'true')).borderTopColor }; };
      const nr = document.querySelector('.cdp-pills-nref'), nb = [...nr.querySelectorAll('.cdp-pill')];
      const rs = document.querySelector('.cdp-multi > summary');
      const chev = document.querySelector('.cdp-cfg > summary .cdp-cfg-chev');
      return { jeito: grade('.cdp-pills-jeito'), rotina: grade('.cdp-pills-rotina'), nref: { txt: nb.map(x => x.textContent.trim()).join(','), cols: cs(nr).gridTemplateColumns.split(' ').length, h: Math.min(...nb.map(x => Math.round(rr(x).height))), on: nb.filter(x => x.getAttribute('aria-pressed') === 'true').length, onBg: cs(nb.find(x => x.getAttribute('aria-pressed') === 'true')).backgroundColor, offBg: cs(nb.find(x => x.getAttribute('aria-pressed') !== 'true')).backgroundColor }, restr: { h: Math.round(rr(rs).height), rad: cs(rs.parentElement).borderTopLeftRadius }, rot: cs(chev).transform, valOculto: rr(document.querySelector('.cdp-cfg-val')).width === 0 || cs(document.querySelector('.cdp-cfg-val')).display === 'none', meus: [...document.querySelectorAll('.cdp-edit-sec .cdp-edit-btn')].map(x => x.textContent.trim()), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    const col2 = w >= 360 ? 2 : 1;
    t(L + 'jeito de comer: 5 cartões em ' + col2 + ' coluna(s), 52 px, raio 12, emoji, o ativo com borda de destaque e marca', o.jeito.n === 5 && o.jeito.cols === col2 && o.jeito.h >= 52 && o.jeito.rad === '12px' && o.jeito.emo && o.jeito.on === 1 && o.jeito.ck && o.jeito.onBd !== o.jeito.offBd, JSON.stringify(o.jeito));
    t(L + 'rotina: 5 cartões iguais aos do jeito de comer', o.rotina.n === 5 && o.rotina.cols === col2 && o.rotina.h >= 52 && o.rotina.rad === '12px' && o.rotina.emo && o.rotina.on === 1 && o.rotina.ck, JSON.stringify(o.rotina));
    t(L + 'refeições por dia: segmento 3|4|5|6 em 4 colunas, um ativo preenchido', o.nref.txt === '3,4,5,6' && o.nref.cols === 4 && o.nref.h >= 44 && o.nref.on === 1 && o.nref.onBg !== o.nref.offBg, JSON.stringify(o.nref));
    t(L + 'restrições: caixa de 44 px com raio 12; seta gira e o resumo some com o acordeão aberto; atalhos Meus alimentos / Refazer formulário', o.restr.h >= 44 && o.restr.rad === '12px' && o.rot !== 'none' && o.valOculto && o.meus.length === 2 && /Meus alimentos/.test(o.meus[0]) && /Refazer formulário/.test(o.meus[1]), JSON.stringify([o.restr, o.rot, o.valOculto, o.meus]));
    t(L + 'aberto: sem rolagem lateral', o.over <= 0, o.over);
    // trocar de dia mantém a estrutura e o nome do dia
    await p.click('.cdp-day[data-v="2"]'); await p.waitForTimeout(400);
    const d2 = await p.evaluate(() => ({ dn: document.querySelector('.cdp-daycard .cdp-dn').textContent.trim(), ch: document.querySelector('.cdp-dchip').textContent.trim(), on: document.querySelector('.cdp-day[aria-pressed="true"]').dataset.v, small: document.querySelector('.cdp-day[data-v="2"] small').textContent.trim() }));
    t(L + 'tocar em Quarta: cartão "Quarta" com o chip do tipo de dia e só ela ativa', d2.dn === 'Quarta' && d2.on === '2' && new RegExp('^Dia de ' + d2.small + '$').test(d2.ch), JSON.stringify(d2));
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const r = await axe.run(document.getElementById('view-dieta'), { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
      t(L + 'axe sem violações na Dieta › Cardápio (acordeão aberto)', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
