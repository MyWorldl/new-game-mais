// Topo (ng-modular-74): logo = atalho para a Hoje, card único de XP com o nível no anel do avatar, topo fixo que compacta ao rolar.
// PR-18: o texto "NG+ · XP" também aparece no celular (360 px), sem estourar a barra.
// Uso: node topo-xp-card.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390, 430, 520, 1280]) {
    const L = '[' + w + '] ', mobile = w < 768;
    const { c, p } = await abre(b, w, 'dark', mobile);
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => {
      const q = s => document.querySelector(s), bb = s => { const e = q(s); const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right) }; };
      return { tag: q('.brand > .mark').tagName, goto: q('.brand > .mark').dataset.goto, xp: q('#top-xp').textContent, lv: q('#top-lv').textContent, lab: q('#top-avatar').getAttribute('aria-label'), xtShown: getComputedStyle(q('.top-xt')).display !== 'none', av: bb('#top-avatar'), mark: bb('.brand > .mark'), sw: document.documentElement.scrollWidth - innerWidth, ring: q('#top-avatar').dataset.moldura };
    });
    t(L + 'o logo é um botão que leva à Hoje', r.tag === 'BUTTON' && r.goto === 'painel', JSON.stringify(r));
    t(L + 'XP total no card e nível no anel', /^\d[\d.]* XP$/.test(r.xp) && /^\d+$/.test(r.lv) && r.ring === r.lv, r.xp + ' / ' + r.lv);
    t(L + 'o avatar diz nível e XP para leitor de tela', /Nível \d+ de 10, [\d.]+ XP/.test(r.lab), r.lab);
    t(L + 'o cartão completo "NG+ · XP" aparece em todas as larguras (PR-18)', r.xtShown === true, String(r.xtShown));
    t(L + 'alvos de 40 px ou mais (logo e avatar)', r.av.w >= 40 && r.av.h >= 40 && r.mark.w >= 40 && r.mark.h >= 40, JSON.stringify([r.av, r.mark]));
    t(L + 'sem rolagem lateral', r.sw <= 0, r.sw);
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(500);
    await p.click('.brand > .mark'); await p.waitForTimeout(700);
    t(L + 'clicar no logo volta para a Hoje', await p.evaluate(() => document.getElementById('tab-painel').getAttribute('aria-selected') === 'true'));
    if (r.xtShown) { await p.click('.top-xt'); await p.waitForTimeout(700); t(L + 'clicar no texto do XP abre o Perfil', await p.evaluate(() => document.getElementById('tab-perfil').getAttribute('aria-selected') === 'true')); }
    if (mobile) {
      await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(500);
      await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(600);
      const s = await p.evaluate(() => ({ top: Math.round(document.querySelector('.topbar').getBoundingClientRect().top), g: parseFloat(getComputedStyle(document.querySelector('.top-greet')).opacity), anim: CSS.supports('animation-timeline', 'scroll()') }));
      t(L + 'rolando, o topo fica fixo em 0 (não some)', s.top === 0, JSON.stringify(s));
      t(L + 'rolando, a saudação some (compacta)', !s.anim || s.g < 0.1, JSON.stringify(s));
      await p.evaluate(() => window.scrollTo({top:0,behavior:'instant'})); await p.waitForTimeout(700);
      t(L + 'no topo da página a saudação volta inteira', await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.top-greet')).opacity) > 0.7));
    }
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // movimento reduzido: o topo fica em tamanho cheio
  { const c = await b.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.goto((process.argv[2] || 'http://localhost:8791') + '/index.html'); await p.waitForTimeout(1500);
    await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(500);
    t('movimento reduzido: a saudação continua inteira ao rolar', await p.evaluate(() => { const g = document.querySelector('.top-greet'); return !g || parseFloat(getComputedStyle(g).opacity) > 0.7; }));
    await c.close(); }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
