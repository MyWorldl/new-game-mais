// Meta semanal: nunca passa de 6 dias (um dia da semana é de descanso), mesmo com 7 dias ativos ou meta 7 salva.
// Uso: node meta-semanal-teto.js http://localhost:8791
const { chromium } = require('playwright');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
const cadastro = iso(Date.now() - 20 * 864e5);
const perfil = { nomeCompleto: 'Teste', nomeUsuario: 'teste.meta', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', diasSemana: 7, local: 'academia', criadoEm: cadastro, focos: ['costas'] };
async function abre(b, dias, settings) {
  const c = await b.newContext({ viewport: { width: 390, height: 900 }, colorScheme: 'dark' });
  await c.addInitScript(() => { try { localStorage.setItem('ng_test_hooks', '1'); localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) {} });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([dias, settings, perfil]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set(perfil);
    await db.doc('config/settings').set(settings);
    for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']) {
      const on = dias.includes(k);
      await db.doc('rotina/' + k).set({ nome: on ? 'Treino ' + k : 'Descanso', ativo: on, exercicios: on ? [{ nome: 'Supino', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }] : [] });
    }
    await db.doc('medicoes/' + perfil.criadoEm).set({ pesoKg: 74.5 });
  }, [dias, settings, perfil]);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
}
const meta = p => p.evaluate(() => ({ min: __ngTest.metaSemanalMin(), max: __ngTest.metaSemanalMax(), salva: __ngTest.state().settings.metaSemanal, sem: __ngTest.statsSemana(__ngTest.mondayOfISO(__ngTest.todayISO())).meta }));
(async () => {
  const b = await chromium.launch();
  { const { c, p } = await abre(b, DIAS, { metaSemanal: 7 });
    const m = await meta(p);
    t('7 dias ativos e meta 7 salva: a leitura limita a 6', m.min === 6 && m.max === 6 && m.sem === 6, JSON.stringify(m));
    t('o dado salvo continua 7 (nada é apagado)', m.salva === 7, JSON.stringify(m));
    t('sem sinal de erro de JS', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  { const { c, p } = await abre(b, DIAS, {});
    const m = await meta(p);
    t('7 dias ativos sem meta salva: padrão é 6', m.min === 6, JSON.stringify(m)); await c.close(); }
  { const { c, p } = await abre(b, ['seg', 'qua', 'sex', 'sab', 'dom'], { metaSemanal: 7 });
    const m = await meta(p);
    t('5 dias ativos e meta 7: continua limitada aos dias ativos (5)', m.min === 5 && m.max === 5, JSON.stringify(m)); await c.close(); }
  { const { c, p } = await abre(b, DIAS, { metaSemanal: 5 });
    await p.evaluate(() => document.getElementById('tab-hoje') && document.getElementById('tab-hoje').click()); await p.waitForTimeout(500);
    const vis = await p.evaluate(() => { const bx = document.getElementById('week-goal'); return bx && !bx.hidden; });
    t('o cartão da meta semanal aparece na Hoje', !!vis);
    await p.evaluate(() => document.getElementById('wg-plus').click()); await p.waitForTimeout(300);
    let m = await meta(p);
    t('"+" de 5 para 6', m.min === 6, JSON.stringify(m));
    t('em 6 o botão "+" fica desabilitado', await p.evaluate(() => document.getElementById('wg-plus').disabled));
    await p.evaluate(() => { const b2 = document.getElementById('wg-plus'); b2.disabled = false; b2.click(); }); await p.waitForTimeout(300);
    m = await meta(p);
    t('forçar mais um "+" não passa de 6', m.min === 6 && m.salva === 6, JSON.stringify(m));
    t('o anel mostra a meta de 6', /de 6 treinos da meta/.test(await p.locator('#ha-t-sem').textContent()), await p.locator('#ha-t-sem').textContent());
    t('sem sinal de erro de JS', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
