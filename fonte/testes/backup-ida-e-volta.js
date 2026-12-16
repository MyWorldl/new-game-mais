// Backup de ida e volta: exporta o .json e importa num aparelho limpo. Confere perfil (metas da Dieta), Meus alimentos, trocas e favoritos do
// cardápio, ritmo da meta e medições. Uso: node backup-ida-e-volta.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const hoje = iso(Date.now());
(async () => {
  const b = await chromium.launch();
  const mk = async () => {
    const c = await b.newContext({ viewport: { width: 400, height: 900 }, acceptDownloads: true });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push('CE ' + m.text().slice(0, 200)); });
    return { c, p };
  };
  const dump = (p, path) => p.evaluate(async (path) => { const db = await window.claude.use('db'); const d = await db.doc(path).get(); return d.exists ? d.data() : null; }, path);
  const perfil = { nomeCompleto: 'Teste Backup', nomeUsuario: 'teste.bk', sexo: 'M', idade: 31, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'deficit', pesoMetaKg: 72.5, experiencia: 'intermediario', local: 'academia' };
  const cardapio = { configurado: true, jeito: 'marmita', rotina: 'trabalho', nref: 5, restricoes: {}, trocas: [{ d: 2, s: 'almoco', de: 'arroz', para: 'batata' }], meus: ['iogurte', 'arroz', 'frango'], favoritos: [] };
  const { p } = await mk(); await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([perfil, cardapio, hoje]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set(perfil);
    await db.doc('config/settings').set({ cardapio, metaSemanal: 4 });
    await db.doc('medicoes/' + hoje).set({ data: hoje, pesoKg: 80.2, cinturaCm: 88 });
  }, [perfil, cardapio, hoje]);
  await p.reload(); await p.waitForTimeout(1800);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  await p.evaluate(() => document.getElementById('tab-config').click()); await p.waitForTimeout(500);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.getElementById('cfg-export-btn').click())]);
  const path = await dl.path(); const bk = JSON.parse(fs.readFileSync(path, 'utf8'));
  t('arquivo leva o perfil com objetivo e peso meta (metas da Dieta)', bk.perfil && bk.perfil.objetivo === 'deficit' && bk.perfil.pesoMetaKg === 72.5, JSON.stringify(bk.perfil));
  t('arquivo leva Meus alimentos', bk.settings && bk.settings.cardapio && JSON.stringify(bk.settings.cardapio.meus) === JSON.stringify(cardapio.meus), JSON.stringify(bk.settings && bk.settings.cardapio));
  t('arquivo leva as trocas do cardápio', bk.settings && bk.settings.cardapio && JSON.stringify(bk.settings.cardapio.trocas) === JSON.stringify(cardapio.trocas));
  t('arquivo leva a meta semanal e a medição', bk.settings.metaSemanal === 4 && bk.medicoes[hoje] && bk.medicoes[hoje].pesoKg === 80.2);

  const { p: p2 } = await mk(); await p2.goto(URL_); await p2.waitForTimeout(1200);
  await p2.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  await p2.evaluate(() => document.getElementById('tab-config').click()); await p2.waitForTimeout(400);
  t('aparelho limpo começa sem Meus alimentos', !(await dump(p2, 'config/settings')) || !((await dump(p2, 'config/settings')).cardapio));
  await p2.setInputFiles('#cfg-import-file', path); await p2.waitForSelector('#import-confirm', { timeout: 5000 });
  await p2.evaluate(() => document.getElementById('import-confirm').click()); await p2.waitForTimeout(2200);
  const per = await dump(p2, 'config/perfil'), st = await dump(p2, 'config/settings'), med = await dump(p2, 'medicoes/' + hoje);
  t('volta: perfil com objetivo e peso meta', per && per.objetivo === 'deficit' && per.pesoMetaKg === 72.5, JSON.stringify(per));
  t('volta: Meus alimentos iguais', st && st.cardapio && JSON.stringify(st.cardapio.meus) === JSON.stringify(cardapio.meus), JSON.stringify(st && st.cardapio));
  t('volta: trocas do cardápio iguais', st && st.cardapio && JSON.stringify(st.cardapio.trocas) === JSON.stringify(cardapio.trocas));
  t('volta: meta semanal e medição', st && st.metaSemanal === 4 && med && med.pesoKg === 80.2);
  await p2.reload(); await p2.waitForTimeout(1800);
  await p2.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  await p2.evaluate(() => document.getElementById('tab-dieta').click()); await p2.waitForTimeout(700);
  const txt = await p2.evaluate(() => document.getElementById('tab-dieta-panel') ? document.getElementById('tab-dieta-panel').innerText : document.body.innerText);
  t('Dieta restaurada mostra a meta de 72,5 kg', /72,5/.test(txt), txt.slice(0, 200));
  t('Dieta restaurada sem a palavra "undefined" na tela', !/undefined/.test(txt), txt.slice(0, 300));
  t('Dieta restaurada explica o déficit calórico', /Déficit calórico/.test(txt));
  // objetivo inválido (arquivo de backup adulterado ou antigo): a Dieta cai no texto de manutenção, sem "undefined"
  await p2.evaluate(async () => { const db = await window.claude.use('db'); const d = (await db.doc('config/perfil').get()).data(); d.objetivo = 'emagrecimento'; await db.doc('config/perfil').set(d); });
  await p2.reload(); await p2.waitForTimeout(1800);
  await p2.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  await p2.evaluate(() => document.getElementById('tab-dieta').click()); await p2.waitForTimeout(700);
  const txt2 = await p2.evaluate(() => document.getElementById('objetivo-explicacao').innerText);
  t('objetivo inválido: a explicação da Dieta cai em manutenção, sem "undefined"', /Calorias próximas ao gasto total/.test(txt2) && !/undefined/.test(txt2), txt2.slice(0, 160));
  const erros = p.errs.concat(p2.errs);
  t('sem erros de JS/console', erros.length === 0, erros.join(' | '));
  console.log(`\n${ok} ok, ${bad} falhas`);
  await b.close();
})();
