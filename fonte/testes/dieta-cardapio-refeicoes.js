// PR-35: Dieta › Cardápio (parte 2) igual ao protótipo (Dieta.dc.html): blocos de refeição (emoji + nome, horário embaixo, kcal à direita com "% do dia",
// barra, itens com medida caseira e gramas em duas linhas, chips P/C/G no rodapé), nota da TACO e Lista de compras como cartão (PDF/Copiar/Limpar, grupos recolhíveis com "n de N").
// Uso: node dieta-cardapio-refeicoes.js http://localhost:8791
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
      const rr = e => e.getBoundingClientRect();
      const meals = [...document.querySelectorAll('.cdp-meal')].map(m => {
        const h3 = m.querySelector('.cdp-mh h3'), em = m.querySelector('.cdp-em'), tm = m.querySelector('.cdp-hr time'), mt = m.querySelector('.cdp-mt'), sh = m.querySelector('.cdp-share-txt'), mk = m.querySelector('.cdp-mk'), mhl = m.querySelector('.cdp-mhl');
        const it = [...m.querySelectorAll('.cdp-it')], mm = [...m.querySelectorAll('.cdp-mm-i')];
        const dois = it.filter(x => x.querySelector('.cdp-q small'));
        return { slot: m.dataset.slot, rad: cs(m).borderTopLeftRadius, pad: cs(m).paddingLeft, emTxt: em && em.querySelector('svg use') ? em.querySelector('svg use').getAttribute('href') + (/\p{Extended_Pictographic}/u.test(em.textContent) ? '!emoji' : '') : '', nome: h3 ? h3.querySelector('span:not(.cdp-em)').textContent.trim() : '', hora: tm ? tm.textContent.trim() : '', horaAbaixo: !!tm && rr(tm).top >= rr(h3).bottom - 1, horaFs: tm ? cs(tm).fontSize : '',
          kcal: mt ? mt.textContent.trim() : '', kFam: mt ? fam(mt) : '', kFs: mt ? cs(mt).fontSize : '', pct: sh ? sh.textContent.trim() : '', direita: !!mk && rr(mk).left > rr(mhl).left, pctAbaixo: !!sh && rr(sh).top >= rr(mt).bottom - 1,
          barH: Math.round(rr(m.querySelector('.cdp-share-bar')).height), itens: it.length, itFs: it[0] ? cs(it[0]).fontSize : '', itH: it.map(x => Math.round(rr(x).height)), nomeFam: it[0] ? fam(it[0].querySelector('.cdp-n')) : '', qFam: it[0] ? fam(it[0].querySelector('.cdp-q b')) : '', qFw: it[0] ? cs(it[0].querySelector('.cdp-q b')).fontWeight : '',
          doisTxt: dois.slice(0, 2).map(x => x.querySelector('.cdp-q b').textContent.trim() + '|' + x.querySelector('.cdp-q small').textContent.trim()),
          chips: mm.map(x => x.textContent.replace(/\s+/g, ' ').trim()), chipsBd: cs(m.querySelector('.cdp-mm')).borderTopWidth, chipsFs: cs(m.querySelector('.cdp-mm')).fontSize, chipsFinal: m.querySelector('.cdp-mm') === m.lastElementChild || !!m.lastElementChild.classList.contains('cdp-mm'), over: rr(m).right > document.documentElement.clientWidth + 1 };
      });
      const taco = q('.cdp-taco'), dc = q('.cdp-daycard');
      return { meals, taco: taco ? taco.textContent.trim() : '', tacoDentro: !!taco && dc.contains(taco), tacoDepois: !!taco && !!(q('.cdp-meals').compareDocumentPosition(taco) & Node.DOCUMENT_POSITION_FOLLOWING), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    const M = g.meals;
    t(L + 'refeições: cartões de raio 18 e respiro 14, cada um com ícone de linha e nome em linha', M.length >= 3 && M.every(m => m.rad === '18px' && m.pad === '14px' && /^#i-[a-z-]+$/.test(m.emTxt) && m.nome.length > 2), JSON.stringify(M.map(m => [m.slot, m.rad, m.pad, m.emTxt, m.nome])));
    t(L + 'horário sugerido (HH:MM, 12 px) logo abaixo do nome', M.every(m => /^\d{2}:\d{2}$/.test(m.hora) && m.horaAbaixo && m.horaFs === '12px'), JSON.stringify(M.map(m => [m.hora, m.horaAbaixo, m.horaFs])));
    t(L + 'kcal da refeição à direita (Barlow Condensed 22 px) com "N% do dia" embaixo', M.every(m => /^[\d.]+ kcal$/.test(m.kcal) && /Barlow/.test(m.kFam) && m.kFs === '22px' && /^\d+% do dia$/.test(m.pct) && m.direita && m.pctAbaixo), JSON.stringify(M.map(m => [m.kcal, m.kFam, m.kFs, m.pct, m.direita, m.pctAbaixo])));
    const soma = M.reduce((a, m) => a + parseInt(m.pct), 0);
    t(L + 'as partes do dia somam 100% (±3)', Math.abs(soma - 100) <= 3, soma);
    t(L + 'barra da refeição com 6 px', M.every(m => m.barH >= 5 && m.barH <= 7), JSON.stringify(M.map(m => m.barH)));
    t(L + 'itens: Work Sans 14 px, quantidade em negrito (600) e linhas de 38 a 40 px quando de uma linha só (até 62 px com duas)', M.every(m => m.itFs === '14px' && /Work Sans/.test(m.nomeFam) && /Work Sans/.test(m.qFam) && m.qFw === '600') && M.some(m => m.itH.some(h => h >= 37 && h <= 41)) && M.every(m => m.itH.every(h => h >= 37 && h <= 62)), JSON.stringify(M.map(m => [m.itFs, m.nomeFam, m.qFam, m.qFw, m.itH])));
    t(L + 'medida caseira em cima e "≈ N g" embaixo nos itens com unidade', M.some(m => m.doisTxt.length) && M.every(m => m.doisTxt.every(x => /^[^|]+\|≈ [\d.,]+ (g|ml|kg|L)$/.test(x))), JSON.stringify(M.map(m => m.doisTxt)));
    t(L + 'chips P/C/G no rodapé do bloco, com linha de separação e 12 px', M.every(m => m.chips.length === 3 && /^P \d+ g$/.test(m.chips[0]) && /^C \d+ g$/.test(m.chips[1]) && /^G \d+ g$/.test(m.chips[2]) && m.chipsBd === '1px' && m.chipsFs === '12px'), JSON.stringify(M.map(m => [m.chips, m.chipsBd, m.chipsFs])));
    t(L + 'nenhum bloco passa da tela e a página não rola de lado', M.every(m => !m.over) && g.over <= 0, JSON.stringify([M.map(m => m.over), g.over]));
    t(L + 'nota da TACO dentro do cartão do dia, depois das refeições', /^Valores por 100 g da Tabela TACO/.test(g.taco) && g.tacoDentro && g.tacoDepois, g.taco);

    // ---- Lista de compras
    await p.evaluate(() => { const d = document.querySelector('.cdp-shop'); d.open = true; d.scrollIntoView(); }); await p.waitForTimeout(400);
    const s = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect();
      const shop = q('.cdp-shop'), tt = shop.querySelector('.cdp-shop-t'), tools = [...shop.querySelectorAll('.cdp-shop-tools .btn')].filter(b => !b.hidden), gr = [...shop.querySelectorAll('.cdp-grp')];
      const ic = shop.querySelector('.cdp-shop-ic'), gall = shop.querySelector('.cdp-gall');
      return { rad: cs(shop).borderTopLeftRadius, pad: cs(shop).paddingLeft, tFs: cs(tt).fontSize, tFw: cs(tt).fontWeight, tFam: cs(tt).fontFamily.split(',')[0].replace(/["']/g, ''), ic: !!ic, n: shop.querySelector('.cdp-shop-n').textContent.trim(),
        tools: tools.map(b => [b.textContent.trim(), Math.round(rr(b).height), Math.round(rr(b).width), Math.round(rr(b).top)]),
        gall: gall ? gall.textContent.trim() : '', grupos: gr.map(x => ({ open: x.open, n: x.querySelector('[data-grp-n]').textContent.trim(), h: Math.round(rr(x.querySelector('summary')).height) })),
        dois: [...shop.querySelectorAll('.cdp-buy .cdp-q small')].length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    t(L + 'Lista de compras: cartão de raio 18 e respiro 20, título Work Sans 18/600, contagem ao lado e sem o ícone antigo', s.rad === '18px' && s.pad === '20px' && s.tFs === '18px' && s.tFw === '600' && s.tFam === 'Work Sans' && !s.ic && /itens?$/.test(s.n), JSON.stringify([s.rad, s.pad, s.tFs, s.tFw, s.tFam, s.ic, s.n]));
    t(L + 'botões PDF, Copiar e Limpar lado a lado, com 44 px e a mesma largura', s.tools.length >= 3 && s.tools.map(x => x[0]).join(',').startsWith('PDF,') && /Copiar/.test(s.tools.map(x => x[0]).join()) && /Limpar/.test(s.tools.map(x => x[0]).join()) && s.tools.every(x => x[1] >= 44) && Math.max(...s.tools.map(x => x[3])) - Math.min(...s.tools.map(x => x[3])) <= 2 && Math.max(...s.tools.map(x => x[2])) - Math.min(...s.tools.map(x => x[2])) <= 2, JSON.stringify(s.tools));
    t(L + 'grupos recolhíveis (abertos), com "0 de N" e cabeçalho de 48 px ou mais; botão "Recolher todos"', s.grupos.length >= 3 && s.grupos.every(x => x.open && /^0 de \d+$/.test(x.n) && x.h >= 48) && s.gall === 'Recolher todos', JSON.stringify([s.grupos, s.gall]));
    t(L + 'itens da lista com a medida em cima e "≈ N" embaixo quando há unidade', s.dois > 0, s.dois);
    t(L + 'lista aberta: sem rolagem lateral', s.over <= 0, s.over);
    // marcar um item atualiza "n de N" do grupo e o resumo geral
    await p.locator('.cdp-grp .cdp-buy').first().click(); await p.waitForTimeout(250);
    const c1 = await p.evaluate(() => ({ g: document.querySelector('.cdp-grp [data-grp-n]').textContent.trim(), tot: document.querySelector('[data-buy-txt]').textContent.trim() }));
    t(L + 'marcar um item: o grupo mostra "1 de N" e o resumo "1 de M comprados"', /^1 de \d+$/.test(c1.g) && /^1 de \d+ comprados$/.test(c1.tot), JSON.stringify(c1));
    await p.click('[data-cdp="limpar-compras"]'); await p.waitForTimeout(250);
    const c0 = await p.evaluate(() => document.querySelector('.cdp-grp [data-grp-n]').textContent.trim());
    t(L + 'Limpar zera a contagem do grupo', /^0 de \d+$/.test(c0), c0);
    // recolher / expandir todos
    await p.click('[data-cdp="grupos"]'); await p.waitForTimeout(250);
    const r1 = await p.evaluate(() => ({ abertos: [...document.querySelectorAll('.cdp-grp')].filter(x => x.open).length, lbl: document.querySelector('[data-cdp="grupos"]').textContent.trim() }));
    t(L + 'Recolher todos fecha os grupos e o botão vira "Expandir todos"', r1.abertos === 0 && r1.lbl === 'Expandir todos', JSON.stringify(r1));
    await p.locator('.cdp-grp > summary').first().click(); await p.waitForTimeout(250);
    const r2 = await p.evaluate(() => ({ abertos: [...document.querySelectorAll('.cdp-grp')].filter(x => x.open).length, lbl: document.querySelector('[data-cdp="grupos"]').textContent.trim() }));
    t(L + 'abrir um grupo à mão mantém "Expandir todos" (ainda há grupos fechados)', r2.abertos === 1 && r2.lbl === 'Expandir todos', JSON.stringify(r2));
    await p.click('[data-cdp="grupos"]'); await p.waitForTimeout(250);
    const r3 = await p.evaluate(() => ({ abertos: [...document.querySelectorAll('.cdp-grp')].filter(x => x.open).length, n: document.querySelectorAll('.cdp-grp').length, lbl: document.querySelector('[data-cdp="grupos"]').textContent.trim() }));
    t(L + 'Expandir todos reabre tudo e volta a "Recolher todos"', r3.abertos === r3.n && r3.lbl === 'Recolher todos', JSON.stringify(r3));
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const r = await axe.run(document.getElementById('view-dieta'), { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
      t(L + 'axe sem violações na Dieta › Cardápio (refeições e lista de compras)', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
