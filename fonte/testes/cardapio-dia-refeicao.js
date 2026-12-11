// PR-6c (DCA-11, DCA-12, DCA-13): Cardápio com o dia de hoje marcado e o seletor de dias fixo ao rolar, o total do dia com etiqueta (treino/descanso) e barras,
// macros por refeição com as formas (círculo, quadrado, triângulo) e a marca "trocado" nos itens trocados.
// Uso: node cardapio-dia-refeicao.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abreCardapio } = require('./cardapio-ajuda.js');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [1280, 900]]) {
    const L = '[' + w + '] ';
    const c = await b.newContext({ viewport: { width: w, height: h }, ...(w < 600 ? { hasTouch: true, isMobile: true } : {}) });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_test_hooks', '1'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.errs = [];
    p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    const hoje = iso(Date.now());
    await p.evaluate(async (hoje) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.dr', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', pesoMetaKg: 80, experiencia: 'intermediario', local: 'academia' });
      await db.doc('medicoes/' + hoje).set({ data: hoje, pesoKg: 82.4, cinturaCm: 90, quadrilCm: 100 });
    }, hoje);
    await p.reload(); await p.waitForTimeout(1800);
    await abreCardapio(p);
    await p.waitForTimeout(500);

    // ---- total do dia: etiqueta (treino/descanso) e barras
    const dias = await p.evaluate(() => [...document.querySelectorAll('.cdp-day')].map(e => ({ v: e.dataset.v, treino: e.dataset.treino === '1' })));
    const dT = dias.find(d => d.treino), dD = dias.find(d => !d.treino);
    t(L + 'há dia de treino e dia de descanso para comparar', !!dT && !!dD, JSON.stringify(dias));
    for (const [d, treino] of [[dT, true], [dD, false]]) {
      await p.click('.cdp-day[data-v="' + d.v + '"]'); await p.waitForTimeout(450);
      const r = await p.evaluate(() => {
        const tag = document.querySelector('.cdp-total .cdp-total-tag');
        return { tag: tag ? tag.textContent.replace(/\s+/g, ' ').trim() : null, emo: tag ? !!tag.querySelector('[aria-hidden="true"]') : null, chips: document.querySelectorAll('.cdp-tchip').length };
      });
      t(L + 'total do dia (' + (treino ? 'treino' : 'descanso') + '): etiqueta com o dia por extenso e o tipo', r.chips === 4 && r.tag && (treino ? /^\S+Dia de treino$/.test(r.tag) : /^\S+Dia de folga$/.test(r.tag)), JSON.stringify(r));
    }
    const chips = await p.evaluate(() => [...document.querySelectorAll('.cdp-tchip')].map(e => {
      const bar = e.querySelector('.cdp-tbar-f'), sw = e.querySelector('b .da-sw');
      const num = s => parseFloat(String(s).replace(/\./g, '').replace(',', '.'));
      const meta = (e.querySelector('i') || {}).textContent || '';
      return { rot: e.querySelector('b').textContent.trim(), val: num(e.querySelector('strong').textContent), meta: meta, p: bar ? parseFloat(getComputedStyle(bar).getPropertyValue('--p') || bar.style.getPropertyValue('--p')) : null, hid: bar ? bar.getAttribute('aria-hidden') : null,
        forma: sw ? { cls: sw.className, rad: getComputedStyle(sw).borderTopLeftRadius, clip: getComputedStyle(sw).clipPath, w: Math.round(sw.getBoundingClientRect().width) } : null, barW: bar ? Math.round(bar.getBoundingClientRect().height) : 0 };
    }));
    const ok4 = chips.length === 4 && chips.every(c => c.p != null && c.p >= 0 && c.p <= 1 && c.hid === 'true' && c.barW >= 3);
    t(L + 'total do dia: cada chip tem uma barra de progresso escondida dos leitores de tela', ok4, JSON.stringify(chips.map(c => [c.rot, c.p])));
    const pk = chips[0], pc = chips[2], pg = chips[3];
    const metaK = parseFloat((pk.meta.match(/meta(?:\s+do\s+dia)?\s*([\d.]+)/) || [])[1].replace(/\./g, '')) || 0;
    t(L + 'barra de calorias = calorias do dia ÷ meta (limitada a 100%)', metaK > 0 && Math.abs(pk.p - Math.min(1, pk.val / metaK)) < 0.02, JSON.stringify([pk.val, metaK, pk.p]));
    const pctTxt = c => parseFloat((c.meta.match(/(\d+)%/) || [])[1]);
    t(L + 'barras de carboidrato e gordura = parte das calorias do dia', Math.abs(pc.p * 100 - pctTxt(pc)) <= 1.2 && Math.abs(pg.p * 100 - pctTxt(pg)) <= 1.2, JSON.stringify([pc.p, pctTxt(pc), pg.p, pctTxt(pg)]));
    const f = chips.filter(c => c.forma);
    t(L + 'chips de macros têm a forma própria (círculo, quadrado, triângulo)', f.length === 3 && f[0].forma.cls.includes('da-p') && f[0].forma.rad === '50%' && f[1].forma.cls.includes('da-c') && f[1].forma.rad === '2px' && f[2].forma.cls.includes('da-g') && /polygon/.test(f[2].forma.clip) && f.every(x => x.forma.w >= 9), JSON.stringify(f.map(x => x.forma)));

    // ---- refeições: macros com formas, somando com o total
    const mm = await p.evaluate(() => {
      const meals = [...document.querySelectorAll('.cdp-meal')].map(m => {
        const g = m.querySelector('.cdp-mm'); if (!g) return null;
        const itens = [...g.querySelectorAll('.cdp-mm-i')].map(i => ({ cls: i.querySelector('.da-sw').className, rot: i.textContent.replace(/\s+/g, ' ').trim(), v: parseFloat(i.querySelector('b').textContent) }));
        return { role: g.getAttribute('role'), aria: g.getAttribute('aria-label'), itens };
      });
      const tot = [...document.querySelectorAll('.cdp-tchip strong')].map(e => parseFloat(e.textContent.replace(/\./g, '').replace(',', '.')));
      return { meals, tot };
    });
    t(L + 'cada refeição mostra P, C e G com a forma de cada macro (PR-35: chips curtos como no protótipo)', mm.meals.length === 5 && mm.meals.every(m => m && m.role === 'group' && /Macros da refeição/.test(m.aria) && m.itens.length === 3 && m.itens.map(i => i.cls.match(/da-([pcg])\b/)[1]).join() === 'p,c,g' && /^P \d+ g$/.test(m.itens[0].rot) && /^C \d+ g$/.test(m.itens[1].rot) && /^G \d+ g$/.test(m.itens[2].rot)), JSON.stringify(mm.meals && mm.meals[0]));
    const soma = [0, 1, 2].map(k => mm.meals.reduce((a, m) => a + m.itens[k].v, 0));
    t(L + 'macros das refeições somam o total do dia (±5 g por arredondamento)', Math.abs(soma[0] - mm.tot[1]) <= 5 && Math.abs(soma[1] - mm.tot[2]) <= 5 && Math.abs(soma[2] - mm.tot[3]) <= 5, JSON.stringify([soma, mm.tot]));
    t(L + 'sem troca ainda: nenhum item marcado como trocado', await p.locator('.cdp-it[data-troca]').count() === 0);

    // ---- "trocado": faz uma troca no almoço e confere a marca (só visual: o texto do nome não muda)
    await p.click('[data-cdp="editar"]'); await p.waitForTimeout(500);
    await p.click('[data-pop="refeicao"][data-v="almoco"]'); await p.waitForTimeout(150);
    const prot = await p.evaluate(() => { const r = [...document.querySelectorAll('[data-pop="alimento"]')].find(b => /frango|acém|patinho|sardinha|abadejo|pintado|ovo|queijo|iogurte/i.test(b.innerText)); return r ? r.dataset.v : null; });
    await p.click('[data-pop="alimento"][data-v="' + prot + '"]'); await p.waitForTimeout(150);
    const alt = await p.evaluate(() => { const r = [...document.querySelectorAll('[data-pop="para"]:not(.on)')][0]; return r ? r.dataset.v : null; });
    await p.click('[data-pop="para"][data-v="' + alt + '"]'); await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('[data-cdp="editar"]').click()); await p.waitForTimeout(500);
    const tr = await p.evaluate(() => {
      const it = [...document.querySelectorAll('.cdp-it[data-troca]')];
      return { n: it.length, depois: it[0] ? getComputedStyle(it[0].querySelector('.cdp-n'), '::after').content : null, texto: it[0] ? it[0].querySelector('.cdp-n').innerText : null, marcaTexto: it[0] ? it[0].innerText : null };
    });
    t(L + 'item trocado ganha a marca "· trocado" (conteúdo gerado) sem mudar o texto do nome', tr.n >= 1 && /trocado/.test(tr.depois || '') && !/trocado/i.test(tr.texto || ''), JSON.stringify(tr));
    // a troca vale só para o dia escolhido: outro dia não tem marca
    const outro = dias.find(d => d.v !== '0');
    await p.click('.cdp-day[data-v="' + outro.v + '"]'); await p.waitForTimeout(450);
    t(L + 'em outro dia a marca "trocado" não aparece (a troca era só deste dia)', await p.locator('.cdp-it[data-troca]').count() === 0);
    await p.click('.cdp-day[data-v="0"]'); await p.waitForTimeout(450);

    // ---- hoje: marcado uma vez, no dia certo, e dito para quem usa leitor de tela
    const hj = await p.evaluate(() => {
      const idx = (new Date().getDay() + 6) % 7;
      const b = [...document.querySelectorAll('.cdp-day')];
      const marcados = b.filter(e => e.getAttribute('data-hoje') === '1');
      const sombra = marcados[0] ? getComputedStyle(marcados[0], '::after') : null;
      return { idx, marcados: marcados.map(e => e.dataset.v), aria: marcados[0] ? marcados[0].getAttribute('aria-label') : null, outros: b.filter(e => e.getAttribute('data-hoje') !== '1').every(e => !/hoje/.test(e.getAttribute('aria-label'))), alt: Math.round(b[0].getBoundingClientRect().height), sombra: !!sombra && sombra.content !== 'none' && parseFloat(sombra.width) >= 6 && sombra.borderRadius.includes('50%') };
    });
    t(L + 'hoje: um só dia marcado, o certo, com "hoje" no nome falado e traço visível', hj.marcados.length === 1 && Number(hj.marcados[0]) === hj.idx && /, hoje$/.test(hj.aria) && hj.outros && hj.sombra, JSON.stringify(hj));
    t(L + 'hoje: botões de dia mantêm 44 px ou mais de altura', hj.alt >= 44, hj.alt);

    // ---- seletor de dias fixo ao rolar
    const pos0 = await p.evaluate(() => { const d = document.querySelector('.cdp-daybar'); return { sticky: getComputedStyle(d).position, topAntes: Math.round(d.getBoundingClientRect().top) }; });
    await p.evaluate(() => { const r = document.querySelector('.cdp-meals'); window.scrollTo({ top: r.getBoundingClientRect().top + scrollY + 200, behavior: 'instant' }); }); await p.waitForTimeout(500);
    const fx = await p.evaluate(() => {
      const d = document.querySelector('.cdp-daybar').getBoundingClientRect(), tb = document.querySelector('.topbar').getBoundingClientRect(), sn = document.getElementById('subnav-host');
      const snb = sn && !sn.hidden && ['sticky', 'fixed'].includes(getComputedStyle(sn).position) ? sn.getBoundingClientRect().bottom : 0;
      const alvo = document.elementFromPoint(d.left + d.width / 2, d.top + d.height / 2);   // centro da barra (cai num botão de dia)
      return { top: Math.round(d.top), bottom: Math.round(d.bottom), tbBottom: Math.round(tb.bottom), snBottom: Math.round(snb), toca: !!(alvo && alvo.closest('.cdp-days')), sw: document.documentElement.scrollWidth - innerWidth, scroll: Math.round(scrollY) };
    });
    t(L + 'ao rolar o cardápio o seletor de dias gruda logo abaixo da barra do topo, visível e clicável', pos0.sticky === 'sticky' && fx.scroll > 300 && fx.top >= Math.max(fx.tbBottom, fx.snBottom) - 1 && fx.top < Math.max(fx.tbBottom, fx.snBottom) + 24 && fx.toca, JSON.stringify([pos0, fx]));
    t(L + 'seletor fixo: sem rolagem lateral', fx.sw <= 0, fx.sw);
    await p.evaluate(() => { const b = document.querySelector('.cdp-day[data-v="2"]'); b.click(); }); await p.waitForTimeout(450);
    t(L + 'seletor fixo: trocar de dia a partir dele funciona', await p.evaluate(() => document.querySelector('.cdp-day[data-v="2"]').getAttribute('aria-pressed')) === 'true');
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    if (axeSrc) {
      await p.evaluate(src => { if (!window.axe) (0, eval)(src); }, axeSrc);
      const v = await p.evaluate(async () => { const r = await window.axe.run('#cardapio-body', { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ':' + x.nodes.map(n => n.target.join(' ')).join(';')); });
      t(L + 'axe (WCAG A/AA) no Cardápio sem violações', v.length === 0, v.join(' | '));
    }
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
