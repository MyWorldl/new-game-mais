// ng-modular-184: "Começar treino" na Hoje leva direto para a aba Treino (sem pop-up), e a foto do avatar não cobre o número do nível na TopBar.
// Uso: node comecar-treino-aba.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACv/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390, 1280]) {
    const L = '[' + w + '] ', mobile = w < 768;
    const { c, p } = await abre(b, w, 'dark', mobile);
    await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const antes = await p.evaluate(() => { const bt = document.getElementById('btn-treino-ao-vivo'); return { acao: bt.dataset.acao, txt: bt.textContent.trim() }; });
    t(L + 'a Quest de hoje tem o botão de treino (Começar, Continuar ou Concluir)', antes.acao === 'treino' && /Começar|Continuar|Concluir/.test(antes.txt), JSON.stringify(antes));
    await p.click('#btn-treino-ao-vivo'); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ modais: document.querySelectorAll('.modal-backdrop, [role=dialog]:not([hidden])').length, aba: (document.querySelector('[data-tab].on, [data-tab][aria-selected="true"], [data-tab][aria-current]') || {}).dataset?.tab, treinoVisivel: !!document.getElementById('tab-treino') && !document.getElementById('tab-treino').hidden && document.getElementById('tab-treino').offsetParent !== null, sessao: !!localStorage.getItem('bff_treino_sessao') }));
    t(L + 'não abre pop-up', r.modais === 0, JSON.stringify(r));
    t(L + 'abre a aba Treino', r.treinoVisivel, JSON.stringify(r));
    t(L + 'o cronômetro da sessão começa (a faixa de andamento continua valendo)', r.sessao);
    // foto do avatar x selo do nível
    await p.evaluate(async (jpg) => { const db = await window.claude.use('db'); const d = await db.doc('config/perfil').get(); const v = (d && d.data ? d.data() : d) || {}; await db.doc('config/perfil').set(Object.assign({}, v, { fotoPerfil: jpg })); }, JPG);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const a = await p.evaluate(() => {
      const av = document.getElementById('top-avatar'), ini = document.getElementById('top-avatar-ini'), lv = document.getElementById('top-lv');
      const css = e => getComputedStyle(e), rb = lv.getBoundingClientRect(), ra = av.getBoundingClientRect();
      return { foto: av.classList.contains('has-foto'), img: !!ini.querySelector('img'), ovBtn: css(av).overflow, ovIni: css(ini).overflow, ovR: css(ini).borderRadius, z: css(lv).zIndex, num: lv.textContent, vis: css(lv).display !== 'none' && rb.width > 0, w: Math.round(rb.width), h: Math.round(rb.height),
        // o selo precisa ficar por cima da foto e dentro da tela
        dentro: rb.right <= innerWidth + 1 && rb.bottom <= innerHeight, naBorda: rb.right > ra.left + ra.width * 0.6 && rb.bottom > ra.top + ra.height * 0.6 };
    });
    t(L + 'com foto: o botão do avatar não corta o selo (overflow visível) e o recorte redondo é da foto', a.foto && a.img && a.ovBtn === 'visible' && a.ovIni === 'hidden', JSON.stringify(a));
    t(L + 'o selo do nível aparece por cima da foto, com número', a.vis && /^\d+$/.test(a.num) && (a.z === '2' || Number(a.z) >= 2) && a.naBorda && a.dentro, JSON.stringify(a));
    t(L + 'selo de 18 px ou mais', a.w >= 18 && a.h >= 18, a.w + 'x' + a.h);
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
