// PR-36: Dieta › Cardápio (parte 3) igual ao protótipo (Dieta.dc.html): painel "Alimentos" com título Work Sans 16/600 e barrinha lima, abas "Trocar um item" | "O que eu como"
// em segmento de 12 px de raio com a ativa em lima, rótulos "1. Refeição" em frase (sem caixa alta), botões de refeição/alimento com raio 12 e 44 px, item ativo com borda lima.
// Uso: node dieta-cardapio-painel-alimentos.js http://localhost:8791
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
    await p.click('[data-cdp="editar"]'); await p.waitForSelector('#cdp-alim .cdp-abas'); await p.waitForTimeout(500);
    const a = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect(), fam = e => cs(e).fontFamily.split(',')[0].replace(/["']/g, '');
      const h2 = q('#cdp-alim h2'), abas = q('#cdp-alim .cdp-abas'), tabs = [...abas.querySelectorAll('.cdp-aba')], on = abas.querySelector('.cdp-aba.on'), off = tabs.find(x => x !== on);
      const lbl = [...document.querySelectorAll('#cdp-alim .cdp-pan .cdp-lbl')], chip = q('#cdp-alim .cdp-pan .cdp-chips .cdp-chip'), chipOn = q('#cdp-alim .cdp-pan .cdp-chips .cdp-chip.on'), it = q('#cdp-alim .cdp-pan .cdp-pop-it'), itOn = q('#cdp-alim .cdp-pan .cdp-pop-it.on');
      return { h2: { txt: h2.textContent.trim(), fam: fam(h2), fs: cs(h2).fontSize, fw: cs(h2).fontWeight, bw: cs(h2, '::before').width, bh: cs(h2, '::before').height, tt: cs(h2).textTransform },
        abas: { rad: cs(abas).borderTopLeftRadius, n: tabs.length, h: Math.min(...tabs.map(x => Math.round(rr(x).height))), onBg: cs(on).backgroundColor, offBg: cs(off).backgroundColor, onTxt: on.textContent.trim(), fam: fam(on), fs: cs(on).fontSize, fw: cs(on).fontWeight },
        lbl: lbl.map(x => [x.textContent.trim(), cs(x).textTransform, fam(x), cs(x).fontSize, cs(x).fontWeight]),
        chip: { rad: cs(chip).borderTopLeftRadius, h: Math.round(rr(chip).height), fam: fam(chip), fs: cs(chip).fontSize, fw: cs(chip).fontWeight, onBd: cs(chipOn).borderTopColor, offBd: cs(chip === chipOn ? q('#cdp-alim .cdp-pan .cdp-chips .cdp-chip:not(.on)') : chip).borderTopColor },
        it: { rad: cs(it).borderTopLeftRadius, h: Math.round(rr(it).height), onBd: cs(itOn).borderTopColor, offBd: cs(it === itOn ? q('#cdp-alim .cdp-pan .cdp-pop-it:not(.on)') : it).borderTopColor, fam: fam(it) },
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'título "Alimentos": Work Sans 16/600, sem caixa alta, com barrinha lima 3 × 16', a.h2.txt === 'Alimentos' && a.h2.fam === 'Work Sans' && a.h2.fs === '16px' && a.h2.fw === '600' && a.h2.bw === '3px' && a.h2.bh === '16px' && a.h2.tt === 'none', JSON.stringify(a.h2));
    t(L + 'abas em segmento de 12 px de raio, 44 px ou mais, Work Sans 13/600, a ativa em lima (cor de destaque) e a outra sem preenchimento', a.abas.n === 2 && a.abas.rad === '12px' && a.abas.h >= 44 && a.abas.fam === 'Work Sans' && a.abas.fs === '13px' && a.abas.fw === '600' && a.abas.onBg !== a.abas.offBg && a.abas.offBg === 'rgba(0, 0, 0, 0)' && a.abas.onTxt === 'Trocar um item', JSON.stringify(a.abas));
    t(L + 'rótulos dos passos em frase ("1. Refeição"), Work Sans 13/600', a.lbl.length >= 3 && a.lbl.slice(0, 3).every(x => x[1] === 'none' && x[2] === 'Work Sans' && x[3] === '13px' && x[4] === '600') && /^1\. Refeição/.test(a.lbl[0][0]), JSON.stringify(a.lbl));
    t(L + 'botões de refeição: raio 12, 44 px ou mais, Work Sans 13/600 e o ativo com a borda lima', a.chip.rad === '12px' && a.chip.h >= 44 && a.chip.fam === 'Work Sans' && a.chip.fs === '13px' && a.chip.fw === '600' && a.chip.onBd !== a.chip.offBd, JSON.stringify(a.chip));
    t(L + 'alimentos e alternativas: raio 12, 48 px ou mais, Work Sans, o ativo com a borda lima', a.it.rad === '12px' && a.it.h >= 48 && a.it.fam === 'Work Sans' && a.it.onBd !== a.it.offBd, JSON.stringify(a.it));
    t(L + 'painel aberto: sem rolagem lateral', a.over <= 0, a.over);
    // aba "O que eu como"
    await p.click('#cdp-alim .cdp-aba[data-v="meus"]'); await p.waitForTimeout(400);
    const m = await p.evaluate(() => {
      const cs = (e) => getComputedStyle(e), fam = e => cs(e).fontFamily.split(',')[0].replace(/["']/g, '');
      const lb = [...document.querySelectorAll('#cdp-alim .cdp-pan:not([hidden]) .cdp-lbl')], ch = document.querySelector('#cdp-alim .cdp-pan:not([hidden]) .cdp-chip'), on = document.querySelector('#cdp-alim .cdp-aba.on');
      return { on: on.textContent.trim(), lb: lb.slice(0, 2).map(x => [x.textContent.replace(/\s+/g, ' ').trim(), cs(x).textTransform, fam(x)]), ch: { rad: cs(ch).borderTopLeftRadius, h: Math.round(ch.getBoundingClientRect().height), fam: fam(ch) }, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + '"O que eu como": grupos com nome em frase e contagem "n de N", botões de 12 px de raio e 44 px', m.on === 'O que eu como' && m.lb.length >= 2 && m.lb.every(x => x[1] === 'none' && x[2] === 'Work Sans' && / \(\d+ de \d+\)$/.test(x[0])) && m.ch.rad === '12px' && m.ch.h >= 44 && m.ch.fam === 'Work Sans' && m.over <= 0, JSON.stringify(m));
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const r = await axe.run(document.querySelector('#cdp-alim'), { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
      t(L + 'axe sem violações no painel Alimentos (aba "O que eu como")', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
