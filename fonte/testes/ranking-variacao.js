// Ranking: variação de posição (▲ subiu, ▼ caiu, = igual) desde a última vez que a pessoa viu o quadro em outro dia. Guardada só no aparelho.
// A nuvem é simulada (cliente falso). Uso: SP=... node ranking-variacao.js http://localhost:8791
const { chromium } = require('playwright'); const fs = require('fs');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const axeSrc = process.env.SP ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
const agora = new Date().toISOString();
const isoDe = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ONTEM = isoDe(new Date(Date.now() - 864e5)), ANTEONTEM = isoDe(new Date(Date.now() - 2 * 864e5));
const ddmm = (i) => i.slice(8, 10) + '/' + i.slice(5, 7);
// eu tenho 1450 XP entre 24 pessoas de 3000 a 700: acima de mim estão as que têm mais de 1450 → eu fico em 17º
const linhas = [{ user_id: 'u-eu', apelido: 'teste.v4', xp: 1450, nivel: 2, sequencia: 3, volume_kg: 0, atualizado_em: agora }].concat(
  Array.from({ length: 24 }, (_, i) => ({ user_id: 'u-' + i, apelido: 'Pessoa ' + (i + 1), xp: 3000 - i * 100, nivel: 4, sequencia: 20 - (i % 10), volume_kg: 0, atualizado_em: agora })));
async function instala(p) {
  await p.evaluate(([l]) => {
    window.ngNuvem = { estado: () => ({ k: 'saved' }), client: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u-eu' } } } }) },
      rpc: async () => ({ data: 'ok', error: null }),
      from: () => ({ select: () => ({ limit: async () => ({ data: l, error: null }) }) })
    } };
  }, [linhas]);
  await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(500);
}
const go = async (p, s) => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(500); };
const abreRanking = async (p) => { await go(p, '#tab-treino'); await go(p, '#subtab-treino-ranking'); await p.waitForTimeout(400); };
const celula = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('.rk-resumo .rk-res-c')].find(x => /Sua posição/.test(x.textContent)); const v = c && c.querySelector('.rk-var'); return { txt: c ? c.textContent.replace(/\s+/g, ' ').trim() : '', var: v ? v.textContent.replace(/\s+/g, ' ').trim() : null, cls: v ? v.className : '', sr: v && v.querySelector('.sr-only') ? v.querySelector('.sr-only').textContent : null, vis: v && v.querySelector('[aria-hidden="true"]') ? v.querySelector('[aria-hidden="true"]').textContent : null }; });
const semear = (p, obj) => p.evaluate((o) => localStorage.setItem('ng_rk_pos', typeof o === 'string' ? o : JSON.stringify(o)), obj);
(async () => {
  const b = await chromium.launch();
  // 1) primeira vez: sem variação; guarda a posição de hoje
  let { c, p } = await abre(b, 360, 'dark', true);
  await instala(p); await abreRanking(p);
  let r = await celula(p);
  t('primeira vez: mostra "17º de 25" e nenhuma variação', /17º\s*de 25/.test(r.txt) && r.var === null, JSON.stringify(r));
  const gravado = await p.evaluate(() => JSON.parse(localStorage.getItem('ng_rk_pos') || '{}'));
  t('guarda a posição de hoje no aparelho (chave geral|xp)', gravado['geral|xp'] && gravado['geral|xp'].length === 1 && gravado['geral|xp'][0].p === 17, JSON.stringify(gravado));
  // 2) subiu: ontem era 20º, hoje 17º
  await semear(p, { 'geral|xp': [{ d: ONTEM, p: 20 }] }); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  r = await celula(p);
  t('subiu de 20º para 17º: "▲ 3 desde dd/mm" com texto para leitor de tela', r.vis === '▲ 3' && r.sr === 'subiu 3 posições' && r.var.includes('desde ' + ddmm(ONTEM)) && /rk-var-up/.test(r.cls), JSON.stringify(r));
  // 3) caiu: ontem era 15º
  await semear(p, { 'geral|xp': [{ d: ONTEM, p: 15 }] }); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  r = await celula(p);
  t('caiu de 15º para 17º: "▼ 2" e "caiu 2 posições"', r.vis === '▼ 2' && r.sr === 'caiu 2 posições' && /rk-var-dn/.test(r.cls), JSON.stringify(r));
  // 4) igual
  await semear(p, { 'geral|xp': [{ d: ONTEM, p: 17 }] }); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  r = await celula(p);
  t('mesma posição: "= igual a dd/mm"', /= igual a /.test(r.var || '') && r.var.includes(ddmm(ONTEM)) && /rk-var-ig/.test(r.cls), JSON.stringify(r));
  // 5) compara com o último dia anterior (não com o próprio dia de hoje) e guarda no máximo 3 dias
  await semear(p, { 'geral|xp': [{ d: ANTEONTEM, p: 25 }, { d: ONTEM, p: 18 }, { d: isoDe(new Date()), p: 99 }] }); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  r = await celula(p);
  const g5 = await p.evaluate(() => JSON.parse(localStorage.getItem('ng_rk_pos'))['geral|xp']);
  t('compara com o dia anterior mais recente (18º → 17º = ▲ 1, singular) e hoje é regravado com 17', r.vis === '▲ 1' && r.sr === 'subiu 1 posição' && g5.length === 3 && g5[g5.length - 1].d === isoDe(new Date()) && g5[g5.length - 1].p === 17, JSON.stringify([r, g5]));
  // 6) outro período/métrica: histórico separado (semana não tem comparação ainda)
  await p.evaluate(() => document.querySelector('[data-rkp="semana"]').click()); await p.waitForTimeout(400);
  r = await celula(p);
  t('trocar para Semana: sem variação (histórico próprio por período e métrica)', r.var === null, JSON.stringify(r));
  const chaves = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ng_rk_pos'))));
  t('a chave da semana inclui a segunda-feira de referência', chaves.some(k => /^semana:\d{4}-\d{2}-\d{2}\|xp$/.test(k)), JSON.stringify(chaves));
  // 7) dados corrompidos no aparelho não quebram a tela
  await semear(p, '{isso nao e json'); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  r = await celula(p);
  t('armazenamento corrompido: o ranking abre normalmente, sem variação', /17º\s*de 25/.test(r.txt) && r.var === null && p.errs.length === 0, JSON.stringify([r, p.errs]));
  await semear(p, '[1,2,3]'); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  r = await celula(p);
  t('armazenamento em formato inesperado (lista): ignorado sem erro', /17º\s*de 25/.test(r.txt) && p.errs.length === 0, JSON.stringify([r, p.errs]));
  // 8) limite de chaves
  const muitas = {}; for (let i = 0; i < 40; i++) muitas['mes:2020-' + String((i % 12) + 1).padStart(2, '0') + '|k' + i] = [{ d: '2020-01-' + String((i % 28) + 1).padStart(2, '0'), p: 5 }];
  await semear(p, muitas); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  const n = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ng_rk_pos'))).length);
  t('o histórico guardado não passa de 30 chaves', n <= 30 && n >= 1, n);
  // 9) layout e acessibilidade
  await semear(p, { 'geral|xp': [{ d: ONTEM, p: 20 }] }); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
  const lay = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth - innerWidth, cel: [...document.querySelectorAll('.rk-resumo .rk-res-c')].map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }), vw: innerWidth, fs: parseFloat(getComputedStyle(document.querySelector('.rk-var')).fontSize) }));
  t('360 px: sem rolagem lateral, células dentro da tela e texto de 12 px ou mais', lay.sw <= 0 && lay.cel.every(x => x[0] >= 0 && x[1] <= lay.vw) && lay.fs >= 12, JSON.stringify(lay));
  if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('.rk-resumo', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('axe (escuro) sem violações no resumo do ranking', v.length === 0, v.join(',')); }
  t('sem erros de JavaScript', p.errs.length === 0, p.errs.join(' | ')); await c.close();
  // 10) tema claro: contraste de ▲ e ▼
  for (const [cor, pos] of [['up', 20], ['dn', 15]]) {
    ({ c, p } = await abre(b, 390, 'light', true));
    await instala(p); await semear(p, { 'geral|xp': [{ d: ONTEM, p: pos }] }); await p.reload(); await p.waitForTimeout(1500); await instala(p); await abreRanking(p);
    if (axeSrc) { await p.evaluate(axeSrc); const v = await p.evaluate(async () => (await axe.run('.rk-resumo', { runOnly: ['color-contrast'] })).violations.map(x => x.id + ':' + x.nodes.length)); t('axe (claro) contraste da variação ' + cor, v.length === 0, v.join(',')); }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
