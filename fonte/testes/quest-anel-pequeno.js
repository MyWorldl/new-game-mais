// Quest de hoje (ng-modular-178): anel pequeno (72 px) ao lado do título, na cor de destaque (verde "feito" ao fechar), sem pontinhos,
// botão e links embaixo (links sublinhados, um em cada ponta). Igual ao componente QuestHoje do design system.
// Uso: node quest-anel-pequeno.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const R = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, s);
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390]) {
    const { p } = await abre(b, w, 'dark');
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(900);
    const L = '[' + w + '] ';
    const ring = await R(p, '#today-hero .today-ring'), tit = await R(p, '#today-title'), cta = await R(p, '#btn-treino-ao-vivo'), hero = await R(p, '#today-hero');
    t(L + 'anel de 72 px', ring && Math.abs(ring.w - 72) < 1 && Math.abs(ring.h - 72) < 1, JSON.stringify(ring));
    t(L + 'título ao lado do anel (à direita)', tit.x >= ring.r - 1 && tit.y < ring.b, JSON.stringify({ ring, tit }));
    t(L + 'botão principal embaixo, em largura total', cta.y >= Math.max(ring.b, tit.b) - 1 && cta.w > hero.w - 60, JSON.stringify({ cta, hero }));
    const cores = await p.evaluate(async () => {
      const f = document.getElementById('today-ring'), h = document.getElementById('today-hero'); const cor = v => { const m = document.createElement('i'); m.style.color = 'var(--' + v + ')'; document.body.appendChild(m); const c = getComputedStyle(m).color; m.remove(); return c; };
      h.classList.remove('is-done'); await new Promise(r => setTimeout(r, 400)); const a = getComputedStyle(f).stroke; h.classList.add('is-done'); await new Promise(r => setTimeout(r, 400)); const d = getComputedStyle(f).stroke; h.classList.remove('is-done');
      return { a, d, accent: cor('accent'), good: cor('good'), sombra: getComputedStyle(f.ownerSVGElement).filter };
    });
    t(L + 'anel na cor de destaque; ao fechar o dia, na cor "feito"', cores.a === cores.accent && cores.d === cores.good && cores.accent !== cores.good, JSON.stringify(cores));
    t(L + 'sem brilho azul no anel', cores.sombra === 'none', cores.sombra);
    t(L + 'sem pontinhos', await p.evaluate(() => !document.getElementById('today-dots') && !document.querySelector('#today-hero .today-dots')));
    const links = await p.evaluate(() => { const l = document.querySelector('#today-hero .today-links'); const v = [...l.querySelectorAll('.link-btn:not([hidden])')]; const r = v.map(e => e.getBoundingClientRect()); const lr = l.getBoundingClientRect(); return { n: v.length, jc: getComputedStyle(l).justifyContent, sub: v.every(e => getComputedStyle(e).textDecorationLine === 'underline'), alt: v.every(e => e.getBoundingClientRect().height >= 43.5), pontas: v.length < 2 || Math.abs(r[0].top - r[r.length - 1].top) > 4 || (Math.abs(r[0].left - lr.left) < 8 && Math.abs(r[r.length - 1].right - lr.right) < 8) }; });
    t(L + 'links sublinhados, 44 px, um em cada ponta', links.n >= 2 && links.jc === 'space-between' && links.sub && links.alt && links.pontas, JSON.stringify(links));
    t(L + 'sem rolagem horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join(' | '));
    await p.context().close();
  }
  console.log(ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
