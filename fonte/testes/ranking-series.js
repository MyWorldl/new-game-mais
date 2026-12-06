// PR-21: na Lista igual ao protótipo a série que supera o melhor de antes ganha o selo "Recorde +x kg / +n reps" (no lugar das medalhas por série,
// que continuam só no "Treino ao vivo"). Aquecimento nunca ganha selo; sem histórico não há recorde. Uso: node ranking-series.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const MAP = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const hoje = iso(Date.now()), ontem = iso(Date.now() - 864e5);
const kH = MAP[new Date(hoje + 'T00:00:00').getDay()], kO = MAP[new Date(ontem + 'T00:00:00').getDay()];
const exs = [
  { nome: 'Agachamento livre', series: 4, reps: '6-10', metaReps: 32, musculos: ['quadriceps'] },
  { nome: 'Supino reto', series: 4, reps: '6-10', metaReps: 32, musculos: ['peito'] },
];
(async () => {
  const b = await chromium.launch();
  for (const modo of ['claro', 'escuro']) {
    const c = await b.newContext({ viewport: { width: 400, height: 900 }, colorScheme: modo === 'escuro' ? 'dark' : 'light' });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); } catch (e) { } });
    const p = await c.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([hoje, ontem, kH, kO, exs]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.rk', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: ontem });
      for (const k of new Set([kH, kO])) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
      await db.doc('checkins/' + ontem).set({ data: ontem, dia: kO, concluido: true, sets: { 1: [{ r: 10, kg: 50 }, { r: 8, kg: 50 }, { r: 6, kg: 50 }, { r: 8, kg: 50 }] }, cargas: { 'Supino reto': 50 } });
    }, [hoje, ontem, kH, kO, exs]);
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(700);
    const item = i => p.locator('#week-trail-detail .qc[data-qi="' + i + '"]');
    const abre = async i => { await item(i).locator('[data-qacc]').evaluate(e => e.getAttribute('aria-expanded') === 'false' && e.click()); await p.waitForTimeout(300); };
    const reg = async (i, reps, kg, tipos) => { const ag = item(i).locator('.tr-row.agora'); await ag.locator('[data-slin]').fill(String(reps)); await ag.locator('[data-slkg]').fill(String(kg)); await ag.locator('[data-slok]').click(); await p.waitForTimeout(300); };
    const selos = async i => item(i).locator('.tr-row.feito').evaluateAll(rs => rs.map(r => { const s = r.querySelector('.tr-pr'); return s ? s.textContent.trim() : ''; }));
    const R = '[' + modo + '] ';
    // sem histórico: nenhum selo
    await reg(0, 10, 60); await reg(0, 12, 60);
    t(R + 'sem treino anterior não há recorde (nenhum selo)', (await selos(0)).every(x => x === ''), JSON.stringify(await selos(0)));
    // com histórico (melhor de ontem: 50 kg × 10)
    await abre(1);
    await reg(1, 9, 50);
    await reg(1, 11, 50);
    await reg(1, 8, 52.5);
    const s1 = await selos(1);
    t(R + '50 × 9 não bate o melhor (sem selo)', s1[0] === '', JSON.stringify(s1));
    t(R + '50 × 11 (mesma carga, mais repetições) ganha "Recorde +1 reps"', /Recorde \+1 reps/.test(s1[1]), JSON.stringify(s1));
    t(R + '52,5 kg (mais carga) ganha "Recorde +2,5 kg"', /Recorde \+2,5 kg/.test(s1[2]), JSON.stringify(s1));
    t(R + 'o selo é lido pelo leitor de tela (texto visível no próprio cartão da linha)', (await item(1).locator('.tr-row.feito .tr-pr').count()) === 2);
    // aquecimento nunca ganha selo
    await p.locator('#week-trail-detail .qc[data-qi="1"] [data-trtipo="3"]').click(); await p.waitForTimeout(250);
    t(R + 'a linha em aberto passa a aquecimento (A)', (await item(1).locator('[data-trtipo="3"] .t-a').count()) === 1);
    await reg(1, 20, 80);
    t(R + 'aquecimento pesado (80 kg) não ganha selo de recorde', (await selos(1))[3] === '', JSON.stringify(await selos(1)));
    t(R + 'sem erros de página', errs.length === 0, errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
