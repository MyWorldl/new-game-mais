// Corpo (Fase 7): KPIs com mini-gráficos + radar de músculos da semana. Uso: node corpo-v3.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const D = n => iso(Date.now() - n * 864e5);
const MAP = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const irCorpo = async p => { await p.evaluate(() => document.getElementById('tab-corpo').click()); await p.waitForTimeout(1500); };
// cenário controlado: 3 dias recentes com séries de vários músculos + 1 treino fora da janela de 7 dias
const mkCtl = async (b, w, comTreino) => {
  const c = await b.newContext({ viewport: { width: w, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  const exs = [{ nome: 'Supino reto', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Remada curvada', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }, { nome: 'Agachamento livre', series: 3, reps: '8-12', metaReps: 30, musculos: ['quadriceps', 'gluteos'] }];
  await p.evaluate(async ([exs, MAP, dias, comTreino]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 'teste.f7', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: dias[20] });
    for (const k of MAP) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: exs });
    if (comTreino) for (const i of [0, 1, 2, 8]) {
      const d = dias[i], k = MAP[new Date(d + 'T12:00:00').getDay()];
      const c = { data: d, dia: k, concluido: true, cargas: {}, sets: {}, progresso: {} };
      exs.forEach((e, idx) => { c.sets[idx] = [{ r: 10 }, { r: 10 }, { r: 9 }]; c.progresso[idx] = 29; });
      await db.doc('checkins/' + d).set(c);
    }
  }, [exs, MAP, Array.from({ length: 30 }, (_, i) => D(i)), comTreino]);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
};
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); await irCorpo(p);
    // ng-modular-193: a grade de 4 números saiu (repetia a Evolução); % de gordura e IMC viraram medidas da Evolução
    const k = await p.evaluate(() => ({ grade: !!document.getElementById('corpo-kpis'), tiles: [...document.querySelectorAll('#evolucao-tabs .mtl:not(.wide)')].map(x => [x.dataset.metric, x.querySelector('.v').textContent.replace(/\s+/g, ''), x.querySelector('.sp').getBoundingClientRect().height, x.getBoundingClientRect().height, x.getAttribute('aria-label')]), esc: document.documentElement.scrollWidth <= innerWidth, resumo: document.getElementById('med-resumo').hidden }));
    t(w + ': seis medidas na Evolução, na ordem, e sem a grade repetida', !k.grade && k.tiles.map(x => x[0]).join() === 'peso,cintura,quadril,rcq,bf,imc', JSON.stringify(k.tiles));
    t(w + ': % de gordura e IMC com valor, minigráfico e alvo de 44 px ou mais', /^19,1%$/.test(k.tiles[4][1]) && /^23,5$/.test(k.tiles[5][1]) && k.tiles.every(x => x[2] > 10 && x[3] >= 44) && k.esc, JSON.stringify(k.tiles));
    t(w + ': em "Tudo" o Histórico não repete o resumo', k.resumo);
    for (const [q, un] of [['bf', '%'], ['imc', '']]) { await p.evaluate(q => document.querySelector('#evolucao-tabs [data-metric="' + q + '"]').click(), q); await p.waitForTimeout(500);
      const g = await p.evaluate(() => ({ d: (document.querySelector('#evolucao-chart .chart-linha') || { getAttribute: () => '' }).getAttribute('d'), c: document.getElementById('evolucao-callout').textContent }));
      t(w + ': o gráfico de ' + q + ' desenha a linha', g.d.length > 40 && g.c.length > 5, g.c); }
    t(w + ': sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  // nova medição atualiza os cartões
  {
    const { c, p } = await abre(b, 390, 'dark'); await irCorpo(p);
    await p.fill('#m-peso', '73.1'); await p.evaluate(() => document.querySelector('#form-medicao button[type="submit"], #form-medicao .btn.primary').click()); await p.waitForTimeout(800);
    // -1,4 kg em 7 dias passa de 1 % do peso por semana: o app pede confirmação (ng-modular-164); "Salvar mesmo assim" grava
    await p.evaluate(() => { const f = document.querySelector('[data-med-forcar]'); if (f) f.click(); }); await p.waitForTimeout(1200);
    t('salvar nova medição atualiza o Peso na Evolução', await p.evaluate(() => /73,1/.test(document.querySelector('#evolucao-tabs [data-metric="peso"] .v').textContent)));
    await c.close();
  }
  // estado vazio (sem medições)
  {
    const { c, p } = await mkCtl(b, 390, false); await irCorpo(p);
    t('sem medições: Evolução convida a registrar', await p.evaluate(() => !document.getElementById('evolucao-chart-empty').hidden && !!document.querySelector('#evolucao-chart-empty button')));
    await p.evaluate(() => document.querySelector('#evolucao-chart-empty button').click()); await p.waitForTimeout(300);
    t('sem medições: botão leva o foco ao campo de peso', await p.evaluate(() => document.activeElement && document.activeElement.id === 'm-peso'));
    t('sem séries: radar mostra mensagem acolhedora e nenhum gráfico', await p.evaluate(() => /Nenhuma série registrada/.test(document.getElementById('musculos-body').textContent) && !document.querySelector('#musculos-body svg')));
    await c.close();
  }
  // radar com séries controladas
  {
    const { c, p } = await mkCtl(b, 390, true); await irCorpo(p);
    const r = await p.evaluate(() => {
      const lis = [...document.querySelectorAll('#musculos-body .radar-list li')].map(li => ({ k: li.querySelector('.radar-li-top span').textContent.trim(), tx: li.querySelector('.radar-li-top b').textContent.replace(/\s+/g, ' ').trim(), det: li.querySelector('small').textContent.trim() }));
      return { lis, lbls: [...document.querySelectorAll('#musculos-body .radar-lbl')].length, ins: document.querySelector('#musculos-body .ck-insights').textContent.replace(/\s+/g, ' '), esc: document.documentElement.scrollWidth <= innerWidth };
    });
    const get = k => r.lis.find(x => x.k === k) || {};
    t('radar: 6 grupos no gráfico e na lista', r.lbls === 6 && r.lis.length === 6, r.lbls + '/' + r.lis.length);
    t('radar: peito = 9 séries (treino fora dos 7 dias não conta) e 64%', get('Peito').tx === '9 séries · 64%', get('Peito').tx);
    t('radar: costas = 9 séries e 56%', get('Costas').tx === '9 séries · 56%', get('Costas').tx);
    t('radar: pernas = 18 séries (quadríceps e glúteos) e 39% (média dos 4 músculos)', get('Pernas').tx === '18 séries · 39%', get('Pernas').tx + ' | ' + get('Pernas').det);
    t('radar: ombros, braços e core em 0', ['Ombros', 'Braços', 'Core'].every(k => get(k).tx === '0 séries · 0%'));
    t('radar: texto de cada músculo mostra feito/ideal', /Quadríceps 9\/14/.test(get('Pernas').det) && /Glúteos 9\/10/.test(get('Pernas').det), get('Pernas').det);
    t('insights: mais trabalhado = Pernas (18 séries); ausentes listados sem cobrança', /Mais trabalhado nos últimos 7 dias: Pernas \(18 séries\)/.test(r.ins) && /Sem séries registradas em Ombros, Braços, Core/.test(r.ins) && /Sem cobrança/.test(r.ins), r.ins);
    t('radar: sem rolagem horizontal em 390', r.esc);
    await p.locator('#musculos-card').scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    await p.screenshot({ path: '/tmp/sp/f7-radar.png' });
    t('sem erro de console (cenário controlado)', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
    for (const w of [320, 1280]) {
      const x = await mkCtl(b, w, true); await irCorpo(x.p);
      t(w + ': radar sem rolagem horizontal', await x.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await x.c.close();
    }
  }
  // movimento reduzido: sem animação nos cartões
  {
    const c = await b.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'T', nomeUsuario: 't.f7', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: '2026-01-01' }); const d = new Date(); const i = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); await db.doc('medicoes/' + i).set({ pesoKg: 80, cinturaCm: 90, quadrilCm: 99, pescocoCm: 38 }); });
    await p.reload(); await p.waitForTimeout(1500); await irCorpo(p);
    await c.close();
  }
  // contraste (axe)
  if (axeSrc) {
    const { c, p } = await abre(b, 390, 'dark');
    for (const k of ['lima', 'violeta', 'ouro', 'roxo', 'azul']) {
      await p.evaluate(k => { const el = document.documentElement, pastel = k === 'roxo' || k === 'azul'; if (pastel) { el.dataset.game = 'off'; el.dataset.tema = k; el.removeAttribute('data-paleta'); } else { el.dataset.game = 'on'; el.removeAttribute('data-tema'); if (k === 'lima') el.removeAttribute('data-paleta'); else el.setAttribute('data-paleta', k); } }, k);
      await irCorpo(p); await p.waitForTimeout(800);
      if (!(await p.evaluate(() => typeof axe !== 'undefined'))) await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const r = await axe.run(document.getElementById('view-corpo'), { runOnly: ['color-contrast', 'aria-allowed-attr', 'button-name'] }); return r.violations.flatMap(x => x.nodes.map(n => x.id + ' ' + n.target.join(' ') + ' :: ' + ((n.any[0] && n.any[0].message) || ''))); });
      t('axe Corpo em ' + k, v.length === 0, v.slice(0, 3).join(' | '));
    }
    await c.close();
    const m = await mkCtl(b, 390, true); await irCorpo(m.p);
    if (!(await m.p.evaluate(() => typeof axe !== 'undefined'))) await m.p.evaluate(axeSrc);
    const v = await m.p.evaluate(async () => { const r = await axe.run(document.getElementById('musculos-card'), { runOnly: ['color-contrast', 'aria-allowed-attr'] }); return r.violations.flatMap(x => x.nodes.map(n => x.id + ' ' + n.target.join(' '))); });
    t('axe no card de músculos com dados', v.length === 0, v.slice(0, 3).join(' | '));
    await m.c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
