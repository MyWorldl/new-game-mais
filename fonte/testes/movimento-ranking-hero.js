// PR-9 · Movimento: pódio (degraus, coroa, brilho), setas de variação, barra "Sua posição" (entra e sai), entrada escalonada da lista, anel de XP que se preenche,
// brilho e borda do Quest de hoje, tremor ao errar um campo e ao acabar o descanso. Com movimento reduzido nada anima e a barra some na hora.
// Uso: node movimento-ranking-hero.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const MAP = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const dia = n => iso(Date.now() - n * 864e5);
const exs = [{ nome: 'Agachamento livre', series: 4, reps: '6-10', metaReps: 32, musculos: ['quadriceps'] }];
const agora = new Date().toISOString();
const PER = { xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora };
// 25 pessoas: eu fico em 17º, longe do pódio, para a barra fixa poder aparecer ao rolar
const LINHAS = [{ user_id: 'u-eu', apelido: 'teste.v4', xp: 1450, nivel: 2, sequencia: 4, treinos: 5, ...PER }]
  .concat(Array.from({ length: 24 }, (_, i) => ({ user_id: 'u-' + i, apelido: 'Pessoa ' + String.fromCharCode(65 + i), xp: 3000 - i * 100, nivel: 3, sequencia: 5, treinos: 9, ...PER })));
async function abre(b, reduz) {
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, colorScheme: 'dark', hasTouch: true, isMobile: true, reducedMotion: reduz ? 'reduce' : 'no-preference' });
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([d0, d1, k0, exs]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.v4', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: d1 });
    await db.doc('rotina/' + k0).set({ nome: 'Treino', ativo: true, exercicios: exs });
    await db.doc('checkins/' + d1).set({ data: d1, dia: k0, concluido: true, sets: { 0: [{ r: 10 }, { r: 9 }] } });
  }, [dia(0), dia(1), MAP[new Date().getDay()], exs]);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
}
async function nuvem(p) {
  await p.evaluate(([linhas]) => {
    window.__rk = { calls: [], linhas };
    window.ngNuvem = { estado: () => ({ k: 'saved' }), client: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u-eu' } } } }) },
      rpc: async (n, a) => { window.__rk.calls.push({ n, a }); return { data: 'ok', error: null }; },
      from: () => ({ select: () => ({ limit: async () => ({ data: window.__rk.linhas, error: null }) }) })
    } };
  }, [LINHAS]);
}
const anim = (p, sel, pseudo) => p.evaluate(([s, ps]) => { const e = document.querySelector(s); return e ? getComputedStyle(e, ps || null).animationName : 'SEM-ELEMENTO'; }, [sel, pseudo || '']);
(async () => {
  const b = await chromium.launch();
  for (const reduz of [false, true]) {
    const L = '[390 ' + (reduz ? 'movimento reduzido' : 'movimento normal') + '] ';
    const { c, p } = await abre(b, reduz);
    const go = async s => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(500); };
    const esp = (n, nome) => reduz ? n === 'none' : new RegExp(nome).test(n);

    // ---- Quest de hoje: brilho e borda (somem quando o treino está concluído)
    await go('#tab-painel');
    const q = { brilho: await anim(p, '#today-hero', '::after'), borda: await anim(p, '#today-hero', '::before') };
    t(L + 'Quest (igual ao protótipo): só a linha de 2 px no topo corre; não há brilho varrendo', q.brilho === 'none' && esp(q.borda, 'hj-edge'), JSON.stringify(q));
    await p.evaluate(() => document.getElementById('today-hero').classList.add('is-done'));
    const qd = { brilho: await anim(p, '#today-hero', '::after'), borda: await anim(p, '#today-hero', '::before') };
    t(L + 'Quest concluído: sem brilho nem borda animada', qd.brilho === 'none' && qd.borda === 'none', JSON.stringify(qd));
    await p.evaluate(() => document.getElementById('today-hero').classList.remove('is-done'));
    t(L + 'Quest: sem rolagem lateral', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);

    // ---- anel de XP: começa em 0 e sobe até o valor (só com movimento)
    const amostras = await p.evaluate(() => new Promise(res => {
      const el = document.querySelector('.top-avatar'); if (!el) { res(null); return; }
      // reaplica a moldura para a animação recomeçar e mede o anel (::after) ao longo de ~1,2 s
      const mol = el.getAttribute('data-moldura'); el.removeAttribute('data-moldura'); void el.offsetWidth; el.setAttribute('data-moldura', mol);
      const v = [], ini = performance.now();
      (function tick() { v.push(parseFloat(getComputedStyle(el, '::after').getPropertyValue('--xp')) || 0); if (performance.now() - ini < 1300) requestAnimationFrame(tick); else res({ v, final: parseFloat(el.style.getPropertyValue('--xp')) || 0 }); })();
    }));
    if (amostras) {
      const mn = Math.min(...amostras.v), mx = Math.max(...amostras.v);
      if (reduz) t(L + 'anel de XP: sem animação, já no valor final', amostras.v.every(x => x === amostras.final), JSON.stringify([mn, mx, amostras.final]));
      else t(L + 'anel de XP: sai de 0, passa por valores intermediários (sobe de verdade) e chega ao valor final', amostras.final > 4 && mn < amostras.final / 2 && amostras.v.some(x => x > 1 && x < amostras.final - 1) && Math.abs(amostras.v[amostras.v.length - 1] - amostras.final) < 0.6, JSON.stringify([mn, mx, amostras.final]));
    } else t(L + 'anel de XP: avatar do topo existe', false);

    // ---- ranking: pódio, setas, lista
    await go('#tab-treino'); await go('#subtab-treino-ranking');
    await nuvem(p);
    await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(500);
    await p.evaluate(() => { document.querySelector('[data-rkp="geral"]').click(); }); await p.waitForTimeout(200);
    // variação ▼: ontem eu estava em 1º; ▲: ontem eu estava em 25º
    for (const [nome, ant, cls, kf] of [['desce', 1, 'rk-var-dn', 'rk-seta-desce'], ['sobe', 25, 'rk-var-up', 'rk-seta-sobe']]) {
      await p.evaluate(a => { localStorage.setItem('ng_rk_pos', JSON.stringify({ 'geral|xp': [{ d: '2020-01-01', p: a }] })); document.querySelector('[data-rk="xp"]').click(); }, ant);
      await p.waitForTimeout(250);
      const seta = await anim(p, '.' + cls + ' > [aria-hidden="true"]');
      t(L + 'seta ' + nome + ': ' + (reduz ? 'parada' : 'balança'), esp(seta, kf), seta);
    }
    const pod = { deg1: await anim(p, '.rk-pd1 .rk-pd-deg'), deg2: await anim(p, '.rk-pd2 .rk-pd-deg'), deg3: await anim(p, '.rk-pd3 .rk-pd-deg'), coroa: await anim(p, '.rk-coroa') };
    t(L + 'pódio: degraus sobem, o 1º brilha e a coroa pula', esp(pod.deg1, 'rk-pd-sobe.*rk-pd-brilho') && esp(pod.deg2, 'rk-pd-sobe') && esp(pod.deg3, 'rk-pd-sobe') && esp(pod.coroa, 'rk-coroa-pop'), JSON.stringify(pod));
    const lis = await p.evaluate(() => [...document.querySelectorAll('#rk-t-lista > .rk-item')].slice(0, 7).map(e => { const s = getComputedStyle(e); return s.animationName + '@' + s.animationDelay; }));
    t(L + 'lista: entrada escalonada (cada linha um pouco depois)', reduz ? lis.every(x => /^none/.test(x)) : lis.every(x => /^ng-sobe@/.test(x)) && parseFloat(lis[0].split('@')[1]) < parseFloat(lis[4].split('@')[1]), JSON.stringify(lis));
    t(L + 'pódio e lista: sem rolagem lateral', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);

    // ---- barra "Sua posição": entra ao rolar, sai com deslize (ou na hora com movimento reduzido)
    await p.waitForTimeout(900);
    await p.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' })); await p.waitForTimeout(450);
    const f1 = await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return { hidden: e.hidden, anim: getComputedStyle(e).animationName }; });
    t(L + 'barra "Sua posição": aparece ao rolar' + (reduz ? '' : ', com animação de entrada'), f1.hidden === false, JSON.stringify(f1));
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(60);
    const f2 = await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return { hidden: e.hidden, saindo: e.classList.contains('saindo'), anim: getComputedStyle(e).animationName }; });
    if (reduz) t(L + 'barra "Sua posição": some na hora, sem deslize', f2.hidden === true && !f2.saindo, JSON.stringify(f2));
    else t(L + 'barra "Sua posição": começa a sair com deslize antes de sumir', f2.hidden === false && f2.saindo && /rk-fixa-sai/.test(f2.anim), JSON.stringify(f2));
    await p.waitForTimeout(450);
    t(L + 'barra "Sua posição": depois do deslize fica escondida', await p.evaluate(() => document.getElementById('rk-fixa').hidden) === true);
    // voltou a rolar durante a saída: cancela a saída e continua visível
    await p.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' })); await p.waitForTimeout(400);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(40);
    await p.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' })); await p.waitForTimeout(500);
    t(L + 'barra "Sua posição": rolar de novo no meio da saída mantém a barra visível', await p.evaluate(() => { const e = document.getElementById('rk-fixa'); return !e.hidden && !e.classList.contains('saindo'); }));
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    // ---- tremor: campo com erro e fim do descanso
    const nd = await p.evaluate(() => {
      const i = document.createElement('input'); i.id = 'x-teste'; i.setAttribute('aria-invalid', 'true'); document.body.appendChild(i);
      const r = document.createElement('div'); r.className = 'rest-ring fim'; r.id = 'x-rest'; document.body.appendChild(r);
      return { campo: getComputedStyle(i).animationName, descanso: getComputedStyle(r).animationName };
    });
    t(L + 'tremor: campo com erro' + (reduz ? ' parado' : ' treme'), esp(nd.campo, 'ng-nudge'), nd.campo);
    t(L + 'tremor: fim do descanso ' + (reduz ? 'parado' : 'pulsa e treme'), esp(nd.descanso, 'rest-pulso.*ng-nudge'), nd.descanso);
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} passaram, ${bad} falharam`);
  process.exit(bad ? 1 : 0);
})();
