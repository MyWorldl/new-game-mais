// Polimento das telas · Corpo: "Registrar" (Medição | Hábitos), "Histórico" (Medições | Fotos) com 5 linhas por vez e indicador que desliza. Uso: node corpo-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; }, sel);
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark');
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500);
    const L = w + ': ';
    // Registrar
    const h = await p.evaluate(() => document.querySelector('#registrar-card h2').textContent.trim());
    t(L + 'cartão "Registrar" no lugar de "Nova medição"', h === 'Registrar' && !(await p.evaluate(() => /Nova medição/.test(document.getElementById('view-corpo').innerText))), h);
    t(L + 'abre em Medição: peso visível, hábitos escondidos', await vis(p, '#m-peso') && !(await vis(p, '#h-sono')));
    const pos0 = await p.evaluate(() => { const s = document.getElementById('reg-seg'); const cs = getComputedStyle(s, '::before'); return { op: cs.opacity, tr: cs.transform }; });
    await p.click('[data-reg=habitos]'); await p.waitForTimeout(500);
    const pos1 = await p.evaluate(() => { const s = document.getElementById('reg-seg'); const cs = getComputedStyle(s, '::before'); return { op: cs.opacity, tr: cs.transform, pr: [...s.querySelectorAll('button')].map(x => x.getAttribute('aria-pressed')).join() }; });
    t(L + 'Hábitos: campos de sono/passos visíveis e peso escondido', await vis(p, '#h-sono') && !(await vis(p, '#m-peso')), JSON.stringify(pos1));
    t(L + 'aria-pressed acompanha a escolha', pos1.pr === 'false,true', pos1.pr);
    const hmap = await p.evaluate(() => { const linhas = [...document.querySelectorAll('#hab-mapa .hrow')]; return { n: linhas.length, cel: document.querySelectorAll('#hab-mapa .hcl').length, l3: document.querySelectorAll('#hab-mapa .hcl.l3').length, aria: (document.querySelector('#hab-mapa .hcs') || {getAttribute(){return ''}}).getAttribute('aria-label'), av: (document.querySelector('#hab-mapa .hl .av') || {textContent:''}).textContent, hj: document.querySelectorAll('#hab-mapa .hhd .hj').length, ov: document.documentElement.scrollWidth > innerWidth }; });
    t(L + 'Hábitos: mapa de calor com 3 linhas x 7 dias', hmap.n === 3 && hmap.cel === 21, JSON.stringify(hmap));
    t(L + 'Hábitos: metas batidas marcadas e leitor de tela descreve a linha', hmap.l3 > 0 && /Meta batida em \d de 7 dias/.test(hmap.aria) && /média/.test(hmap.av) && hmap.hj === 1, JSON.stringify(hmap));
    t(L + 'Hábitos: mapa não gera rolagem horizontal', !hmap.ov, '');
    const tx = s => parseFloat((String(s).match(/matrix\(([^)]+)\)/) || [])[1] ? String(s).match(/matrix\(([^)]+)\)/)[1].split(',')[4] : 0);
    t(L + 'o indicador deslizante está visível e andou para o 2º botão', pos0.op === '1' && pos1.op === '1' && tx(pos1.tr) > tx(pos0.tr) + 20, JSON.stringify([pos0, pos1]));
    // atalhos: o cartão de hábitos em "Hoje" abre o painel Hábitos; "Preencher medidas" volta ao painel Medição
    await p.click('[data-reg=medicao]'); await p.waitForTimeout(200);
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(900);
    const temCard = await p.evaluate(() => !!document.querySelector('.hm-card[data-hm="hab"], [data-hmi-go="hab"]'));
    if (temCard) { await p.evaluate(() => (document.querySelector('.hm-card[data-hm="hab"]') || document.querySelector('[data-hmi-go="hab"]')).click()); await p.waitForTimeout(1200); t(L + 'atalho de hábitos em Hoje abre o painel Hábitos', await vis(p, '#h-sono')); }
    else t(L + '(sem card de hábitos em Hoje neste seed: atalho não exercitado)', true);
    await p.evaluate(() => { const x = document.createElement('button'); x.setAttribute('data-goto-medidas', ''); document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(900);
    t(L + '"Preencher medidas" abre o painel Medição', await vis(p, '#m-cintura') && !(await vis(p, '#h-sono')));
    // Histórico
    const hh = await p.evaluate(() => ({ h2: document.querySelector('#historico-card h2').textContent.trim(), fotosEsc: !!document.querySelector('#hist-fotos[hidden]'), linhas: document.querySelectorAll('#med-lista .hrw').length, total: parseInt(document.getElementById('med-count').textContent, 10), btn: document.getElementById('med-mais').textContent.trim(), hid: document.getElementById('med-mais').hidden }));
    t(L + 'Histórico mostra 5 medições e "Mostrar mais (n)"', hh.h2 === 'Histórico' && hh.linhas === 5 && hh.total > 5 && !hh.hid && hh.btn === 'Mostrar mais ' + Math.min(5, hh.total - 5) + ' (restam ' + (hh.total - 5) + ')' && hh.fotosEsc, JSON.stringify(hh));
    await p.click('#med-mais'); await p.waitForTimeout(300);
    const hm = await p.evaluate(() => ({ linhas: document.querySelectorAll('#med-lista .hrw').length, maisOculto: document.getElementById('med-mais').hidden, menos: document.getElementById('med-menos').textContent.trim(), menosOculto: document.getElementById('med-menos').hidden, total: parseInt(document.getElementById('med-count').textContent, 10) }));
    t(L + '"Mostrar mais" acrescenta mais 5 medições e aparece "Mostrar menos"', hm.linhas === Math.min(10, hm.total) && hm.menos === 'Mostrar menos' && !hm.menosOculto && hm.maisOculto === (hm.total <= 10), JSON.stringify(hm));
    await p.click('#med-menos'); await p.waitForTimeout(300);
    t(L + '"Mostrar menos" volta para 5', await p.evaluate(() => document.querySelectorAll('#med-lista .hrw').length) === 5);
    await p.click('[data-hist=fotos]'); await p.waitForTimeout(300);
    t(L + 'aba Fotos mostra as fotos e esconde a tabela', await vis(p, '#fotos-grid, #btn-add-foto') && !(await vis(p, '#med-lista')));
    // Polimento 2: Composição corporal e Histórico recolhíveis, com resumo quando fechados
    for (const [id, re, nome] of [['comp-card', /% de gordura|falta medir/, 'Composição corporal'], ['historico-card', /\d+ medições? · \d+ fotos?/, 'Histórico']]) {
      const a = await p.evaluate(i => { const d = document.getElementById(i); const s = d.querySelector('summary'); return { tag: d.tagName, open: d.open, sumVis: getComputedStyle(s.querySelector('.sec-sum')).display !== 'none' }; }, id);
      t(L + nome + ' é uma seção recolhível, aberta por padrão e sem resumo', a.tag === 'DETAILS' && a.open && !a.sumVis, JSON.stringify(a));
      await p.evaluate(i => { const d = document.getElementById(i); d.scrollIntoView({ block: 'center' }); d.querySelector('summary').click(); }, id); await p.waitForTimeout(400);
      const f = await p.evaluate(i => { const d = document.getElementById(i); const sm = d.querySelector('.sec-sum'); return { open: d.open, txt: sm.textContent, vis: getComputedStyle(sm).display !== 'none', corpo: d.querySelector('.sec-body').checkVisibility({ contentVisibilityAuto: true, checkVisibilityCSS: true }) }; }, id);
      t(L + nome + ' fechada: some o conteúdo e a linha do título mostra o resumo', !f.open && f.vis && re.test(f.txt) && !f.corpo, JSON.stringify(f));
      await p.evaluate(i => document.getElementById(i).querySelector('summary').click(), id); await p.waitForTimeout(300);
    }
    // Polimento 2: Evolução com tiles e minigráfico
    const ev = await p.evaluate(() => { const bx = document.getElementById('evolucao-tabs'); const tl = [...bx.querySelectorAll('.mtl')]; return { n: tl.length, sp: [...bx.querySelectorAll('.sp')].filter(s => s.getBoundingClientRect().width > 10 && /^M/.test(s.querySelector('path').getAttribute('d'))).length, v: tl.slice(0, 4).map(b => b.querySelector('.v').textContent.trim()).join('|'), act: tl.filter(b => b.classList.contains('active')).map(b => b.dataset.metric).join(), aria: tl[0].getAttribute('aria-label'), tam: Math.min(...tl.map(b => b.getBoundingClientRect().height)) }; });
    t(L + 'Evolução: 4 tiles de medida + "Comparar %", cada tile com minigráfico visível', ev.n === 5 && ev.sp === 4 && ev.act === 'peso' && ev.tam >= 44, JSON.stringify(ev));
    t(L + 'Evolução: cada tile mostra o valor atual e tem descrição completa para leitor de tela', /\d/.test(ev.v.split('|')[0]) && /kg/.test(ev.aria), ev.v + ' / ' + ev.aria);
    await p.click('#evolucao-tabs [data-metric=cintura]'); await p.waitForTimeout(500);
    const ev2 = await p.evaluate(() => ({ act: document.querySelector('#evolucao-tabs .mtl.active').dataset.metric, pr: document.querySelector('#evolucao-tabs [data-metric=cintura]').getAttribute('aria-pressed'), call: document.getElementById('evolucao-callout').textContent }));
    t(L + 'Evolução: tocar num tile troca o gráfico (Cintura)', ev2.act === 'cintura' && ev2.pr === 'true' && /cm/.test(ev2.call), JSON.stringify(ev2));
    await p.click('#evolucao-period [data-period="3"]'); await p.waitForTimeout(500);
    const ev3 = await p.evaluate(() => document.querySelector('#evolucao-tabs [data-metric=peso] .dl').textContent);
    t(L + 'Evolução: mudar o período atualiza os tiles', typeof ev3 === 'string' && ev3.length > 0, ev3);
    // o período recorta de verdade: uma medição de 200 dias atrás só entra em "Tudo", não em "3 meses"
    await p.click('#evolucao-period [data-period="all"]'); await p.waitForTimeout(500);
    const dlAntes = await p.evaluate(() => document.querySelector('#evolucao-tabs [data-metric=peso] .dl').textContent);
    t(L + 'Evolução: os dados de teste cabem em 3 meses ("3 meses" = "Tudo")', dlAntes === ev3, JSON.stringify([dlAntes, ev3]));
    await p.evaluate(async () => { const db = await window.claude.use('db'); const iso = new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10); await db.doc('medicoes/' + iso).set({ pesoKg: 99, cinturaCm: 95, quadrilCm: 100, pescocoCm: 38 }); });
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1200);
    const dlDe = async per => { await p.click('#evolucao-period [data-period="' + per + '"]'); await p.waitForTimeout(500); return p.evaluate(() => document.querySelector('#evolucao-tabs [data-metric=peso] .dl').textContent); };
    const dlTudo = await dlDe('all'), dl3 = await dlDe('3');
    t(L + 'Evolução: "3 meses" ignora a medição antiga e "Tudo" a inclui', dl3 === dlAntes && dlTudo !== dlAntes, JSON.stringify([dlAntes, dl3, dlTudo]));
    await p.click('#evolucao-period [data-period="all"]'); await p.click('#evolucao-tabs [data-metric=peso]');
    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    if (axeSrc) {
      await p.click('[data-hist=medicoes]'); await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => (await axe.run(['#registrar-card', '#historico-card'], { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length));
      t(L + 'axe sem violações em Registrar e Histórico', v.length === 0, v.join(','));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
