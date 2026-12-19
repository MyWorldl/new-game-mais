// Botão principal do design system (ng-modular-177): todo .btn.primary tem brilho colorido, faixa de luz, sobe no hover e afunda ao apertar;
// o botão grande da Quest respira e brilha sozinho; reduzir movimento e Modo economia desligam os efeitos.
// Uso: node botao-principal-efeito.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const ler = (p, sel) => p.evaluate((sel) => {
  const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e), a = getComputedStyle(e, '::after');
  return { sombra: cs.boxShadow, anim: cs.animationName, animAfter: a.animationName, conteudoAfter: a.content, transicao: cs.transitionProperty, pos: cs.position, disp: a.display };
}, sel);
(async () => {
  const b = await chromium.launch();
  const { c, p } = await abre(b, 390, 'dark');
  await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(900);
  const Q = '#btn-treino-ao-vivo';
  const q = await ler(p, Q);
  t('Quest: botão existe e é .btn.primary', !!q);
  t('brilho colorido (sombra com desfoque grande), sem o degrau sólido de 3px', q && Math.max(...(q.sombra.match(/(\d+(?:\.\d+)?)px/g) || []).map(parseFloat)) >= 30 && !/ 0px 3px 0px 0px/.test(q.sombra), q && q.sombra);
  t('faixa de luz (::after) existe e está visível', q && q.conteudoAfter !== 'none' && q.pos === 'relative' && q.disp !== 'none', q && JSON.stringify(q));
  t('o botão grande da Quest respira (ng-glow) e a faixa passa sozinha (ng-shine)', q && q.anim === 'ng-glow' && q.animAfter === 'ng-shine', q && q.anim + ' / ' + q.animAfter);
  // hover e pressionar
  await p.hover(Q); await p.waitForTimeout(400);
  const h = await p.evaluate(Q_ => { const m = new DOMMatrix(getComputedStyle(document.querySelector(Q_)).transform); return m.m42; }, Q);
  t('hover: o botão sobe 2px', Math.abs(h + 2) < 0.6, h);
  await p.mouse.down(); await p.waitForTimeout(250);
  const ac = await p.evaluate(Q_ => { const m = new DOMMatrix(getComputedStyle(document.querySelector(Q_)).transform); return [m.a, m.m42]; }, Q);
  await p.mouse.up();
  t('pressionar: afunda (escala ≈ .975)', ac[0] < 0.99 && ac[0] > 0.95, ac);
  // outro .btn.primary (configurações/perfil) tem o efeito de toque mas não respira sozinho
  const outro = await p.evaluate(() => { const e = [...document.querySelectorAll('.btn.primary')].find(x => x.id !== 'btn-treino-ao-vivo'); if (!e) return null; const cs = getComputedStyle(e); return { id: e.id, sombra: cs.boxShadow, anim: cs.animationName }; });
  if (outro) t('outros .btn.primary: brilho de toque, sem animação contínua', /\d+px/.test(outro.sombra) && outro.anim === 'none' && !/0px 3px 0px 0px/.test(outro.sombra), JSON.stringify(outro));
  // reduzir movimento
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(300);
  const r = await ler(p, Q);
  t('reduzir movimento: sem animação contínua e sem faixa de luz', r.anim === 'none' && r.animAfter === 'none' && r.disp === 'none', JSON.stringify(r));
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  // modo economia
  await p.evaluate(() => document.documentElement.setAttribute('data-economia', '1')); await p.waitForTimeout(300);
  const e = await ler(p, Q);
  t('modo economia: sem animação, sem faixa de luz, sem brilho difuso', e.anim === 'none' && e.animAfter === 'none' && e.disp === 'none' && !/34px|40px/.test(e.sombra), JSON.stringify(e));
  t('sem erro de página', p.errs.length === 0, p.errs.join(' | '));
  console.log(ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
