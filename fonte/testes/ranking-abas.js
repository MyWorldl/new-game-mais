// Polimento das telas (rodada 3, achados no celular real): Ranking sem texto cortado nos filtros, aba ativa do Treino sempre à vista e "Formato da semana" sem vazio.
// Uso: node ranking-abas.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 360, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(1200);

    // Formato da semana (Plano): o cabeçalho do bloco recolhível não deixa linha vazia
    const fm = await p.evaluate(() => {
      const s = document.querySelector('#formato-details > summary'); const r = s.getBoundingClientRect(); const sp = s.querySelector('span').getBoundingClientRect();
      const aft = getComputedStyle(s, '::after');
      return { h: Math.round(r.height), spTop: Math.round(sp.top - r.top), spBottomFolga: Math.round(r.bottom - sp.bottom), estoura: s.scrollWidth > s.clientWidth + 1, grid: getComputedStyle(s).display, aftCol: aft.gridColumnStart };
    });
    t(L + 'Formato da semana: cabeçalho em grade, sem estourar e com altura de duas linhas no máximo', fm.grid === 'grid' && !fm.estoura && fm.h <= 76 && fm.spBottomFolga <= 14, JSON.stringify(fm));

    // nuvem simulada para o quadro do Ranking aparecer
    await p.evaluate(() => {
      const agora = new Date().toISOString(); const base = { nivel: 2, sequencia: 3, treinos: 4, xp_semana: 0, treinos_semana: 0, xp_mes: 0, treinos_mes: 0, semana_ref: '2020-01-06', mes_ref: '2020-01', volume_kg: 0, atualizado_em: agora };
      const linhas = [{ user_id: 'u-eu', apelido: 'teste.v4', xp: 500, ...base }, { user_id: 'u-a', apelido: 'Ana', xp: 900, ...base }, { user_id: 'u-b', apelido: 'Beto', xp: 300, ...base }];
      window.ngNuvem = { estado: () => ({ k: 'saved' }), client: { auth: { getSession: async () => ({ data: { session: { user: { id: 'u-eu' } } } }) }, rpc: async () => ({ data: 'ok', error: null }), from: () => ({ select: () => ({ limit: async () => ({ data: linhas, error: null }) }) }) } };
    });
    await p.evaluate(() => document.getElementById('subtab-treino-ranking').click()); await p.waitForTimeout(500);
    await p.evaluate(() => ngRanking.atualizar(true)); await p.waitForTimeout(1500);

    // aba ativa à vista na barra que rola de lado (a rolagem é suave: espera terminar)
    const aba = await p.evaluate(() => { const n = document.getElementById('treino-subnav'), a = document.getElementById('subtab-treino-ranking'); const nr = n.getBoundingClientRect(), ar = a.getBoundingClientRect(); return { dentro: ar.left >= nr.left - 1 && ar.right <= nr.right + 1, rola: n.scrollWidth > n.clientWidth + 1, sel: a.getAttribute('aria-selected'), ar: [Math.round(ar.left), Math.round(ar.right)], nr: [Math.round(nr.left), Math.round(nr.right)] }; });
    t(L + 'Ranking: a aba ativa fica inteira dentro da barra de abas', aba.sel === 'true' && aba.dentro, JSON.stringify(aba));
    await p.evaluate(() => document.getElementById('subtab-treino-plano').click()); await p.waitForTimeout(900);
    const volta = await p.evaluate(() => document.getElementById('treino-subnav').scrollLeft);
    t(L + 'voltar ao Plano leva a barra de volta ao começo (ou ela nem rola)', volta <= 2, volta);
    await p.evaluate(() => document.getElementById('subtab-treino-ranking').click()); await p.waitForTimeout(500);

    // filtros do Ranking: nenhum texto cortado; 2 x 2 em tela estreita; destaque no botão ativo
    const seg = await p.evaluate(() => {
      const s = document.getElementById('rk-seg'); const bs = [...s.querySelectorAll('button')];
      const cols = getComputedStyle(s).gridTemplateColumns.split(' ').length;
      const ativo = bs.find(x => x.classList.contains('active'));
      return { cols, n: bs.length, cortados: bs.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent.trim() + ':' + x.scrollWidth + '>' + x.clientWidth), alturas: bs.map(x => Math.round(x.getBoundingClientRect().height)), bgAtivo: ativo && getComputedStyle(ativo).backgroundColor, beforeOp: getComputedStyle(s, '::before').opacity, beforeDisp: getComputedStyle(s, '::before').display, estoura: s.scrollWidth > s.clientWidth + 1 };
    });
    t(L + 'filtros do Ranking: 4 botões, nenhum com texto cortado, todos com 44 px ou mais', seg.n === 4 && seg.cortados.length === 0 && seg.alturas.every(h => h >= 44) && !seg.estoura, JSON.stringify(seg));
    if (w < 480) {
      t(L + 'filtros do Ranking: 2 colunas (2 x 2) e destaque no botão ativo em vez do indicador', seg.cols === 2 && seg.beforeDisp === 'none' && seg.bgAtivo && seg.bgAtivo !== 'rgba(0, 0, 0, 0)', JSON.stringify(seg));
    } else {
      t(L + 'filtros do Ranking: 4 colunas com indicador deslizante', seg.cols === 4 && seg.beforeOp === '1', JSON.stringify(seg));
    }
    // trocar de métrica continua funcionando e sem corte
    const antes = await p.evaluate(() => [...document.querySelectorAll('#rk-seg button')].map(x => x.classList.contains('active')).join());
    await p.click('#rk-seg button:nth-of-type(3)'); await p.waitForTimeout(700);
    const dep = await p.evaluate(() => { const bs = [...document.querySelectorAll('#rk-seg button')]; return { ativos: bs.map(x => x.classList.contains('active')).join(), cortados: bs.filter(x => x.scrollWidth > x.clientWidth + 1).length, lista: document.querySelectorAll('#treino-ranking li, #treino-ranking [class*="rk-lin"], #treino-ranking [class*="rk-pod"]').length }; });
    t(L + 'filtros do Ranking: tocar em "Sequência" muda o ativo, sem corte e sem sumir a lista', dep.ativos !== antes && dep.ativos.split(',')[2] === 'true' && dep.cortados === 0 && dep.lista > 0, JSON.stringify([antes, dep]));
    t(L + 'sem rolagem horizontal da página e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
