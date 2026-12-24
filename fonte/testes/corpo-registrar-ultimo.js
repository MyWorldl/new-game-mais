// PR-7 (COR-03, COR-06, COR-19): cartão Registrar com último peso, média de 7 dias e meta; observação da medição; alvo de toque do X das fotos.
// Uso: node corpo-registrar-ultimo.js http://localhost:8791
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
    const perfil = { nomeCompleto: 'Teste', nomeUsuario: 'teste.cr', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario' };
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
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    // com meta: 3 medições na semana (82,4 hoje; 83,0 há 2 dias; 82,6 há 4 dias) e uma antiga
    const { c, p } = await mk(b, w, 80, [[dia(0), 82.4], [dia(2), 83.0], [dia(4), 82.6], [dia(20), 85]]);
    const r = await p.evaluate(() => { const e = document.getElementById('med-ultimo'); return { vis: !e.hidden && e.offsetParent !== null, txt: e.innerText.replace(/\s+/g, ' ').trim(), esc: document.documentElement.scrollWidth <= innerWidth, btn: !!e.querySelector('[data-med-meta]') }; });
    t(L + 'peso grande (Big Shoulders 44 px) com a variação em pílula desde a medição anterior', r.vis && /^82,4 kg ▼ 0,6 kg desde a última medição \(\d+ \w{3}\)/.test(r.txt), r.txt);
    t(L + 'média dos últimos 7 dias (3 medições = 82,7 kg)', /Média da semana: 82,7 kg, em 3 medições nos últimos 7 dias\./.test(r.txt), r.txt);
    t(L + 'meta de peso com quanto falta e atalho para editar', /Meta 80,0 kg · faltam 2,4 kg/.test(r.txt) && r.btn, r.txt);
    t(L + 'sem rolagem horizontal', r.esc);
    const alvo = await p.evaluate(() => { const r = document.querySelector('#med-ultimo [data-med-meta]').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    t(L + 'o atalho "editar" tem alvo de toque de ao menos 44 px de altura', alvo.h >= 44, JSON.stringify(alvo));
    await p.click('[data-med-meta]'); await p.waitForTimeout(500);
    t(L + '"editar" abre o editor de perfil com a meta', await p.evaluate(() => !!document.getElementById('p-nome') && /Editar perfil/.test(document.body.innerText)));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // observação da medição
    const nota = 'Em jejum, depois do café';
    await p.fill('#m-peso', '82.0'); await p.fill('#m-nota', '  ' + nota + '  ');
    await p.click('#form-medicao button[type="submit"]'); await p.waitForTimeout(900);
    const sal = await p.evaluate(async hoje => { const db = await window.claude.use('db'); const d = await db.doc('medicoes/' + hoje).get(); return d.exists ? d.data() : null; }, dia(0));
    t(L + 'a observação é salva sem espaços sobrando e o campo limpa', sal && sal.nota === nota && sal.pesoKg === 82 && await p.inputValue('#m-nota') === '', JSON.stringify(sal));
    await p.evaluate(() => document.querySelectorAll('#view-corpo details').forEach(x => x.open = true)); await p.waitForTimeout(500);
    const h = await p.evaluate(nota => { const e = document.querySelector('#tabela-medicoes .hist-nota'); return e ? { aria: e.getAttribute('aria-label'), title: e.title } : null; }, nota);
    t(L + 'o histórico marca a medição com observação (rótulo acessível e dica)', h && h.aria === 'Observação: ' + nota && h.title === nota, JSON.stringify(h));
    const sem = await p.evaluate(() => document.querySelectorAll('#tabela-medicoes tbody tr .hist-nota').length);
    t(L + 'só a medição com observação tem a marca', sem === 1, sem);
    // alvo de toque do X das fotos
    const a = await p.evaluate(() => { const g = document.getElementById('fotos-grid'); const hs = [document.getElementById('hist-fotos'), document.getElementById('fotos-linha')]; for (let e = g; e && e.id !== 'view-corpo'; e = e.parentElement) { if (e.tagName === 'DETAILS') e.open = true; if (e.hidden && !hs.includes(e)) hs.push(e); } /* máquina lenta: um pai ainda fechado zerava a medida */ const hv = hs.map(e => e.hidden); hs.forEach(e => { e.hidden = false; }); const it = document.createElement('div'); it.className = 'ph'; it.style.cssText = 'position:relative;width:90px'; it.innerHTML = '<button type="button" class="rm"><span class="rmi">×</span></button>'; g.appendChild(it); const bt = it.firstChild.getBoundingClientRect(); const r = { w: bt.width, h: bt.height }; it.remove(); hs.forEach((e, i) => { e.hidden = hv[i]; }); return r; });
    t(L + 'o X da foto ganha área de toque de ao menos 44 px', a.w >= 44 && a.h >= 44, JSON.stringify(a));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // sem meta e com uma só medição: sem média e com convite para definir a meta
  const { c, p } = await mk(b, 390, null, [[dia(0), 82.4]]);
  const s = await p.evaluate(() => document.getElementById('med-ultimo').innerText.replace(/\s+/g, ' ').trim());
  t('sem meta: convite "Definir meta", sem média e sem variação', /Sem meta de peso\. Definir meta/.test(s) && !/Média/.test(s) && !/desde/.test(s), s);
  await c.close();
  // sem medições: o bloco não aparece
  const m = await mk(b, 390, 80, []);
  t('sem medições: o bloco "último peso" fica oculto', await m.p.evaluate(() => document.getElementById('med-ultimo').hidden));
  await m.c.close();
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
