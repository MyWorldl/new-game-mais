// ng-99 (PR-3): a série ganha carga própria (kg), tipo (A aquecimento, ▼ drop, F falha) e lado (D/E nos unilaterais).
// Cobre: leitura compatível com o formato antigo {r}, gravação, aquecimento fora das séries/volume/comparações, edição, lado alternado, tamanhos de toque a 100 % e 130 % de fonte.
// Uso: node treino-serie-detalhe.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const vai = async (p, tab, sub) => { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), tab); await p.waitForTimeout(450); if (sub) { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), sub); await p.waitForTimeout(450); } };
(async () => {
  const b = await chromium.launch();
  for (const [esc, px] of [['100%', 16], ['130%', 20.8]]) {
    const { c, p } = await abre(b, 360, 'dark', true); const L = esc + ': ';
    // hoje: um exercício comum (3 séries) e um unilateral (2 séries), sem séries lançadas, independente do dia da semana
    const hoje = await p.evaluate(async () => {
      const db = await window.claude.use('db'); localStorage.setItem('ng_test_hooks', '1');
      const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom','seg','ter','qua','qui','sex','sab'][d.getDay()];
      const ex = (n, s, r) => ({ nome: n, series: s, reps: r, metaReps: s * 10, musculos: ['peito'] });
      await db.doc('rotina/' + k).set({ nome: 'Treino de teste', ativo: true, exercicios: [ex('Supino reto', 3, '8-12'), ex('Remada unilateral com halter', 2, '10-12 por lado')] });
      await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: { 'Supino reto': 50 }, sets: {}, progresso: {} });
      return iso;
    });
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    const doc = () => p.evaluate(async iso => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + iso).get(); return d.exists ? d.data() : null; }, hoje);
    const card = i => `#week-trail-detail .qc:nth-of-type(${i})`;
    await vai(p, 'tab-treino', 'subtab-treino-plano');
    await p.evaluate(() => localStorage.setItem('ng_treino_vista', 'lista'));

    // 0) leitura compatível: série antiga {r} e check-in só com progresso
    const leg = await p.evaluate(() => {
      const T = window.__ngTest;
      const c1 = { cargas: { Ex: 40 }, sets: { 0: [{ r: 10 }, { r: 8 }] } };
      const c2 = { progresso: { 0: 18 } };
      const a = T.setsTodas(c1, 0, {}), b2 = T.setsDe(c1, 0, {}), e2 = T.estadoEx(c2, 0, { series: 3, reps: '8-12', metaReps: 30 });
      return { n: a.length, semKg: a.every(s => s.kg === undefined && s.t === undefined && s.l === undefined), herda: T.cargaDaSerie(c1, 'Ex', a[0]), proprio: T.cargaDaSerie(c1, 'Ex', { r: 5, kg: 60 }), trab: b2.length, impl: e2.n };
    });
    t(L + 'série antiga {r} continua válida e herda a carga do dia', leg.n === 2 && leg.semKg && leg.herda === 40 && leg.proprio === 60 && leg.trab === 2 && leg.impl > 0, JSON.stringify(leg));
    const san = await p.evaluate(() => { const T = window.__ngTest; return [T.serieLimpa({ r: 5, kg: -3, t: 'x', l: 'z' }), T.serieLimpa({ r: 5, kg: 42.456, t: 'f', l: 'e' }), T.serieLimpa({ r: 5, kg: 5000 })]; });
    t(L + 'valores inválidos de carga, tipo e lado são descartados', san[0].kg === undefined && san[0].t === undefined && san[0].l === undefined && san[1].kg === 42.46 && san[1].t === 'f' && san[1].l === 'e' && san[2].kg === undefined, JSON.stringify(san));

    // 1) o campo de carga vem preenchido com a carga do exercício; registrar grava kg na série e a carga do dia acompanha
    const v0 = await p.evaluate(() => { const q = document.querySelector('#week-trail-detail .qc'); return { kg: q.querySelector('[data-slkg]') && q.querySelector('[data-slkg]').value, tipos: q.querySelectorAll('[data-sltipo]').length, lados: q.querySelectorAll('[data-sllado]').length }; });
    t(L + 'linha de lançamento tem carga (preenchida com 50), 3 tipos e nenhum lado no exercício comum', v0.kg === '50' && v0.tipos === 3 && v0.lados === 0, JSON.stringify(v0));
    const q1 = '#week-trail-detail .qc >> nth=0';
    await p.locator(q1).locator('[data-slkg]').fill('52,5');
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(400);
    let d = await doc();
    t(L + 'registrar grava a carga da série (aceita vírgula)', d && d.sets[0][0].kg === 52.5 && d.sets[0][0].t === undefined, JSON.stringify(d && d.sets));
    t(L + 'a carga do exercício no dia acompanha a série mais pesada', d.cargas['Supino reto'] === 52.5, JSON.stringify(d.cargas));
    t(L + 'o campo de carga da próxima série vem com a última carga usada', await p.locator(q1).locator('[data-slkg]').inputValue() === '52,5');

    // 2) aquecimento (A): aparece, mas não conta como série, nem na carga do dia
    await p.locator(q1).locator('[data-sltipo="a"]').click(); await p.waitForTimeout(300);
    t(L + 'botão A fica marcado e avisa que não conta', await p.locator(q1).locator('[data-sltipo="a"]').getAttribute('aria-pressed') === 'true' && await p.locator(q1).locator('.sl-dica').count() === 1);
    await p.locator(q1).locator('[data-slkg]').fill('20');
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(400);
    d = await doc();
    const cont = await p.locator(q1).locator('.sl-count').textContent();
    t(L + 'aquecimento é gravado com t="a" e carga própria', d.sets[0].length === 2 && d.sets[0][1].t === 'a' && d.sets[0][1].kg === 20, JSON.stringify(d.sets[0]));
    t(L + 'contador segue em "1 de 3" e mostra o aquecimento à parte', /1 de 3 série/.test(cont) && /1 de aquecimento/.test(cont), cont);
    t(L + 'carga do dia ignora o aquecimento (continua 52,5)', d.cargas['Supino reto'] === 52.5);
    t(L + 'progresso derivado soma só as séries de trabalho', d.progresso[0] === d.sets[0][0].r, JSON.stringify(d.progresso));
    const chips = await p.locator(q1).locator('.sl-chip').count();
    t(L + 'duas bolinhas de série (a de aquecimento sem medalha)', chips === 2 && await p.locator(q1).locator('.sl-chip.sl-aq').count() === 1 && await p.locator(q1).locator('.sl-chip.sl-aq .sl-t').textContent() === 'A');
    t(L + 'o tipo volta ao normal para a série seguinte', await p.locator(q1).locator('[data-sltipo="a"]').getAttribute('aria-pressed') === 'false');
    const efeito = await p.evaluate(iso => { const T = window.__ngTest, c = T.state().checkins[iso]; return { todas: T.setsTodas(c, 0, {}).length, trab: T.setsDe(c, 0, {}).length, est: T.estadoEx(c, 0, { series: 3, reps: '8-12', metaReps: 30 }).n }; }, hoje);
    t(L + 'análises usam só as séries de trabalho (2 no total, 1 de trabalho)', efeito.todas === 2 && efeito.trab === 1 && efeito.est === 1, JSON.stringify(efeito));

    // 3) drop (▼) e falha (F) contam como séries de trabalho
    await p.locator(q1).locator('[data-sltipo="d"]').click(); await p.waitForTimeout(250);
    await p.locator(q1).locator('[data-slkg]').fill('40');
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(400);
    await p.locator(q1).locator('[data-sltipo="f"]').click(); await p.waitForTimeout(250);
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(400);
    d = await doc();
    t(L + 'drop e falha entram como séries de trabalho (3 de 3 completa o exercício)', d.sets[0].length === 4 && d.sets[0][2].t === 'd' && d.sets[0][2].kg === 40 && d.sets[0][3].t === 'f', JSON.stringify(d.sets[0]));
    t(L + 'carga do dia continua a mais pesada de trabalho (52,5)', d.cargas['Supino reto'] === 52.5);
    t(L + 'exercício fica completo', await p.evaluate(iso => { const T = window.__ngTest; return T.estadoEx(T.state().checkins[iso], 0, { series: 3, reps: '8-12', metaReps: 30 }).status; }, hoje) === 'ok');

    // 4) editar: trocar a carga e o tipo de uma série, e voltar a herdar a carga do dia
    await p.locator(q1).locator('.sl-chip').first().click(); await p.waitForTimeout(300);
    t(L + 'editar mostra a carga e o tipo da série escolhida', await p.locator(q1).locator('[data-slkg]').inputValue() === '52,5' && await p.locator(q1).locator('[data-sltipo][aria-pressed="true"]').count() === 0);
    await p.locator(q1).locator('[data-slkg]').fill('55');
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(400);
    d = await doc();
    t(L + 'salvar a edição troca a carga da série e a do dia (55)', d.sets[0][0].kg === 55 && d.cargas['Supino reto'] === 55, JSON.stringify(d.sets[0][0]) + ' ' + JSON.stringify(d.cargas));
    // a série de falha (4ª) vira aquecimento e perde a carga própria
    await p.locator(q1).locator('.sl-chip').nth(3).click(); await p.waitForTimeout(300);
    t(L + 'editar a falha mostra F marcado', await p.locator(q1).locator('[data-sltipo="f"]').getAttribute('aria-pressed') === 'true');
    await p.locator(q1).locator('[data-slkg]').fill('');
    await p.locator(q1).locator('[data-sltipo="a"]').click(); await p.waitForTimeout(250);
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(400);
    d = await doc();
    t(L + 'carga em branco na edição tira a carga própria; o tipo editado é gravado', d.sets[0][3].kg === undefined && d.sets[0][3].t === 'a', JSON.stringify(d.sets[0][3]));
    // carga inválida não grava
    await p.locator(q1).locator('.sl-chip').nth(2).click(); await p.waitForTimeout(300);
    await p.locator(q1).locator('[data-slkg]').fill('abc');
    await p.locator(q1).locator('[data-slok]').click(); await p.waitForTimeout(300);
    t(L + 'carga inválida não grava e avisa', (await doc()).sets[0][2].kg === 40 && /carga/i.test(await p.evaluate(() => document.getElementById('toast').textContent || '')));
    await p.locator(q1).locator('.sl-chip').nth(2).click(); await p.waitForTimeout(200);

    // 5) remover uma série de aquecimento volta a conta de trabalho como estava
    await p.locator(q1).locator('.sl-chip').nth(1).click(); await p.waitForTimeout(300);
    await p.locator(q1).locator('[data-slrm]').click(); await p.waitForTimeout(400);
    d = await doc();
    t(L + 'remover a série certa pelo índice (com aquecimento na lista)', d.sets[0].length === 3 && d.sets[0].filter(s => s.t === 'a').length === 1 && d.sets[0][1].t === 'd', JSON.stringify(d.sets[0]));

    // 6) unilateral: alternador D/E, começa no direito e alterna sozinho
    const q2 = '#week-trail-detail .qc >> nth=1';
    await p.locator(q2).scrollIntoViewIfNeeded();
    const u0 = await p.evaluate(() => { const q = document.querySelectorAll('#week-trail-detail .qc')[1]; return { lados: q.querySelectorAll('[data-sllado]').length, d: (q.querySelector('[data-sllado="d"]') || {}).getAttribute && q.querySelector('[data-sllado="d"]').getAttribute('aria-pressed') }; });
    t(L + 'unilateral mostra Direito e Esquerdo, com Direito já marcado', u0.lados === 2 && u0.d === 'true', JSON.stringify(u0));
    await p.locator(q2).locator('[data-slok]').click(); await p.waitForTimeout(400);
    t(L + 'depois do direito, o esquerdo vem marcado', await p.locator(q2).locator('[data-sllado="e"]').getAttribute('aria-pressed') === 'true');
    await p.locator(q2).locator('[data-slok]').click(); await p.waitForTimeout(400);
    d = await doc();
    t(L + 'lados gravados por série (d, e)', d.sets[1].length === 2 && d.sets[1][0].l === 'd' && d.sets[1][1].l === 'e', JSON.stringify(d.sets[1]));
    const res = await p.locator(q2).locator('.sl-lado-c').textContent();
    t(L + 'resumo por lado', /Direito:\s*1/.test(res) && /Esquerdo:\s*1/.test(res), res);
    t(L + 'bolinhas mostram D e E', await p.locator(q2).locator('.sl-chip .sl-l').allTextContents().then(a => a.join('') === 'DE'));

    // 7) tamanhos, rolagem e erros
    await p.locator(q1).scrollIntoViewIfNeeded();
    await p.locator(q1).locator('.sl-chip').first().click(); await p.waitForTimeout(250);
    const m = await p.evaluate(() => { const r = e => e.getBoundingClientRect(); const bt = [...document.querySelectorAll('#week-trail-detail .sl-tp, #week-trail-detail .sl-ld, #week-trail-detail .sl-kg-in')].filter(e => e.getClientRects().length); return { n: bt.length, menor: Math.min(...bt.map(e => r(e).height)), fs: Math.min(...bt.map(e => parseFloat(getComputedStyle(e).fontSize))), sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, dentro: bt.every(e => r(e).right <= innerWidth + 1 && r(e).left >= -1) }; });
    t(L + 'alvos de toque ≥ 44 px e texto ≥ 12 px', m.n >= 4 && m.menor >= 43.5 && m.fs >= 11.99, JSON.stringify(m));
    t(L + 'sem rolagem horizontal da página', m.sobra <= 1 && m.dentro, JSON.stringify(m));
    // 8) depois de recarregar, tudo continua
    await p.reload(); await p.waitForTimeout(1500);
    await vai(p, 'tab-treino', 'subtab-treino-plano');
    const dd = await doc();
    t(L + 'depois de recarregar as séries guardam carga, tipo e lado', dd.sets[0][0].kg === 55 && dd.sets[1][1].l === 'e');
    t(L + 'sem erros de script', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
