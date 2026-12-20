// ng-modular-185: o mês tem UM cálculo só (statsMes): o anel duplo da Hoje (semana por fora, mês por dentro) e o marcador de ritmo;
// o anel antigo da "Sua semana" saiu (repetia semana e mês com outro denominador). Uso: node mes-um-calculo.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 360) : '')); };
const seed = async (p, criado, dias) => p.evaluate(async ([criado, dias]) => {
  const db = await window.claude.use('db');
  await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: criado });
  for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] }] });
  await db.doc('rotina/dom').set({ nome: 'Descanso', ativo: false, exercicios: [] });
  for (const d of dias) await db.doc('checkins/' + d).set({ data: d, dia: 'seg', concluido: true, sets: {} });
}, [criado, dias]);
(async () => {
  const b = await chromium.launch();
  // "hoje" = quarta 2026-12-09 (relógio fixo da bateria): dia 9 de 31
  for (const w of [360, 390]) {
    const L = '[' + w + '] ';
    const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) {} });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await seed(p, '2026-10-01', ['2026-12-01', '2026-12-02', '2026-12-04', '2026-11-30']);
    await p.reload(); await p.waitForTimeout(1800);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const r = await p.evaluate(() => {
      const g = id => document.getElementById(id), off = (id) => 1 - Number(g(id).getAttribute('stroke-dashoffset')) / Number(g(id).getAttribute('stroke-dasharray'));
      const meta = Number(g('wg-val').textContent), tk = g('ha-ritmo');
      const ang = Math.atan2(Number(tk.getAttribute('cy')) - 48, Number(tk.getAttribute('cx')) - 48) + Math.PI / 2;
      return { velho: !!document.querySelector('.rings-row, #ring-week, #ring-month, #week-pct, #month-label'), meta, mes: g('ha-t-mes').textContent, sem: g('ha-t-sem').textContent, fracMes: off('ha-mes'), angFrac: ((ang + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI), aria: g('hoje-aneis').getAttribute('aria-label'),
        ocorrenciasMes: (document.getElementById('view-painel').innerText.match(/treinos? concluídos? \(mês\)/g) || []).length, resumo: g('semana-resumo').textContent, pagina: document.documentElement.scrollWidth <= innerWidth + 1 };
    });
    const alvoEsp = Math.max(1, Math.round(r.meta * 31 / 7)), ritmoEsp = Math.min(alvoEsp, Math.round(r.meta * 9 / 7));
    t(L + 'o anel antigo da Sua semana saiu (sem anel duplo repetido)', !r.velho && r.ocorrenciasMes === 0, JSON.stringify([r.velho, r.ocorrenciasMes]));
    t(L + 'mês: 3 treinos concluídos em dezembro (o de 30/11 fica de fora) e o alvo é meta × 31 ÷ 7 = ' + alvoEsp, new RegExp('^Mês · 3 de ' + alvoEsp + ' treinos concluídos').test(r.mes), r.mes);
    t(L + 'ritmo até hoje = meta × 9 ÷ 7 = ' + ritmoEsp + ', no texto e na descrição do anel', r.mes.includes('ritmo até hoje: ' + ritmoEsp) && r.aria.includes('ritmo da meta até hoje ' + ritmoEsp), r.aria);
    t(L + 'o anel do mês preenche 3 ÷ alvo e o marcador fica na posição do ritmo', Math.abs(r.fracMes - 3 / alvoEsp) < 0.01 && Math.abs(r.angFrac - ritmoEsp / alvoEsp) < 0.02, r.fracMes + ' | ' + r.angFrac + ' vs ' + (ritmoEsp / alvoEsp));
    t(L + 'cabeçalho da Sua semana vem do mesmo cálculo da semana ("N de K na meta")', /^\d+ de \d+ na meta$/.test(r.resumo) && r.sem.includes(r.resumo.replace(' na meta', ' treinos da meta')), r.resumo + ' | ' + r.sem);
    t(L + 'sem rolagem lateral e sem erros', r.pagina && p.errs.length === 0, p.errs.join('|'));
    // mais um treino concluído hoje: o mês e o anel acompanham
    await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('checkins/2026-12-08').set({ data: '2026-12-08', dia: 'ter', concluido: true, sets: {} }); });
    await p.reload(); await p.waitForTimeout(1500);
    const r2 = await p.evaluate(() => ({ mes: document.getElementById('ha-t-mes').textContent }));
    t(L + 'com mais um treino o mês passa para 4', /^Mês · 4 de /.test(r2.mes), r2.mes);
    await c.close();
  }
  // mês de quem se cadastrou no meio dele: alvo proporcional ao que resta do mês
  {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.goto(URL_); await p.waitForTimeout(1200);
    await seed(p, '2026-12-05', ['2026-12-07']);
    await p.reload(); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => ({ meta: Number(document.getElementById('wg-val').textContent), mes: document.getElementById('ha-t-mes').textContent }));
    const esp = Math.max(1, Math.round(r.meta * 27 / 7)), rit = Math.min(esp, Math.round(r.meta * 5 / 7));
    t('[cadastro em 5/12] alvo = meta × 27 dias ÷ 7 = ' + esp + ' e ritmo até hoje = ' + rit, r.mes.includes(' de ' + esp + ' treino') && r.mes.includes('ritmo até hoje: ' + rit), r.mes);
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
