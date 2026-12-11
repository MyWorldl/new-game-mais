// ng-114 (DCA-07) / PR-43: painel único (agora INLINE) "Alimentos" com as abas "Trocar um item" e "O que eu como". Uso: node fonte/testes/cardapio-painel-unico.js http://localhost:8791
const { chromium } = require('playwright');
const { abreCardapio, escolhe, valorDe } = require('./cardapio-ajuda.js'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
const SHOTS = process.argv[3] || '';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
(async () => {
  const b = await chromium.launch();
  const abre = async (w, h) => {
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
    await p.reload(); await p.waitForTimeout(1800);
    await abreCardapio(p);
    return { c, p };
  };
  const salvo = p => p.evaluate(async () => { const db = await window.claude.use('db'); const d = await db.doc('config/settings').get(); return d.exists ? (d.data().cardapio || null) : null; });
  const aba = p => p.evaluate(() => { const s = document.querySelector('#cdp-alim [role="tab"][aria-selected="true"]'); return s ? s.dataset.v : null; });

  for (const [w, h, px] of [[390, 844, 16], [360, 800, 20.8]]) {
    const L = '[' + w + (px > 16 ? ' / fonte 130 %' : '') + '] ';
    const { c, p } = await abre(w, h);
    if (px > 16) await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    // 1) "Trocar alimentos" abre o painel na aba "Trocar um item"
    await p.evaluate(() => { const b = document.querySelector('[data-cdp="editar"]'); b.focus({ preventScroll: true }); b.click(); }); await p.waitForTimeout(400);
    t(L + '"Trocar ou escolher alimentos" abre o cartão INLINE "Alimentos" na aba "Trocar um item" (sem diálogo)', await p.locator('#modal-root .modal').count() === 0 && await p.locator('#cdp-alim').isVisible() && /^Alimentos$/.test(await p.locator('#cdp-alim h2').innerText()) && await aba(p) === 'trocar' && await p.locator('[data-cdp="editar"]').getAttribute('aria-expanded') === 'true' && /Fechar alimentos/.test(await p.locator('[data-cdp="editar"]').innerText()));
    const tabs = await p.evaluate(() => { const tl = document.querySelector('#cdp-alim [role="tablist"]'); const ts = [...tl.querySelectorAll('[role="tab"]')]; return { n: ts.length, txt: ts.map(x => x.innerText.trim()), h: Math.min(...ts.map(x => x.getBoundingClientRect().height)), ctrl: ts.every(x => document.getElementById(x.getAttribute('aria-controls'))), idx: ts.map(x => x.tabIndex).join(), vis: [...document.querySelectorAll('#cdp-alim [role="tabpanel"]')].map(x => !x.hidden).join() }; });
    t(L + 'duas abas "Trocar um item" | "O que eu como", 44 px, ligadas aos painéis, só a ativa na ordem do Tab', tabs.n === 2 && tabs.txt[0] === 'Trocar um item' && tabs.txt[1] === 'O que eu como' && tabs.h >= 44 && tabs.ctrl && tabs.idx === '0,-1' && tabs.vis === 'true,false', JSON.stringify(tabs));
    t(L + 'a aba "Trocar um item" traz refeições, alimentos e alternativas', await p.locator('#cdp-pan-trocar [data-pop="refeicao"]').count() >= 3 && await p.locator('#cdp-pan-trocar [data-pop="alimento"]').count() >= 3 && await p.locator('#cdp-pan-trocar [data-pop="para"]').count() >= 1);
    // 2) escolhe um alimento, vai para "O que eu como" e volta: a seleção continua
    await p.click('#cdp-pan-trocar [data-pop="refeicao"][data-v="jantar"]'); await p.waitForTimeout(150);
    await p.click('#cdp-aba-meus'); await p.waitForTimeout(300);
    t(L + 'tocar "O que eu como" troca de aba sem fechar o cartão; o foco vai para a aba', await aba(p) === 'meus' && await p.locator('#cdp-alim').isVisible() && await p.evaluate(() => document.activeElement.id === 'cdp-aba-meus') && await p.locator('#cdp-pan-meus [data-meus="alimento"]').count() > 20 && await p.locator('#cdp-pan-trocar [data-pop]').count() === 0);
    // 3) desmarca um alimento em "O que eu como" e confere a coerência em "Trocar um item"
    const alvo = await p.evaluate(() => { const b = [...document.querySelectorAll('#cdp-pan-meus [data-meus="alimento"][aria-pressed="true"]')].find(x => /Frango/i.test(x.innerText)) || document.querySelector('#cdp-pan-meus [data-meus="alimento"][aria-pressed="true"]'); return { id: b.dataset.v, nome: b.innerText.trim() }; });
    await p.click('#cdp-pan-meus [data-meus="alimento"][data-v="' + alvo.id + '"]'); await p.waitForTimeout(300);
    t(L + 'desmarcar um alimento em "O que eu como" grava no aparelho e mantém o painel aberto', await p.locator('#cdp-alim').isVisible() && (await salvo(p) || {}).meus && !(await salvo(p)).meus.includes(alvo.id), alvo.nome);
    await p.click('#cdp-aba-trocar'); await p.waitForTimeout(300);
    const emTroca = await p.evaluate(() => [...document.querySelectorAll('#cdp-pan-trocar [data-pop="alimento"],#cdp-pan-trocar [data-pop="para"]')].map(b => b.dataset.v));
    t(L + 'de volta em "Trocar um item": a refeição escolhida (Jantar) continua e o alimento desmarcado não aparece', await p.locator('#cdp-pan-trocar [data-pop="refeicao"][aria-pressed="true"]').getAttribute('data-v') === 'jantar' && !emTroca.includes(alvo.id), JSON.stringify(emTroca.slice(0, 8)));
    // 4) teclado: setas trocam de aba (padrão WAI-ARIA)
    await p.focus('#cdp-aba-trocar'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
    t(L + 'teclado: seta direita abre "O que eu como" e leva o foco', await aba(p) === 'meus' && await p.evaluate(() => document.activeElement.id === 'cdp-aba-meus'));
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(250);
    t(L + 'teclado: seta esquerda volta a "Trocar um item"', await aba(p) === 'trocar');
    // 5) geometria
    const geo = await p.evaluate(() => { const m = document.querySelector('#cdp-alim').getBoundingClientRect(); return { sobra: document.documentElement.scrollWidth > innerWidth + 1, abas: [...document.querySelectorAll('#cdp-alim [role="tab"]')].every(t => { const r = t.getBoundingClientRect(); return r.left >= m.left - 0.5 && r.right <= m.right + 0.5; }), fora: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).slice(0, 6).map(e => e.tagName + '.' + String(e.className).slice(0, 40) + ' ' + Math.round(e.getBoundingClientRect().right)) }; });
    t(L + 'sem rolagem lateral e abas dentro do cartão', !geo.sobra && geo.abas, JSON.stringify(geo));
    // 6) "Fechar alimentos" recolhe o cartão; o foco fica no botão
    await p.click('[data-cdp="editar"]'); await p.waitForTimeout(350);
    t(L + '"Fechar alimentos" esconde o cartão, o botão volta a "Trocar ou escolher alimentos" e mantém o foco', await p.locator('#cdp-alim').isHidden() && await p.locator('[data-cdp="editar"]').getAttribute('aria-expanded') === 'false' && /Trocar ou escolher alimentos/.test(await p.locator('[data-cdp="editar"]').innerText()) && await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-cdp') === 'editar'));
    // 7) "Meus alimentos" abre o MESMO painel na outra aba
    await p.evaluate(() => { const b = document.querySelector('[data-cdp="meus"]'); b.focus({ preventScroll: true }); b.click(); }); await p.waitForTimeout(400);
    t(L + '"Meus alimentos" abre o mesmo cartão na aba "O que eu como"', await p.locator('#cdp-alim').isVisible() && /^Alimentos$/.test(await p.locator('#cdp-alim h2').innerText()) && await aba(p) === 'meus' && await p.locator('#modal-root .modal').count() === 0);
    await p.click('#cdp-alim [data-meus="auto"]'); await p.waitForTimeout(300);
    t(L + '"Voltar ao automático" funciona dentro do painel', await p.locator('#cdp-alim').isVisible() && !(await salvo(p) || {}).meus);
    // a informação do cabeçalho acompanha a aba
    t(L + 'cabeçalho do cartão mostra o resumo ("automático" em Meus alimentos)', /autom/i.test(await p.locator('#cdp-alim .cdp-alim-info').innerText()));
    // trocar o dia da semana com o cartão aberto mantém o cartão aberto e atualiza a aba "Trocar um item"
    await p.click('#cdp-aba-trocar'); await p.waitForTimeout(250);
    const dia0 = await p.locator('#cdp-pan-trocar .sub').innerText();
    await p.click('.cdp-day[data-v="2"]'); await p.waitForTimeout(500);
    t(L + 'mudar o dia com o cartão aberto: continua aberto e passa a falar do novo dia', await p.locator('#cdp-alim').isVisible() && (await p.locator('#cdp-pan-trocar .sub').innerText()) !== dia0, dia0 + ' → ' + await p.locator('#cdp-pan-trocar .sub').innerText());
    // Esc não fecha (não é diálogo) e o Tab sai do cartão normalmente
    await p.focus('#cdp-aba-trocar'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    t(L + 'não é diálogo: Esc não fecha e o fundo não fica inerte', await p.locator('#cdp-alim').isVisible() && await p.evaluate(() => !document.querySelector('[inert]')));
    // ordem no documento: cartão logo depois de "Cardápio da semana" e antes da barra de dias
    t(L + 'o cartão fica entre "Cardápio da semana" e a barra de dias', await p.evaluate(() => { const a = document.querySelector('.cdp-top'), b = document.getElementById('cdp-alim'), c = document.querySelector('.cdp-daybar'); return !!(a.compareDocumentPosition(b) & 4) && !!(b.compareDocumentPosition(c) & 4) && a.nextElementSibling === b; }));
    await p.click('[data-cdp="editar"]'); await p.waitForTimeout(350);
    t(L + 'sem erros de página', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
