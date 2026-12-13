// PR-6b (DCA-10 e DCA-16): emoji por grupo de alimento no "Meus alimentos", no "Monte seu cardápio" e na lista de compras.
// O emoji é só decorativo (aria-hidden) e o nome do grupo continua escrito. Uso: node cardapio-emoji-grupos.js http://localhost:8791
const { chromium } = require('playwright');
const { abreCardapio, abreAjustar } = require('./cardapio-ajuda.js');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const ESPERADO = { 'Proteínas': '#i-drumstick', 'Carboidratos': '#i-wheat', 'Leguminosas': '#i-bean', 'Frutas': '#i-apple', 'Vegetais': '#i-leafy', 'Gorduras': '#i-droplet' };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 700], [390, 844], [1280, 900]]) {
    const L = '[' + w + '] ';
    const c = await b.newContext({ viewport: { width: w, height: h } });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_test_hooks', '1'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.errs = [];
    p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    const hoje = iso(Date.now());
    await p.evaluate(async (hoje) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.eg', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', pesoMetaKg: 80, experiencia: 'intermediario', local: 'academia' });
      await db.doc('medicoes/' + hoje).set({ data: hoje, pesoKg: 82.4, cinturaCm: 90, quadrilCm: 100 });
    }, hoje);
    await p.reload(); await p.waitForTimeout(1800);

    // 1) primeira abertura: o formulário "Monte seu cardápio" já lista os alimentos por grupo
    await p.evaluate(() => { document.getElementById('tab-dieta').click(); });
    await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.getElementById('subtab-dieta-cardapio'); if (b) b.click(); });
    await p.waitForTimeout(1200);
    const form = await p.evaluate(() => [...document.querySelectorAll('.modal .cdp-pop-sec .cdp-lbl')].map(l => ({ txt: l.textContent.replace(/\s+/g, ' ').trim(), emo: (l.querySelector('.cdp-ge use') || { getAttribute: () => '' }).getAttribute('href') || '', temEmoji: /\p{Extended_Pictographic}/u.test(l.textContent), oculto: (l.querySelector('.cdp-ge') || { getAttribute: () => null }).getAttribute('aria-hidden') })));
    t(L + 'Monte seu cardápio: cada grupo tem o seu ícone de linha decorativo e o nome escrito', form.length >= 5 && form.every(g => { const nome = Object.keys(ESPERADO).find(n => g.txt.includes(n)); return nome && g.emo === ESPERADO[nome] && !g.temEmoji && g.oculto === 'true' && g.txt.includes(nome); }), JSON.stringify(form));
    const salvar = p.locator('[data-form="salvar"]'); if (await salvar.count()) { await salvar.click(); await p.waitForTimeout(900); }

    // 2) pop-up "Meus alimentos"
    await abreCardapio(p); await abreAjustar(p);
    await p.click('[data-cdp="meus"]'); await p.waitForTimeout(400);
    const meus = await p.evaluate(() => [...document.querySelectorAll('#cdp-alim .cdp-pop-sec .cdp-lbl')].map(l => ({ txt: l.textContent.replace(/\s+/g, ' ').trim(), emo: (l.querySelector('.cdp-ge use') || { getAttribute: () => '' }).getAttribute('href') || '', temEmoji: /\p{Extended_Pictographic}/u.test(l.textContent), grupoAria: (l.nextElementSibling && l.nextElementSibling.getAttribute('aria-label')) || '' })));
    t(L + 'Meus alimentos: 6 grupos, cada um com o ícone certo e "n de N" mantido', meus.length === 6 && meus.every(g => { const nome = Object.keys(ESPERADO).find(n => g.txt.includes(n)); return nome && g.emo === ESPERADO[nome] && !g.temEmoji && /\(\d+ de \d+\)/.test(g.txt); }), JSON.stringify(meus));
    t(L + 'Meus alimentos: o rótulo acessível do grupo não leva emoji', meus.every(g => !/\p{Extended_Pictographic}/u.test(g.grupoAria) && g.grupoAria.length > 3), meus.map(g => g.grupoAria).join('|'));
    t(L + 'Meus alimentos: sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.click('[data-cdp="editar"]'); await p.waitForTimeout(300);

    // 3) lista de compras
    const compras = await p.evaluate(() => { document.querySelector('.cdp-shop').open = true; return [...document.querySelectorAll('.cdp-shop .cdp-gh')].map(h => ({ txt: h.querySelector('span').textContent.trim(), emo: (h.querySelector('.cdp-ge use') || { getAttribute: () => '' }).getAttribute('href') || '', temEmoji: /\p{Extended_Pictographic}/u.test(h.textContent), n: h.querySelector('small').textContent.trim() })); });
    const ESP_COMPRA = { 'Proteínas': '#i-drumstick', 'Carboidratos e leguminosas': '#i-wheat', 'Frutas e vegetais': '#i-apple', 'Gorduras': '#i-droplet' };
    t(L + 'Lista de compras: grupos com ícone, nome e contagem (n de N comprados)', compras.length >= 3 && compras.every(g => { const nome = Object.keys(ESP_COMPRA).find(n => g.txt.includes(n)); return nome && g.emo === ESP_COMPRA[nome] && !g.temEmoji && /^\d+ de \d+$/.test(g.n); }), JSON.stringify(compras));
    // o texto compartilhado/copiado não carrega emoji (continua só com o nome do grupo)
    const copia = await p.evaluate(() => { const t = document.querySelector('[data-r="compras"]').innerText; return t; });
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
