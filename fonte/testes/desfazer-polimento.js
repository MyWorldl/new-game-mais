// Polimento 2 · Desfazer ao salvar medição e hábitos (e foto de perfil removida). Uso: node desfazer-polimento.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.evaluate(() => localStorage.setItem('ng_test_hooks', '1')); await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const hoje = iso(Date.now());
    await p.evaluate(() => { document.getElementById('tab-corpo').click(); }); await p.waitForTimeout(700);
    // --- hábitos ---
    await p.click('[data-reg=habitos]'); await p.waitForTimeout(500);
    const hab0 = await p.evaluate(d => JSON.stringify(((__ngTest.state().checkins[d]) || {}).hab || null), hoje);
    await p.fill('#h-sono', '6.5'); await p.fill('#h-passos', '4321'); await p.fill('#h-cardio', '12');
    await p.click('#form-habitos button[type=submit]'); await p.waitForTimeout(500);
    const hab1 = await p.evaluate(d => JSON.stringify(((__ngTest.state().checkins[d]) || {}).hab || null), hoje);
    const act = await p.evaluate(() => { const b2 = document.querySelector('#toast .toast-act'); return b2 ? b2.textContent : null; });
    t(L + 'salvar hábitos grava e oferece "Desfazer" no aviso', hab1 !== hab0 && /4321/.test(hab1) && act === 'Desfazer', JSON.stringify([hab1, act]));
    await p.click('#toast .toast-act'); await p.waitForTimeout(600);
    const hab2 = await p.evaluate(d => JSON.stringify(((__ngTest.state().checkins[d]) || {}).hab || null), hoje);
    t(L + 'Desfazer devolve os hábitos como estavam', hab2 === hab0, JSON.stringify([hab0, hab2]));
    // --- medição ---
    await p.click('[data-reg=medicao]'); await p.waitForTimeout(500);
    const med0 = await p.evaluate(d => JSON.stringify(__ngTest.state().medicoes[d] || null), hoje);
    const ult = await p.evaluate(() => { const m = __ngTest.state().medicoes; const k = Object.keys(m).sort().pop(); return m[k].pesoKg; });
    await p.fill('#m-peso', String(Math.round((ult + 0.1) * 10) / 10));
    await p.click('#form-medicao button[type=submit]'); await p.waitForTimeout(600);
    const med1 = await p.evaluate(d => JSON.stringify(__ngTest.state().medicoes[d] || null), hoje);
    const tx = await p.evaluate(() => ({ txt: document.getElementById('toast').textContent, act: (document.querySelector('#toast .toast-act') || {}).textContent }));
    t(L + 'salvar medição mostra o peso e a variação e oferece "Desfazer"', med1 !== med0 && /kg/.test(tx.txt) && /desde|igual|registrada/.test(tx.txt) && tx.act === 'Desfazer', JSON.stringify(tx));
    await p.click('#toast .toast-act'); await p.waitForTimeout(600);
    const med2 = await p.evaluate(d => JSON.stringify(__ngTest.state().medicoes[d] || null), hoje);
    t(L + 'Desfazer devolve a medição como estava (ou apaga a de hoje)', med2 === med0, JSON.stringify([med0, med2]));
    t(L + 'sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
