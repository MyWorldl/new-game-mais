// ng-100 (PR-1, Topo): faixa de treino sob a barra (exercício, série X de Y, cronômetro, progresso, âmbar no descanso, some no Treino),
// logo que pulsa durante o treino, Perfil como 5º destino da barra inferior e pílula de sincronização só com ícone (4 ícones + erro) com banner "Tentar de novo".
// Uso: node topo-ao-vivo.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const vai = async (p, tab) => { await p.evaluate(id => document.getElementById(id) && document.getElementById(id).click(), tab); await p.waitForTimeout(500); };
const faixa = p => p.evaluate(() => {
  const e = document.getElementById('sessao-faixa'), r = e.getBoundingClientRect(), bar = e.querySelector('.sf-barra'), fill = bar.querySelector('i');
  const cs = getComputedStyle(e), tp = document.querySelector('.topbar').getBoundingClientRect();
  return { shown: r.width > 0 && cs.display !== 'none', ex: document.getElementById('sf-ex').textContent, serie: document.getElementById('sf-serie').textContent, tempo: document.getElementById('sf-tempo').textContent,
    descanso: e.dataset.descanso === '1', borda: cs.borderBottomColor, pct: Math.round(fill.getBoundingClientRect().width / bar.getBoundingClientRect().width * 100), now: Number(bar.getAttribute('aria-valuenow')),
    dentro: !!e.closest('.topbar'), sw: document.documentElement.scrollWidth - innerWidth, direita: r.right <= innerWidth + 0.5, topBar: Math.round(tp.height) };
});
(async () => {
  const b = await chromium.launch();
  for (const [w, esc, px] of [[360, '100%', 16], [360, '130%', 20.8], [390, '100%', 16], [1280, '100%', 16]]) {
    const L = '[' + w + ' ' + esc + '] ', mobile = w < 768;
    const { c, p } = await abre(b, w, 'dark', mobile);
    // hoje: dois exercícios de 3 séries, nenhuma série feita, sessão aberta há ~12 min
    const hoje = await p.evaluate(async () => {
      const db = await window.claude.use('db'); localStorage.setItem('ng_test_hooks', '1');
      const d = new Date(), pad = x => String(x).padStart(2, '0'), iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][d.getDay()];
      const ex = (n, s) => ({ nome: n, series: s, reps: '8-12', metaReps: s * 10, musculos: ['peito'] });
      await db.doc('rotina/' + k).set({ nome: 'Treino de teste', ativo: true, exercicios: [ex('Supino reto', 3), ex('Remada curvada', 3)] });
      await db.doc('checkins/' + iso).set({ data: iso, dia: k, concluido: false, cargas: {}, sets: {}, progresso: {} });
      localStorage.setItem('bff_treino_sessao', JSON.stringify({ iso, t0: Date.now() - 12 * 60000 - 5000 }));
      return iso;
    });
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    await vai(p, 'tab-painel');
    const grava = sets => p.evaluate(async ([iso, sets]) => { const db = await window.claude.use('db'); await db.doc('checkins/' + iso).set({ data: iso, dia: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()], concluido: false, cargas: {}, sets, progresso: {} }); }, [hoje, sets]);

    // ---- faixa: onde a pessoa está ----
    let f = await faixa(p);
    t(L + 'faixa aparece dentro do topo, com o primeiro exercício e "Série 1 de 3"', f.shown && f.dentro && f.ex === 'Supino reto' && f.serie === 'Série 1 de 3', JSON.stringify(f));
    t(L + 'cronômetro da sessão em m:ss (~12 min)', /^12:\d\d$/.test(f.tempo), f.tempo);
    t(L + 'progresso começa em 0 %', f.pct === 0 && f.now === 0, JSON.stringify([f.pct, f.now]));
    t(L + 'cabe na largura da tela, sem rolagem lateral', f.direita && f.sw <= 0, JSON.stringify([f.direita, f.sw]));
    await grava({ 0: [{ r: 10 }, { r: 10 }] }); await p.waitForTimeout(1500);
    f = await faixa(p);
    t(L + 'com 2 séries feitas: "Série 3 de 3" e 33 %', f.ex === 'Supino reto' && f.serie === 'Série 3 de 3' && f.now === 33 && Math.abs(f.pct - 33) <= 2, JSON.stringify(f));
    await grava({ 0: [{ r: 10 }, { r: 10 }, { r: 9 }] }); await p.waitForTimeout(1500);
    f = await faixa(p);
    t(L + 'exercício concluído: passa para o próximo, "Série 1 de 3", 50 %', f.ex === 'Remada curvada' && f.serie === 'Série 1 de 3' && f.now === 50 && Math.abs(f.pct - 50) <= 2, JSON.stringify(f));
    // descanso: âmbar + contagem regressiva
    const borda0 = f.borda;
    await p.evaluate(() => { window.__ngTest.startRestTimer(1, 45, () => { }); window.__ngTest.atualizaFaixaSessao(); });
    await p.waitForTimeout(1200);
    f = await faixa(p);
    t(L + 'no descanso a faixa mostra "Descanso 0:4x" e fica âmbar (cor da borda muda)', f.descanso && /^Descanso 0:4\d$/.test(f.tempo) && f.borda !== borda0, JSON.stringify([f.descanso, f.tempo, borda0, f.borda]));
    await p.evaluate(() => { window.__ngTest.cancelRestTimer(1); window.__ngTest.atualizaFaixaSessao(); });
    await p.waitForTimeout(300);
    f = await faixa(p);
    t(L + 'sem descanso volta ao cronômetro e à cor normal', !f.descanso && /^\d+:\d\d$/.test(f.tempo) && f.borda === borda0, JSON.stringify([f.descanso, f.tempo, f.borda]));
    // todos feitos
    await grava({ 0: [{ r: 10 }, { r: 10 }, { r: 9 }], 1: [{ r: 10 }, { r: 10 }, { r: 9 }] }); await p.waitForTimeout(1500);
    f = await faixa(p);
    t(L + 'tudo feito: "Treino completo", "2 exercícios feitos", 100 %', f.ex === 'Treino completo' && f.serie === '2 exercícios feitos' && f.now === 100, JSON.stringify(f));
    await grava({ 0: [{ r: 10 }], 1: [] }); await p.waitForTimeout(1200);

    // ---- some dentro da aba Treino e volta nas outras ----
    await vai(p, 'tab-treino');
    t(L + 'dentro da aba Treino a faixa some', !(await faixa(p)).shown);
    await vai(p, 'tab-dieta');
    t(L + 'em outra aba (Dieta) a faixa volta', (await faixa(p)).shown);
    const alt = await p.evaluate(() => document.querySelector('.topbar').getBoundingClientRect().height);
    await vai(p, 'tab-treino');
    const alt2 = await p.evaluate(() => document.querySelector('.topbar').getBoundingClientRect().height);
    t(L + 'o topo encolhe quando a faixa some (a faixa não deixa vão)', mobile ? alt - alt2 >= 40 : true, JSON.stringify([alt, alt2]));
    await vai(p, 'tab-painel');

    // ---- logo "ao vivo" ----
    const logo = () => p.evaluate(() => { const m = document.querySelector('.brand > .mark'), cs = getComputedStyle(m); return { classe: document.documentElement.classList.contains('treino-ao-vivo'), anim: cs.animationName, sombra: cs.boxShadow.slice(0, 80) }; });
    let lg = await logo();
    const reduz = await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
    t(L + 'com treino em andamento o logo ganha o estado ao vivo (anel + pulso)', lg.classe && (reduz ? lg.anim === 'none' : lg.anim === 'ng-mark-vivo') && lg.sombra !== 'none', JSON.stringify(lg));
    await p.evaluate(() => { localStorage.removeItem('bff_treino_sessao'); window.__ngTest.atualizaFaixaSessao(); });
    await p.waitForTimeout(300);
    lg = await logo();
    t(L + 'sem treino em andamento o logo volta ao normal (sem pulso)', !lg.classe && lg.anim === 'none', JSON.stringify(lg));
    await p.evaluate(iso => localStorage.setItem('bff_treino_sessao', JSON.stringify({ iso, t0: Date.now() - 60000 })), hoje);

    // ---- barra inferior com 5 destinos (celular) ----
    if (mobile) {
      const nav = await p.evaluate(() => [...document.querySelectorAll('#main-tabs .tab-btn')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { tab: e.dataset.tab, w: Math.round(r.width), h: Math.round(r.height), corta: e.scrollWidth > e.clientWidth }; }));
      t(L + 'barra inferior: Hoje, Treino, Dieta, Corpo e Perfil', JSON.stringify(nav.map(x => x.tab)) === JSON.stringify(['painel', 'treino', 'dieta', 'corpo', 'perfil']), JSON.stringify(nav));
      t(L + 'barra inferior: alvos ≥ 44 px e rótulo sem corte', nav.every(x => x.w >= 44 && x.h >= 44 && !x.corta), JSON.stringify(nav));
      await p.evaluate(() => document.querySelector('#bottomnav #tab-perfil').click()); await p.waitForTimeout(600);
      t(L + 'tocar em Perfil abre o Perfil e marca o item', await p.evaluate(() => document.getElementById('tab-perfil').getAttribute('aria-selected') === 'true' && !document.getElementById('view-perfil').hidden));
      await vai(p, 'tab-painel');
    }

    // ---- pílula de sincronização: só ícone, quatro estados + erro ----
    const pil = () => p.evaluate(() => { const b = document.getElementById('sync-pill'), u = b.querySelector('use'), tx = b.querySelector('.sync-txt'), r = b.getBoundingClientRect(), tr = tx.getBoundingClientRect(), bn = document.getElementById('erro-banner'); return { estado: b.dataset.state, icone: u && u.getAttribute('href'), busy: b.dataset.busy === '1', rotulo: tx.textContent, rotuloW: Math.round(tr.width), aria: b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height), banner: !bn.hidden, bannerTx: bn.hidden ? '' : bn.textContent, anim: getComputedStyle(b.querySelector('svg')).animationName }; });
    const nuvem = (k, n) => p.evaluate(([k, n]) => { window.__sync = window.__sync || { cliques: 0 }; window.ngNuvem = { estado: () => ({ k, n }), sincronizar: () => { window.__sync.cliques++; } }; window.dispatchEvent(new Event('ng-sync')); }, [k, n]);
    await nuvem('saved', 0); await p.waitForTimeout(300);
    let pl = await pil();
    t(L + 'salvo: ícone de check, rótulo só para leitor de tela (invisível)', pl.estado === 'saved' && pl.icone === '#i-check' && pl.rotulo === 'Salvo' && pl.rotuloW <= 1 && /salvo/i.test(pl.aria) && !pl.banner, JSON.stringify(pl));
    t(L + 'o botão é redondo e tem alvo ≥ 40 px', pl.w >= 40 && pl.h >= 40 && Math.abs(pl.w - pl.h) <= 2, JSON.stringify([pl.w, pl.h]));
    const reduzP = await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
    await nuvem('syncing', 0); await p.waitForTimeout(250);
    pl = await pil();
    t(L + 'sincronizando: seta que gira', pl.estado === 'syncing' && pl.icone === '#i-refresh' && pl.busy && (reduzP || pl.anim === 'sync-spin'), JSON.stringify(pl));
    await nuvem('saved', 0); await p.waitForTimeout(250);
    pl = await pil();
    t(L + 'voltou a salvo: o check se desenha (animação de traço)', pl.estado === 'saved' && (reduzP || pl.anim === 'sync-check'), JSON.stringify(pl));
    await p.evaluate(() => { document.getElementById('sync-pill').firstElementChild.setAttribute('data-marca', '1'); window.dispatchEvent(new Event('ng-sync')); });
    await p.waitForTimeout(200);
    t(L + 'atualizar sem mudar de estado não redesenha o ícone (a animação não repete)', await p.evaluate(() => document.getElementById('sync-pill').firstElementChild.getAttribute('data-marca') === '1'));
    await nuvem('offline', 1); await p.waitForTimeout(250);
    pl = await pil();
    t(L + 'sem conexão: nuvem cortada', pl.estado === 'offline' && pl.icone === '#i-cloud-off' && !pl.banner, JSON.stringify(pl));
    await nuvem('pending', 2); await p.waitForTimeout(250);
    pl = await pil();
    t(L + 'pendente: nuvem (âmbar), sem banner', pl.estado === 'pending' && pl.icone === '#i-cloud' && !pl.banner, JSON.stringify(pl));
    await nuvem('erro', 2); await p.waitForTimeout(250);
    pl = await pil();
    t(L + 'erro: ícone de alerta e banner com "Tentar de novo"', pl.estado === 'erro' && pl.icone === '#i-alert' && pl.banner && /2 alterações/.test(pl.bannerTx), JSON.stringify(pl));
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
    const bt = await p.evaluate(() => { const x = document.getElementById('erro-banner-retry').getBoundingClientRect(); return { h: Math.round(x.height), ok: x.width > 0 && x.right <= innerWidth + 0.5 }; });
    t(L + 'botão do banner com alvo ≥ 44 px e dentro da tela', bt.h >= 44 && bt.ok, JSON.stringify(bt));
    await p.evaluate(() => { window.__sync.cliques = 0; }); await p.click('#erro-banner-retry'); await p.waitForTimeout(300);
    t(L + '"Tentar de novo" do banner manda sincronizar', (await p.evaluate(() => window.__sync.cliques)) === 1);
    await p.evaluate(() => { window.__sync.cliques = 0; }); await p.click('#sync-pill'); await p.waitForTimeout(300);
    t(L + 'tocar na pílula em erro também tenta de novo', (await p.evaluate(() => window.__sync.cliques)) === 1);
    await nuvem('saved', 0); await p.waitForTimeout(250);
    t(L + 'salvou: o banner some sozinho', !(await pil()).banner);
    // banner de falha de carregamento (mesma peça, outra origem)
    let acao = 0;
    await p.evaluate(() => { window.__acao = 0; window.__ngTest.mostraBannerErro('carga', 'Não consegui carregar todos os seus dados.', () => { window.__acao++; }); });
    pl = await pil();
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
    await p.click('#erro-banner-retry'); await p.waitForTimeout(150);
    t(L + 'banner de falha de carregamento aparece em qualquer tela e chama a ação', pl.banner && /carregar/.test(pl.bannerTx) && (await p.evaluate(() => window.__acao)) === 1, JSON.stringify(pl));
    await nuvem('saved', 0); await p.waitForTimeout(250);
    t(L + 'um "salvo" não esconde o banner de carregamento (origens separadas)', (await pil()).banner);
    await p.evaluate(() => window.__ngTest.escondeBannerErro('carga'));
    t(L + 'esconder o banner de carregamento', !(await pil()).banner);
    t(L + 'sem erros de JS', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  await b.close();
  console.log('\n' + ok + ' passaram, ' + bad + ' falharam'); process.exit(bad ? 1 : 0);
})();
