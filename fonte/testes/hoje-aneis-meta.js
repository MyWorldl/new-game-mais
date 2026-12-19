// ng-modular-182 (DS etapa 4, 7/8): anel duplo na tela Hoje — fora = treinos da meta da semana (verde); dentro = treinos concluídos no mês (azul).
// Uso: node hoje-aneis-meta.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 390, 1280]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } });
    await c.clock.setFixedTime(new Date('2026-11-11T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); } catch (e) {} });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async (exs) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const k of ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
      for (const d of ['2026-11-02', '2026-11-04', '2026-11-09', '2026-10-30']) await db.doc('checkins/' + d).set({ data: d, dia: 'seg', concluido: true, sets: {} });
    }, [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] }]);
    await p.reload(); await p.waitForTimeout(1800);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const r = await p.evaluate(() => {
      const box = document.getElementById('hoje-aneis'), hero = document.getElementById('today-hero');
      const g = id => document.getElementById(id), css = e => getComputedStyle(e);
      const rb = box.getBoundingClientRect(), hb = hero.getBoundingClientRect();
      return { existe: !!box, logoApos: hero.nextElementSibling === box, mes: g('ha-t-mes').textContent, sem: g('ha-t-sem').textContent, num: g('ha-num').textContent,
        corSem: css(g('ha-sem')).stroke, corMes: css(g('ha-mes')).stroke, rSem: g('ha-sem').getAttribute('r'), rMes: g('ha-mes').getAttribute('r'),
        offMes: Number(g('ha-mes').getAttribute('stroke-dashoffset')), dash: Number(g('ha-mes').getAttribute('stroke-dasharray')), label: box.getAttribute('aria-label'),
        abaixo: rb.top >= hb.bottom - 1, pq: parseFloat(css(box.querySelector('.ha-centro small')).fontSize), qw: Math.round(box.querySelector('.ha-centro small').getBoundingClientRect().width), nw: Math.round(g('ha-num').getBoundingClientRect().width), larg: Math.round(rb.width), ov: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, ref: getComputedStyle(document.documentElement).getPropertyValue('--good') };
    });
    t('[' + w + '] o anel duplo existe, logo depois da Quest e abaixo dela', r.existe && r.logoApos && r.abaixo, JSON.stringify(r).slice(0, 200));
    t('[' + w + '] mês conta só os treinos concluídos do mês (3 de novembro; o de 30/10 fica de fora)', /\b3\b/.test(r.mes.split(' de ')[0]) && /concluído/.test(r.mes), r.mes);
    t('[' + w + '] anel de fora (r 40) = semana, anel de dentro (r 28) = mês, cores diferentes', r.rSem === '40' && r.rMes === '28' && r.corSem !== r.corMes, r.corSem + ' | ' + r.corMes);
    t('[' + w + '] o anel do mês tem preenchimento parcial coerente (0 < preenchido < total)', r.offMes > 0 && r.offMes < r.dash, r.offMes + '/' + r.dash);
    t('[' + w + '] texto de acessibilidade descreve semana e mês', /Semana:/.test(r.label) && /Mês:/.test(r.label), r.label);
    t('[' + w + '] o texto do centro tem ≥ 12 px e cabe dentro do anel de dentro (≤ 54 px)', r.pq >= 12 && r.qw <= 54 && r.nw <= 54, JSON.stringify([r.pq, r.qw, r.nw]));
    t('[' + w + '] sem rolagem horizontal e sem erros de página', !r.ov && p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
