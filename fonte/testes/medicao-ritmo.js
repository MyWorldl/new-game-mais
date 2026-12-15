// ng-modular-164: guarda de ritmo implausível do peso (>~1% do peso por semana) ao registrar e em Dieta › Ajuste pelo resultado.
// Uso: node medicao-ritmo.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const AGORA = new Date('2026-11-11T10:00:00');
async function mk(b, w, meta, medicoes) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark' });
  await c.clock.setFixedTime(AGORA);
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([meta, medicoes]) => {
    const db = await window.claude.use('db');
    const perfil = { nomeCompleto: 'Teste', nomeUsuario: 'teste.cr', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'superavit', experiencia: 'intermediario' };
    if (meta) perfil.pesoMetaKg = meta;
    await db.doc('config/perfil').set(perfil);
    for (const [d, peso] of medicoes) await db.doc('medicoes/' + d).set({ data: d, pesoKg: peso });
  }, [meta, medicoes]);
  await p.reload(); await p.waitForTimeout(1800);
  await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(900);
  return { c, p };
}
(async () => {
  const b = await chromium.launch();
  const dia = n => iso(AGORA.getTime() - n * 864e5);
  async function registra(p, v) {
    await p.fill('#m-peso', String(v)); await p.click('#form-medicao button[type="submit"]'); await p.waitForTimeout(700);
    return p.evaluate(async hoje => { const box = document.getElementById('medicao-aviso'); const db = await window.claude.use('db'); const d = await db.doc('medicoes/' + hoje).get();
      return { aviso: !box.hidden, txt: box.innerText.replace(/\s+/g, ' ').trim(), salvo: d.exists ? d.data().pesoKg : null }; }, dia(0));
  }
  // 1) ritmo alto com pouco intervalo em kg: 82,0 -> 80,5 em 7 dias (1,8% por semana), abaixo do salto absoluto de 4 kg
  { const { c, p } = await mk(b, 390, null, [[dia(7), 82]]);
    const r = await registra(p, '80.5');
    t('1,5 kg em 7 dias (1,8%/semana) pede confirmação mesmo abaixo do salto de 4 kg', r.aviso && /1,8% do peso por semana/.test(r.txt) && /Confira antes de salvar/.test(r.txt) && r.salvo === null, JSON.stringify(r));
    t('o aviso diz o que pode ser (água, outra balança, dígito trocado)', /água.*balança.*dígito/.test(r.txt), r.txt);
    await p.click('[data-med-forcar]'); await p.waitForTimeout(800);
    const s = await p.evaluate(async hoje => { const db = await window.claude.use('db'); const d = await db.doc('medicoes/' + hoje).get(); return d.exists ? d.data().pesoKg : null; }, dia(0));
    t('"Salvar mesmo assim" grava o valor', s === 80.5, s);
    t('sem erro de página', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  { const { c, p } = await mk(b, 390, null, [[dia(7), 82]]);
    const r = await registra(p, '80.5'); await p.click('[data-med-corrigir]'); await p.waitForTimeout(400);
    t('"Corrigir" volta o foco ao campo de peso e não grava', await p.evaluate(() => document.activeElement && document.activeElement.id === 'm-peso') && await p.evaluate(async hoje => { const db = await window.claude.use('db'); return !(await db.doc('medicoes/' + hoje).get()).exists; }, dia(0)), JSON.stringify(r));
    await c.close(); }
  // 2) casos que NÃO devem avisar
  for (const [nome, ant, dd, novo] of [['0,5 kg em 7 dias (menos de 1 kg)', 82, 7, '81.5'], ['1,5 kg em 14 dias (0,9%/semana)', 82, 14, '80.5'], ['1,5 kg em 3 dias (intervalo curto: água do dia a dia)', 82, 3, '80.5'], ['ganho de 0,7 kg em 7 dias', 82, 7, '82.7']]) {
    const { c, p } = await mk(b, 390, null, [[dia(dd), ant]]);
    const r = await registra(p, novo);
    t('sem aviso: ' + nome, !r.aviso && r.salvo === Number(novo), JSON.stringify(r)); await c.close(); }
  // 3) o salto absoluto continua valendo e não duplica a mensagem de ritmo
  { const { c, p } = await mk(b, 390, null, [[dia(7), 90]]);
    const r = await registra(p, '84.5');
    t('salto de 5,5 kg: aparece só a mensagem de salto (uma linha)', r.aviso && (r.txt.match(/Peso 84,5 kg/g) || []).length === 1 && !/por semana/.test(r.txt), r.txt); await c.close(); }
  // 4) Dieta › Ajuste pelo resultado
  async function ajuste(medicoes) {
    const { c, p } = await mk(b, 390, null, medicoes);
    await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const e = document.getElementById('ajuste-body'); return { txt: e.innerText.replace(/\s+/g, ' ').trim(), rapido: !!e.querySelector('.ajuste-rapido'), selo: (e.querySelector('.ajuste-selo') || {}).textContent || '', esc: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    await c.close(); return r; }
  const rap = await ajuste([[dia(28), 90], [dia(21), 88.8], [dia(14), 87.6], [dia(7), 86.4], [dia(0), 85.2]]);
  t('queda de 1,3%/semana: o selo diz "Ritmo fora do comum" e há explicação em vez de conselho de calorias', rap.rapido && /Ritmo fora do comum/.test(rap.selo) && /mais rápido do que o corpo costuma sustentar/.test(rap.txt) && !/reduzir ~|subir cerca de/.test(rap.txt), JSON.stringify(rap).slice(0, 400));
  t('o ritmo continua mostrado como número (kg/semana e % do peso)', /−|-/.test(rap.txt) && /% do peso por semana/.test(rap.txt) && rap.esc, rap.txt.slice(0, 160));
  const nor = await ajuste([[dia(28), 80], [dia(21), 80.3], [dia(14), 80.6], [dia(7), 80.9], [dia(0), 81.2]]);
  t('ganho de 0,37%/semana: segue o fluxo normal (selo da faixa, sem alerta de ritmo)', !nor.rapido && /faixa/i.test(nor.selo), JSON.stringify(nor).slice(0, 300));
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
