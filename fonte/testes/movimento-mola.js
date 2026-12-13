// P2-5 (ng-modular-154): movimento. Mola real (linear()) em --ease-spring, escalonado pela posição do irmão,
// blocos recolhíveis com altura animada e tudo desligado em "reduzir movimento". Uso: node movimento-mola.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const seg = s => parseFloat(s) * (/ms$/.test(s) ? 1 : 1000) / (/ms$/.test(s) ? 1000 : 1); // "0.28s"/"280ms" -> segundos
// fixture com as mesmas classes do app: as regras de CSS valem para qualquer elemento
const monta = () => {
  const d = document.createElement('div'); d.id = 'fx';
  d.innerHTML = '<div class="hg-anim">' + '<i class="hg-c"></i>'.repeat(7) + '</div>' +
    '<div class="corpo-kpis ck-anim">' + '<i class="ck-card"></i>'.repeat(7) + '</div>' +
    '<div class="cdp-troca">' + '<i class="cdp-meal"></i>'.repeat(7) + '</div>' +
    ['dtl', 'formato-more', 'como-medir', 'med-det', 'foco-item', 'ob-opc', 'biblio-cat'].map(c => '<details class="' + c + '"><summary>x</summary><p>y</p></details>').join('');
  document.body.appendChild(d);
};
const le = () => {
  const dl = s => [...document.querySelectorAll(s)].map(e => parseFloat(getComputedStyle(e).animationDelay) * 1000);
  const det = [...document.querySelectorAll('#fx details')].map(e => getComputedStyle(e, '::details-content').transitionProperty);
  const nav = document.querySelector('.nav-acoes'), fab = document.querySelector('.nav-fab svg');
  // a mola vale na ENTRADA (.on); a saída usa a curva rápida do P3-B
  const eraOn = nav && nav.classList.contains('on'); if (nav) nav.classList.add('on');
  const navTfOn = nav ? getComputedStyle(nav).transitionTimingFunction : '';
  if (nav && !eraOn) nav.classList.remove('on');
  return {
    spring: getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim(),
    hg: dl('#fx .hg-c'), ck: dl('#fx .ck-card'), meal: dl('#fx .cdp-meal'), det,
    navTf: navTfOn, navDur: nav ? getComputedStyle(nav).transitionDuration : '',
    fabTf: fab ? getComputedStyle(fab).transitionTimingFunction : '', fabDur: fab ? getComputedStyle(fab).transitionDuration : ''
  };
};
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    // ---- movimento normal ----
    let { c, p } = await abre(b, w, 'dark');
    await p.setViewportSize({ width: w, height: 760 });
    await p.evaluate(monta); const m = await p.evaluate(le);
    t(L + '--ease-spring é uma mola linear()', /^linear\(/.test(m.spring) && m.spring.split(',').length > 12, m.spring.slice(0, 80));
    t(L + 'menu "+": painel e ícone usam a mola', /linear\(/.test(m.navTf) && /linear\(/.test(m.fabTf), m.navTf.slice(0, 60) + ' | ' + m.fabTf.slice(0, 60));
    t(L + 'Hoje (hg-c): escalonado cresce até o 7º irmão (0,30,…,180 ms)', JSON.stringify(m.hg) === JSON.stringify([0, 30, 60, 90, 120, 150, 180]), JSON.stringify(m.hg));
    t(L + 'Corpo (ck-card): escalonado de 50 ms por irmão, sem parar no 4º', JSON.stringify(m.ck) === JSON.stringify([0, 50, 100, 150, 200, 250, 300]), JSON.stringify(m.ck));
    t(L + 'Cardápio (cdp-meal): escalonado de 40 ms por irmão, sem parar no 5º', JSON.stringify(m.meal) === JSON.stringify([0, 40, 80, 120, 160, 200, 240]), JSON.stringify(m.meal));
    t(L + 'blocos recolhíveis: 7 tipos novos com altura animada (block-size)', m.det.length === 7 && m.det.every(x => /block-size/.test(x)), JSON.stringify(m.det));
    // abre de verdade: durante a transição a altura do conteúdo ainda é menor que a final
    const h = await p.evaluate(async () => { const d = document.querySelector('#fx details.dtl'); const ini = d.getBoundingClientRect().height; d.open = true; await new Promise(r => setTimeout(r, 70)); const meio = d.getBoundingClientRect().height; await new Promise(r => setTimeout(r, 450)); return { ini, meio, fim: d.getBoundingClientRect().height }; });
    t(L + 'ao abrir, a altura cresce em etapas (meio do caminho < altura final)', h.ini < h.meio && h.meio < h.fim - 1, JSON.stringify(h));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
    // ---- reduzir movimento ----
    ({ c, p } = await abre(b, w, 'dark'));
    await p.setViewportSize({ width: w, height: 760 });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    const rm = await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
    await p.evaluate(monta); const r = await p.evaluate(le);
    t(L + 'reduzir movimento ativo no teste', rm);
    t(L + 'reduzir movimento: blocos recolhíveis sem animação de altura', r.det.every(x => !/block-size/.test(x)), JSON.stringify(r.det));
    const hr = await p.evaluate(async () => { const d = document.querySelector('#fx details.dtl'); d.open = true; await new Promise(r => setTimeout(r, 40)); const a = d.getBoundingClientRect().height; await new Promise(r => setTimeout(r, 400)); return { a, fim: d.getBoundingClientRect().height }; });
    t(L + 'reduzir movimento: abre de uma vez (sem etapas)', Math.abs(hr.a - hr.fim) < 1, JSON.stringify(hr));
    t(L + 'reduzir movimento: menu "+" sem duração perceptível', seg(r.navDur.split(',')[0]) <= 0.001 && seg(r.fabDur) <= 0.001, r.navDur + ' | ' + r.fabDur);
    t(L + 'sem erro de página (reduzir movimento)', p.errs.length === 0, p.errs.join('|')); await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
