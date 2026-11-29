// XP NG+ (ng-modular-75): bônus de sequência (1,5x aos 7 dias, 2x aos 14) só para treinos a partir de 30/11/2026 (o histórico não muda)
// e níveis NG+ de 600 XP depois do Titã. Tudo continua derivado dos check-ins (nada novo é salvo).
// Uso: node xp-ng-plus.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const addDia = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ex = n => [{ nome: 'Ex ' + n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }];
const ROT = {}; ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].forEach(k => { ROT[k] = { nome: 'T ' + k, ativo: true, exercicios: ex(k) }; });
const perfil = c => ({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', pesoMetaKg: 80, criadoEm: c });
async function cenario(b, { inicio, fim, hoje }) {
  const c = await b.newContext({ viewport: { width: 1000, height: 900 }, colorScheme: 'dark' });
  await c.clock.setFixedTime(new Date(hoje + 'T10:00:00'));
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_test_hooks', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('bff_rest_auto', '0'); } catch (e) {} });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  const dias = []; for (let d = inicio; d <= fim; d = addDia(d, 1)) dias.push(d);
  await p.evaluate(async ([dias, ROT, perfil, inicio]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set(perfil);
    for (const [k, v] of Object.entries(ROT)) await db.doc('rotina/' + k).set(v);
    for (const d of dias) await db.doc('checkins/' + d).set({ data: d, concluido: true });
  }, [dias, ROT, perfil(inicio), inicio]);
  await p.reload(); await p.waitForTimeout(2000);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
}
const info = p => p.evaluate(() => { const i = __ngTest.computeNivelInfo(); return { xp: i.xp, treinos: i.treinos, base: i.xpTreinos, bonus: i.xpBonusSeq, marcos: i.marcos, tier: i.tierIndex, isMax: i.isMax, ng: i.ngNivel, noNg: i.xpNoNg }; });
(async () => {
  const b = await chromium.launch();
  // A) 20 dias seguidos DEPOIS da data de corte: 6x60 + 7x90 + 7x120 + marcos 7 e 14 (300) = 2130
  { const { c, p } = await cenario(b, { inicio: '2026-12-01', fim: '2026-12-20', hoje: '2026-12-20' });
    const i = await info(p);
    t('depois do corte: 20 treinos, base 1.200 XP', i.treinos === 20 && i.base === 1200, JSON.stringify(i));
    t('bônus de sequência: 7 treinos a 1,5x e 7 a 2x = +630 XP', i.bonus === 630, JSON.stringify(i));
    t('XP total = 1.200 + 630 + 2 marcos (300) = 2.130', i.xp === 2130 && i.marcos === 2, JSON.stringify(i));
    t('sem erros de JS', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  // B) 14 dias seguidos ANTES do corte: regra antiga (sem bônus): 14x60 + 2 marcos = 1.140
  { const { c, p } = await cenario(b, { inicio: '2026-11-01', fim: '2026-11-14', hoje: '2026-11-14' });
    const i = await info(p);
    t('antes do corte: nenhum bônus (o histórico não muda)', i.bonus === 0 && i.base === 840, JSON.stringify(i));
    t('XP total = 14x60 + 2 marcos (300) = 1.140', i.xp === 1140, JSON.stringify(i)); await c.close(); }
  // C) corte no meio da sequência: 25/11 a 07/12 (13 dias seguidos). Só os dias a partir de 30/11 contam bônus, pela sequência acumulada
  { const { c, p } = await cenario(b, { inicio: '2026-11-20', fim: '2026-12-02', hoje: '2026-12-02' });
    const i = await info(p);
    // sequência de 20/11 a 02/12 (13 dias): os dias 7 a 10 (26 a 29/11) são ANTES do corte e não rendem bônus; só os dias 11 a 13 (30/11 a 02/12) rendem 1,5x = 3 x +30 = +90
    t('corte no meio da sequência: bônus só nos dias a partir de 30/11 (+90 XP)', i.bonus === 90 && i.treinos === 13, JSON.stringify(i)); await c.close(); }
  // D) NG+: 316 dias seguidos (muito acima do Titã)
  { const { c, p } = await cenario(b, { inicio: '2026-01-01', fim: '2026-11-12', hoje: '2026-11-12' });
    const i = await info(p);
    // 316 x 60 + 6 marcos (7,14,30,60,90,180) x 150 = 19.860 XP; Titã fecha em 10.400; (19.860 - 10.400) = 9.460 = 15 x 600 + 460
    t('XP de 316 dias antigos: 19.860 (sem bônus)', i.xp === 19860 && i.bonus === 0, JSON.stringify(i));
    t('patente Titã e nível NG+ 15 (460 XP no nível atual)', i.tier === 9 && i.isMax && i.ng === 15 && i.noNg === 460, JSON.stringify(i));
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(900);
    const sub = await p.locator('#nivel-tier-sub').innerText(), rem = await p.locator('#nivel-xp-remain').innerText();
    t('Perfil mostra "patente máxima · NG+ 15"', /patente máxima · NG\+ 15/i.test(sub), sub);
    t('Perfil mostra quanto falta para NG+ 16 (140 XP)', /140 XP para NG\+ 16/.test(rem), rem);
    t('ranking e molduras continuam vendo 10 patentes (nível 10)', await p.evaluate(() => document.getElementById('top-lv').textContent === '10'));
    t('sem erros de JS', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
