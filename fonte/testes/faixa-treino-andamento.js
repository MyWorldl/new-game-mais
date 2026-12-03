// Faixa "Treino em andamento" (ng-modular-76; PR-1 / ng-modular-100: mora no topo, com exercício, série e cronômetro): aparece ao fechar o treino ao vivo no meio, leva de volta ao treino, some ao concluir, no X e na virada do dia.
// Uso: node faixa-treino-andamento.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const exs = [{ nome: 'Supino reto', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Remada curvada', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }];
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
async function abre(b, w, touch) {
  const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: !!touch, isMobile: !!touch, reducedMotion: 'reduce' });
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  const criado = iso(Date.now() - 864e5);
  await p.evaluate(async ([criado, exs, DIAS]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.fa', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: criado });
    for (const k of DIAS) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
  }, [criado, exs, DIAS]);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
}
const faixa = p => p.evaluate(() => { const e = document.getElementById('sessao-faixa'); const r = e.getBoundingClientRect(); const bn = document.getElementById('bottomnav'); return { hidden: e.hidden, shown: r.width > 0 && getComputedStyle(e).display !== 'none', tempo: document.getElementById('sf-tempo').textContent, w: Math.round(r.width), btnH: Math.round(e.querySelector('[data-sf-retomar]').getBoundingClientRect().height), xH: Math.round(e.querySelector('[data-sf-fim]').getBoundingClientRect().height), noTopo: !!e.closest('.topbar'), abaixoDoTitulo: r.top >= document.querySelector('.topbar .brand').getBoundingClientRect().bottom - 1, sw: document.documentElement.scrollWidth - innerWidth }; });
const abreTreino = p => p.evaluate(() => { const bt = document.getElementById('btn-treino-ao-vivo'); bt.dataset.acao = 'treino'; bt.click(); });
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 430, 1280]) {
    const L = '[' + w + '] ', mobile = w < 768;
    const { c, p } = await abre(b, w, mobile);
    let f = await faixa(p);
    t(L + 'sem treino aberto, a faixa não aparece', f.hidden && !f.shown, JSON.stringify(f));
    await abreTreino(p); await p.waitForTimeout(600);
    f = await faixa(p);
    t(L + 'com o treino ao vivo aberto, a faixa fica escondida (o modal já cobre a tela)', f.hidden, JSON.stringify(f));
    await p.evaluate(() => document.querySelector('.modal-backdrop').click()); await p.waitForTimeout(500);   // fecha tocando fora
    f = await faixa(p);
    t(L + 'ao fechar no meio do treino, a faixa aparece', !f.hidden && f.shown, JSON.stringify(f));
    t(L + 'a faixa mostra o cronômetro da sessão (m:ss)', /^\d+:\d\d(:\d\d)?$/.test(f.tempo), f.tempo);
    t(L + 'alvos de 44 px (Retomar e X)', f.btnH >= 44 && f.xH >= 44, JSON.stringify([f.btnH, f.xH]));
    t(L + 'a faixa mora dentro do topo, abaixo da linha do título', f.noTopo && f.abaixoDoTitulo, JSON.stringify([f.noTopo, f.abaixoDoTitulo]));
    t(L + 'sem rolagem lateral', f.sw <= 0, f.sw);
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(500);
    t(L + 'a faixa acompanha a pessoa em outra tela (Perfil)', (await faixa(p)).shown);
    const ls = await p.evaluate(() => JSON.parse(localStorage.getItem('bff_treino_sessao') || 'null'));
    t(L + 'guarda só o dia e o início', ls && /^\d{4}-\d\d-\d\d$/.test(ls.iso) && typeof ls.t0 === 'number' && Object.keys(ls).length === 2, JSON.stringify(ls));
    await p.click('#sessao-faixa [data-sf-retomar]'); await p.waitForTimeout(600);
    t(L + 'Retomar reabre o treino ao vivo', await p.evaluate(() => !!document.querySelector('.live-workout')));
    t(L + 'ao reabrir, a faixa some de novo', (await faixa(p)).hidden);
    // avançar um exercício, fechar, retomar: volta no mesmo exercício
    await p.locator('.live-workout .lw-nav button').last().click(); await p.waitForTimeout(500);
    const nome2 = await p.evaluate(() => document.querySelector('.live-workout .lw-name').textContent);
    await p.evaluate(() => document.querySelector('.modal-backdrop').click()); await p.waitForTimeout(400);
    await p.click('#sessao-faixa [data-sf-retomar]'); await p.waitForTimeout(500);
    t(L + 'retomar volta no exercício em que parou', await p.evaluate(n => document.querySelector('.live-workout .lw-name').textContent === n, nome2), nome2);
    // concluir (Próximo no último) encerra a sessão
    await p.locator('.live-workout .lw-nav button').last().click(); await p.waitForTimeout(500);
    t(L + 'ao concluir todos os exercícios a sessão acaba', await p.evaluate(() => localStorage.getItem('bff_treino_sessao') === null));
    await p.evaluate(() => document.querySelector('.modal-backdrop').click()); await p.waitForTimeout(400);
    t(L + 'concluído e fechado: sem faixa', (await faixa(p)).hidden);
    // X encerra sem apagar dados
    await abreTreino(p); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('.modal-backdrop').click()); await p.waitForTimeout(400);
    t(L + 'nova sessão: faixa volta', (await faixa(p)).shown);
    await p.click('#sessao-faixa [data-sf-fim]'); await p.waitForTimeout(400);
    t(L + 'o X encerra a faixa', (await faixa(p)).hidden && await p.evaluate(() => localStorage.getItem('bff_treino_sessao') === null));
    // virada do dia: sessão de ontem é descartada
    await p.evaluate(() => localStorage.setItem('bff_treino_sessao', JSON.stringify({ iso: '2020-01-01', t0: Date.now() - 864e5 })));
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    t(L + 'sessão de outro dia é descartada ao abrir o app', (await faixa(p)).hidden && await p.evaluate(() => localStorage.getItem('bff_treino_sessao') === null));
    // recarregar no mesmo dia com sessão ativa: a faixa volta
    await p.evaluate(() => localStorage.setItem('bff_treino_sessao', JSON.stringify({ iso: (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), t0: Date.now() - 125 * 60000 })));
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove())); await p.evaluate(() => window.__ngAtualizaFaixa && 0);
    await p.waitForTimeout(300);
    f = await faixa(p);
    t(L + 'ao recarregar no mesmo dia, a faixa volta com o tempo certo', f.shown && /^2:05:0\d$/.test(f.tempo), JSON.stringify(f));
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
