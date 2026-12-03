// ng-98: "Organizar a Hoje" — reordenar os cards da tela Hoje, guardar no aparelho e restaurar a ordem original.
// Uso: node hoje-reordenar.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const ordemDom = p => p.evaluate(() => [...document.getElementById('view-painel').children].map(e => e.id).filter(Boolean));
const vis = p => p.evaluate(() => [...document.querySelectorAll('#hoje-organizar .ho-item .ho-nome')].map(e => e.textContent));
(async () => {
  const b = await chromium.launch();
  const { c, p } = await abre(b, 360, 'dark', true);
  await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(500);
  const padrao = await ordemDom(p);
  t('painel tem o bloco Organizar a Hoje por último', padrao[padrao.length - 1] === 'hoje-organizar', padrao.join(','));
  t('treino de hoje continua em primeiro', padrao[0] === 'today-hero');
  await p.click('#hoje-organizar [data-ho="abrir"]'); await p.waitForTimeout(200);
  const lista0 = await vis(p);
  t('lista mostra os cards visíveis (sem o treino de hoje)', lista0.length >= 5 && !lista0.some(x => /treino de hoje/i.test(x)), lista0.join(' | '));
  t('o primeiro não pode subir e o último não pode descer', await p.evaluate(() => { const it = [...document.querySelectorAll('.ho-item')]; return it[0].querySelector('[data-ho="sobe"]').disabled && it[it.length - 1].querySelector('[data-ho="desce"]').disabled; }));
  // desce o primeiro item
  const idPrim = await p.evaluate(() => document.querySelector('.ho-item [data-ho="desce"]').dataset.id);
  await p.click('.ho-item [data-ho="desce"]'); await p.waitForTimeout(150);
  const o1 = await ordemDom(p), lista1 = await vis(p);
  t('descer troca a ordem na tela', o1.indexOf(idPrim) > padrao.indexOf(idPrim), o1.join(','));
  t('a lista acompanha a nova ordem', lista1[1] === lista0[0] && lista1[0] === lista0[1], lista1.join(' | '));
  t('foco do teclado continua no botão usado', await p.evaluate(() => document.activeElement && document.activeElement.dataset && document.activeElement.dataset.ho));
  t('aviso para leitor de tela informa a nova posição', await p.evaluate(() => /agora é o 2º card/.test(document.querySelector('#hoje-organizar [role=status]').textContent)));
  t('ordem guardada no aparelho', await p.evaluate(() => !!localStorage.getItem('ng_hoje_ordem')));
  await p.click('#hoje-organizar [data-ho="fecha"]'); await p.waitForTimeout(150);
  // recarrega: a ordem permanece
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(500);
  const o2 = await ordemDom(p);
  t('depois de recarregar a ordem escolhida continua', o2.join() === o1.join(), o2.join(','));
  t('topo continua fixo e Organizar continua no fim', o2[0] === 'today-hero' && o2[o2.length - 1] === 'hoje-organizar');
  // restaurar
  await p.click('#hoje-organizar [data-ho="abrir"]'); await p.waitForTimeout(150);
  await p.click('#hoje-organizar [data-ho="restaura"]'); await p.waitForTimeout(200);
  const o3 = await ordemDom(p);
  t('restaurar devolve a ordem original', o3.join() === padrao.join(), o3.join(','));
  t('restaurar apaga a escolha guardada', await p.evaluate(() => localStorage.getItem('ng_hoje_ordem') === null));
  // medidas
  await p.evaluate(() => document.getElementById('hoje-organizar').scrollIntoView());
  const m = await p.evaluate(() => { const r = e => e.getBoundingClientRect(); const bt = [...document.querySelectorAll('#hoje-organizar button')].filter(e => e.getClientRects().length); return { menor: Math.min(...bt.map(e => r(e).height)), fs: Math.min(...[...document.querySelectorAll('#hoje-organizar *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize))), sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
  t('botões ≥ 44 px, texto ≥ 12 px e sem rolagem horizontal', m.menor >= 43.5 && m.fs >= 11.99 && m.sobra <= 1, JSON.stringify(m));
  t('sem erros de script', p.errs.length === 0, p.errs.join(' | '));
  await b.close();
  console.log(`\n${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
