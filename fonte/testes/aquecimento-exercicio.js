// ng-modular-197 (B): aquecimento dentro do exercício, com as anilhas de cada lado; registra como aquecimento e não come série de trabalho. Uso: node aquecimento-exercicio.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const vista of ['lista', 'foco']) { const L = '[' + vista + '] '; const { c, p } = await abre(b, 360, 'dark', true);
    await p.evaluate(async v => { localStorage.setItem('ng_treino_vista', v); const db = await window.claude.use('db'); const d = new Date(), M = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'], k = M[d.getDay()], iso = n => { const x = new Date(Date.now() - n * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
      await db.doc('rotina/' + k).set({ nome: 'Teste', ativo: true, exercicios: [{ nome: 'Agachamento livre', series: 3, reps: '6-10', metaReps: 24, musculos: ['quadriceps'] }, { nome: 'Supino com halteres', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }] });
      try { await db.doc('checkins/' + iso(0)).delete(); } catch (e) { }
      await db.doc('checkins/' + iso(7)).set({ data: iso(7), dia: k, concluido: true, sets: { 0: [{ r: 8 }, { r: 8 }, { r: 8 }], 1: [{ r: 10 }, { r: 10 }, { r: 10 }] }, cargas: { 'Agachamento livre': 120, 'Supino com halteres': 24 } }); }, vista);
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(600);
    await p.evaluate(v => { const x = document.querySelector('[data-vista="' + v + '"]'); if (x) x.click(); }, vista); await p.waitForTimeout(500);
    const R = vista === 'lista' ? '#qc-corpo-0 ' : '.tr-foco ';
    if (vista === 'lista') { await p.evaluate(() => { if (!document.querySelector('#qc-corpo-0')) document.querySelector('[data-qacc="0"]').click(); }); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-traq="0"]').click()); }
    else await p.evaluate(() => document.querySelector('.tr-foco [data-trtiposet="a"]').click());
    await p.waitForTimeout(500);
    const le = () => p.evaluate(R => ({ li: [...document.querySelectorAll(R + '.tr-aq li')].map(x => x.innerText.replace(/\s+/g, ' ')), kg: [...document.querySelectorAll(R + '[data-trin="kg"]')].map(x => x.value), sw: document.documentElement.scrollWidth <= innerWidth, alvo: Math.min(...[...document.querySelectorAll(R + '.tr-aq button')].map(x => x.getBoundingClientRect().height)) }), R);
    let r = await le(); // 120 kg (última vez do seed): 40 % = 47,5 (13,75 por lado = 10 + 2,5 + 1,25), 60 % = 72,5 (26,25 = 25 + 1,25), 80 % = 95 (37,5 = 25 + 10 + 2,5)
    t(L + 'três passos com carga e anilhas certas', r.li.length === 3 && /47,5 kg × 8 a 10 por lado: 10 \+ 2,5 \+ 1,25 kg/.test(r.li[0]) && /72,5 kg × 5 a 6 por lado: 25 \+ 1,25 kg/.test(r.li[1]) && /95 kg × 3 a 4 por lado: 25 \+ 10 \+ 2,5 kg/.test(r.li[2]), JSON.stringify(r.li));
    t(L + 'botões com 44 px e sem rolagem lateral', r.alvo >= 43.5 && r.sw, JSON.stringify([r.alvo, r.sw]));
    for (let k = 0; k < 3; k++) { await p.evaluate(R => document.querySelector(R + '[data-traqfiz]:not([aria-disabled])').click(), R); await p.waitForTimeout(700); if (k === 0) { r = await le(); t(L + 'depois da 1ª, ela aparece como Feita e o painel segue aberto', /Feita/.test(r.li[0] || '') && r.li.length === 3, JSON.stringify(r.li)); } }
    const g = await p.evaluate(async R => { const db = await window.claude.use('db'), d = new Date(), i = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), s = await db.doc('checkins/' + i).get(); const x = s.data ? (typeof s.data === 'function' ? s.data() : s.data) : s; return { sets: x.sets, painel: !!document.querySelector(R + '.tr-aq'), kg: [...document.querySelectorAll(R + '[data-trin="kg"]')].map(e => e.value), slok: !!document.querySelector(R + '[data-slok]') }; }, R);
    const s0 = (g.sets && g.sets[0]) || []; t(L + 'gravou três séries do tipo aquecimento com a carga certa', s0.length === 3 && s0.every(x => x.t === 'a') && s0.map(x => x.kg).join() === '47.5,72.5,95', JSON.stringify(s0));
    t(L + 'as séries de trabalho continuam com 120 kg e o painel fecha', !g.painel && g.kg.slice(vista === 'lista' ? 3 : 0).every(v => v === '120') && g.kg.length === (vista === 'lista' ? 6 : 1), JSON.stringify(g.kg));
    if (vista === 'lista') { await p.evaluate(() => document.querySelector('[data-qacc="1"]').click()); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-traq="1"]').click()); await p.waitForTimeout(400); const h = await p.evaluate(() => document.querySelector('#qc-corpo-1 .tr-aq').innerText); t(L + 'halteres: sem anilhas nem peso da barra', /10 kg/.test(h) && !/por lado|barra/i.test(h), h.replace(/\s+/g, ' ')); }
    t(L + 'sem erros', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
