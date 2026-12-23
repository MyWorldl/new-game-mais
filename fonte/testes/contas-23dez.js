// ng-modular-189: semana perfeita só com a semana inteira feita (selo já ganho fica), barras da Constância na altura certa, trilha antes do cadastro,
// "Seu ritmo" com carga estável, botão "Concluir treino", Desfazer no Treino e "treinos em sequência". Uso: node contas-23dez.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const DIA = { 0: 'dom', 1: 'seg', 2: 'ter', 3: 'qua', 4: 'qui', 5: 'sex', 6: 'sab' };
const kD = d => DIA[new Date(d + 'T12:00:00').getDay()];
const abre = async (b, hoje, criado, feitos, extra = {}) => {
  const c = await b.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });
  await c.clock.setFixedTime(new Date(hoje + 'T12:00:00'));
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); } catch (e) {} });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1100);
  await p.evaluate(async ([criado, feitos, hoje, extra]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: criado });
    for (const k of ['seg', 'ter', 'qua', 'qui', 'sex']) await db.doc('rotina/' + k).set({ nome: 'Treino ' + k, ativo: true, exercicios: [{ nome: 'Supino reto', series: 2, reps: '8-12', metaReps: 20, musculos: ['peito'] }] });
    for (const k of ['sab', 'dom']) await db.doc('rotina/' + k).set({ nome: 'Descanso', ativo: false, exercicios: [] });
    for (const [d, k] of feitos) await db.doc('checkins/' + d).set({ data: d, dia: k, concluido: true, cargas: { 'Supino reto': 60 }, sets: { 0: [{ r: 10 }, { r: 10 }] }, progresso: { 0: 20 } });
    if (extra.aberto) await db.doc('checkins/' + hoje).set({ data: hoje, dia: extra.aberto, concluido: false, cargas: { 'Supino reto': 60 }, sets: { 0: [{ r: 10 }, { r: 10 }] }, progresso: { 0: 20 } });
  }, [criado, feitos.map(d => [d, kD(d)]), hoje, extra]);
  await p.reload(); await p.waitForTimeout(1600);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  return { c, p };
};
const selo = async p => { await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('[data-ach-aba="1"]').click()); await p.waitForTimeout(300);
  return p.evaluate(() => [...document.querySelectorAll('#achievements-grid .ach-grid > *')].some(x => /Regularidade Total/.test(x.textContent + (x.getAttribute('aria-label') || '')))); };
(async () => {
  const b = await chromium.launch();
  // regra nova (semana de 04/01/2027, depois do prazo do selo antigo)
  { const { c, p } = await abre(b, '2027-01-04', '2027-01-04', ['2027-01-04']); t('segunda-feira com o treino do dia feito, semana incompleta: o selo NÃO abre', (await selo(p)) === false); await c.close(); }
  { const { c, p } = await abre(b, '2027-01-08', '2027-01-04', ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08']); t('os 5 treinos agendados feitos: o selo abre na própria sexta', (await selo(p)) === true); await c.close(); }
  { const { c, p } = await abre(b, '2027-01-06', '2026-12-07', ['2026-12-07']); t('quem ganhou pela regra antiga (dez/2026) continua com o selo', (await selo(p)) === true); await c.close(); }
  // Constância: altura proporcional; trilha; ritmo; botão; desfazer
  { const { c, p } = await abre(b, '2026-12-09', '2026-11-16', ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-23', '2026-11-24', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-07', '2026-12-08'], { aberto: 'qua' });
    const hoje = await p.evaluate(() => ({ btn: document.getElementById('btn-treino-ao-vivo').innerText.trim(), seq: document.querySelector('#streak-value small').textContent, marco: document.getElementById('streak-milestone-label').textContent, ritmo: document.getElementById('ritmo-grid').innerText }));
    t('com tudo registrado o botão da Hoje diz "Concluir treino"', hoje.btn === 'Concluir treino', hoje.btn);
    t('a sequência fala em treinos, não em dias', /^treinos? em sequência$/.test(hoje.seq) && /treinos$/.test(hoje.marco), hoje.seq + ' | ' + hoje.marco);
    t('"Seu ritmo" com carga registrada e estável não pede para registrar carga', /Cargas estáveis/.test(hoje.ritmo) && !/Registre as cargas/.test(hoje.ritmo), hoje.ritmo.replace(/\s+/g, ' '));
    await p.evaluate(() => { document.getElementById('tab-treino').click(); document.getElementById('subtab-treino-progresso').click(); }); await p.waitForTimeout(900);
    const h = await p.evaluate(() => ({ b: [...document.querySelectorAll('#heatmap .heatc-bar-wrap')].map(w => { const pc = w.querySelector('.heatc-pct'); return pc ? [parseInt(pc.textContent), w.querySelector('.heatc-bar').getBoundingClientRect().height, w.querySelector('.heatc-area').getBoundingClientRect().height] : null; }).filter(Boolean), leg: getComputedStyle(document.querySelector('.sw-bom')).backgroundColor, ac: getComputedStyle(document.documentElement).getPropertyValue('--accent') }));
    t('barras da Constância: altura = % da área (±2%)', h.b.length >= 3 && h.b.every(([pc, a, tot]) => Math.abs(a / tot * 100 - pc) <= 2) && new Set(h.b.map(x => Math.round(x[1]))).size > 1, JSON.stringify(h));
    await p.evaluate(() => document.getElementById('subtab-treino-plano').click()); await p.waitForTimeout(600);
    t('antes de concluir não há Desfazer no Treino', await p.evaluate(() => !document.querySelector('#view-treino [data-desfazer-dia]')));
    const xp0 = await p.evaluate(() => document.getElementById('top-xp').textContent);
    await p.evaluate(() => document.querySelector('.tr-concluir').click()); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
    const d = await p.evaluate(() => { const e = document.querySelector('#view-treino [data-desfazer-dia]'); return e && e.getBoundingClientRect().height; });
    t('depois de concluir, o Treino mostra "Desfazer" com 44 px ou mais', d >= 44, d);
    await p.evaluate(() => { const e = document.querySelector('[data-desfazer-dia]'); if (e) e.click(); }); await p.waitForTimeout(1500);
    t('Desfazer no Treino devolve o XP e o botão de concluir', await p.evaluate(x => document.getElementById('top-xp').textContent === x && /Concluir treino/.test(document.querySelector('.tr-concluir').textContent), xp0));
    t('sem erros de JS', p.errs.length === 0, p.errs.join('|')); await c.close(); }
  { const { c, p } = await abre(b, '2026-12-09', '2026-12-08', []);
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(700);
    const s = await p.evaluate(() => [...document.querySelectorAll('.week-trail-node')].map(n => [n.dataset.day, n.getAttribute('aria-label'), n.querySelector('.wst').textContent]));
    t('trilha: segunda (antes do cadastro) não vira "perdido"; terça sim', /antes do cadastro/.test(s[0][1]) && s[0][2] === '' && /perdido/.test(s[1][1]), JSON.stringify(s.slice(0, 2))); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
