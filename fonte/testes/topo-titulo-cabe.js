// ng-modular-147: o título e a linha pequena do topo (celular) nunca ficam cortados com reticências ("Config…", "Sua evolu…").
// A linha pequena respeita o mínimo de 12 px do app (texto-alvos): se não couber, troca pela versão curta ("Alimentação").
// Antes: com tela de 360 px, ou texto ampliado (escala 1,3 do Android), "Configurações", "Sua alimentação" e "Boa madrugada, Nome" eram cortados.
// Uso: node topo-titulo-cabe.js http://localhost:8798
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const ABAS = [['tab-painel'], ['tab-treino'], ['tab-dieta'], ['tab-corpo'], ['tab-perfil'], ['tab-perfil', 'subtab-config']];

(async () => {
  const b = await chromium.launch();
  for (const [w, escala] of [[360, 1], [390, 1], [412, 1], [360, 1.3], [390, 1.3]]) {
    const { c, p } = await abre(b, w, 'dark', true);
    if (escala !== 1) { await p.evaluate(e => { document.documentElement.style.fontSize = (e * 100) + '%'; }, escala); await p.waitForTimeout(400); }
    const cortes = [], pequenos = [];
    for (const [tab, sub] of ABAS) {
      await p.evaluate(i => document.getElementById(i) && document.getElementById(i).click(), tab); await p.waitForTimeout(450);
      if (sub) { await p.evaluate(i => document.getElementById(i) && document.getElementById(i).click(), sub); await p.waitForTimeout(450); }
      await p.waitForTimeout(250);
      const r = await p.evaluate(() => [...document.querySelectorAll('.brand > .top-title > *')].map(k => ({
        txt: k.textContent.trim(), cut: k.scrollWidth > k.clientWidth + 1, fs: parseFloat(getComputedStyle(k).fontSize), greet: k.id === 'top-greet' })));
      r.forEach(k => { if (k.cut) cortes.push((sub || tab) + ': ' + k.txt + ' (' + k.fs + 'px)'); if (k.fs < (k.greet ? 12 : 15) - 0.01) pequenos.push(k.txt + ' ' + k.fs + 'px'); });
    }
    t('[' + w + ' px, texto ' + Math.round(escala * 100) + '%] nenhum título do topo cortado', cortes.length === 0, cortes.join(' | '));
    t('[' + w + ' px, texto ' + Math.round(escala * 100) + '%] linha pequena nunca abaixo de 12 px e título nunca abaixo de 15 px', pequenos.length === 0, pequenos.join(' | '));
    t('[' + w + ' px, texto ' + Math.round(escala * 100) + '%] sem erro de script', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  // rotação/redimensionamento: o ajuste acompanha a largura
  const { c, p } = await abre(b, 360, 'dark', true);
  await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.getElementById('subtab-config') && document.getElementById('subtab-config').click()); await p.waitForTimeout(500);
  await p.setViewportSize({ width: 480, height: 900 }); await p.waitForTimeout(500);
  const fs480 = await p.evaluate(() => parseFloat(getComputedStyle(document.getElementById('top-sec')).fontSize));
  await p.setViewportSize({ width: 340, height: 900 }); await p.waitForTimeout(500);
  const r340 = await p.evaluate(() => { const k = document.getElementById('top-sec'); return { cut: k.scrollWidth > k.clientWidth + 1, fs: parseFloat(getComputedStyle(k).fontSize) }; });
  t('ao estreitar a janela (480→340 px) o título encolhe e continua inteiro', !r340.cut && r340.fs <= fs480, JSON.stringify({ fs480, r340 }));
  await c.close(); await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
