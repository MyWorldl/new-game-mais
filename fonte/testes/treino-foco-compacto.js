// ng-modular-179 (DS etapa 4, 4/8): Foco compacto — Série feita fixa acima da barra, linha pulada compacta com Desfazer em texto, pílula atual maior.
// Uso: node treino-foco-compacto.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const HOJE = '2026-11-11', ANTES = '2026-11-04';   // quarta; quarta anterior (base da comparação)
const exs = [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] },
             { nome: 'Remada curvada', series: 2, reps: '8-12', metaReps: 20, musculos: ['costas'] }];
(async () => {
  const b = await chromium.launch();
  const mk = async ({ w = 360, vista, reduz = false } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: reduz ? 'reduce' : 'no-preference' });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript((vista) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); if (vista) localStorage.setItem('ng_treino_vista', vista); } catch (e) { } }, vista || null);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([exs, antes]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
      await db.doc('checkins/' + antes).set({ data: antes, dia: 'qua', concluido: true, sets: { 0: [{ r: 8, kg: 40 }, { r: 8, kg: 40 }], 1: [{ r: 8, kg: 30 }, { r: 8, kg: 30 }] }, cargas: { 'Supino reto': 40, 'Remada curvada': 30 } });
    }, [exs, ANTES]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-treino').click(); });
    await p.waitForTimeout(800);
    return { c, p };
  };
  const box = (p, i) => p.locator('#week-trail-detail .sl[data-sl="' + i + '"]');
  const serie = async (p, i, reps, kg) => { const ag = p.locator('#week-trail-detail .qc[data-qi="' + i + '"] .tr-row.agora'); await ag.locator('[data-slin]').fill(String(reps)); await ag.locator('[data-slkg]').fill(kg == null ? '' : String(kg)); await ag.locator('[data-slok]').click(); await p.waitForTimeout(350); };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const dump = p => p.evaluate(async (h) => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + h).get(); return d && (typeof d.data === 'function' ? d.data() : d); }, HOJE);
  const pos = p => p.locator('.tr-focard .tr-eye.acc').first().textContent().then(x => x.replace(/\s+/g, ' ').trim());

  let { c, p } = await mk({ w: 390, vista: 'foco' });
  const g = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { top: r.top, bottom: r.bottom, h: r.height, pos: cs.position, bb: cs.bottom, fs: cs.fontSize }; }, sel);
  const bn = await g('#bottomnav');
  const f0 = await g('.tr-foco .tr-feita');
  t('"Série feita" é sticky (fixa na tela)', f0 && f0.pos === 'sticky', JSON.stringify(f0));
  t('"Série feita" fica acima da barra de navegação', f0 && bn && f0.bottom <= bn.top + 1, JSON.stringify([f0, bn]));
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
  const f1 = await g('.tr-foco .tr-feita'); const vh = 800;
  t('com a página no topo o botão continua visível (não sai da tela)', f1 && f1.bottom <= vh && f1.top >= 0, JSON.stringify(f1));
  const pill = await g('.tr-pills button[aria-pressed="true"]');
  t('pílula do exercício atual com 48 px de altura e fonte 20 px', pill && Math.round(pill.h) >= 48 && pill.fs === '20px', JSON.stringify(pill));
  await p.locator('.tr-foco [data-slin]').fill('10'); await p.locator('.tr-foco [data-slok]').click(); await p.waitForTimeout(300);
  await p.locator('.tr-foco [data-slin]').fill('10'); await p.locator('.tr-foco [data-slok]').click(); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.tr-foco [data-fcgo="1"]')?.click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('.tr-foco [data-trskip]')?.click()); await p.waitForTimeout(400);
  const sk = await p.evaluate(() => { const k = document.querySelector('.tr-foco .tr-focard.skip'); if (!k) return null; const d = k.querySelector('.tr-fdesf'); const r = k.getBoundingClientRect(), dr = d && d.getBoundingClientRect(); return { h: Math.round(r.height), linha: Math.round(k.querySelector('.tr-fres').getBoundingClientRect().height), mesma: d && Math.abs(dr.top - k.querySelector('.tr-fres').getBoundingClientRect().top) < 40, desf: !!d, desfH: dr && Math.round(dr.height), cls: d && d.className, ch: !!k.querySelector('.tr-fch.skip'), txt: d && d.textContent }; });
  t('exercício pulado: linha compacta (≤ 80 px) com ícone e Desfazer na mesma linha', sk && sk.linha <= 80 && sk.mesma && sk.ch, JSON.stringify(sk));
  t('"Desfazer" é botão de texto com alvo ≥ 44 px', sk && sk.desf && sk.desfH >= 44 && !/\btr-fbtn\b/.test(sk.cls) && /Desfazer/.test(sk.txt), JSON.stringify(sk));
  t('sem rolagem horizontal', !(await sobrou(p)));
  t('sem erros de página', p.errs.length === 0, p.errs.join('|'));
  await c.close(); await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
