// PR-21 (ng-modular-121): o Treino do app idêntico ao protótipo v40 (cartão, Lista com tabela de séries, Foco compacto, trilha em grade, formato) (topo, sub-abas, ordem dos blocos do Plano, cartão do treino, Modo Foco, lista de exercícios).
// Uso: node treino-layout-prototipo.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const vai = async (p, id) => { await p.evaluate(i => document.getElementById(i) && document.getElementById(i).click(), id); await p.waitForTimeout(600); };

async function prepara(b, w, px) {
  const { c, p } = await abre(b, w, 'dark', true);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.evaluate(async () => {
    const db = await window.claude.use('db');
    const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][d.getDay()];
    const ex = n => ({ nome: n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] });
    await db.doc('rotina/' + k).set({ nome: 'Peito e ombros', ativo: true, exercicios: ['Supino reto', 'Remada curvada', 'Elevação lateral'].map(ex) });
    await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
  });
  await p.reload(); await p.waitForTimeout(1500);
  if (px) await p.evaluate(v => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + v + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
  await vai(p, 'tab-treino'); await vai(p, 'subtab-treino-plano');
  return { c, p };
}
const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

(async () => {
  const b = await chromium.launch();
  for (const [esc, px] of [['100%', 16], ['130%', 20.8]]) {
    const L = esc + ': ';
    const { c, p } = await prepara(b, 360, px);

    // ---------- 1) topo ----------
    const topo = await p.evaluate(() => { const g = document.getElementById('top-greet'), s = document.querySelector('.top-search'); return { olho: g && g.textContent.trim(), busca: s ? getComputedStyle(s).display : 'ausente', titulo: (document.getElementById('top-sec') || {}).textContent }; });
    t(L + 'topo: "Sua rotina" + título Treino, sem a lupa no celular', topo.olho === 'Sua rotina' && /Treino/.test(topo.titulo || '') && topo.busca === 'none', JSON.stringify(topo));
    await vai(p, 'nav-fab');
    t(L + 'busca foi para o menu "+" ("Buscar ou ir para…")', (await p.locator('#nav-acoes .na-tx b', { hasText: 'Buscar ou ir para…' }).count()) === 1);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);

    // ---------- 2) sub-abas: pílula cheia, todas na mesma linha ----------
    const sub = await p.evaluate(() => {
      const abas = [...document.querySelectorAll('.subnav-host .subtabs-wrap .tab-btn')].filter(e => e.getClientRects().length);
      const sel = abas.find(e => e.getAttribute('aria-selected') === 'true');
      const wrap = document.querySelector('.subnav-host .subtabs-wrap');
      return { n: abas.length, tops: [...new Set(abas.map(e => Math.round(e.getBoundingClientRect().top)))].length, corte: abas.some(e => e.scrollWidth > e.clientWidth + 1), bg: sel && getComputedStyle(sel).backgroundColor, tt: abas[0] && getComputedStyle(abas[0]).textTransform, rolagem: wrap.scrollWidth > wrap.clientWidth + 1 };
    });
    t(L + 'sub-abas: 4 na mesma linha, sem texto cortado nem rolagem', sub.n === 4 && sub.tops === 1 && !sub.corte && !sub.rolagem, JSON.stringify(sub));
    t(L + 'sub-abas: aba ativa é pílula cheia e o texto não é maiúsculo', sub.bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(sub.bg) && sub.tt === 'none', JSON.stringify(sub));

    // ---------- 3) ordem dos blocos do Plano ----------
    const ordem = await p.evaluate(() => ['treino-hoje-card', 'trilha-card', 'formato-card'].map(id => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : -1; }));
    t(L + 'Plano: Treino de hoje → Trilha da semana → Formato da semana', ordem.every(v => v >= 0) && ordem[0] < ordem[1] && ordem[1] < ordem[2], JSON.stringify(ordem));
    t(L + 'Formato da semana: botões 3×4 / 4×3 / 5×2 / 6×1 e linha "Editar rotina"', (await p.locator('#fmt-seg .fmt-b').count()) === 4 && (await p.locator('#fmt-seg .fmt-b[aria-pressed="true"]').count()) <= 1 && (await p.locator('#btn-edit-rotina .er-chev').count()) === 1);
    await p.evaluate(() => document.getElementById('fmt-seg').scrollIntoView({ block: 'center' }));
    await p.waitForFunction(() => [...document.querySelectorAll('#fmt-seg .fmt-b')].every(e => e.offsetHeight > 0), null, { timeout: 4000 }).catch(() => { });
    await p.waitForTimeout(400);
    const fb = await p.evaluate(() => [...document.querySelectorAll('#fmt-seg .fmt-b')].map(e => ({ h: e.offsetHeight, disp: getComputedStyle(e).display, corte: e.scrollWidth > e.clientWidth + 1, linhas: e.querySelector('small').getClientRects().length })));
    t(L + 'Formato: alvos ≥ 44 px e rótulos sem quebra', fb.every(x => x.h >= 44 && !x.corte && x.linhas === 1), JSON.stringify(fb));

    // ---------- 4) cartão do treino ----------
    const cartao = await p.evaluate(() => { const e = document.getElementById('treino-hoje-card'); return { olho: (e.querySelector('.th-eye') || {}).textContent, nome: (e.querySelector('.th-nome') || {}).textContent, cont: (e.querySelector('.th-cont') || {}).textContent, barra: !!e.querySelector('.th-bar [role], .th-bar[role="progressbar"]'), seg: !!e.querySelector('.fc-seg'), tela: !!e.querySelector('#th-tela') }; });
    t(L + 'cartão: "Treino de hoje · dia", nome, "N de M exercícios resolvidos", barra e Lista|Foco', /^Treino de hoje · /.test(cartao.olho || '') && /Peito e ombros/i.test(cartao.nome || '') && /0 de 3 exercícios resolvidos/.test(cartao.cont || '') && cartao.barra && cartao.seg, JSON.stringify(cartao));
    t(L + 'cartão: série "0 de 6/9 séries" e linha de tela ligada (quando o aparelho suporta)', /0 de 9 séries/.test(await p.locator('#ql-series').textContent()));
    t(L + 'cartão: sem cronômetro antes da 1ª série', (await p.locator('#ql-tempo').count()) === 0);

    // ---------- 6) lista em sanfona + tabela de séries ----------
    const san = await p.evaluate(() => [...document.querySelectorAll('#week-trail-detail .qc')].map(q => ({ acc: !!q.querySelector('.tr-corpo'), exp: q.querySelector('[data-qacc]').getAttribute('aria-expanded') })));
    t(L + 'sanfona: só o 1º exercício pendente abre sozinho (os outros só com o cabeçalho)', san.length === 3 && san[0].acc && san[0].exp === 'true' && !san[1].acc && san[1].exp === 'false' && !san[2].acc, JSON.stringify(san));
    const tab = await p.evaluate(() => { const q = document.querySelector('#week-trail-detail .qc [data-qacc][aria-expanded="true"]').closest('.qc'); return { cab: (q.querySelector('.tr-th') || {}).textContent, linhas: q.querySelectorAll('.tr-row').length, agora: q.querySelectorAll('.tr-row.agora').length, cnt: (q.querySelector('.tr-cnt') || {}).textContent, ins: q.querySelectorAll('.tr-row.agora input').length }; });
    t(L + 'tabela: cabeçalho (Série/Carga/Reps/Feita), 3 linhas, a da vez em destaque, com 2 campos', /Sér/i.test(tab.cab || '') && /Carga/i.test(tab.cab) && /Reps/i.test(tab.cab) && /Feita/i.test(tab.cab) && tab.linhas === 3 && tab.agora === 1 && tab.ins === 2 && /0\/3/.test(tab.cnt), JSON.stringify(tab));
    await p.click('#week-trail-detail [data-qacc]:not([aria-expanded="true"])'); await p.waitForTimeout(300);
    const dois = await p.evaluate(() => [...document.querySelectorAll('#week-trail-detail [data-qacc]')].map(e => e.getAttribute('aria-expanded')));
    t(L + 'sanfona de uma só abertura: abrir o 2º fecha o 1º', dois.filter(x => x === 'true').length === 1 && dois[0] === 'false', JSON.stringify(dois));
    await p.click('#week-trail-detail [data-qacc="0"]'); await p.waitForTimeout(300);
    // registrar a 1ª série: linha vira registrada, cronômetro e progresso
    await p.locator('#week-trail-detail .qc [data-qacc][aria-expanded="true"]').first().waitFor();
    await p.locator('#week-trail-detail .tr-row.agora [data-slok]').click(); await p.waitForTimeout(500);
    const apos = await p.evaluate(() => ({ feitas: document.querySelectorAll('#week-trail-detail .tr-row.feito').length, ser: document.getElementById('ql-series').textContent.trim(), tempo: (document.getElementById('ql-tempo') || {}).textContent, barra: document.getElementById('th-barra').style.inlineSize, cnt: (document.querySelector('#week-trail-detail .tr-cnt') || {}).textContent }));
    t(L + 'após a 1ª série: 1 linha registrada, "1 de 9 séries", cronômetro e barra andam', apos.feitas === 1 && /^1 de 9/.test(apos.ser) && /^\d+:\d\d$/.test(apos.tempo || '') && parseInt(apos.barra) > 0, JSON.stringify(apos));

    // ---------- descanso: botões e barra fixa ----------
    const pres = await p.evaluate(() => [...document.querySelectorAll('#week-trail-detail [data-restpre]')].filter(e => e.getClientRects().length).map(e => ({ s: e.dataset.restpre, on: e.getAttribute('aria-pressed'), h: Math.round(e.getBoundingClientRect().height), corte: e.scrollWidth > e.clientWidth + 1 })));
    t(L + 'descanso: 3 botões (60, 90, 120 s), um marcado, ≥ 44 px, sem corte', pres.length === 3 && pres.filter(x => x.on === 'true').length === 1 && pres.every(x => x.h >= 44 && !x.corte), JSON.stringify(pres));
    await p.evaluate(() => document.querySelector('#week-trail-detail [data-restpre="120"]').click()); await p.waitForTimeout(200);
    await p.evaluate(() => { const e = document.querySelector('#week-trail-detail [data-restauto]'); if (e && !e.checked) e.click(); }); await p.waitForTimeout(200);
    await p.locator('#week-trail-detail .tr-row.agora [data-slok]').click(); await p.waitForTimeout(1300);
    const barra = await p.evaluate(() => { const e = document.getElementById('descanso-barra'); if (!e) return null; const r = e.getBoundingClientRect(); return { txt: e.querySelector('.db-tx b').textContent, bt: [...e.querySelectorAll('button')].map(x => x.textContent.trim() + ':' + Math.round(x.getBoundingClientRect().height)), dentro: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight }; });
    t(L + 'barra de descanso fixa com −15, +15 e Pular (≥ 44 px), dentro da tela', barra && /^0?1:5\d$|^02:00$/.test(barra.txt) && barra.bt.length === 3 && barra.bt.every(x => parseInt(x.split(':')[1]) >= 44) && barra.dentro, JSON.stringify(barra));
    await p.locator('#descanso-barra [data-descanso-ajuste="15"]').click(); await p.waitForTimeout(200);
    const mais = await p.evaluate(() => document.querySelector('#descanso-barra .db-tx b').textContent);
    t(L + '+15 s soma ao descanso', /^02:\d\d$/.test(mais) && mais !== barra.txt, barra && barra.txt + ' → ' + mais);
    await p.locator('#descanso-barra [data-descanso-pula]').click(); await p.waitForTimeout(300);
    t(L + 'Pular encerra o descanso e a barra some', (await p.locator('#descanso-barra').count()) === 0);

    // ---------- 5) Modo Foco: um cartão compacto ----------
    await p.click('[data-vista="foco"]'); await p.waitForTimeout(500);
    const foco = await p.evaluate(() => {
      const pills = [...document.querySelectorAll('.tr-pills button[data-fcgo]')], card = document.querySelector('.tr-focard'), r0 = pills[0].getBoundingClientRect(), tit = card.querySelector('.tr-fnome'), ok = card.querySelector('[data-slok]');
      const bl = [...card.children].map(x => x.className.split(' ')[0]);
      return { pills: pills.length, quad: parseFloat(getComputedStyle(pills[0]).borderRadius) < r0.width / 2 - 2, eye: (card.querySelector('.tr-eye') || {}).textContent, nome: tit && tit.textContent, dots: card.querySelectorAll('.tr-dots i').length,
        campos: card.querySelectorAll('.tr-stp.xl input').length, tipos: card.querySelectorAll('[data-trtiposet]').length, okTxt: ok && ok.textContent.trim(), okH: ok && Math.round(ok.getBoundingClientRect().height), prev: !!card.querySelector('[data-trprev]'), rest: card.querySelectorAll('[data-restpre]').length, alt: Math.round(card.getBoundingClientRect().height), altTot: Math.round(document.querySelector('.tr-foco').getBoundingClientRect().height), bl };
    });
    t(L + 'Foco: 3 pílulas numeradas (uma por exercício)', foco.pills === 3 && foco.quad, JSON.stringify(foco));
    t(L + 'Foco: cabeçalho "Exercício 1 de 3 · série N de 3", nome e 3 pontinhos', /Exercício 1 de 3/i.test(foco.eye || '') && /série \d de 3/i.test(foco.eye) && /Supino reto/.test(foco.nome) && foco.dots === 3, JSON.stringify(foco));
    t(L + 'Foco: Carga e Reps (− valor +), tipo da série (4), "Série feita" ≥ 56 px e descanso (3)', foco.campos === 2 && foco.tipos === 4 && /Série feita/.test(foco.okTxt) && foco.okH >= 56 && foco.rest === 3, JSON.stringify(foco));
    t(L + 'Foco é compacto: o cartão tem menos de 700 px no 100 % (e menos de 780 px a 130 %), como no protótipo', foco.alt < (px > 16 ? 780 : 700), foco.alt + ' / total ' + foco.altTot);
    t(L + 'sem rolagem lateral no Plano', !(await sobrou(p)));
    // fechar o exercício 1 pelo Foco → "Próximo exercício"
    for (let k = 0; k < 3; k++) { const ok2 = p.locator('.tr-focard [data-slok]').first(); if (!(await ok2.count())) break; await ok2.click(); await p.waitForTimeout(450); }
    t(L + 'Foco: exercício completo mostra o botão "Próximo exercício"', (await p.locator('.tr-focard [data-fcgo]').count()) === 1 && /Próximo exercício/.test(await p.locator('.tr-focard [data-fcgo]').innerText()));
    await p.locator('.tr-focard [data-fcgo]').click(); await p.waitForTimeout(400);
    t(L + 'e leva ao exercício 2', await p.evaluate(() => /Remada/.test(document.querySelector('.tr-focard .tr-fnome').textContent)));

    // ---------- trilha em grade e formato ----------
    await p.click('[data-vista="lista"]'); await p.waitForTimeout(400);
    const trilha = await p.evaluate(() => { const g = document.getElementById('week-trail'), nos = [...g.querySelectorAll('.week-trail-node')], r = nos.map(n => Math.round(n.getBoundingClientRect().top)); return { nos: nos.length, linhas: new Set(r).size, sum: (document.getElementById('wk-sum').textContent || '').trim(), painel: (document.getElementById('week-trail-pane').textContent || '').trim(), pressed: nos.filter(n => n.getAttribute('aria-pressed') === 'true').length, rola: g.scrollWidth > g.clientWidth + 1 }; });
    t(L + 'trilha: 7 dias numa grade de uma linha, sem rolagem, 1 dia selecionado, painel do dia', trilha.nos === 7 && trilha.linhas === 1 && !trilha.rola && trilha.pressed === 1 && trilha.painel.length > 10, JSON.stringify(trilha));
    t(L + 'trilha: resumo n/N', /\d+\/\d+/.test(trilha.sum), trilha.sum);
    const fmt = await p.evaluate(() => ({ now: (document.getElementById('formato-now') || {}).textContent, b: [...document.querySelectorAll('#fmt-seg .fmt-b')].map(e => e.querySelector('b').textContent.trim()) }));
    t(L + 'Formato: "N treinos" e botões com "3×/4×/5×/6×" e "A–C" etc.', /treino/.test(fmt.now || '') && fmt.b.length === 4 && fmt.b.every(x => /^\d×$/.test(x)), JSON.stringify(fmt));
    t(L + 'sem erros de página', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`);
  process.exit(bad ? 1 : 0);
})();
