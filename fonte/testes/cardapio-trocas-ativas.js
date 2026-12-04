// ng-113 (DCA-09): "Trocas ativas" no pop-up Trocar alimentos, cada uma com "Remover". Uso: node fonte/testes/cardapio-trocas-ativas.js http://localhost:8791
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
  const planta = (p, trocas) => p.evaluate(async trocas => { const db = await window.claude.use('db'); const d = await db.doc('config/settings').get(); const s = d.exists ? d.data() : {}; s.cardapio = { configurado: true, jeito: 'omni', rotina: 'marmita', restricoes: { lactose: false, gluten: false }, trocas }; await db.doc('config/settings').set(s); }, trocas);
  const T = [{ d: 0, s: 'almoco', de: 'patinho', para: 'frango' }, { d: 0, s: 'almoco', de: 'frango', para: 'sardinha' }, { d: -1, s: 'cafe', de: 'ovo', para: 'queijo' }];

  for (const [w, h, px] of [[390, 844, 16], [360, 800, 20.8]]) {
    const L = '[' + w + (px > 16 ? ' / fonte 130 %' : '') + '] ';
    const { c, p } = await abre(w, h);
    await planta(p, T); await p.reload(); await p.waitForTimeout(1800); await abreCardapio(p);
    if (px > 16) await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    await p.evaluate(() => document.querySelector('[data-cdp="editar"]').click()); await p.waitForTimeout(400);
    const n = await p.locator('.cdp-ativa').count();
    t(L + 'lista "Trocas ativas (3)" com 3 linhas e 3 botões "Remover"', n === 3 && await p.locator('[data-pop="remover"]').count() === 3 && /trocas ativas \(3\)/i.test(await p.locator('#modal-root .cdp-lbl', { hasText: 'Trocas ativas' }).innerText()));
    const txt = await p.locator('.cdp-ativas').innerText();
    t(L + 'cada linha diz refeição, alimentos e alcance', /Almoço/.test(txt) && /Café da manhã/.test(txt) && /Todos os dias/.test(txt) && /Só em Seg/.test(txt), txt.replace(/\s+/g, ' '));
    const geo = await p.evaluate(() => { const m = document.querySelector('#modal-root .modal').getBoundingClientRect(); return { sobra: document.documentElement.scrollWidth > innerWidth + 1, btn: Math.min(...[...document.querySelectorAll('[data-pop="remover"]')].map(b => b.getBoundingClientRect().height)), dentro: [...document.querySelectorAll('.cdp-ativa')].every(e => { const r = e.getBoundingClientRect(); return r.right <= m.right + 0.5 && r.left >= m.left - 0.5; }) }; });
    t(L + 'sem rolagem lateral, linhas dentro do pop-up e "Remover" com 44 px de altura', !geo.sobra && geo.dentro && geo.btn >= 44, JSON.stringify(geo));
    // remover a 1ª troca leva a dependente junto (patinho→frango→sardinha)
    await p.locator('[data-pop="remover"]').first().click(); await p.waitForTimeout(400);
    let sv = await salvo(p);
    t(L + 'Remover tira a troca e a que dependia dela (3 → 1), salvo no aparelho', sv && sv.trocas && sv.trocas.length === 1 && sv.trocas[0].s === 'cafe', JSON.stringify(sv && sv.trocas));
    t(L + 'a lista se atualiza ("Trocas ativas (1)") e a mensagem avisa o que voltou', await p.locator('.cdp-ativa').count() === 1 && /Troca removida: .* volta a ser/.test(await p.locator('[data-pop-msg]').innerText()) && /mais 1/.test(await p.locator('[data-pop-msg]').innerText()), await p.locator('[data-pop-msg]').innerText());
    t(L + 'o foco vai para o próximo "Remover" (não se perde)', await p.evaluate(() => document.activeElement && document.activeElement.dataset.pop === 'remover'));
    t(L + 'o botão "Restaurar todas" acompanha a contagem (1)', /\(1\)/.test(await p.locator('[data-pop="restaurar"]').innerText()));
    await p.locator('[data-pop="remover"]').first().click(); await p.waitForTimeout(400);
    sv = await salvo(p);
    t(L + 'removendo a última, a seção some e a lista salva fica vazia', await p.locator('.cdp-ativas').count() === 0 && sv && (!sv.trocas || sv.trocas.length === 0));
    t(L + 'sem erros de página', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
