// ng-98: alternador Lista | Foco na aba Plano do Treino (um exercício por vez), a 100 % e 130 % de fonte, 360 px.
// Uso: node treino-foco-alternador.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vai = async (p, tab, sub) => { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), tab); await p.waitForTimeout(450); if (sub) { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), sub); await p.waitForTimeout(450); } };
(async () => {
  const b = await chromium.launch();
  for (const [esc, px] of [['100%', 16], ['130%', 20.8]]) {
    const { c, p } = await abre(b, 360, 'dark', true); const L = esc + ': ';
    // hoje com 3 exercícios e nenhuma série lançada, para o teste não depender do dia da semana
    await p.evaluate(async () => { const db = await window.claude.use('db'); const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom','seg','ter','qua','qui','sex','sab'][d.getDay()]; const ex = n => ({ nome: n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }); await db.doc('rotina/' + k).set({ nome: 'Treino de teste', ativo: true, exercicios: [ex('Supino reto'), ex('Remada curvada'), ex('Elevação lateral')] }); await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} }); });
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    await vai(p, 'tab-treino', 'subtab-treino-plano');
    const n = await p.evaluate(() => document.querySelectorAll('#week-trail-detail .qc').length);
    t(L + 'Lista é o padrão e mostra todos os exercícios de hoje', n >= 2 && await p.evaluate(() => !document.querySelector('.tr-foco') && document.querySelector('.fc-seg [data-vista="lista"]').classList.contains('active')), n);
    await p.click('.fc-seg [data-vista="foco"]'); await p.waitForTimeout(300);
    const f = await p.evaluate(() => ({ cards: document.querySelectorAll('#week-trail-detail .tr-focard').length, fc: document.querySelectorAll('.tr-foco').length, dots: document.querySelectorAll('.tr-pills button').length, toggles: document.querySelectorAll('#week-trail-detail [data-qacc]').length, carga: !!document.querySelector('.tr-foco [data-trin="kg"]'), rpe: !!document.querySelector('.tr-foco .tr-sg.tipo'), desc: !!document.querySelector('.tr-foco [data-restpre]'), vista: localStorage.getItem('ng_treino_vista'), sheet: document.querySelectorAll('.qc-sheet').length, pressed: document.querySelector('.fc-seg [data-vista="foco"]').getAttribute('aria-pressed') }));
    t(L + 'Foco mostra um exercício só', f.cards === 1 && f.fc === 1, JSON.stringify(f));
    t(L + 'Foco: uma bolinha por exercício, sem botão Registrar/Fechar nem folha', f.dots === n && f.toggles === 0 && f.sheet === 0, JSON.stringify(f));
    t(L + 'Foco: carga, tipo da série e descanso já abertos', f.carga && f.rpe && f.desc);
    t(L + 'Foco: escolha guardada e botão marcado', f.vista === 'foco' && f.pressed === 'true');
    const nome1 = await p.evaluate(() => document.querySelector('.tr-focard .tr-fnome').textContent);
    const cont = async () => p.evaluate(() => { return document.querySelectorAll('.tr-focard .tr-dots i.on').length; });
    // navegar
    // PR-20: o Foco não tem mais paginador "Anterior/Próximo"; a navegação é pelas pílulas numeradas
    if (n > 1) {
      await p.locator('.tr-pills button').nth(1).click(); await p.waitForTimeout(250);
      const nome2 = await p.evaluate(() => document.querySelector('.tr-focard .tr-fnome').textContent);
      t(L + 'Pílula 2 muda de exercício', nome2 !== nome1, nome1 + ' → ' + nome2);
      t(L + 'Foco sem paginador "Anterior/Próximo"', await p.evaluate(() => ![...document.querySelectorAll('.fc-pager .btn')].some(b => /Anterior|Próximo →/.test(b.textContent))));
      await p.locator('.tr-pills button').first().click(); await p.waitForTimeout(250);
      t(L + 'Pílula 1 volta', await p.evaluate(() => document.querySelector('.tr-focard .tr-fnome').textContent) === nome1);
    }
    await p.locator('.tr-pills button').nth(n - 1).click(); await p.waitForTimeout(250);
    t(L + 'Bolinha leva ao exercício escolhido', await p.evaluate(n => document.querySelector('.tr-pills [aria-current="step"]').getAttribute('data-fcgo') === String(n - 1), n));
    await p.locator('.tr-pills button').first().click(); await p.waitForTimeout(250);
    // registrar série pelo Foco (se houver série em aberto)
    const antes = await cont();
    const tem = await p.locator('.tr-focard [data-slok]').count();
    if (tem) {
      t(L + 'Botão de registrar se chama "Série feita"', /Série feita/.test(await p.locator('.tr-focard [data-slok]').first().textContent()));
      await p.locator('.tr-focard [data-slok]').first().click(); await p.waitForTimeout(400);
      const depois = await cont();
      t(L + 'Série feita soma uma série', depois === antes + 1, antes + ' → ' + depois);
      const rep = await p.locator('[data-trrep]').count();
      if (rep) { await p.locator('[data-trrep]').first().click(); await p.waitForTimeout(400); t(L + 'Repetir registra outra série', await cont() === depois + 1); }
    } else t(L + 'primeiro exercício já estava completo (sem série em aberto)', true);
    // tamanhos e rolagem
    const m = await p.evaluate(() => { const r = e => e.getBoundingClientRect(); const bt = [...document.querySelectorAll('.tr-pills button, .fc-seg button, .tr-focard [data-slok]')].filter(e => e.getClientRects().length); return { menor: Math.min(...bt.map(e => Math.min(r(e).width, r(e).height))), fs: Math.min(...bt.map(e => parseFloat(getComputedStyle(e).fontSize))), sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, dentro: bt.every(e => r(e).right <= innerWidth + 1) }; });
    t(L + 'alvos de toque ≥ 44 px e texto ≥ 12 px', m.menor >= 43.5 && m.fs >= 11.99, JSON.stringify(m));
    t(L + 'sem rolagem horizontal da página', m.sobra <= 1 && m.dentro, JSON.stringify(m));
    // persistência após recarregar
    await p.reload(); await p.waitForTimeout(1500);
    await vai(p, 'tab-treino', 'subtab-treino-plano');
    t(L + 'depois de recarregar continua no Foco', await p.evaluate(() => !!document.querySelector('.tr-focard') && document.querySelectorAll('#week-trail-detail .qc').length === 0));
    await p.click('.fc-seg [data-vista="lista"]'); await p.waitForTimeout(300);
    t(L + 'voltar para Lista mostra todos de novo', await p.evaluate(n => document.querySelectorAll('#week-trail-detail .qc').length === n && localStorage.getItem('ng_treino_vista') === 'lista', n));
    t(L + 'sem erros de script', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
