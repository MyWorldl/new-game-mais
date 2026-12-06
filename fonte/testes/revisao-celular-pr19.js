// PR-19 (ng-modular-119): achados 7 a 10 da revisão no celular real (S21 FE, fonte 1,3).
// 7) botão "+" se recolhe ao rolar para baixo e volta ao rolar para cima  8) tema guardado aplicado no <head> (sem o flash ciano)
// 9) trilha do anel da Meta de peso visível  10) faixa das sub-abas translúcida e arredondada no celular
// Uso: node revisao-celular-pr19.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const BASE = (process.argv[2] || 'http://localhost:8791') + '/index.html';
const TOKEN = 'sb-gjoxrgnkwmjvcfiywtcs-auth-token';
const go = async (p, id) => { await p.evaluate(i => document.getElementById(i).click(), id); await p.waitForTimeout(600); };
const lum = rgb => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(+m[1]) + .7152 * f(+m[2]) + .0722 * f(+m[3]); };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// atributos do <html> logo depois do <head>, com o script do app barrado (só ng-cedo.js tem chance de ter mexido)
async function cedo(b, guardado) {
  const c = await b.newContext({ viewport: { width: 360, height: 800 }, colorScheme: 'dark' });
  await c.addInitScript(g => { try { for (const k of Object.keys(g)) localStorage.setItem(k, g[k]); } catch (e) { } }, guardado);
  await c.route(/\/app\.[0-9a-f]+\.js$/, r => r.abort());
  const p = await c.newPage(); await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  const r = await p.evaluate(() => { const h = document.documentElement; return { game: h.getAttribute('data-game'), tema: h.getAttribute('data-tema'), modo: h.getAttribute('data-modo'), paleta: h.getAttribute('data-paleta'), accent: getComputedStyle(h).getPropertyValue('--accent').trim().toLowerCase() }; });
  await c.close(); return r;
}

(async () => {
  const b = await chromium.launch();

  // ---------- 8. tema antes do primeiro desenho ----------
  {
    const L = '[tema cedo] ';
    const lima = await cedo(b, { [TOKEN]: '{}' });
    t(L + 'sessão guardada e nenhum tema: modo jogo (lima) já no <head>, sem o ciano padrão', lima.game === 'on' && !lima.tema && !lima.paleta && lima.accent !== '#22b8cf', JSON.stringify(lima));
    const vio = await cedo(b, { [TOKEN]: '{}', 'bff-tema': 'padrao|claro', 'ng-paleta': 'violeta' });
    t(L + 'paleta Violeta guardada vira data-paleta antes do app', vio.game === 'on' && vio.paleta === 'violeta', JSON.stringify(vio));
    const rosa = await cedo(b, { [TOKEN]: '{}', 'bff-tema': 'rosa|escuro' });
    t(L + 'tema pastel guardado (rosa, escuro): data-game desligado, tema e modo certos', rosa.game === 'off' && rosa.tema === 'rosa' && rosa.modo === 'escuro' && !rosa.paleta, JSON.stringify(rosa));
    const lixo = await cedo(b, { [TOKEN]: '{}', 'bff-tema': 'xyz|claro', 'ng-paleta': 'xyz' });
    t(L + 'valor guardado inválido é ignorado (cai no lima)', lixo.game === 'on' && !lixo.tema && !lixo.paleta, JSON.stringify(lixo));
    const novo = await cedo(b, {});
    t(L + 'quem ainda não entrou (nada guardado) continua com a tela de entrada como sempre foi', novo.game === null && !novo.tema, JSON.stringify(novo));
  }

  // ---------- 9. anel da Meta de peso e 10. faixa das sub-abas, nos dois modos ----------
  for (const cen of ['modo jogo', 'tema rosa claro']) {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[celular ' + cen + '] ';
    await p.evaluate(async () => { const db = await window.claude.use('db'); const pf = (await db.doc('config/perfil').get()) || {}; const d = pf.data ? pf.data() : pf; await db.doc('config/perfil').set(Object.assign({}, d, { pesoMetaKg: 70 })); });
    await p.reload(); await p.waitForTimeout(1800);
    if (cen === 'tema rosa claro') {
      await go(p, 'tab-config');
      await p.evaluate(() => document.querySelector('#theme-row [data-tema="rosa"]').click()); await p.waitForTimeout(400);
      await p.evaluate(() => document.querySelector('#theme-modo-seg [data-v="claro"]').click()); await p.waitForTimeout(400);
    }
    const tema = await p.evaluate(() => document.documentElement.getAttribute('data-tema'));
    t(L + 'cenário aplicado', cen === 'modo jogo' ? !tema : tema === 'rosa', tema);
    await go(p, 'tab-dieta');
    await p.evaluate(() => document.getElementById('dieta-meta').scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
    const a = await p.evaluate(() => {
      const s = document.querySelector('.metaring-svg svg'); if (!s) return null;
      const [tr] = s.querySelectorAll('circle'); let e = s.closest('.metaring-wrap'), fundo = 'rgba(0, 0, 0, 0)';
      while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(fundo)) { fundo = getComputedStyle(e).backgroundColor; e = e.parentElement; }
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
      const rgb = cor => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = cor; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return 'rgb(' + d[0] + ', ' + d[1] + ', ' + d[2] + ')'; };   // aceita color-mix() e qualquer formato
      return { trilha: rgb(getComputedStyle(tr).stroke), fundo: rgb(fundo) };
    });
    t(L + 'anel da meta de peso existe', !!a);
    if (a) t(L + 'a trilha do anel se distingue do cartão (contraste ≥ 1,8)', contraste(a.trilha, a.fundo) >= 1.8, JSON.stringify(a) + ' ' + contraste(a.trilha, a.fundo).toFixed(2));
    await go(p, 'tab-treino'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
    const h = await p.evaluate(() => {
      const h = document.getElementById('subnav-host'), cs = getComputedStyle(h);
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
      g.clearRect(0, 0, 1, 1); g.fillStyle = cs.backgroundColor; g.fillRect(0, 0, 1, 1);   // o canal alfa diz se o fundo é translúcido (aceita color-mix())
      return { raio: parseFloat(cs.borderTopLeftRadius), alfa: +(g.getImageData(0, 0, 1, 1).data[3] / 255).toFixed(2), desfoque: (cs.backdropFilter || cs.webkitBackdropFilter || '') };
    });
    t(L + 'faixa das sub-abas: cantos arredondados (≥ 20 px), fundo translúcido e desfoque', h.raio >= 20 && h.alfa < 1 && /blur/.test(h.desfoque), JSON.stringify(h));
    await c.close();
  }

  // ---------- 7. botão "+" ----------
  {
    const { c, p } = await abre(b, 360, 'dark', true); const L = '[botão +] ';
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
    const est = () => p.evaluate(() => { const f = document.getElementById('nav-fab'), cs = getComputedStyle(f), r = f.getBoundingClientRect(); const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { recolhido: f.classList.contains('fab-recolhido'), vis: cs.visibility, op: +cs.opacity, tocaNoBotao: !!topo && (topo === f || f.contains(topo)) }; });
    const rola = async y => { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(750); };
    const alt = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    t(L + 'a tela Hoje é comprida o bastante para o teste (≥ 900 px de rolagem)', alt >= 900, alt);
    let e = await est(); t(L + 'no topo o botão aparece e recebe o toque', !e.recolhido && e.vis === 'visible' && e.tocaNoBotao, JSON.stringify(e));
    await rola(300); e = await est(); t(L + 'descendo a página ele se recolhe: escondido e sem interceptar toques', e.recolhido && e.vis === 'hidden' && !e.tocaNoBotao, JSON.stringify(e));
    await rola(500); await rola(380); e = await est(); t(L + 'subindo um pouco ele volta e recebe o toque', !e.recolhido && e.vis === 'visible' && e.tocaNoBotao, JSON.stringify(e));
    await rola(700); e = await est(); t(L + 'descendo de novo ele recolhe outra vez', e.recolhido && e.vis === 'hidden', JSON.stringify(e));
    await p.keyboard.press('Tab'); await p.waitForTimeout(500); e = await est(); t(L + 'usar o teclado (Tab) traz o botão de volta', !e.recolhido && e.vis === 'visible', JSON.stringify(e));
    await rola(alt); e = await est(); t(L + 'no fim da página o botão aparece', !e.recolhido && e.vis === 'visible', JSON.stringify(e));
    await rola(300); await rola(700); e = await est();
    await p.evaluate(() => { document.getElementById('nav-fab').click(); }); await p.waitForTimeout(500);
    e = await est(); const menu = await p.evaluate(() => !document.getElementById('nav-acoes').hidden);
    t(L + 'com o menu aberto o botão fica visível mesmo no meio da página', menu && !e.recolhido && e.vis === 'visible', JSON.stringify(e));
    t(L + 'sem erros de script', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }

  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
