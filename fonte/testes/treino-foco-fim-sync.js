// ng-103 (PR-4b, Treino): posição e carga com − / + no Foco, "Somando as séries…" ao fechar o treino, formato 3×4 e aviso de série não salva.
// Uso: node treino-foco-fim-sync.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const HOJE = '2026-11-11', ANTES = '2026-11-04';   // quarta; quarta anterior (base da comparação)
const exs = [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] },
             { nome: 'Remada curvada', series: 2, reps: '8-12', metaReps: 20, musculos: ['costas'] }];
(async () => {
  const b = await chromium.launch();
  const mk = async ({ w = 360, vista, reduz = false } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: reduz ? 'reduce' : 'no-preference' });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript((vista) => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); if (vista) localStorage.setItem('ng_treino_vista', vista); } catch (e) { } }, vista || null);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([exs, antes]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
      await db.doc('checkins/' + antes).set({ data: antes, dia: 'qua', concluido: true, sets: { 0: [{ r: 8, kg: 40 }, { r: 8, kg: 40 }], 1: [{ r: 8, kg: 30 }, { r: 8, kg: 30 }] }, cargas: { 'Supino reto': 40, 'Remada curvada': 30 } });
    }, [exs, ANTES]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-treino').click(); });
    await p.waitForTimeout(800);
    return { c, p };
  };
  const box = (p, i) => p.locator('#week-trail-detail .sl[data-sl="' + i + '"]');
  const serie = async (p, i, reps, kg) => { const bx = box(p, i); await bx.locator('[data-slin]').fill(String(reps)); await bx.locator('[data-slkg]').fill(kg == null ? '' : String(kg)); await bx.locator('[data-slok]').click(); await p.waitForTimeout(350); };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const dump = p => p.evaluate(async (h) => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + h).get(); return d && (typeof d.data === 'function' ? d.data() : d); }, HOJE);

  // ---------- A) Foco ----------
  let { c, p } = await mk({ vista: 'foco' });
  const pos0 = await p.locator('#fc-pos').innerText();
  t('Foco mostra "Exercício 1 de 2 · série 1 de 2"', pos0 === 'Exercício 1 de 2 · série 1 de 2', pos0);
  const kg = box(p, 0).locator('[data-slkg]');
  const v = async () => await kg.inputValue();
  await kg.fill('');
  await box(p, 0).locator('[data-slkgstep="2.5"]').click();
  t('+ da carga soma 2,5 kg (vazio → 2,5)', await v() === '2,5', await v());
  await box(p, 0).locator('[data-slkgstep="2.5"]').click(); await box(p, 0).locator('[data-slkgstep="2.5"]').click();
  t('três toques no + → 7,5', await v() === '7,5', await v());
  await box(p, 0).locator('[data-slkgstep="-2.5"]').click();
  t('− tira 2,5 kg (→ 5)', await v() === '5', await v());
  await box(p, 0).locator('[data-slkgstep="-2.5"]').click(); await box(p, 0).locator('[data-slkgstep="-2.5"]').click(); await box(p, 0).locator('[data-slkgstep="-2.5"]').click();
  t('a carga não fica negativa (volta a vazio)', await v() === '', await v());
  await kg.fill('42,5');
  await box(p, 0).locator('[data-slkgstep="2.5"]').click();
  t('42,5 + 2,5 = 45 (vírgula decimal aceita)', await v() === '45', await v());
  const alt = await p.evaluate(() => [...document.querySelectorAll('#week-trail-detail [data-slkgstep], #week-trail-detail [data-slstep]')].map(e => Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
  t('− / + de carga e de repetições têm 56 px (alvo grande)', alt.length === 4 && alt.every(s => { const [w, h] = s.split('x').map(Number); return w >= 52 && h >= 52; }), JSON.stringify(alt));
  await box(p, 0).locator('[data-slin]').fill('10'); await box(p, 0).locator('[data-slok]').click(); await p.waitForTimeout(350);
  let ck = await dump(p);
  t('registrar grava a carga ajustada pelo botão', ck && ck.sets && ck.sets[0] && ck.sets[0][0].kg === 45 && ck.sets[0][0].r === 10, JSON.stringify(ck && ck.sets));
  t('a posição passa para "série 2 de 2"', (await p.locator('#fc-pos').innerText()) === 'Exercício 1 de 2 · série 2 de 2', await p.locator('#fc-pos').innerText());
  await serie(p, 0, 9, 45);
  t('exercício fechado: "Exercício 1 de 2 · completo"', (await p.locator('#fc-pos').innerText()) === 'Exercício 1 de 2 · completo', await p.locator('#fc-pos').innerText());
  t('sem rolagem lateral no Foco (360 px)', !(await sobrou(p)));
  await c.close();

  // ---------- B) Lista não ganha o stepper de carga ----------
  ({ c, p } = await mk());
  t('na Lista a carga continua só um campo (sem − / +)', (await p.locator('[data-slkgstep]').count()) === 0 && (await p.locator('#fc-pos').count()) === 0);

  // ---------- C) fim do treino ----------
  await serie(p, 0, 10, 42); await serie(p, 0, 10, 42); await serie(p, 1, 10, 32);
  await box(p, 1).locator('[data-slin]').fill('10'); await box(p, 1).locator('[data-slkg]').fill('32');
  await box(p, 1).locator('[data-slok]').click(); await p.waitForTimeout(200);
  const soma = await p.evaluate(() => { const e = document.querySelector('#week-trail-detail .fim-soma'); return e && e.innerText.trim(); });
  t('ao fechar o treino aparece "Somando as séries…" (role=status)', soma === 'Somando as séries…', soma);
  await p.waitForTimeout(1500);
  const fim = await p.evaluate(() => ({ soma: !!document.querySelector('#week-trail-detail .fim-soma'), mudou: (document.querySelector('#week-trail-detail .lw-mudou-tot') || {}).innerText || '', lista: document.querySelectorAll('#week-trail-detail .lw-mudou-lista li').length }));
  t('depois de ~1 s sai a linha e entra "O que mudou desde a última vez" (volume e %)', !fim.soma && /kg de volume/.test(fim.mudou) && /%/.test(fim.mudou) && fim.lista === 2, JSON.stringify(fim));
  t('o resumo mostra o volume certo (10×42 + 10×42 + 10×32 + 10×32 = 1.480 kg)', /1\.480 kg/.test(fim.mudou), fim.mudou);
  await c.close();
  ({ c, p } = await mk({ reduz: true }));
  await serie(p, 0, 10, 42); await serie(p, 0, 10, 42); await serie(p, 1, 10, 32); await serie(p, 1, 10, 32);
  const rm = await p.evaluate(() => ({ soma: !!document.querySelector('#week-trail-detail .fim-soma'), mudou: !!document.querySelector('#week-trail-detail .lw-mudou') }));
  t('com movimento reduzido: sem "Somando…", o resumo aparece direto', !rm.soma && rm.mudou, JSON.stringify(rm));
  await c.close();

  // ---------- D) série não salva (estado da sincronização com a conta: o mesmo da pílula "Salvo") ----------
  ({ c, p } = await mk());
  const sinc = (k) => p.evaluate((k) => { window.ngNuvem = { _k: k, calls: 0, estado() { return { k: this._k, n: this._k === 'saved' ? 0 : 1 }; }, sincronizar() { this.calls++; this._k = 'saved'; return Promise.resolve(); } }; window.dispatchEvent(new Event('online')); }, k);
  await serie(p, 0, 10, 40);
  t('com tudo salvo, nenhuma série mostra o aviso', (await p.locator('#week-trail-detail .sl-sync').count()) === 0);
  await sinc('pending'); await p.waitForTimeout(300);
  const sy = await p.evaluate(() => { const e = document.querySelector('#week-trail-detail .sl[data-sl="0"] .sl-sync'); return e && { estado: e.dataset.estado, tx: e.innerText.replace(/\s+/g, ' '), btn: !!e.querySelector('[data-slsync-retry]'), h: Math.round((e.querySelector('button') || e).getBoundingClientRect().height), role: e.getAttribute('role') }; });
  t('registros pendentes mostram o aviso na série, com "Tentar de novo" (≥ 44 px) e role=status', sy && sy.estado === 'pending' && /ainda não foram salvos/.test(sy.tx) && sy.btn && sy.h >= 44 && sy.role === 'status', JSON.stringify(sy));
  for (let k = 0; k < 6; k++) { const ab = p.locator('#week-trail-detail [data-qacc][aria-expanded="false"]'); if (!(await ab.count())) break; await ab.first().click(); await p.waitForTimeout(150); }   // PR-20: a sanfona só mostra as séries dos exercícios abertos
  t('o aviso aparece em todos os exercícios abertos da tela (o registro do dia é um só)', (await p.locator('#week-trail-detail .sl-sync').count()) === 2);
  t('sem rolagem lateral com o aviso (360 px)', !(await sobrou(p)));
  await sinc('erro'); await p.waitForTimeout(300);
  t('erro de gravação troca o texto ("Não consegui salvar…") e mantém o botão', await p.evaluate(() => { const e = document.querySelector('#week-trail-detail .sl-sync'); return e && e.dataset.estado === 'erro' && /Não consegui salvar/.test(e.innerText) && !!e.querySelector('[data-slsync-retry]'); }));
  await sinc('offline'); await p.waitForTimeout(300);
  t('sem conexão: texto próprio e sem botão (não há o que tentar agora)', await p.evaluate(() => { const e = document.querySelector('#week-trail-detail .sl-sync'); return e && e.dataset.estado === 'offline' && /Sem conexão/.test(e.innerText) && !e.querySelector('[data-slsync-retry]'); }));
  await sinc('pending'); await p.waitForTimeout(200);
  await p.locator('#week-trail-detail .sl[data-sl="0"] [data-slsync-retry]').click(); await p.waitForTimeout(300);
  t('Tentar de novo aciona a sincronização (a mesma da pílula)', await p.evaluate(() => window.ngNuvem.calls === 1));
  await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(300);
  t('depois de sincronizar o aviso some', (await p.locator('#week-trail-detail .sl-sync').count()) === 0);
  t('digitar num campo não perde o foco quando o aviso aparece', await (async () => { await box(p, 1).locator('[data-slin]').focus(); await sinc('pending'); await p.waitForTimeout(300); return p.evaluate(() => document.activeElement && document.activeElement.matches('[data-slin]') && document.activeElement.closest('.sl').dataset.sl === '1'); })());
  t('sem erros de página', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- E) formato 3×4 ----------
  ({ c, p } = await mk({ w: 360 }));
  await p.evaluate(() => { const d = document.getElementById('formato-details'); if (d) d.open = true; });
  const fo = await p.evaluate(() => [...document.querySelectorAll('#formato-opts .formato-opt')].map(e => e.querySelector('.fx').innerText.replace(/\s+/g, ' ').trim().slice(0, 4)));
  t('Formato da semana tem 4 opções: 3×4, 4×3, 5×2 e 6×1', fo.length === 4 && /3×4/.test(fo[0]) && /4×3/.test(fo[1]) && /6×1/.test(fo[3]), JSON.stringify(fo));
  await p.evaluate(() => document.querySelector('[data-formato="3"]').click()); await p.waitForTimeout(300);
  const dias = await p.evaluate(() => [...document.querySelectorAll('#formato-panel .fp-day[aria-pressed="true"]')].map(e => e.dataset.dia));
  t('3×4 sugere Seg, Qua e Sex', JSON.stringify(dias) === JSON.stringify(['seg', 'qua', 'sex']), JSON.stringify(dias));
  await p.evaluate(() => document.getElementById('fp-apply').click()); await p.waitForTimeout(900);
  t('aplicar 3×4 deixa 3 dias de treino', await p.evaluate(() => __ngTest.diasAtivos().length === 3 && JSON.stringify(__ngTest.diasAtivos()) === JSON.stringify(['seg', 'qua', 'sex'])));
  t('sem rolagem lateral com as 4 opções (360 px)', !(await sobrou(p)));
  await c.close();

  console.log('\n' + ok + ' ok / ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
