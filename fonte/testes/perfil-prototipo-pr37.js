// PR-37: Perfil (parte 1) igual ao protótipo (Perfil.dc.html): "Seus dados" e o card de patente viram dois cartões separados;
// "Seus dados" tem avatar + nome 28 px + @usuário + botão Editar à direita, campos em grade de 2 colunas com rótulo de 12 px acima do valor de 15 px, e a nota "Cadastro criado em 13 set 2026.".
// Uso: node perfil-prototipo-pr37.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const URL_ = (process.argv[2] || 'http://localhost:8791');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1500);
    const a = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect(), fam = e => cs(e).fontFamily.split(',')[0].replace(/["']/g, '');
      const d = q('#perfil-dados-card'), n = q('#nivel-card'), name = q('#perfil-header-name'), meta = q('#perfil-hero-meta'), edit = q('#btn-edit-perfil'), cr = q('#perfil-created');
      const rows = [...d.querySelectorAll('#perfil-summary .perfil-row')];
      const lab = rows.map(r => r.querySelector('.k').textContent.trim());
      const r0 = rows[0], r1 = rows[1], rF = rows[4], rT = rows[5];
      return {
        dados: { tag: d.tagName, lab: d.getAttribute('aria-label'), pad: cs(d).paddingTop, rad: cs(d).borderTopLeftRadius, contemNivel: d.contains(n) },
        nivel: { tag: n.tagName, lab: n.getAttribute('aria-label'), dentroDeCard: !!n.closest('.card'), irmao: n.parentElement === d.parentElement, depois: !!(d.compareDocumentPosition(n) & 4) },
        name: { txt: name.textContent.trim(), fam: fam(name), fs: cs(name).fontSize, fw: cs(name).fontWeight },
        meta: { txt: meta.textContent.trim(), fs: cs(meta).fontSize },
        edit: { txt: edit.textContent.replace(/\s+/g, ' ').trim(), h: Math.round(rr(edit).height), right: Math.round(rr(d).right - rr(edit).right), mid: Math.abs((rr(edit).top + rr(edit).height / 2) - (rr(q('#perfil-dados-card .perfil-who')).top + rr(q('#perfil-dados-card .perfil-who')).height / 2)) },
        lab, grid: { cols: cs(q('#perfil-summary')).gridTemplateColumns.split(' ').length, sameTop: Math.abs(rr(r0).top - rr(r1).top) < 2, diffLeft: rr(r1).left - rr(r0).left, fullW: Math.round(rr(rF).width), gridW: Math.round(rr(q('#perfil-summary')).width), tFull: Math.round(rr(rT).width), under: rr(rT).top > rr(rF).bottom },
        k: { fs: cs(r0.querySelector('.k')).fontSize, fw: cs(r0.querySelector('.k')).fontWeight, fam: fam(r0.querySelector('.k')), ico: rows.every(r => { const s = r.querySelector('.k svg'); return !s || cs(s).display === 'none'; }), acima: rr(r0.querySelector('.v')).top >= rr(r0.querySelector('.k')).bottom - 1 },
        v: { fs: cs(r0.querySelector('.v')).fontSize, fam: fam(r0.querySelector('.v')) },
        cr: { txt: cr.textContent.trim(), hid: cr.hidden, fs: cs(cr).fontSize, fam: fam(cr), bt: cs(cr).borderTopStyle },
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    t(L + '"Seus dados" é um cartão próprio (aria-label), raio 18 e respiro de 20 px, e não contém o card de patente', a.dados.tag === 'SECTION' && a.dados.lab === 'Seus dados' && a.dados.rad === '18px' && a.dados.pad === '20px' && !a.dados.contemNivel, JSON.stringify(a.dados));
    t(L + 'card "Nível e XP" é irmão de "Seus dados", vem depois e não está dentro de outro .card', a.nivel.tag === 'SECTION' && a.nivel.lab === 'Nível e XP' && !a.nivel.dentroDeCard && a.nivel.irmao && a.nivel.depois, JSON.stringify(a.nivel));
    t(L + 'nome em Barlow Condensed 28/600 e @usuário (só o usuário, 14 px) logo abaixo', a.name.fam === 'Barlow Condensed' && a.name.fs === '28px' && a.name.fw === '600' && /^@\S+$/.test(a.meta.txt) && a.meta.fs === '14px', JSON.stringify([a.name, a.meta]));
    t(L + 'botão Editar à direita do cabeçalho, alinhado ao centro de avatar e nome, com 44 px ou mais', a.edit.txt === 'Editar' && a.edit.h >= 44 && a.edit.right <= 22 && a.edit.mid < 4, JSON.stringify(a.edit));
    t(L + 'campos na ordem do protótipo: Gênero, Idade, Altura, Meta de peso, Foco corporal, Treino (+ Nível de atividade no fim)', JSON.stringify(a.lab) === JSON.stringify(['Gênero', 'Idade', 'Altura', 'Meta de peso', 'Foco corporal', 'Treino', 'Nível de atividade']), JSON.stringify(a.lab));
    t(L + 'grade de 2 colunas (Gênero e Idade lado a lado); Foco corporal e Treino ocupam a linha inteira, um abaixo do outro', a.grid.cols === 2 && a.grid.sameTop && a.grid.diffLeft > 60 && a.grid.fullW >= a.grid.gridW - 2 && a.grid.tFull >= a.grid.gridW - 2 && a.grid.under, JSON.stringify(a.grid));
    t(L + 'rótulo de 12 px/600 (Work Sans, sem ícone) acima do valor de 15 px', a.k.fs === '12px' && a.k.fw === '600' && a.k.fam === 'Work Sans' && a.k.ico && a.k.acima && a.v.fs === '15px' && a.v.fam === 'Work Sans', JSON.stringify([a.k, a.v]));
    t(L + 'nota "Cadastro criado em 13 set 2026." em 12 px com linha em cima', /^Cadastro criado em \d{1,2} (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez) \d{4}\.$/.test(a.cr.txt) && !a.cr.hid && a.cr.fs === '12px' && a.cr.fam === 'Work Sans' && a.cr.bt === 'solid', JSON.stringify(a.cr));
    t(L + 'sem rolagem horizontal', a.over <= 0, a.over);
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { if (!window.axe) return ['axe indisponível']; const r = await axe.run(document.getElementById('perfil-dados-card'), { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
      t(L + 'axe sem violações em "Seus dados"', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
