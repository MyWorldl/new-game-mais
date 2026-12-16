// PR-43 · Dieta › Cardápio: o painel "Alimentos" é INLINE (cartão logo abaixo de "Cardápio da semana"), como no protótipo, e não mais uma folha inferior (diálogo).
// Uso: node fonte/testes/dieta-cardapio-alimentos-inline.js http://localhost:8791
const { chromium } = require('playwright');
const { abreCardapio, abreAjustar } = require('./cardapio-ajuda.js'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 700], [360, 800], [390, 844], [1024, 800]]) {
    const L = '[' + w + '] ';
    const c = await b.newContext({ viewport: { width: w, height: h } });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.errs = [];
    p.on('pageerror', e => p.errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push('CE ' + m.text()); });
    await p.goto(URL_); await p.waitForTimeout(1200);
    const hoje = iso(Date.now());
    await p.evaluate(async (hoje) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.tr', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', pesoMetaKg: 80, experiencia: 'intermediario', local: 'academia' });
      await db.doc('medicoes/' + hoje).set({ data: hoje, pesoKg: 82.4, cinturaCm: 90, quadrilCm: 100 });
    }, hoje);
    await p.reload(); await p.waitForTimeout(1800); await abreCardapio(p);
    const aberto = () => p.evaluate(() => { const s = document.getElementById('cdp-alim'); return !!s && !s.hidden && s.getClientRects().length > 0; });

    // 1) estado inicial: fechado, botão com aria-expanded=false e texto do protótipo
    const ini = await p.evaluate(() => { const bt = document.querySelector('[data-cdp="editar"]'), s = document.getElementById('cdp-alim'); return { hid: !s || s.hidden || s.getClientRects().length === 0, exp: bt.getAttribute('aria-expanded'), ctl: bt.getAttribute('aria-controls'), txt: bt.innerText.trim(), pop: bt.hasAttribute('aria-haspopup') }; });
    t(L + 'começa fechado: botão "Trocar ou escolher alimentos", aria-expanded=false, controla #cdp-alim, sem aria-haspopup', ini.hid && ini.exp === 'false' && ini.ctl === 'cdp-alim' && ini.txt === 'Trocar ou escolher alimentos' && !ini.pop, JSON.stringify(ini));

    // 2) abre: cartão inline, sem diálogo, sem inert, no lugar do protótipo
    await p.evaluate(() => { const bt = document.querySelector('[data-cdp="editar"]'); bt.focus({ preventScroll: true }); bt.click(); }); await p.waitForTimeout(500);
    const ab = await p.evaluate(() => { const bt = document.querySelector('[data-cdp="editar"]'), s = document.getElementById('cdp-alim'), top = document.querySelector('.cdp-top'); return { exp: bt.getAttribute('aria-expanded'), txt: bt.innerText.trim(), modal: document.querySelectorAll('#modal-root .modal, [role="dialog"]').length, inert: !!document.querySelector('[inert]'), ordem: top.nextElementSibling === s, h2: (s.querySelector('h2') || {}).innerText, lab: s.getAttribute('aria-labelledby'), foco: document.activeElement === bt, sec: s.tagName, card: s.classList.contains('card') }; });
    t(L + 'abre INLINE: cartão <section> "Alimentos" logo depois de "Cardápio da semana", sem diálogo e sem fundo inerte', await aberto() && ab.modal === 0 && !ab.inert && ab.ordem && ab.h2 === 'Alimentos' && ab.lab === 'cdp-alim-h' && ab.sec === 'SECTION' && ab.card, JSON.stringify(ab));
    t(L + 'o botão vira "Fechar alimentos" (aria-expanded=true) e o foco continua nele', ab.exp === 'true' && ab.txt === 'Fechar alimentos' && ab.foco, JSON.stringify(ab));

    // 3) cabeçalho e abas
    const cab = await p.evaluate(() => { const s = document.getElementById('cdp-alim'), h = s.querySelector('.cdp-alim-head'), hr = h.querySelector('h2').getBoundingClientRect(), ir = h.querySelector('.cdp-alim-info').getBoundingClientRect(), bar = getComputedStyle(h.querySelector('h2'), '::before'); const tabs = [...s.querySelectorAll('[role="tab"]')]; return { info: h.querySelector('.cdp-alim-info').innerText.trim(), mesmaLinha: Math.abs(hr.top - ir.top) < 20, barra: bar.width + '/' + bar.height, tabs: tabs.map(x => x.innerText.trim()), h: Math.min(...tabs.map(x => x.getBoundingClientRect().height)), sel: tabs.map(x => x.getAttribute('aria-selected')).join(), rad: getComputedStyle(s).borderTopLeftRadius, pad: getComputedStyle(s).paddingLeft }; });
    t(L + 'cabeçalho: título com barra de acento 3×16 e o resumo à direita ("nenhuma troca")', cab.barra === '3px/16px' && /nenhuma troca/.test(cab.info), JSON.stringify(cab));
    t(L + 'abas "Trocar um item" | "O que eu como" com 44 px, a primeira ativa; cartão com raio 22 e padding 20', cab.tabs.join('|') === 'Trocar um item|O que eu como' && cab.h >= 44 && cab.sel === 'true,false' && cab.rad === '22px' && cab.pad === '20px', JSON.stringify(cab));

    // 4) trocar de aba mantém tudo aberto; o resumo acompanha
    await p.click('#cdp-aba-meus'); await p.waitForTimeout(300);
    t(L + 'aba "O que eu como": resumo "automático", sem diálogo e foco na aba', await aberto() && /autom/i.test(await p.locator('#cdp-alim .cdp-alim-info').innerText()) && await p.evaluate(() => document.activeElement.id === 'cdp-aba-meus') && await p.locator('#cdp-pan-meus [data-meus="alimento"]').count() > 20);
    // teclado: setas
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(250);
    t(L + 'seta esquerda volta a "Trocar um item" e leva o foco', await p.evaluate(() => document.getElementById('cdp-aba-trocar').getAttribute('aria-selected') === 'true' && document.activeElement.id === 'cdp-aba-trocar'));

    // 5) faz uma troca: o cartão e o cardápio acompanham; o foco não se perde
    await p.click('#cdp-alim [data-pop="refeicao"][data-v="almoco"]'); await p.waitForTimeout(150);
    const prot = await p.evaluate(() => { const r = [...document.querySelectorAll('#cdp-alim [data-pop="alimento"]')].find(b => /frango|patinho|acém|ovo|sardinha|iogurte/i.test(b.innerText)); return r ? r.dataset.v : null; });
    await p.click('#cdp-alim [data-pop="alimento"][data-v="' + prot + '"]'); await p.waitForTimeout(150);
    const alt = await p.evaluate(() => { const r = document.querySelector('#cdp-alim [data-pop="para"]:not(.on)'); return r ? r.dataset.v : null; });
    await p.click('#cdp-alim [data-pop="para"][data-v="' + alt + '"]'); await p.waitForTimeout(450);
    t(L + 'trocar um alimento: mensagem de confirmação, resumo "1 troca feita" e foco continua no cartão', /Trocado:/.test(await p.locator('#cdp-alim [data-pop-msg]').innerText()) && /1 troca feita/.test(await p.locator('#cdp-alim .cdp-alim-info').innerText()) && await p.evaluate(() => !!document.activeElement.closest('#cdp-alim')));
    t(L + 'o cartão do dia mostra o item trocado enquanto o painel segue aberto', await aberto() && await p.locator('.cdp-it[data-troca]').count() >= 1);

    // 6) trocar o dia com o painel aberto: continua aberto e fala do novo dia
    const dia0 = await p.locator('#cdp-pan-trocar .sub').innerText();
    await p.click('.cdp-day[data-v="3"]'); await p.waitForTimeout(500);
    t(L + 'mudar o dia da semana com o painel aberto: continua aberto e o texto passa a falar do novo dia', await aberto() && (await p.locator('#cdp-pan-trocar .sub').innerText()) !== dia0 && /^Qui/.test(await p.locator('#cdp-pan-trocar .sub').innerText()), dia0);

    // 7) "Meus alimentos" (em Ajustar cardápio) abre o MESMO cartão, na outra aba
    await p.evaluate(() => document.querySelector('[data-cdp="editar"]').click()); await p.waitForTimeout(300);
    t(L + '"Fechar alimentos" esconde o cartão (display none) e o botão volta ao rótulo original', !(await aberto()) && await p.evaluate(() => { const bt = document.querySelector('[data-cdp="editar"]'); return bt.getAttribute('aria-expanded') === 'false' && bt.innerText.trim() === 'Trocar ou escolher alimentos'; }));
    await abreAjustar(p);
    await p.evaluate(() => document.querySelector('[data-cdp="meus"]').click()); await p.waitForTimeout(450);
    const mm = await p.evaluate(() => ({ aba: document.querySelector('#cdp-alim [role="tab"][aria-selected="true"]').dataset.v, exp: document.querySelector('[data-cdp="meus"]').getAttribute('aria-expanded'), main: document.querySelector('[data-cdp="editar"]').innerText.trim() }));
    t(L + '"Meus alimentos" abre o mesmo cartão na aba "O que eu como"', await aberto() && mm.aba === 'meus' && mm.exp === 'true' && mm.main === 'Fechar alimentos', JSON.stringify(mm));

    // 8) fechar com o foco dentro do cartão devolve o foco ao botão principal
    await p.focus('#cdp-aba-meus');
    await p.evaluate(() => document.querySelector('[data-cdp="editar"]').click()); await p.waitForTimeout(250);
    t(L + 'ao fechar, o foco vai para "Trocar ou escolher alimentos"', !(await aberto()) && await p.evaluate(() => document.activeElement === document.querySelector('[data-cdp="editar"]')));

    // 9) reabre: começa de novo na aba "Trocar um item"
    await p.evaluate(() => document.querySelector('[data-cdp="editar"]').click()); await p.waitForTimeout(350);
    t(L + 'reabrir pelo botão principal começa em "Trocar um item"', await p.evaluate(() => document.querySelector('#cdp-alim [role="tab"][aria-selected="true"]').dataset.v === 'trocar'));

    // 10) geometria e acessibilidade
    const geo = await p.evaluate(() => { const s = document.getElementById('cdp-alim').getBoundingClientRect(); return { sobra: document.documentElement.scrollWidth > innerWidth + 1, dentro: s.left >= -0.5 && s.right <= innerWidth + 0.5, fora: [...document.querySelectorAll('#cdp-alim *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).slice(0, 4).map(e => e.tagName + '.' + String(e.className).slice(0, 30)) }; });
    t(L + 'sem rolagem lateral e tudo dentro da tela', !geo.sobra && geo.dentro && geo.fora.length === 0, JSON.stringify(geo));
    if (axeSrc && w <= 390) {
      await p.evaluate(axeSrc);
      for (const aba of ['trocar', 'meus']) {
        await p.evaluate(a => document.getElementById('cdp-aba-' + a).click(), aba); await p.waitForTimeout(300);
        const v = await p.evaluate(async () => (await axe.run(document.getElementById('cdp-alim'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')));
        t(L + 'axe: cartão "Alimentos" (' + aba + ') sem violações', v.length === 0, v.join(' ; '));
      }
    }
    t(L + 'sem erros de página', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
