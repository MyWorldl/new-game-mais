// PR-5 · Ranking: pódio com coroa no 1º, avatar com iniciais (foto só no "você"), bloco "Suas séries" (medalhas dos últimos 30 dias) e link "Ver ranking completo" em Hoje.
// A nuvem é simulada como em ranking-amigos.js. Uso: node ranking-podio-series.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const MAP = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const dia = n => iso(Date.now() - n * 864e5);
const key = n => MAP[new Date(dia(n) + 'T12:00:00').getDay()];
const exs = [
  { nome: 'Agachamento livre', series: 4, reps: '6-10', metaReps: 32, musculos: ['quadriceps'] },
  { nome: 'Supino reto', series: 4, reps: '6-10', metaReps: 32, musculos: ['peito'] },
  { nome: 'Remada curvada', series: 4, reps: '6-12', metaReps: 40, musculos: ['costas'] },
];
const FOTO = 'data:image/jpeg;base64,' + 'A'.repeat(60);
const agora = new Date().toISOString();
const LINHAS = [
  { user_id: 'u-eu', apelido: 'teste.v4', xp: 500, nivel: 2, sequencia: 4, treinos: 5, xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora },
  { user_id: 'u-a', apelido: 'Ana', xp: 900, nivel: 3, sequencia: 12, treinos: 30, xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora },
  { user_id: 'u-c', apelido: 'Caio Silva', xp: 1200, nivel: 4, sequencia: 1, treinos: 10, xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora },
  { user_id: 'u-d', apelido: 'Duda', xp: 300, nivel: 1, sequencia: 7, treinos: 8, xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora },
];
async function novo(b, w, modo, comSeries) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: modo, ...(w < 600 ? { hasTouch: true, isMobile: true } : {}) });
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([comSeries, d0, d1, d2, d40, ks, exs]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.v4', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: d40 });
    for (const k of new Set(ks)) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
    if (comSeries) {
      // hoje: agachamento 12,12,10,10 → ouro, prata, bronze, cinza (empate vale a série mais tarde)
      await db.doc('checkins/' + d0).set({ data: d0, dia: ks[0], concluido: true, sets: { 0: [{ r: 12 }, { r: 12 }, { r: 10 }, { r: 10 }] } });
      // ontem: supino 10,8,6,8 → ouro, prata, cinza, bronze... (8 mais tarde = prata, 8 mais cedo = bronze)
      await db.doc('checkins/' + d1).set({ data: d1, dia: ks[1], concluido: true, sets: { 1: [{ r: 10 }, { r: 8 }, { r: 6 }, { r: 8 }] } });
      // anteontem: uma série só de supino → ouro
      await db.doc('checkins/' + d2).set({ data: d2, dia: ks[2], concluido: true, sets: { 1: [{ r: 9 }] } });
      // 40 dias atrás: fora da janela de 30 dias (não conta)
      await db.doc('checkins/' + d40).set({ data: d40, dia: ks[3], concluido: true, sets: { 2: [{ r: 20 }, { r: 20 }] } });
    }
  }, [comSeries, dia(0), dia(1), dia(2), dia(40), [key(0), key(1), key(2), key(40)], exs]);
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
(async () => {
  const b = await chromium.launch();
  for (const [w, modo] of [[390, 'dark'], [390, 'light'], [1280, 'dark']]) {
    const L = '[' + w + ' ' + modo + '] ';
    // ================= com registros de séries
    let { c, p } = await novo(b, w, modo, true);
    const go = async s => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(500); };
    await go('#tab-treino'); await go('#subtab-treino-ranking');

    // ---- "Suas séries" aparece mesmo sem nuvem (é tudo calculado no aparelho)
    const sem = await p.evaluate(() => ({ corpo: document.getElementById('rk-t-corpo').textContent, ser: document.getElementById('rk-t-series').textContent.replace(/\s+/g, ' ').trim(), visivel: document.getElementById('rk-t-series').offsetParent !== null }));
    t(L + 'sem nuvem: o quadro explica, mas "Suas séries" continua visível', /conta conectada/.test(sem.corpo) && sem.visivel && /Suas séries/.test(sem.ser), sem.ser);
    const s = await p.evaluate(() => {
      const li = [...document.querySelectorAll('#rk-t-series .rk-sm')].map(e => ({ k: e.className.replace(/.*rk-sm-/, ''), n: e.querySelector('.rk-sm-n').textContent, r: e.querySelector('.rk-sm-r').textContent }));
      return { li, rodape: document.querySelector('#rk-t-series .rk-series-f').textContent.replace(/\s+/g, ' ').trim(), titulo: document.querySelector('#rk-t-series .rk-series-t').textContent.replace(/\s+/g, ' ').trim(), label: document.querySelector('#rk-t-series .rk-sm-lista').getAttribute('aria-label') };
    });
    t(L + 'séries: ouro 3, prata 2, bronze 2 (a de 40 dias atrás fica de fora)', JSON.stringify(s.li.map(x => x.k + x.n)) === '["ouro3","prata2","bronze2"]', JSON.stringify(s.li));
    t(L + 'séries: rótulos no plural e título com a janela de 30 dias', s.li.map(x => x.r).join() === 'ouros,pratas,bronzes' && /últimos 30 dias/.test(s.titulo), s.li.map(x => x.r).join() + ' | ' + s.titulo);
    t(L + 'séries: total (9) e exercício com mais ouros (Supino reto, 2)', /^9 séries registradas\./.test(s.rodape) && /Supino reto \(2\)/.test(s.rodape), s.rodape);
    t(L + 'séries: deixa claro que não vai para o quadro', /não vai para o quadro/.test(s.rodape));
    t(L + 'séries: lista com nome acessível', /Medalhas das suas séries/.test(s.label), s.label);

    // ---- com a nuvem: pódio com coroa, avatares e marca "você"
    await nuvem(p);
    await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(500);
    await p.evaluate(() => { document.querySelector('[data-rkp="geral"]').click(); }); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('[data-rk="xp"]').click()); await p.waitForTimeout(250);
    const pod = await p.evaluate(() => [...document.querySelectorAll('#rk-t-corpo .rk-pd')].map(e => {
      const r = e.getBoundingClientRect();
      return { cls: e.className, nome: e.querySelector('.rk-pd-nome').textContent.replace(/\s+/g, ' ').replace(/^\d+º lugar: /, '').trim(), ini: e.querySelector('.rk-pd-av').textContent, coroa: !!e.querySelector('.rk-coroa'), coroaOculta: e.querySelector('.rk-coroa') ? e.querySelector('.rk-coroa').getAttribute('aria-hidden') : null, avOculto: e.querySelector('.rk-pd-avw').getAttribute('aria-hidden'), img: !!e.querySelector('.rk-pd-av img'), srPos: (e.querySelector('.rk-pd-nome .sr-only') || {}).textContent, dir: Math.round(r.right), esq: Math.round(r.left), tag: !!e.querySelector('.rk-voce-tag') };
    }));
    t(L + 'pódio: ordem 2º, 1º, 3º (Ana, Caio Silva, você)', pod.length === 3 && /^Ana/.test(pod[0].nome) && /^Caio Silva/.test(pod[1].nome) && /^teste\.v4/.test(pod[2].nome), JSON.stringify(pod.map(x => x.nome)));
    t(L + 'pódio: só o 1º tem coroa, escondida dos leitores de tela', JSON.stringify(pod.map(x => x.coroa)) === '[false,true,false]' && pod[1].coroaOculta === 'true' && pod.every(x => x.avOculto === 'true'), JSON.stringify(pod.map(x => x.coroa)));
    t(L + 'pódio: iniciais certas (AN, CS, TV)', pod.map(x => x.ini).join() === 'AN,CS,TV', pod.map(x => x.ini).join());
    t(L + 'pódio: marca "(você)" só no seu lugar e sem foto de ninguém', JSON.stringify(pod.map(x => x.tag)) === '[false,false,true]' && pod.every(x => !x.img), JSON.stringify(pod.map(x => x.tag)));
    t(L + 'pódio: a posição continua para o leitor de tela ("2º lugar: ")', pod.map(x => x.srPos).join() === '2º lugar: ,1º lugar: ,3º lugar: ', pod.map(x => x.srPos).join());
    t(L + 'pódio: cabe na tela e sem rolagem lateral', pod.every(x => x.esq >= 0 && x.dir <= w) && await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, JSON.stringify(pod.map(x => [x.esq, x.dir])));

    // ---- foto: só no meu avatar, e só quando existe no perfil
    await p.evaluate(f => { const st = window.__ngTest.state(); st.perfil = Object.assign({}, st.perfil, { fotoPerfil: f }); document.querySelector('[data-rk="xp"]').click(); }, FOTO);
    await p.waitForTimeout(300);
    const foto = await p.evaluate(() => ({ imgs: [...document.querySelectorAll('#rk-t-corpo .rk-pd')].map(e => !!e.querySelector('.rk-pd-av img')), eu: document.querySelector('.rk-pd.rk-eu .rk-pd-av').classList.contains('has-foto'), alt: (document.querySelector('.rk-pd.rk-eu .rk-pd-av img') || {}).alt }));
    t(L + 'foto: aparece só no meu avatar', JSON.stringify(foto.imgs) === '[false,false,true]' && foto.eu && foto.alt === '', JSON.stringify(foto));
    await p.evaluate(() => { const st = window.__ngTest.state(); st.perfil = Object.assign({}, st.perfil, { fotoPerfil: 'http://x/foto.png' }); document.querySelector('[data-rk="xp"]').click(); }); await p.waitForTimeout(300);
    t(L + 'foto inválida cai nas iniciais (nada de imagem de fora)', await p.evaluate(() => !document.querySelector('#rk-t-corpo .rk-pd-av img') && document.querySelector('.rk-pd.rk-eu .rk-pd-av').textContent === 'TV'));

    // ---- pódio com 1 e 2 pessoas e apelido estranho
    await p.evaluate(() => { window.__rk.linhas = [{ ...window.__rk.linhas[2], apelido: '  ' }, { ...window.__rk.linhas[1], apelido: '😀😀' }]; ngRanking.atualizar(true); }); await p.waitForTimeout(500);
    const dois = await p.evaluate(() => [...document.querySelectorAll('#rk-t-corpo .rk-pd .rk-pd-av')].map(e => e.textContent));
    t(L + 'pódio com 2 pessoas: apelido vazio ou só emoji vira "?" (sem quebrar)', dois.length === 2 && dois.every(x => x === '?'), JSON.stringify(dois));

    // ---- Hoje: texto do link
    await nuvem(p); await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(500);
    await go('#tab-painel');
    const ver = await p.evaluate(() => { const e = document.getElementById('rk-h-ver'); return { txt: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height), sw: document.documentElement.scrollWidth - innerWidth }; });
    t(L + 'Hoje: o link diz "Ver ranking completo", com 44 px ou mais e sem rolagem lateral', ver.txt === 'Ver ranking completo' && ver.h >= 44 && ver.sw <= 0, JSON.stringify(ver));
    await go('#rk-h-ver');
    t(L + 'Hoje: o link abre Treino › Ranking', (await p.getAttribute('#subtab-treino-ranking', 'aria-selected')) === 'true');

    if (axeSrc) {
      await p.waitForTimeout(700);
      await p.evaluate(src => { if (!window.axe) (0, eval)(src); }, axeSrc);
      const v = await p.evaluate(async () => { const r = await window.axe.run('#treino-ranking', { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ':' + x.nodes.map(n => n.target.join(' ') + ' ' + ((n.any[0] || {}).message || '')).join(' ; ')); });
      t(L + 'axe (WCAG A/AA) em Treino › Ranking sem violações', v.length === 0, v.join(','));
    }
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();

    // ================= sem nenhum registro: estado vazio explica o que fazer
    if (w === 390 && modo === 'dark') {
      const r = await novo(b, w, modo, false);
      await r.p.evaluate(() => document.getElementById('tab-treino').click()); await r.p.waitForTimeout(400);
      await r.p.evaluate(() => document.getElementById('subtab-treino-ranking').click()); await r.p.waitForTimeout(500);
      const vz = await r.p.evaluate(() => ({ cls: document.querySelector('#rk-t-series .rk-series').className, txt: document.getElementById('rk-t-series').textContent.replace(/\s+/g, ' ').trim(), medalhas: document.querySelectorAll('#rk-t-series .rk-sm').length }));
      t(L + 'sem séries registradas: texto de ajuda e nenhuma medalha zerada', /vazio/.test(vz.cls) && /Registre as repetições/.test(vz.txt) && vz.medalhas === 0, vz.txt);
      t(L + 'sem séries: sem erro de página', r.p.errs.length === 0, r.p.errs.join('|'));
      await r.c.close();
    }
  }
  await b.close();
  console.log(`\n${ok} passaram, ${bad} falharam`);
  process.exit(bad ? 1 : 0);
})();
