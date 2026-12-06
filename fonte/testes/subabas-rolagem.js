// ng-116 (PR-16): sub-abas que não cabem mostram que há mais (esmaecido) e a aba escolhida é trazida à vista. Uso: node subabas-rolagem.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  const mk = async ({ w = 360, h = 780, px = 30, rm = 'no-preference' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 600, isMobile: w < 600, reducedMotion: rm });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.sa', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia' }); });
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(px => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; }, px);
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(900);
    return { c, p };
  };
  const est = p => p.evaluate(() => { const n = document.querySelector('#treino-subnav'), cs = getComputedStyle(n), a = n.querySelector('[aria-selected="true"]'), r = a.getBoundingClientRect(), nr = n.getBoundingClientRect();
    return { esq: n.dataset.maisEsq, dir: n.dataset.maisDir, mask: cs.maskImage || cs.webkitMaskImage, sl: Math.round(n.scrollLeft), max: n.scrollWidth - n.clientWidth, aDentro: r.left >= nr.left - 1 && r.right <= nr.right + 1, aba: a.textContent.trim().slice(0, 20) }; });

  let { c, p } = await mk();
  let e = await est(p);
  t('a 190% em 360 px (grade igual ao protótipo já cabe a 130%) as sub-abas do Treino não cabem (há rolagem horizontal)', e.max > 8, JSON.stringify(e));
  t('no início: esmaecido só à direita (data-mais-dir=1, data-mais-esq=0) e a máscara existe', e.dir === '1' && e.esq === '0' && /gradient/.test(e.mask), JSON.stringify(e));
  await p.evaluate(() => { const n = document.querySelector('#treino-subnav'); n.scrollLeft = n.scrollWidth; }); await p.waitForTimeout(250);
  e = await est(p);
  t('no fim: esmaecido só à esquerda', e.esq === '1' && e.dir === '0' && /gradient/.test(e.mask), JSON.stringify(e));
  await p.evaluate(() => { const n = document.querySelector('#treino-subnav'); n.scrollLeft = Math.round((n.scrollWidth - n.clientWidth) / 2); }); await p.waitForTimeout(250);
  e = await est(p);
  t('no meio: esmaecido dos dois lados', e.esq === '1' && e.dir === '1' && /gradient/.test(e.mask), JSON.stringify(e));
  // escolher a última aba traz ela para a vista
  await p.evaluate(() => { const n = document.querySelector('#treino-subnav'); n.scrollLeft = 0; }); await p.waitForTimeout(200);
  const ultima = await p.evaluate(() => { const bs = [...document.querySelectorAll('#treino-subnav [role="tab"]')]; return bs.length; });
  await p.evaluate(() => { const bs = [...document.querySelectorAll('#treino-subnav [role="tab"]')]; bs[bs.length - 1].click(); }); await p.waitForTimeout(900);
  e = await est(p);
  t('escolher a última aba (' + ultima + ' abas) a traz para dentro da vista', e.aDentro && e.sl > 0, JSON.stringify(e));
  t('os alvos das abas seguem com 44 px de altura', await p.evaluate(() => [...document.querySelectorAll('#treino-subnav [role="tab"]')].every(x => x.getBoundingClientRect().height >= 43.5)));
  t('sem erros', p.errs.length === 0, p.errs.join('|'));
  await c.close();

  ({ c, p } = await mk({ w: 1024, h: 800, px: 16 }));
  e = await est(p);
  t('em tela larga (1024 px) cabe tudo: sem esmaecido', e.max <= 2 && e.esq === '0' && e.dir === '0' && !/34px/.test(e.mask || ''), JSON.stringify(e));
  await c.close();

  ({ c, p } = await mk({ w: 390, h: 800, px: 16 }));
  e = await est(p);
  t('a 100% em 390 px o indicador só aparece se de fato houver rolagem (coerência atributo × rolagem)', (e.max > 2) === (e.dir === '1'), JSON.stringify(e));
  await c.close();

  ({ c, p } = await mk({ rm: 'reduce' }));
  await p.evaluate(() => { const bs = [...document.querySelectorAll('#treino-subnav [role="tab"]')]; bs[bs.length - 1].click(); }); await p.waitForTimeout(300);
  e = await est(p);
  t('Reduzir movimento: a aba chega à vista sem rolagem suave', e.aDentro, JSON.stringify(e));
  await c.close();

  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
