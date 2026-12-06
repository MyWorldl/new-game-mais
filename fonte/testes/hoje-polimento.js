// Polimento das telas · Hoje: Missões com pílula + barra, abas com indicador deslizante e selo de bônus de XP na sequência. Uso: node hoje-polimento.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const cnt = [...document.querySelectorAll('#hmi-count, #challenges-count')].find(e => !e.hidden);
      const bar = document.getElementById('chal-pgb'); const seg = document.getElementById('chal-tabs');
      const cs = getComputedStyle(seg, '::before');
      return { cnt: cnt && cnt.textContent, cls: cnt && cnt.className, radius: cnt && getComputedStyle(cnt).borderRadius, barHid: bar.hidden, barLab: bar.getAttribute('aria-label'), w: bar.firstElementChild.style.width, ind: cs.opacity, slide: seg.classList.contains('seg-slide'), bonus: document.getElementById('streak-bonus').textContent.trim(), on: document.getElementById('streak-bonus').classList.contains('on') };
    });
    t(L + 'contador de missões é uma pílula com texto "n de m"', /^\d+ de \d+/.test(r.cnt || '') && /cnt/.test(r.cls || '') && parseFloat(r.radius) > 10, JSON.stringify([r.cnt, r.cls, r.radius]));
    t(L + 'a barra de progresso existe, tem descrição em texto e largura em %', !r.barHid && /\d+ de \d+ missões feitas/.test(r.barLab) && /%$/.test(r.w), JSON.stringify([r.barLab, r.w]));
    t(L + 'abas das missões têm indicador deslizante visível', r.slide && r.ind === '1', r.ind);
    // trocar de aba muda a barra e o indicador
    await p.click('#chal-tabs [data-scope=mes]'); await p.waitForTimeout(500);
    const r2 = await p.evaluate(() => { const seg = document.getElementById('chal-tabs'); const cnt = document.getElementById('challenges-count'); return { tr: getComputedStyle(seg, '::before').transform, vis: !cnt.hidden, txt: cnt.textContent, lab: document.getElementById('chal-pgb').getAttribute('aria-label') }; });
    const tx = s => parseFloat((String(s).match(/matrix\(([^)]+)\)/) || [null, '0,0,0,0,0'])[1].split(',')[4]);
    t(L + 'aba Mês: indicador anda, contador de metas aparece e barra acompanha', tx(r2.tr) > 20 && r2.vis && /concluídos/.test(r2.txt) && /missões feitas/.test(r2.lab), JSON.stringify(r2));
    t(L + 'selo de bônus de XP na sequência (protótipo): "2x"/"1,5x" e texto com XP', /^\d+(,\d)?x/.test(r.bonus) && /XP/.test(r.bonus), r.bonus);
    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run(['#cc-missoes', '#streak-card'], { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t(L + 'axe sem violações em Missões e Sequência', v.length === 0, v.join(',')); }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
