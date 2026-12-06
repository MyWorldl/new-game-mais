// PR-22: a tela Hoje (do cartão Quest às Missões e aos cartões de meta) tem a estrutura do protótipo Main.dc.html.
// Ordem: Quest > "Como você está hoje?" > avisos | patente > Missões | cartões de meta > Sua semana; extras do app só no fim.
// Uso: node hoje-prototipo-pr22.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const prep = (nome) => async (p) => {
  await p.evaluate(async (nome) => {
    const db = await window.claude.use('db'); const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom','seg','ter','qua','qui','sex','sab'][d.getDay()];
    const ex = (n, s) => ({ nome: n, series: s, reps: '8-12', metaReps: s * 10, musculos: ['costas'] });
    await db.doc('rotina/' + k).set({ nome, ativo: true, exercicios: [ex('Puxada frontal', 4), ex('Remada curvada', 4), ex('Remada baixa', 3), ex('Rosca direta', 3), ex('Rosca martelo', 3)] });
    await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
  }, nome);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(1000);
};
const R = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, r: r.right, b: r.bottom + scrollY }; }, sel);
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ', desk = w >= 900;
    const { c, p } = await abre(b, w, 'dark', true);
    await prep('E · Costas e Bíceps')(p);
    // ---- ordem no DOM ----
    const ordem = await p.evaluate(() => { const ids = ['today-hero', 'hoje-humor', 'hoje-perdido', 'nivel-mini', 'cc-missoes', 'hoje-metricas', 'cc-semana', 'hoje-ritmo', 'hoje-registros', 'quick-stats', 'plano-porque-hoje', 'narrator-card', 'cc-vermais']; const all = [...document.querySelectorAll('#view-painel > *')].map(e => e.id); return ids.map(i => all.indexOf(i)); });
    t(L + 'ordem no DOM: Quest, humor, avisos, patente, Missões, cartões de meta, Sua semana, ritmo, registros, números; extras do app e "Ver mais" (com o ranking dentro) no fim', ordem.every((v, i) => v >= 0 && (i === 0 || v > ordem[i - 1])), JSON.stringify(ordem));
    // ---- cartão Quest ----
    const ring = await R(p, '#today-hero .today-ring'), cta = await R(p, '#btn-treino-ao-vivo'), tit = await R(p, '#today-title'), hero = await R(p, '#today-hero');
    t(L + 'Quest: anel de 116 px', ring && Math.abs(ring.w - 116) < 1 && Math.abs(ring.h - 116) < 1, JSON.stringify(ring));
    t(L + 'Quest: botão "Começar treino" de 60 px, liso (sem degradê), raio 12', await p.evaluate(() => { const e = document.getElementById('btn-treino-ao-vivo'), s = getComputedStyle(e); return Math.round(e.getBoundingClientRect().height) === 60 && s.backgroundImage === 'none' && s.borderRadius === '12px' && parseFloat(s.fontSize) === 17; }), JSON.stringify(cta));
    t(L + 'Quest: ' + (desk ? 'anel, título e botão lado a lado (botão de 260 px à direita)' : 'anel em cima, título embaixo e botão de largura total'), desk ? (tit.x > ring.r && cta.x > tit.r - 1 && Math.abs(cta.w - 260) < 2) : (tit.y > ring.b - 1 && cta.w > hero.w - 60), JSON.stringify({ ring, tit, cta }));
    t(L + 'Quest: não tem cantos chanfrados (sem clip-path, raio 22)', await p.evaluate(() => { const s = getComputedStyle(document.getElementById('today-hero')); return s.clipPath === 'none' && s.borderTopLeftRadius === '22px' && s.cornerTopLeftShape !== 'bevel'; }));
    const tf = await p.evaluate(async () => { await document.fonts.ready; const e = document.getElementById('today-title'), s = getComputedStyle(e); return { fs: s.fontSize, fam: s.fontFamily.split(',')[0], ok: document.fonts.check("800 40px 'Big Shoulders Display'"), carregada: [...document.fonts].some(f => f.family.replace(/['"]/g, '') === 'Big Shoulders Display' && f.status === 'loaded') }; });
    t(L + 'Quest: título em Big Shoulders Display 40 px (nome curto)', tf.fs === '40px' && /Big Shoulders/.test(tf.fam) && tf.ok && tf.carregada, JSON.stringify(tf));
    t(L + 'Quest: "dia · N exercícios, N séries"', await p.evaluate(() => /^\S+ · 5 exercícios, 17 séries$/.test(document.getElementById('today-hint').textContent.trim())), await p.evaluate(() => document.getElementById('today-hint').textContent));
    t(L + 'Quest: 5 bolinhas, vazias (borda cinza)', await p.evaluate(() => { const d = [...document.querySelectorAll('#today-dots span')]; return d.length === 5 && d.every(x => getComputedStyle(x).backgroundColor === 'rgba(0, 0, 0, 0)' && parseFloat(getComputedStyle(x).borderTopWidth) >= 1); }));
    t(L + 'Quest: links simples de 13 px (sem sublinhado)', await p.evaluate(() => [...document.querySelectorAll('#today-hero .today-links .link-btn:not([hidden])')].every(e => { const s = getComputedStyle(e); return s.fontSize === '13px' && s.textDecorationLine === 'none'; })));
    // ---- humor ----
    const hum = await R(p, '#hoje-humor'), av = await R(p, '#hoje-perdido') || await R(p, '#hoje-tudo-em-dia'), nv = await R(p, '#nivel-mini'), ms = await R(p, '#cc-missoes'), mt = await R(p, '#hoje-metricas');
    t(L + 'humor: logo abaixo do cartão Quest e acima dos avisos', hum && hum.y >= hero.b - 1 && hum.b <= av.y + 1, JSON.stringify({ hero: hero.b, hum, av: av.y }));
    await p.click('#humor-seg [data-humor="1"]'); await p.waitForTimeout(500);
    const hs = await p.evaluate(() => { const seg = document.getElementById('humor-seg'), b = seg.querySelector('[data-humor="1"]'), bg = getComputedStyle(seg, '::before').backgroundColor, ac = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(); const m = document.createElement('i'); m.style.color = ac; document.body.appendChild(m); const rgb = getComputedStyle(m).color; m.remove(); return { bg, rgb, cor: getComputedStyle(b).color, ink: (() => { const x = document.createElement('i'); x.style.color = getComputedStyle(document.documentElement).getPropertyValue('--accent-ink').trim(); document.body.appendChild(x); const c2 = getComputedStyle(x).color; x.remove(); return c2; })() }; });
    t(L + 'humor: o escolhido fica com fundo cheio na cor de destaque e texto escuro', hs.bg === hs.rgb && hs.cor === hs.ink, JSON.stringify(hs));
    // ---- avisos (ou "Tudo em dia") ----
    const avs = await p.evaluate(() => { const r = document.getElementById('hp-resumo'); if (!r) return { vazio: true }; const n = r.querySelector('.hp-n').getBoundingClientRect(), pv = r.querySelector('.hp-previa').getBoundingClientRect(), ic = r.querySelector('.hp-ic').getBoundingClientRect(); return { n: /^\d+ avisos?$/.test(r.querySelector('.hp-n').textContent.trim()), empilhado: pv.top >= n.bottom - 2, ic: Math.round(ic.width), alto: Math.round(r.getBoundingClientRect().height) }; });
    t(L + 'avisos: ícone de sino de 34 px, "N avisos" em cima e a prévia embaixo, cartão com 72 px ou mais', avs.vazio || (avs.n && avs.empilhado && avs.ic === 34 && avs.alto >= 72), JSON.stringify(avs));
    // ---- patente ----
    const nvs = await p.evaluate(() => { const m = document.getElementById('nivel-mini'), q = s => m.querySelector(s).getBoundingClientRect(); const nome = q('#nivel-mini-name'), niv = q('#nivel-mini-nivel'), tr = q('.nivel-xp-track'), xp = q('#nivel-mini-xp'), px = q('#nivel-mini-prox'); return { nivel: m.querySelector('#nivel-mini-nivel').textContent, prox: m.querySelector('#nivel-mini-prox').textContent, abaixo: niv.top >= nome.bottom - 3, barra: tr.top >= niv.bottom, h: Math.round(tr.height), xp: /\/.*XP/.test(m.querySelector('#nivel-mini-xp').textContent), linha: tr.bottom <= xp.top + 1 && (Math.abs(xp.top - px.top) < 4 ? px.left > xp.right - 1 : px.top >= xp.bottom - 1 && Math.abs(px.left - xp.left) < 2) }; });
    t(L + 'patente: nome, "Nível N" embaixo, barra de 7 px e "N / M XP" com "próximo" ao lado (ou embaixo, se não couber)', /^Nível \d+/.test(nvs.nivel) && /^próximo: /.test(nvs.prox) && nvs.abaixo && nvs.barra && nvs.h === 7 && nvs.xp && nvs.linha, JSON.stringify(nvs));
    // ---- Missões ----
    const mi = await p.evaluate(() => { const card = document.getElementById('cc-missoes'), pg = card.querySelector('.pgb').getBoundingClientRect(), cr = card.getBoundingClientRect(), cnt = getComputedStyle(card.querySelector('#hmi-count'), '::before'), rows = [...card.querySelectorAll('#hmi-lista .hmi-item')]; return { pgbCheio: Math.abs(pg.width - (cr.width - 42)) < 3, pgbAlt: Math.round(pg.height), cnt: cnt.content !== 'none' && cnt.content !== 'normal', rows: rows.length, hl: rows.filter(r => r.classList.contains('hl')).length, estados: rows.map(r => { const e = r.querySelector('.hmi-estado'), b = e.getBoundingClientRect(); return b.width > 20 && b.height > 8 ? e.textContent.trim() : 'oculto'; }), botao: rows.map(r => { const g = r.querySelector('.hmi-go'); return g ? Math.round(g.getBoundingClientRect().width) : 0; }), titulo: getComputedStyle(card.querySelector('h2')).fontSize, abas: [...card.querySelectorAll('#chal-tabs button')].map(x => Math.round(x.getBoundingClientRect().height)) }; });
    t(L + 'Missões: barra de progresso de 4 px na largura toda e contador com ícone de check', mi.pgbCheio && mi.pgbAlt === 4 && mi.cnt, JSON.stringify(mi));
    t(L + 'Missões: 3 linhas, a primeira em aberto destacada, com estado em texto e botão de 96 px ou mais', mi.rows === 3 && mi.hl === 1 && mi.estados.every(e => /^(Em aberto|Feita|Descanso)$/i.test(e)) && mi.botao.filter(x => x).every(x => x >= 96), JSON.stringify(mi));
    t(L + 'Missões: título de 16 px e abas de 44 px', mi.titulo === '16px' && mi.abas.every(x => x >= 44), JSON.stringify(mi));
    for (const esc of ['semana', 'mes']) {
      await p.click('#chal-tabs [data-scope=' + esc + ']'); await p.waitForTimeout(300);
      const q = await p.evaluate(() => { const rows = [...document.querySelectorAll('#chal-grid .hmi-item')]; return { n: rows.length, texto: rows.every(r => r.querySelector('.hmi-tx b').textContent.trim() && r.querySelector('.hmi-estado').textContent.trim()), feitas: rows.filter(r => r.classList.contains('feita')).length, ring: !!document.querySelector('#chal-grid .chal-ring') }; });
      t(L + 'Missões "' + esc + '": linhas iguais às de Hoje (círculo, título, subtítulo e estado), sem anéis', q.n >= 3 && q.texto && !q.ring, JSON.stringify(q));
    }
    await p.click('#chal-tabs [data-scope=hoje]'); await p.waitForTimeout(300);
    // ---- cartões de meta empilhados ----
    const cm = await p.evaluate(() => { const cs = [...document.querySelectorAll('#hm-trilho .hm-card')], r = cs.map(e => e.getBoundingClientRect()), v = getComputedStyle(cs[0].querySelector('.hm-val b')); return { n: cs.length, emPe: r[1].top >= r[0].bottom - 1 && Math.abs(r[0].left - r[1].left) < 2, fs: v.fontSize, fam: v.fontFamily.split(',')[0], ic: Math.round(cs[0].querySelector('.hm-ic').getBoundingClientRect().width), barra: Math.round(cs[0].querySelector('.hm-bar').getBoundingClientRect().height), pt: getComputedStyle(cs[0]).paddingTop }; });
    t(L + 'cartões de meta: Treinos da semana e Hábitos de hoje empilhados, número de 38 px em Big Shoulders, ícone de 30 px e barra de 6 px', cm.n === 2 && cm.emPe && cm.fs === '38px' && /Big Shoulders/.test(cm.fam) && cm.ic === 30 && cm.barra === 6 && cm.pt === '18px', JSON.stringify(cm));
    // ---- grade em duas colunas no desktop / uma coluna no celular ----
    if (desk) {
      t(L + 'desktop: avisos (8 colunas) ao lado da patente (4); Missões (8) ao lado dos cartões de meta (4)', Math.abs(av.y - nv.y) < 3 && nv.x > av.r - 1 && Math.abs(ms.y - mt.y) < 3 && mt.x > ms.r - 1 && Math.abs(av.w / nv.w - 2) < 0.2, JSON.stringify({ av, nv, ms, mt }));
    } else {
      t(L + 'celular: tudo em uma coluna, na ordem do protótipo', av.y >= hum.b - 1 && nv.y >= av.b - 1 && ms.y >= nv.b - 1 && mt.y >= ms.b - 1 && Math.abs(ms.w - nv.w) < 2, JSON.stringify({ hum: hum.b, av, nv, ms, mt }));
    }
    // ---- nada vaza ----
    t(L + 'sem rolagem lateral', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    t(L + 'sem erros de script', p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }

  // ---- avisos: cartão de duas linhas com sino (semana com um treino perdido) ----
  for (const w of [360, 1280]) {
    const HOJE = '2026-11-11', SEG = '2026-11-09';
    const ex = n => [{ nome: 'Ex ' + n + ' 1', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Ex ' + n + ' 2', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }];
    const Rt = (nome, ativo = true) => ({ nome, ativo, exercicios: ativo ? ex(nome) : [] });
    const c = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 900 });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto((process.argv[2] || 'http://localhost:8791') + '/index.html'); await p.waitForTimeout(1200);
    await p.evaluate(async ([SEG, Rr]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't22', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: SEG });
      for (const [k, d] of Object.entries(Rr)) await db.doc('rotina/' + k).set(d);
      await db.doc('checkins/' + SEG).set({ data: SEG, dia: 'seg', concluido: true });
    }, [SEG, { seg: Rt('Treino A'), ter: Rt('Treino B'), qua: Rt('Treino C'), qui: Rt('Treino D'), sex: Rt('Descanso', false), sab: Rt('Treino E'), dom: Rt('Descanso', false) }]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); document.getElementById('tab-painel').click(); }); await p.waitForTimeout(700);
    const L = '[avisos ' + w + '] ';
    const a = await p.evaluate(() => { const r = document.getElementById('hp-resumo'); if (!r) return { vazio: true }; const n = r.querySelector('.hp-n'), pv = r.querySelector('.hp-previa'), ic = r.querySelector('.hp-ic').getBoundingClientRect(), nb = n.getBoundingClientRect(), pb = pv.getBoundingClientRect(); return { n: n.textContent.trim(), empilhado: pb.top >= nb.bottom - 2, ic: Math.round(ic.width), alto: Math.round(r.getBoundingClientRect().height), previa: pv.textContent.trim(), seta: !!r.querySelector('.hp-seta') }; });
    t(L + 'resumo: sino de 34 px, "1 aviso" em cima, prévia embaixo, seta, cartão de 72 px ou mais', !a.vazio && a.n === '1 aviso' && a.empilhado && a.ic === 34 && a.alto >= 72 && a.seta && /ficou sem treino/.test(a.previa), JSON.stringify(a));
    await p.click('#hp-resumo'); await p.waitForTimeout(400);
    const d = await p.evaluate(() => { const r = document.querySelector('#hp-lista .hp-row'); if (!r) return null; const ic = r.querySelector('.hp-ic'), bt = r.querySelector('[data-hp=fazer]'), s = getComputedStyle(bt); return { ic: Math.round(ic.getBoundingClientRect().width), fundo: s.backgroundColor, borda: s.borderTopColor, texto: s.color }; });
    t(L + 'aberto: linha com ícone de alerta e botão "Fazer hoje" vazado (contorno e texto âmbar, sem preenchimento)', d && d.ic > 0 && d.borda === d.texto && d.fundo !== d.borda, JSON.stringify(d));
    t(L + 'sem rolagem lateral nem erros', (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)) && p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }

  // ---- tamanho do título conforme o nome do treino (40 / 30 / 24 px) ----
  {
    const { c, p } = await abre(b, 390, 'dark', true);
    for (const [nome, px] of [['E · Costas e Bíceps', '40px'], ['Costas, bíceps e antebraço', '30px'], ['Treino de costas, bíceps e antebraço completo', '24px']]) {
      await prep(nome)(p);
      t('título do Quest com "' + nome + '" (' + nome.length + ' letras) = ' + px, (await p.evaluate(() => getComputedStyle(document.getElementById('today-title')).fontSize)) === px, await p.evaluate(() => getComputedStyle(document.getElementById('today-title')).fontSize));
    }
    await c.close();
  }
  // ---- fonte a 130 % no celular de 360 px: nada corta nem vaza ----
  {
    const { c, p } = await abre(b, 360, 'dark', true);
    await prep('E · Costas e Bíceps')(p);
    await p.evaluate(() => { const els = [...document.querySelectorAll('#view-painel *')]; const v = els.map(e => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => e.style.setProperty('font-size', (v[i] * 1.3) + 'px', 'important')); });
    await p.waitForTimeout(400);
    const f = await p.evaluate(() => { const so = e => e.scrollWidth > e.clientWidth + 1; const q = s => [...document.querySelectorAll(s)]; return { pagina: document.documentElement.scrollWidth <= innerWidth + 1, abas: q('#chal-tabs button').filter(so).length, humor: q('#humor-seg button').filter(so).length, botoes: q('.hmi-go, #btn-treino-ao-vivo').filter(so).length, fora: q('#view-painel .card, #hoje-humor, #hoje-tudo-em-dia').filter(e => e.getBoundingClientRect().right > innerWidth + 1).length }; });
    t('[360 · fonte 130%] nada corta nem vaza (abas, humor, botões, cartões)', f.pagina && !f.abas && !f.humor && !f.botoes && !f.fora, JSON.stringify(f));
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
