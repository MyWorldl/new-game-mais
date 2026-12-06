// ng-115 (PR-15): teclado numérico próprio (TOP-15) + animação do teclado (MOV-15). Uso: node teclado-numerico.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const MAP = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const hoje = iso(Date.now()), ontem = iso(Date.now() - 864e5);
const kH = MAP[new Date(hoje + 'T00:00:00').getDay()], kO = MAP[new Date(ontem + 'T00:00:00').getDay()];
const exs = [
  { nome: 'Supino reto', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] },
  { nome: 'Remada curvada', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] },
];
(async () => {
  const b = await chromium.launch();
  const mk = async ({ touch = true, rm = 'no-preference', ls = {}, w = 400, h = 800 } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: rm });
    await c.addInitScript(l => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); for (const k in l) localStorage.setItem(k, l[k]); } catch (e) { } }, ls);
    const p = await c.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push('CE ' + m.text().slice(0, 200)); });
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([hoje, ontem, kH, kO, exs]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.kb', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: ontem });
      for (const k of new Set([kH, kO])) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
    }, [hoje, ontem, kH, kO, exs]);
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-treino').click(); });
    await p.waitForTimeout(800);
    await require('./telas-dados-seed.js').abreSanfona(p);
    return { c, p };
  };
  const box = (p, i) => p.locator('#week-trail-detail .sl[data-sl="' + i + '"]');
  const sheet = p => p.locator('.ngkb:not([hidden])');
  const key = (p, k) => p.locator('.ngkb [data-k="' + k + '"]').click();
  const val = (p, sel) => p.evaluate(s => document.querySelector(s).value, sel);

  // ---------- A) aparelho de toque, movimento normal ----------
  let { c, p } = await mk();
  t('ambiente: o emulador é tela de toque (hover:none, pointer:coarse)', await p.evaluate(() => matchMedia('(hover:none) and (pointer:coarse)').matches));
  const inp = box(p, 0).locator('[data-slin]');
  t('antes de tocar: nenhuma folha de teclado na página', (await sheet(p).count()) === 0);
  await inp.tap(); await p.waitForTimeout(450);
  t('tocar no campo de séries abre o teclado do app', (await sheet(p).count()) === 1);
  t('o campo fica sem teclado do sistema (inputmode=none)', (await inp.getAttribute('inputmode')) === 'none');
  const abre = await p.evaluate(() => { const e = document.querySelector('.ngkb'); return { pop: e.matches(':popover-open'), grupo: e.getAttribute('role'), nome: e.getAttribute('aria-label'), lab: e.querySelector('.ngkb-lab').textContent, virg: getComputedStyle(e.querySelector('[data-k="virg"]')).display, on: document.documentElement.classList.contains('ngkb-on'), nav: getComputedStyle(document.querySelector('.bottomnav')).display }; });
  t('folha acessível: grupo "Teclado numérico", no topo da camada, rótulo do campo, sem vírgula (campo inteiro), barra de abas some', abre.grupo === 'group' && abre.nome === 'Teclado numérico' && /séries|feitas|Série/i.test(abre.lab) && abre.virg === 'none' && abre.on && abre.nav === 'none' && (abre.pop || !('showPopover' in HTMLElement.prototype)), JSON.stringify(abre));
  // digitar
  await p.evaluate(() => { window.__ch = 0; window.__in = 0; document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-slin]')) window.__ch++; }, true); document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-slin]')) window.__in++; }, true); });
  await p.locator('.ngkb [data-k="1"]').tap(); await p.locator('.ngkb [data-k="2"]').tap();
  t('o 1º dígito substitui o valor que estava no campo (1, 2 → 12)', (await inp.inputValue()) === '12', await inp.inputValue());
  await key(p, 'apaga'); t('apagar tira o último dígito (12 → 1)', (await inp.inputValue()) === '1');
  await key(p, 'mais'); t('+ soma o passo do campo (1 → 2)', (await inp.inputValue()) === '2', await inp.inputValue());
  await key(p, 'menos'); await key(p, 'menos'); await key(p, 'menos');
  t('− não passa do mínimo do campo (min=1): 2 − 1 − 1 − 1 fica em 1', (await inp.inputValue()) === '1', await inp.inputValue());
  await key(p, 'apaga'); await key(p, 'apaga'); for (const d of ['9', '9', '9']) await key(p, d);
  await key(p, '9'); t('respeita o máximo do campo (999): o 4º dígito é recusado', (await inp.inputValue()) === '999', await inp.inputValue());
  t('a folha treme ao recusar (animação "nao") com movimento normal', await p.evaluate(() => getComputedStyle(document.querySelector('.ngkb')).animationName === 'ngkb-nao'));
  t('dispara "input" a cada tecla que muda o valor (1, 2, apagar, +, −, −, −, apagar…)', (await p.evaluate(() => window.__in)) >= 8, await p.evaluate(() => window.__in));
  // campo de carga (decimal)
  const kg = box(p, 0).locator('[data-slkg]');
  await kg.tap(); await p.waitForTimeout(300);
  const l2 = await p.evaluate(() => ({ lab: document.querySelector('.ngkb .ngkb-lab').textContent, virg: getComputedStyle(document.querySelector('.ngkb [data-k="virg"]')).display, n: document.querySelectorAll('.ngkb').length }));
  t('trocar de campo reaproveita a mesma folha, com o novo rótulo e a vírgula liberada', l2.n === 1 && /Carga/i.test(l2.lab) && l2.virg !== 'none', JSON.stringify(l2));
  t('ao sair do campo de séries, "change" foi disparado uma vez', (await p.evaluate(() => window.__ch)) === 1, await p.evaluate(() => window.__ch));
  for (const k of ['1', '2', 'virg', '5']) await key(p, k);
  t('carga com vírgula: 1, 2, vírgula, 5 → "12,5"', (await kg.inputValue()) === '12,5', await kg.inputValue());
  await key(p, 'virg'); await key(p, '3'); await key(p, '4');
  t('segunda vírgula é recusada e o máximo de 2 casas vale (12,5 → 12,53)', (await kg.inputValue()) === '12,53', await kg.inputValue());
  await key(p, 'apaga'); await key(p, 'apaga'); await key(p, 'mais');
  t('+ na carga soma 2,5 kg (12 → 14,5)', (await kg.inputValue()) === '14,5', await kg.inputValue());
  // alvos de toque e posição
  const al = await p.evaluate(() => { const r = [...document.querySelectorAll('.ngkb .ngkb-k')].filter(x => x.offsetParent !== null || getComputedStyle(x).display !== 'none').map(x => { const b = x.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), x.dataset.k]; }); return r.filter(([w, h]) => w > 0 && (w < 44 || h < 44)); });
  t('todas as teclas medem ao menos 44 × 44 px', al.length === 0, JSON.stringify(al));
  await p.waitForTimeout(600);
  const pos = await p.evaluate(() => { const i = document.querySelector('[data-slkg]').getBoundingClientRect(), s = document.querySelector('.ngkb').getBoundingClientRect(); return { campoFim: Math.round(i.bottom), folhaTopo: Math.round(s.top), larg: Math.round(s.width), vw: innerWidth }; });
  t('o campo em edição não fica atrás da folha', pos.campoFim <= pos.folhaTopo + 1, JSON.stringify(pos));
  t('a folha ocupa a largura toda e não vaza', pos.larg === pos.vw, JSON.stringify(pos));
  // Concluir
  await key(p, 'ok'); await p.waitForTimeout(250);
  t('Concluir fecha a folha e devolve a barra de abas', (await sheet(p).count()) === 0 && await p.evaluate(() => !document.documentElement.classList.contains('ngkb-on') && getComputedStyle(document.querySelector('.bottomnav')).display !== 'none'));
  const regs = await p.evaluate(() => document.querySelector('[data-slkg]') ? document.querySelector('[data-slkg]').value : null);
  t('o valor ficou no campo depois de fechar', regs === '14,5', regs);
  // registrar a série com o que o teclado digitou
  await box(p, 0).locator('[data-slok]').click(); await p.waitForTimeout(500);
  t('registrar a série usa o valor digitado (999 reps, 14,5 kg) sem erro', (await box(p, 0).locator('.tr-row.feito').count()) === 1 && /999/.test(await box(p, 0).locator('.tr-row.feito [data-trin="r"]').inputValue()) && p.errs.length === 0, p.errs.join(' | ') + ' :: ' + (await box(p, 0).innerText()).replace(/\s+/g, ' ').slice(0, 200));
  // Esc e toque fora
  await box(p, 0).locator('[data-slin]').tap(); await p.waitForTimeout(350);
  t('reabrir em outro exercício funciona', (await sheet(p).count()) === 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  t('Esc fecha só a folha do teclado', (await sheet(p).count()) === 0);
  await box(p, 0).locator('[data-slin]').tap(); await p.waitForTimeout(300);
  await p.locator('h1, .topbar, #today-hero').first().tap({ force: true }).catch(() => { }); await p.waitForTimeout(250);
  t('tocar fora da folha e do campo fecha o teclado', (await sheet(p).count()) === 0);
  // dentro de um modal nativo (o resto da página fica inert)
  await p.evaluate(() => { const d = document.createElement('dialog'); d.id = 'tdlg'; d.innerHTML = '<label>Peso (kg)<input id="tdlg-i" type="number" step="0.1" min="20" max="400" data-ngkb></label><label>Cintura<input id="tdlg-j" type="number" step="0.1" data-ngkb></label><button type="button">fechar</button>'; document.body.appendChild(d); d.showModal(); });
  await p.locator('#tdlg-i').tap(); await p.waitForTimeout(350);
  const dl = await p.evaluate(() => ({ pai: document.querySelector('.ngkb').parentElement.id, aberto: !!document.querySelector('.ngkb:not([hidden])'), prox: getComputedStyle(document.querySelector('.ngkb [data-k="prox"]')).display }));
  t('dentro de <dialog> aberto a folha mora no modal (não fica inert) e oferece "Próximo"', dl.pai === 'tdlg' && dl.aberto && dl.prox !== 'none', JSON.stringify(dl));
  await p.locator('.ngkb [data-k="7"]').click(); await p.locator('.ngkb [data-k="2"]').click();
  t('as teclas funcionam dentro do modal (7, 2 → 72)', (await p.inputValue('#tdlg-i')) === '72', await p.inputValue('#tdlg-i'));
  await p.locator('.ngkb [data-k="prox"]').click(); await p.waitForTimeout(300);
  t('"Próximo" confirma e vai ao campo seguinte, que abre a folha', await p.evaluate(() => document.activeElement.id === 'tdlg-j' && !!document.querySelector('.ngkb:not([hidden])') && document.querySelector('.ngkb .ngkb-lab').textContent.indexOf('Cintura') >= 0));
  t('no último campo o botão "Próximo" some', await p.evaluate(() => getComputedStyle(document.querySelector('.ngkb [data-k="prox"]')).display === 'none'));
  await p.keyboard.press('Escape'); await p.evaluate(() => document.getElementById('tdlg').close());
  // MOV-15
  await box(p, 0).locator('[data-slin]').tap(); await p.waitForTimeout(20);
  const an = await p.evaluate(() => getComputedStyle(document.querySelector('.ngkb')).animationName);
  t('MOV-15: a folha sobe com animação (ngkb-sobe) com movimento normal', an === 'ngkb-sobe', an);
  await p.locator('.ngkb [data-k="4"]').click();
  t('MOV-15: o número "pulsa" ao mudar (ngkb-tic)', await p.evaluate(() => getComputedStyle(document.querySelector('.ngkb-val')).animationName === 'ngkb-tic'));
  // acessibilidade (axe) com a folha aberta, nos temas claro e escuro
  const axeSrc = require('fs').readFileSync((process.env.SP || '.') + '/axe/node_modules/axe-core/axe.min.js', 'utf8');
  for (const tema of ['claro', 'escuro']) {
    await p.evaluate(tm => { document.documentElement.dataset.theme = tm === 'escuro' ? 'dark' : 'light'; }, tema);
    await p.waitForTimeout(700);
    const ax = await p.evaluate(async src => { if (!window.axe) (0, eval)(src); const r = await axe.run('.ngkb', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }); return r.violations.map(v => v.id + ':' + v.nodes.length); }, axeSrc);
    t('axe (' + tema + '): a folha do teclado não tem violações de WCAG A/AA', ax.length === 0, ax.join(','));
  }
  t('sem erros de JavaScript', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- B) "Reduzir movimento" ----------
  ({ c, p } = await mk({ rm: 'reduce' }));
  await box(p, 0).locator('[data-slin]').tap(); await p.waitForTimeout(100);
  await p.locator('.ngkb [data-k="3"]').click();
  const rm = await p.evaluate(() => ({ a: getComputedStyle(document.querySelector('.ngkb')).animationName, v: getComputedStyle(document.querySelector('.ngkb-val')).animationName }));
  t('Reduzir movimento: a folha aparece sem animação e o número não pulsa', rm.a === 'none' && rm.v === 'none', JSON.stringify(rm));
  await p.locator('.ngkb [data-k="menos"]').click(); await p.locator('.ngkb [data-k="menos"]').click(); await p.locator('.ngkb [data-k="menos"]').click(); await p.locator('.ngkb [data-k="menos"]').click();
  t('Reduzir movimento: mesmo recusando, a folha não treme', await p.evaluate(() => getComputedStyle(document.querySelector('.ngkb')).animationName === 'none'));
  t('Reduzir movimento: o teclado continua funcionando', (await sheet(p).count()) === 1 && (await box(p, 0).locator('[data-slin]').inputValue()) !== '');
  await c.close();

  // ---------- C) computador (mouse): nada muda ----------
  ({ c, p } = await mk({ touch: false }));
  await box(p, 0).locator('[data-slin]').click(); await p.waitForTimeout(300);
  t('no computador o teclado do app não aparece e o campo não muda de inputmode', (await sheet(p).count()) === 0 && (await box(p, 0).locator('[data-slin]').getAttribute('inputmode')) === 'numeric');
  await p.keyboard.press('Control+A'); await p.keyboard.type('7');
  t('no computador digitar no campo funciona normalmente', (await box(p, 0).locator('[data-slin]').inputValue()) === '7');
  await c.close();
  ({ c, p } = await mk({ touch: false, ls: { ng_teclado: 'on' } }));
  await box(p, 0).locator('[data-slin]').click(); await p.waitForTimeout(300);
  t('com ng_teclado=on o teclado aparece até no computador; digitar com o teclado físico também atualiza a folha', (await sheet(p).count()) === 1 && await (async () => { await p.keyboard.press('Control+A'); await p.keyboard.type('48'); await p.waitForTimeout(100); return (await p.locator('.ngkb-val').innerText()).trim().endsWith('48'); })());
  await c.close();

  // ---------- D) desligado nas configurações ----------
  ({ c, p } = await mk({ ls: { ng_teclado: 'off' } }));
  await box(p, 0).locator('[data-slin]').tap(); await p.waitForTimeout(300);
  t('com o interruptor desligado o aparelho de toque usa o teclado do sistema', (await sheet(p).count()) === 0 && (await box(p, 0).locator('[data-slin]').getAttribute('inputmode')) === 'numeric');
  await p.evaluate(() => document.getElementById('tab-config') && document.getElementById('tab-config').click()); await p.waitForTimeout(500);
  const sw = await p.evaluate(() => { const s = document.getElementById('cfg-teclado'); return s ? { checked: s.checked, role: s.getAttribute('role'), lab: s.closest('label').textContent.trim().slice(0, 40) } : null; });
  t('Configurações > Personalização tem o interruptor "Teclado numérico do app" (desligado aqui)', sw && sw.checked === false && sw.role === 'switch' && /Teclado numérico/.test(sw.lab), JSON.stringify(sw));
  await p.evaluate(() => document.getElementById('cfg-teclado').click()); await p.waitForTimeout(150);
  t('ligar o interruptor apaga a preferência "off"', await p.evaluate(() => localStorage.getItem('ng_teclado') === null));
  await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(500); await require('./telas-dados-seed.js').abreSanfona(p);
  await box(p, 0).locator('[data-slin]').tap(); await p.waitForTimeout(300);
  t('e o teclado do app volta a abrir', (await sheet(p).count()) === 1);
  await c.close();

  // ---------- E) fonte a 130 % e celular deitado ----------
  ({ c, p } = await mk({ w: 360, h: 740 }));
  await p.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:20.8px}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; });
  await box(p, 0).locator('[data-slkg]').tap(); await p.waitForTimeout(600);
  const f = await p.evaluate(() => { const s = document.querySelector('.ngkb').getBoundingClientRect(), i = document.querySelector('[data-slkg]').getBoundingClientRect(); return { h: Math.round(s.height), vh: innerHeight, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, fim: Math.round(i.bottom), topo: Math.round(s.top), cortes: [...document.querySelectorAll('.ngkb .ngkb-k')].filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
  t('fonte a 130% (360 × 740): folha ≤ 60% da altura, sem rolagem lateral, sem texto cortado, campo visível', f.h <= f.vh * 0.6 && f.over <= 0 && f.cortes === 0 && f.fim <= f.topo + 1, JSON.stringify(f));
  await c.close();
  ({ c, p } = await mk({ w: 740, h: 360 }));
  await box(p, 0).locator('[data-slin]').tap().catch(() => { }); await p.waitForTimeout(500);
  const ls = await p.evaluate(() => { const e = document.querySelector('.ngkb:not([hidden])'); if (!e) return null; const s = e.getBoundingClientRect(); return { h: Math.round(s.height), vh: innerHeight, menor: Math.min(...[...e.querySelectorAll('.ngkb-k')].filter(x => x.getClientRects().length).map(x => Math.round(x.getBoundingClientRect().height))) }; });
  t('celular deitado (740 × 360): a folha cabe (≤ 85% da altura) e as teclas seguem ≥ 44 px', ls && ls.h <= ls.vh * 0.85 && ls.menor >= 44, JSON.stringify(ls));
  await c.close();

  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
