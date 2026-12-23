// P3-F (ng-modular-160): arrastar para fechar com a velocidade do dedo — seletores (folha de baixo) e pop-ups no celular.
// Uso: node folha-arrasta.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const espia = () => { window.__an = []; const o = Element.prototype.animate; Element.prototype.animate = function (k, op) { window.__an.push({ cls: String(this.className), dur: op && op.duration }); return o.call(this, k, op); }; };
// arrasta com o mouse (pointer events): dy px em ms milissegundos, em passos
const arrasta = async (p, x, y0, dy, ms, solta = true, n = 8) => {
  await p.mouse.move(x, y0); await p.mouse.down(); for (let i = 1; i <= n; i++) { await p.mouse.move(x, y0 + dy * i / n); await p.waitForTimeout(Math.max(1, Math.round(ms / n))); }
  if (solta) await p.mouse.up();
};
const abreSeletor = async (p) => { await p.evaluate(() => { window.__an = []; }); await p.click('.ngs-btn'); await p.waitForTimeout(500); return p.evaluate(() => { const r = document.querySelector('.ngs-panel').getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top, h: r.height, sheet: !!document.querySelector('.ngs-layer.is-sheet') }; }); };
const aberto = (p) => p.evaluate(() => !!document.querySelector('.ngs-layer'));
const irProgresso = async (p) => { await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(500); await p.evaluate(() => { document.getElementById('subtab-treino-progresso').click(); document.querySelector('[data-prog-b="cargas"]').click(); }); await p.waitForTimeout(700); };
const hooks = async (p) => { await p.evaluate(() => { localStorage.ng_test_hooks = '1'; }); await p.reload(); await p.waitForTimeout(900); };
const abreModal = async (p, opc) => { await p.evaluate((opc) => { const d = document.createElement('div'); d.innerHTML = '<h2>Teste</h2><p class="sub">Corpo do pop-up</p><button class="btn" id="mb-x">Ok</button>'; window.__ngTest.openModal(d, opc); }, opc || null); await p.waitForTimeout(500); return p.evaluate(() => { const r = document.querySelector('#modal-root .modal').getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top, h: r.height }; }); };
const modalAberto = (p) => p.evaluate(() => !!document.querySelector('#modal-root .modal'));
(async () => {
  const b = await chromium.launch();
  // ================= seletor (folha de baixo) =================
  {
    const L = '[390 seletor] ';
    let { c, p } = await abre(b, 390, 'dark', true); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await irProgresso(p); await p.evaluate(espia);
    let g = await abreSeletor(p);
    t(L + 'abre como folha de baixo', g.sheet && await aberto(p));
    await arrasta(p, g.x, g.top + 14, 250, 3, true, 3); await p.waitForTimeout(120);
    const rapido = await p.evaluate(() => window.__an.filter(a => /ngs-panel/.test(a.cls)).map(a => a.dur));
    t(L + 'arrasto rápido: fecha animando, duração entre 110 e 280 ms', rapido.length === 1 && rapido[0] >= 110 && rapido[0] <= 280, JSON.stringify(rapido));
    await p.waitForTimeout(600);
    t(L + 'depois de fechar a camada some e o botão volta a "fechado"', !(await aberto(p)) && await p.evaluate(() => document.querySelector('.ngs-btn').getAttribute('aria-expanded') === 'false'));
    // lento e longo: fecha, mas mais devagar que o rápido
    await p.evaluate(() => { window.__an = []; });
    g = await abreSeletor(p);
    await arrasta(p, g.x, g.top + 14, Math.round(g.h * 0.6), 1100); await p.waitForTimeout(100);
    const lento = await p.evaluate(() => window.__an.filter(a => /ngs-panel/.test(a.cls)).map(a => a.dur));
    t(L + 'arrasto lento e longo: fecha, e mais devagar que o rápido (a duração acompanha o dedo)', lento.length === 1 && lento[0] > rapido[0] && lento[0] <= 280, JSON.stringify({ rapido, lento }));
    await p.waitForTimeout(600);
    t(L + 'fechou de fato', !(await aberto(p)));
    // curto e lento: volta ao lugar
    await p.evaluate(() => { window.__an = []; });
    g = await abreSeletor(p);
    await arrasta(p, g.x, g.top + 14, 40, 500); await p.waitForTimeout(100);
    const volta = await p.evaluate(() => window.__an.filter(a => /ngs-panel/.test(a.cls)).map(a => a.dur));
    await p.waitForTimeout(450);
    const st = await p.evaluate(() => ({ camada: !!document.querySelector('.ngs-layer.in'), tf: document.querySelector('.ngs-panel').style.transform, tr: document.querySelector('.ngs-panel').style.transition }));
    t(L + 'arrasto curto e lento: volta ao lugar (220 ms) e o seletor continua aberto', volta[0] === 220 && st.camada && st.tf === '' && st.tr === '', JSON.stringify({ volta, st }));
    // começar numa opção da lista não arrasta a folha
    const op = await p.evaluate(() => { const r = document.querySelector('.ngs-op').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await arrasta(p, op.x, op.y, 150, 200, false); const tf = await p.evaluate(() => document.querySelector('.ngs-panel').style.transform); await p.mouse.up();
    t(L + 'começar a arrastar numa opção da lista não mexe na folha', tf === '', tf);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    t(L + 'sem erro de página', erros.length === 0, erros.join('|'));
    await c.close();
    // reduzir movimento: fecha na hora, sem animar
    ({ c, p } = await abre(b, 390, 'dark', true)); await p.emulateMedia({ reducedMotion: 'reduce' });
    await irProgresso(p); await p.evaluate(espia);
    g = await abreSeletor(p); await arrasta(p, g.x, g.top + 14, 200, 60); await p.waitForTimeout(500);
    const an = await p.evaluate(() => window.__an.filter(a => /ngs-panel/.test(a.cls)).length);
    t(L + 'reduzir movimento: fecha sem animação', an === 0 && !(await aberto(p)), String(an));
    await c.close();
  }
  // ================= seletor no computador: sem arrastar =================
  {
    const L = '[1280 seletor] ';
    const { c, p } = await abre(b, 1280, 'dark', false);
    await irProgresso(p); await p.click('.ngs-btn'); await p.waitForTimeout(450);
    const r = await p.evaluate(() => { const e = document.querySelector('.ngs-panel').getBoundingClientRect(); return { pop: !!document.querySelector('.ngs-layer.is-pop'), x: e.left + 40, y: e.top + 14 }; });
    await arrasta(p, r.x, r.y, 200, 60, false);
    const tf = await p.evaluate(() => document.querySelector('.ngs-panel').style.transform); await p.mouse.up();
    t(L + 'painel ao lado do botão não arrasta', r.pop && tf === '', tf);
    await c.close();
  }
  // ================= pop-up (modal) no celular =================
  {
    const L = '[390 modal] ';
    let { c, p } = await abre(b, 390, 'dark', true); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await hooks(p); await p.evaluate(espia);
    let g = await abreModal(p);
    t(L + 'o pop-up tem a alça no topo', await p.evaluate(() => getComputedStyle(document.querySelector('#modal-root .modal'), '::before').content !== 'none'));
    await arrasta(p, g.x, g.top + 20, 250, 3, true, 3); await p.waitForTimeout(150);
    const dur = await p.evaluate(() => window.__an.filter(a => /modal/.test(a.cls) && !/backdrop/.test(a.cls)).map(a => a.dur));
    t(L + 'arrasto rápido pelo topo: fecha animando (110 a 280 ms)', dur.length === 1 && dur[0] >= 110 && dur[0] <= 280, JSON.stringify(dur));
    await p.waitForTimeout(500);
    t(L + 'o pop-up some e a página volta a ser ativa', !(await modalAberto(p)) && await p.evaluate(() => !document.querySelector('.app').inert));
    // começar no meio do pop-up não arrasta
    g = await abreModal(p); await arrasta(p, g.x, g.top + 140, 200, 80, false);
    let tf = await p.evaluate(() => document.querySelector('#modal-root .modal').style.transform); await p.mouse.up();
    t(L + 'começar no meio do pop-up não arrasta', tf === '' && await modalAberto(p), tf);
    await p.evaluate(() => window.__ngTest.closeModal());
    // curto e lento: volta
    await p.evaluate(() => { window.__an = []; });
    g = await abreModal(p); await arrasta(p, g.x, g.top + 20, 40, 500); await p.waitForTimeout(450);
    const v2 = await p.evaluate(() => ({ abre: !!document.querySelector('#modal-root .modal'), tf: document.querySelector('#modal-root .modal').style.transform, bg: document.querySelector('#modal-root .modal-backdrop').style.backgroundColor }));
    t(L + 'arrasto curto e lento: volta ao lugar e o fundo escuro volta ao normal', v2.abre && v2.tf === '' && v2.bg === '', JSON.stringify(v2));
    await p.evaluate(() => window.__ngTest.closeModal());
    // não dispensável: não arrasta
    g = await abreModal(p, { dismissible: false }); await arrasta(p, g.x, g.top + 20, 220, 60, false);
    tf = await p.evaluate(() => document.querySelector('#modal-root .modal').style.transform); await p.mouse.up();
    t(L + 'pop-up que não pode ser dispensado não arrasta', tf === '' && await modalAberto(p), tf);
    await p.evaluate(() => window.__ngTest.closeModal());
    t(L + 'sem erro de página', erros.length === 0, erros.join('|'));
    await c.close();
    // reduzir movimento
    ({ c, p } = await abre(b, 390, 'dark', true)); await p.emulateMedia({ reducedMotion: 'reduce' }); await hooks(p); await p.evaluate(espia);
    g = await abreModal(p); await arrasta(p, g.x, g.top + 20, 220, 60); await p.waitForTimeout(300);
    t(L + 'reduzir movimento: fecha sem animação', !(await modalAberto(p)) && (await p.evaluate(() => window.__an.filter(a => /modal/.test(a.cls)).length)) === 0);
    await c.close();
  }
  {
    const L = '[1280 modal] ';
    const { c, p } = await abre(b, 1280, 'dark', false); await hooks(p);
    const g = await abreModal(p);
    t(L + 'sem alça no computador', await p.evaluate(() => getComputedStyle(document.querySelector('#modal-root .modal'), '::before').content === 'none'));
    await arrasta(p, g.x, g.top + 20, 40, 60, false);   // fica dentro do pop-up (soltar no fundo já fechava antes, por clique)
    const tf = await p.evaluate(() => document.querySelector('#modal-root .modal').style.transform); await p.mouse.up();
    t(L + 'pop-up centralizado não arrasta', tf === '' && await modalAberto(p), tf);
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
