// Dieta (Fase 6): anel de calorias/macros, refeições com ícone e fatia do dia, troca de dia suave. Uso: node dieta-v3.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const { abreCardapio } = require('./cardapio-ajuda.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const irDieta = async p => { await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(2200); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); await irDieta(p);
    const r = await p.evaluate(() => {
      const a = document.getElementById('dieta-anel');
      const arcos = [...a.querySelectorAll('.da-arco')].map(e => parseFloat(e.getAttribute('stroke-dasharray')));
      const g = [...a.querySelectorAll('.da-lista li')].map(li => ({ n: li.querySelector('.da-n').textContent, g: parseInt(li.querySelector('b').textContent, 10), pc: parseInt(li.querySelector('.da-pc').textContent, 10) }));
      const centro = a.querySelector('.da-centro b').textContent.replace(/\D/g, '');
      const sw = [...a.querySelectorAll('.da-sw')].map(e => getComputedStyle(e).backgroundColor);
      const r = a.getBoundingClientRect();
      return { vis: getComputedStyle(a).display !== 'none', arcos, g, centro, sw, h2: (document.getElementById('dieta-calc-h') || {textContent:''}).textContent.trim(), esc: document.documentElement.scrollWidth <= innerWidth, w: r.width, anelW: a.querySelector('.da-anel').getBoundingClientRect().width };
    });
    t(w + ': cartão do anel visível com meta em kcal', r.vis && r.centro.length >= 3, r.centro);
    t(w + ': 3 arcos somam ~100% (com folgas entre eles)', Math.abs(r.arcos.reduce((s, x) => s + x, 0) - 100) < 4.5, r.arcos.join(','));
    t(w + ': legenda tem proteína, carboidrato e gordura em g + %', r.g.length === 3 && r.g.map(x => x.n).join() === 'Proteína,Carboidrato,Gordura' && r.g.every(x => x.g > 0 && x.pc > 0), JSON.stringify(r.g));
    t(w + ': percentuais da legenda somam 100 (±1)', Math.abs(r.g.reduce((s, x) => s + x.pc, 0) - 100) <= 1, r.g.map(x => x.pc).join('+'));
    // Polimento das telas (Dieta): um cartão só "Calorias e macros", tabela por macro com g por dia e total, "Como calculamos" recolhível, Meta de peso + Ritmo real juntos
    t(w + ': o cartão se chama "Calorias e macros" e contém objetivo, anel, tabela e indicadores', r.h2 === 'Calorias e macros', r.h2);
    const pol = await p.evaluate(() => {
      const card = document.getElementById('dieta-calc');
      const th = [...card.querySelectorAll('.mxt thead th')].map(e => e.textContent.trim());
      const linhas = [...card.querySelectorAll('#macro-table tr')].map(tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, ' ').trim()));
      const kcalLinhas = linhas.reduce((s, l) => s + parseInt(l[3].replace(/\D/g, ''), 10), 0);
      const tot = parseInt(document.getElementById('macro-total').textContent.replace(/\D/g, ''), 10);
      const centro = parseInt(card.querySelector('.da-centro b').textContent.replace(/\D/g, ''), 10);
      const pcAnel = [...card.querySelectorAll('.da-lista .da-pc')].map(e => parseInt(e.textContent, 10));
      const pcTab = [...card.querySelectorAll('#macro-table .pr small')].map(e => parseInt(e.textContent, 10));
      const gAnel = [...card.querySelectorAll('.da-lista b')].map(e => parseInt(e.textContent, 10));
      const gTab = linhas.map(l => parseInt(l[1], 10));
      const det = document.getElementById('dieta-como');
      const cards = [...document.querySelectorAll('#view-dieta > section.card')].filter(e => e.offsetParent).map(e => e.querySelector('h2').textContent.trim());
      const meta = document.getElementById('dieta-meta');
      return { th, n: linhas.length, kcalLinhas, tot, centro, pcAnel, pcTab, gAnel, gTab, detAberto: det.open, detInd: det.querySelectorAll('#dieta-stats .indic-item, #dieta-stats .stat').length, sum: document.getElementById('dieta-calc-sum').textContent, cards,
        metaH3: meta && [...meta.querySelectorAll('h2,h3')].map(e => e.textContent.trim()), tabW: card.querySelector('.mxt').scrollWidth <= card.querySelector('.mxt').clientWidth + 1, barras: card.querySelectorAll('.mxt .pb i').length };
    });
    t(w + ': tabela com Macro, g por dia, g por kg e kcal', pol.th.join('|') === 'Macro|g por dia|g por kg|kcal' && pol.n === 3, JSON.stringify(pol.th));
    t(w + ': total "Meta base por dia" = kcal do anel e soma das linhas (±3)', pol.tot === pol.centro && Math.abs(pol.kcalLinhas - pol.tot) <= 3, pol.tot + '/' + pol.centro + '/' + pol.kcalLinhas);
    t(w + ': Metas explica que o Cardápio ajusta a base entre dia de treino e de folga', await p.evaluate(() => { const n = document.getElementById('macro-nota'); return !!n && n.offsetParent && /dia de treino fica um pouco acima/.test(n.textContent) && /^base de .* kcal\/dia$/.test(document.getElementById('macro-hint').textContent) && /^Meta base por dia$/.test(document.querySelector('.mxt tfoot td').textContent.trim()); }));
    t(w + ': % e gramas da tabela são os mesmos do anel', pol.pcAnel.join() === pol.pcTab.join() && pol.gAnel.join() === pol.gTab.join() && pol.barras === 3, JSON.stringify(pol));
    t(w + ': "Como calculamos" começa fechado e guarda os 3 indicadores', !pol.detAberto && pol.detInd === 3 && /^TDEE .* kcal$/.test(pol.sum), JSON.stringify([pol.detAberto, pol.detInd, pol.sum]));
    t(w + ': Metas tem 2 cartões (Calorias e macros; Meta de peso com Ritmo real) e a tabela cabe sem rolar', pol.cards.join('|') === 'Calorias e macros|Meta de peso' && pol.metaH3 && pol.metaH3.includes('Ritmo real do peso') && pol.tabW, JSON.stringify([pol.cards, pol.metaH3, pol.tabW]));
    t(w + ': 3 cores de legenda distintas (nunca só cor: há nome e valor)', new Set(r.sw).size === 3 && !r.sw.includes('rgba(0, 0, 0, 0)'), r.sw.join('|'));
    // a Dieta abre em Metas (anel e objetivo); as refeições ficam em Cardápio
    const alvo = await p.evaluate(() => (document.body.innerText.match(/2\.954/g) || []).length);
    await abreCardapio(p, { espera: 1500 });
    Object.assign(r, await p.evaluate(() => {
      const meals = [...document.querySelectorAll('.cdp-meal')];
      return { nM: meals.length, ic: meals.map(m => !!m.querySelector('.cdp-em[aria-hidden="true"]')), pct: meals.map(m => parseInt(m.querySelector('.cdp-share-txt').textContent, 10)), barras: meals.map(m => parseFloat(m.querySelector('.cdp-share-bar i').style.width)) };
    }));
    t(w + ': 5 refeições, todas com emoji decorativo (PR-35)', r.nM === 5 && r.ic.every(Boolean), r.ic.join());
    t(w + ': fatias das refeições somam 100% (±2) e barra = texto', Math.abs(r.pct.reduce((s, x) => s + x, 0) - 100) <= 2 && r.pct.every((x, i) => x === Math.round(r.barras[i])), r.pct.join('+'));
    t(w + ': sem rolagem horizontal e anel ≥ 120 px', r.esc && r.anelW >= 120, r.anelW);
    t(w + ': sem erro de console', p.errs.length === 0, p.errs.join(' | '));
    if (w === 390) {
      // meta do anel = kcal do app (mesmo valor exibido no cartão de objetivo)
      t('390: meta exibida no anel aparece também no cartão de objetivo (mesma conta)', alvo >= 2, alvo);
      // troca de dia: classe cdp-troca aplicada e removida
      const f = await p.evaluate(async () => {
        const btns = [...document.querySelectorAll('[data-cdp="dia"]')];
        const alvoBtn = btns.find(x => x.getAttribute('aria-pressed') !== 'true') || btns[0];
        alvoBtn.click();
        const reg = document.querySelector('[data-r="refeicoes"]');
        const durante = reg.classList.contains('cdp-troca');
        const anim = getComputedStyle(reg.querySelector('.cdp-meal')).animationName;
        await new Promise(r => setTimeout(r, 900));
        return { n: btns.length, durante, anim, depois: reg.classList.contains('cdp-troca'), pressed: alvoBtn.getAttribute('aria-pressed'), nM: document.querySelectorAll('.cdp-meal').length };
      });
      t('390: 7 botões de dia', f.n === 7, f.n);
      t('390: trocar o dia anima as refeições (cdp-entra) e limpa a classe depois', f.durante && /cdp-entra/.test(f.anim) && !f.depois, JSON.stringify(f));
      t('390: refeições continuam 5 após a troca e o botão do dia fica pressionado', f.nM === 5 && f.pressed === 'true', JSON.stringify(f));
      // anel não repete animação ao voltar à aba
      const rep = await p.evaluate(async () => {
        document.getElementById('tab-painel').click(); await new Promise(r => setTimeout(r, 300));
        document.getElementById('tab-dieta').click(); await new Promise(r => setTimeout(r, 150));
        return document.getElementById('dieta-anel').classList.contains('da-anim');
      });
      t('390: animação do anel não repete ao voltar à aba', rep === false, rep);
      await p.screenshot({ path: process.env.SP + '/f6-dieta-390.png' });
      await p.evaluate(() => document.getElementById('dieta-anel').scrollIntoView());
    }
    await c.close();
  }
  // movimento reduzido: sem animação
  {
    const c = await b.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto((process.argv[2] || 'http://localhost:8791') + '/index.html'); await p.waitForTimeout(1200);
    await p.evaluate(async () => { const db = await window.claude.use('db'); await db.doc('config/perfil').set({ nomeCompleto: 'T', nomeUsuario: 't.f6', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', criadoEm: new Date().toISOString().slice(0, 10) }); await db.doc('medicoes/' + new Date().toISOString().slice(0, 10)).set({ pesoKg: 80, cinturaCm: 85 }); });
    await p.reload(); await p.waitForTimeout(1500); await irDieta(p); await abreCardapio(p, { espera: 1500 });
    const m = await p.evaluate(async () => {
      const svg = document.querySelector('#dieta-anel .da-anel svg'); const an = svg ? getComputedStyle(svg).animationName : 'x';
      document.querySelector('[data-cdp="dia"]:not([aria-pressed="true"])').click();
      const mm = getComputedStyle(document.querySelector('.cdp-meal')).animationName;
      return { an, mm };
    });
    t('movimento reduzido: anel e refeições sem animação', m.an === 'none' && m.mm === 'none', JSON.stringify(m));
    t('movimento reduzido: sem erro de console', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // estado vazio: sem perfil/peso o anel fica oculto
  {
    const c = await b.newContext({ viewport: { width: 390, height: 900 } });
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto((process.argv[2] || 'http://localhost:8791') + '/index.html'); await p.waitForTimeout(1500); await irDieta(p);
    const v = await p.evaluate(() => { const a = document.getElementById('dieta-anel'); return { disp: getComputedStyle(a).display, vazio: a.innerHTML.trim() === '' }; });
    t('sem dados: anel oculto e sem conteúdo (não mostra números inventados)', v.disp === 'none' && v.vazio, JSON.stringify(v));
    t('sem dados: sem erro de console', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // axe nas 5 paletas/modos
  if (axeSrc) {
    const { c, p } = await abre(b, 390, 'dark');
    for (const k of ['lima', 'violeta', 'ouro', 'roxo', 'azul']) {
      await p.evaluate(k => { const el = document.documentElement, pastel = k === 'roxo' || k === 'azul'; if (pastel) { el.dataset.game = 'off'; el.dataset.tema = k; el.removeAttribute('data-paleta'); } else { el.dataset.game = 'on'; el.removeAttribute('data-tema'); if (k === 'lima') el.removeAttribute('data-paleta'); else el.setAttribute('data-paleta', k); } }, k);
      await irDieta(p); await p.waitForTimeout(800);
      if (!(await p.evaluate(() => typeof axe !== 'undefined'))) await p.evaluate(axeSrc);
      const res = await p.evaluate(async () => { const r = await axe.run(document.getElementById('view-dieta'), { runOnly: ['color-contrast', 'aria-allowed-attr', 'button-name', 'aria-valid-attr-value'] }); return r.violations.flatMap(x => x.nodes.map(n => x.id + ' ' + n.target.join(' '))); });
      t('axe AA na Dieta em ' + k, res.length === 0, res.slice(0, 3).join(' | '));
    }
    await c.close();
  } else t('axe disponível', false, 'axe-core não encontrado em $SP/axe');
  await b.close();
  console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
