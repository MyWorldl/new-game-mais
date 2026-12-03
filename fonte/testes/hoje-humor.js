// Polimento 2 · Hoje: humor do dia (Cansado | Normal | Animado) com indicador deslizante e sugestão. Uso: node hoje-humor.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const tx = s => parseFloat((String(s).match(/matrix\(([^)]+)\)/) || [null, '0,0,0,0,0'])[1].split(',')[4]);
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.evaluate(() => localStorage.setItem('ng_test_hooks', '1')); await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(1000);
    const ativo = await p.evaluate(() => !document.getElementById('hoje-humor').hidden);
    if (!ativo) { console.log('SKIP ' + L + 'hoje não é dia de treino neste estado'); await c.close(); continue; }
    const info = () => p.evaluate(() => { const seg = document.getElementById('humor-seg'); return { n: seg.querySelectorAll('button').length, pressed: [...seg.querySelectorAll('button')].map(x => x.getAttribute('aria-pressed')).join(','), tr: getComputedStyle(seg, '::before').transform, txt: document.getElementById('humor-txt').textContent, leve: !document.getElementById('humor-leve').hidden, em: [...seg.querySelectorAll('.humor-em')].every(e => e.getAttribute('aria-hidden') === 'true'), tam: Math.min(...[...seg.querySelectorAll('button')].map(x => x.getBoundingClientRect().height)) }; });
    let r = await info();
    t(L + 'três opções com emoji escondido do leitor de tela e alvo ≥ 44 px', r.n === 3 && r.em && r.tam >= 44, JSON.stringify([r.n, r.em, r.tam]));
    t(L + 'sem resposta: texto convida a tocar e não oferece dia leve', /Toque em como você está/.test(r.txt) && !r.leve, r.txt);
    await p.click('#humor-seg [data-humor="0"]'); await p.waitForTimeout(450);
    const r0 = await info();
    t(L + 'Cansado: marcado, sugestão leve e botão "Registrar dia leve"', r0.pressed === 'true,false,false' && /Sem pressão/.test(r0.txt) && r0.leve, JSON.stringify([r0.pressed, r0.leve]));
    const gravado = await p.evaluate(() => { const iso = __ngTest.todayISO ? __ngTest.todayISO() : null; const cs = __ngTest.state().checkins; const k = Object.keys(cs).sort().pop(); return cs[k] && cs[k].recup; });
    t(L + 'a resposta vira a energia do dia (mesma de "Ajustar como estou hoje")', gravado && gravado.energia === 0, JSON.stringify(gravado));
    await p.click('#humor-seg [data-humor="2"]'); await p.waitForTimeout(450);
    const r2 = await info();
    t(L + 'Animado: indicador desliza para a 3ª opção e a sugestão fala em série extra', tx(r2.tr) > tx(r0.tr) + 20 && /série extra/.test(r2.txt) && !r2.leve, JSON.stringify([r0.tr, r2.tr]));
    await p.click('#humor-seg [data-humor="2"]'); await p.waitForTimeout(300);
    const r3 = await info();
    t(L + 'tocar de novo na opção marcada limpa a resposta', r3.pressed === 'false,false,false' && /Toque em como você está/.test(r3.txt), r3.pressed);
    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('#hoje-humor', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t(L + 'axe sem violações no humor do dia', v.length === 0, v.join(',')); }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
