// Tutorial (tour guiado logo após o cadastro): balões sobre cada função, Pular, Voltar, Rever em Config, salvo na conta.
// Uso: SP=... node tutorial.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const HOJE = '2026-11-11';
const ex = n => [{ nome: 'Ex ' + n + ' 1', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Ex ' + n + ' 2', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }];
const R = (nome, ativo = true) => ({ nome, ativo, exercicios: ativo ? ex(nome) : [] });
const ROT = { seg: R('A'), ter: R('B'), qua: R('C'), qui: R('D'), sex: R('E'), sab: R('F'), dom: R('G') };
const PERFIL = { nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', pesoMetaKg: 80, criadoEm: '2026-10-01' };
(async () => {
  const b = await chromium.launch();
  const mk = async ({ settings, w = 390, h = 844 }) => {
    const c = await b.newContext({ viewport: { width: w, height: h } });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForFunction(() => window.claude && window.claude.use, null, { timeout: 20000 }); await p.waitForTimeout(300);
    await p.evaluate(async ([rotina, perfil, settings, hoje]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set(perfil);
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
      await db.doc('medicoes/' + hoje).set({ data: hoje, pesoKg: 82.4, cinturaCm: 90, quadrilCm: 100 });
      if (settings) await db.doc('config/settings').set(settings);
    }, [ROT, PERFIL, settings, HOJE]);
    // a 1ª visita (sem dados) já pode ter marcado o "Como você está hoje?" como visto no dia: limpa para o cenário começar do zero
    await p.evaluate(() => { try { localStorage.removeItem('ng_recup_pulo'); } catch (e) { } });
    await p.reload(); await carrega(p);
    return { c, p };
  };
  const tour = p => p.evaluate(() => !!document.getElementById('tour-root'));
  // Esperas por condição (não por tempo): o teste não depende da velocidade da máquina.
  const ate = async (f, ms = 15000) => { const t0 = Date.now(); for (;;) { try { const v = await f(); if (v) return v; } catch (e) { } if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 100)); } };
  const carrega = p => p.waitForFunction(() => { const s = window.__ngTest && window.__ngTest.state(); return !!(s && s.rotina && s.rotina.seg && s.rotina.seg.nome === 'A' && document.getElementById('tab-config')); }, null, { timeout: 20000 });
  const sumiu = p => ate(async () => !(await tour(p)));
  // O balão só vale depois de assentar: título novo e posições iguais por 8 quadros seguidos.
  const assenta = async (p, tituloAntes) => {
    await p.evaluate(() => { window.__assenta = null; });
    await p.waitForFunction(ant => { const t = document.getElementById('tour-t'); return !!t && (ant === null || t.textContent !== ant); }, tituloAntes === undefined ? null : tituloAntes, { timeout: 15000 });
    await p.waitForFunction(() => {
      const pop = document.querySelector('.tour-pop'), spot = document.querySelector('.tour-spot'); if (!pop) return false;
      const r = e => { const b = e.getBoundingClientRect(); return [b.top, b.bottom, b.left, b.right].map(x => Math.round(x * 10)).join(','); };
      const k = r(pop) + '|' + (spot && !spot.hidden ? r(spot) : '-') + '|' + document.getElementById('tour-t').textContent;
      const w = window.__assenta || (window.__assenta = { k: '', n: 0 });
      if (w.k === k) w.n++; else { w.k = k; w.n = 0; }
      return w.n >= 8;
    }, null, { polling: 'raf', timeout: 15000 });
  };
  const titulo = p => p.evaluate(() => (document.getElementById('tour-t') || {}).textContent || '');
  const vai = async (p, sel) => { const ant = await titulo(p); await p.click(sel); await assenta(p, ant); };
  const geo = p => p.evaluate(() => {
    const pop = document.querySelector('.tour-pop'), spot = document.querySelector('.tour-spot');
    const r = pop.getBoundingClientRect(), s = spot.hidden ? null : spot.getBoundingClientRect();
    return { t: document.getElementById('tour-t').textContent, pop: { top: r.top, bottom: r.bottom, left: r.left, right: r.right }, spot: s && { top: s.top, bottom: s.bottom, left: s.left, right: s.right }, vw: document.documentElement.clientWidth, vh: innerHeight };
  });
  const settings = p => p.evaluate(async () => { const db = await window.claude.use('db'); const s = await db.doc('config/settings').get(); return s.exists ? s.data() : null; });

  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const { c, p } = await mk({ settings: { tutorial: { visto: false } }, w, h });
    await p.waitForSelector('#tour-root', { timeout: 15000 }).catch(() => { });
    t(`[${w}] tutorial pendente: o tour abre ao entrar`, await tour(p));
    t(`[${w}] app fica bloqueado durante o tour`, await p.evaluate(() => document.querySelector('.app').inert === true));
    t(`[${w}] o "Como você está hoje?" espera o tour`, (await p.locator('.modal').count()) === 0);
    if (axeSrc && w === 390) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => (await axe.run(document.getElementById('tour-root'), { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map(x => x.id + ':' + x.nodes.length));
      t('[390] axe sem violações no balão', v.length === 0, v.join(','));
    }
    const n = await p.evaluate(() => document.getElementById('tour-cont').textContent.match(/de (\d+)/)[1] * 1);
    const centro = [], fora = [], sobre = [];
    await assenta(p);
    for (let k = 0; k < n; k++) {
      const g = await geo(p);
      if (g.pop.top < 0 || g.pop.bottom > g.vh + 1 || g.pop.left < 0 || g.pop.right > g.vw + 1) fora.push(g.t);
      if (!g.spot) centro.push(g.t);
      else if (!(g.pop.bottom <= g.spot.top + 1 || g.pop.top >= g.spot.bottom - 1 || g.pop.right <= g.spot.left + 1 || g.pop.left >= g.spot.right - 1) && g.spot.bottom - g.spot.top < g.vh * 0.6) sobre.push(g.t);
      if (k === 2) { await vai(p, '[data-tour="voltar"]'); const g2 = await geo(p); t(`[${w}] Voltar volta um passo`, g2.t !== g.t); await vai(p, '[data-tour="prox"]'); }
      if (k < n - 1) await vai(p, '[data-tour="prox"]');
    }
    t(`[${w}] todos os balões dentro da tela`, fora.length === 0, fora.join(' | '));
    t(`[${w}] balão não cobre a função destacada`, sobre.length === 0, sobre.join(' | '));
    t(`[${w}] só boas-vindas, encerramento e "Seus dados" (sem nuvem no teste) ficam no centro`, centro.every(x => /Bem-vindo|Antes de começar|Seus dados/.test(x)), centro.join(' | '));
    t(`[${w}] último botão diz Concluir`, (await p.locator('[data-tour="prox"]').innerText()) === 'Concluir');
    await p.click('[data-tour="prox"]'); await sumiu(p);
    await p.waitForSelector('.modal', { timeout: 15000 }).catch(() => { });
    t(`[${w}] concluir fecha o tour e libera o app`, !(await tour(p)) && await p.evaluate(() => !document.querySelector('.app').inert || !!document.querySelector('.modal')));
    t(`[${w}] fica salvo na conta (config/settings)`, !!(await ate(() => settings(p).then(s => s && s.tutorial && s.tutorial.visto === true))), JSON.stringify(await settings(p)));
    const txtModal = () => p.evaluate(() => (document.querySelector('.modal') || {}).innerText || '');
    await ate(async () => /Como você está hoje\?/.test(await txtModal()));
    t(`[${w}] depois do tour abre o "Como você está hoje?"`, /Como você está hoje\?/.test(await txtModal()), (await txtModal()).slice(0, 60));
    t(`[${w}] sem erros de JS`, p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  { const { c, p } = await mk({ settings: { tutorial: { visto: true, em: HOJE, v: 1 } } });
    await p.evaluate(() => { localStorage.setItem('ng_recup_pulo', '9999-12-31'); }); await p.reload(); await carrega(p); await p.waitForTimeout(1000);
    t('tutorial já visto: não abre de novo', !(await tour(p)));
    await p.evaluate(() => document.getElementById('tab-config').click()); await p.waitForSelector('#cfg-tour-btn', { state: 'visible', timeout: 15000 });
    await p.click('#cfg-tour-btn'); await p.waitForSelector('#tour-root', { timeout: 15000 }).catch(() => { });
    t('"Rever o tutorial" em Config abre o tour', await tour(p));
    await assenta(p); await vai(p, '[data-tour="prox"]'); await p.click('[data-tour="pular"]'); await sumiu(p);
    t('"Pular tutorial" fecha na hora e libera o app', !(await tour(p)) && await p.evaluate(() => !document.querySelector('.app').inert));
    await p.evaluate(() => document.getElementById('tab-config').click()); await p.waitForSelector('#cfg-tour-btn', { state: 'visible', timeout: 15000 }); await p.click('#cfg-tour-btn'); await p.waitForSelector('#tour-root', { timeout: 15000 }); await assenta(p);
    await p.keyboard.press('Escape'); await sumiu(p);
    t('Esc também fecha', !(await tour(p))); await c.close(); }
  { const { c, p } = await mk({ settings: null }); await p.waitForTimeout(1000);
    t('conta antiga (sem marcação de tutorial): não abre sozinho', !(await tour(p))); await c.close(); }
  { // cadastro completo de conta nova → tutorial → "Como você está hoje?"
    const c = await b.newContext({ viewport: { width: 390, height: 844 } });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForSelector('#ob-start, #ob-idade', { timeout: 20000 });
    if (await p.locator('#ob-start').count()) { await p.click('#ob-start'); }
    await p.waitForSelector('#ob-idade', { state: 'visible', timeout: 15000 }); await p.fill('#ob-idade', '30');
    await p.evaluate(() => ['objetivo', 'experiencia', 'dias', 'local'].forEach(n => { const i = document.querySelector('input[name="ob-' + n + '"]'); if (i) i.closest('label').click(); }));
    await p.evaluate(() => document.querySelector('#ob-foco .foco-todo').click());   // foco corporal é obrigatório no cadastro
    await p.click('#ob-next1'); await p.waitForSelector('#ob-nome', { state: 'visible', timeout: 15000 });
    await p.fill('#ob-nome', 'Teste'); await p.fill('#ob-altura', '178'); await p.fill('#ob-peso', '82');
    await p.evaluate(() => { const s = document.getElementById('ob-sexo'); if (!s) return; if (s.tagName === 'SELECT') { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); } else { const r = s.querySelector('input'); if (r) r.closest('label').click(); } });
    await p.click('#ob-next2'); await p.waitForSelector('#ob-finish', { timeout: 8000 }).catch(() => { });
    const erroCad = await p.evaluate(() => (document.getElementById('ob-erro') || {}).textContent || '');
    t('cadastro chega ao passo final', await p.locator('#ob-finish').count() === 1, erroCad);
    await p.click('#ob-finish'); await p.waitForSelector('#tour-root', { timeout: 20000 }).catch(() => { });
    t('logo após o cadastro, o tutorial abre', await tour(p));
    await assenta(p); await p.click('[data-tour="pular"]'); await sumiu(p);
    const dia = await p.evaluate(() => { const s = window.__ngTest && window.__ngTest.state(); const k = ['dom','seg','ter','qua','qui','sex','sab'][new Date().getDay()]; return !!(s && s.rotina[k] && s.rotina[k].ativo); });
    if (dia) await p.waitForSelector('.modal', { timeout: 15000 }).catch(() => { }); else await p.waitForTimeout(800);
    const m = await p.evaluate(() => (document.querySelector('.modal') || {}).innerText || '');
    t('depois do tutorial: "Como você está hoje?" se hoje for dia de treino', dia ? /Como você está hoje\?/.test(m) : !m, 'treino hoje=' + dia + ' modal=' + m.slice(0, 40));
    t('cadastro + tutorial sem erros de JS', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  console.log(`\n${ok} ok / ${bad} falhas`); await b.close(); process.exit(bad ? 1 : 0);
})();
