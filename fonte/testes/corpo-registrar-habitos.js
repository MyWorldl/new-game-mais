// PR-27: o painel Hábitos do cartão Registrar (Corpo) tem as medidas do protótipo (Corpo.dc.html): ícones no segmentado, seletor Hoje/Ontem, três campos com ícone,
// botão de 48 px e o mapa dos últimos 7 dias dentro do cartão. Uso: node corpo-registrar-habitos.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const AGORA = new Date('2026-11-11T10:00:00');
async function mk(b, w, habitos) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark' });
  await c.clock.setFixedTime(AGORA);
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  await p.evaluate(async ([habitos]) => {
    const db = await window.claude.use('db');
    const perfil = { nomeCompleto: 'Teste', nomeUsuario: 'teste.cr', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario' };
    await db.doc('config/perfil').set(perfil);
    await db.doc('medicoes/' + '2026-11-01').set({ data: '2026-11-01', pesoKg: 82 });
    for (const [d, h] of habitos) await db.doc('checkins/' + d).set({ data: d, dia: 'seg', concluido: false, hab: h });
  }, [habitos]);
  await p.reload(); await p.waitForTimeout(1800);
  await p.evaluate(() => { document.getElementById('tab-corpo').click(); document.querySelector('[data-reg=habitos]').click(); }); await p.waitForTimeout(900);
  return { c, p };
}
(async () => {
  const b = await chromium.launch();
  const dia = n => iso(AGORA.getTime() - n * 864e5);
  const HAB = [[dia(0), { sono: 7.5, passos: 9000 }], [dia(2), { sono: 7, passos: 8100, cardio: 30 }], [dia(3), { sono: 6.5, cardio: 20 }], [dia(5), { sono: 7, passos: 6000 }]];
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await mk(b, w, HAB);
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    const m = await p.evaluate(() => {
      const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)], cs = e => getComputedStyle(e);
      const muted = (() => { const e = document.createElement('i'); e.style.color = 'var(--muted)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
      const soft = (() => { const e = document.createElement('i'); e.style.color = 'var(--ink-soft)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
      const acc = (() => { const e = document.createElement('i'); e.style.color = 'var(--accent)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
      const bx = e => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, t: Math.round(r.top + scrollY) }; };
      const segs = qa('#reg-seg > button'), dseg = q('#hab-dia-seg'), dbs = qa('#hab-dia-seg > button');
      const lab = qa('#form-habitos .field-row:not(.hab-dia) .field-ic-group > label'), inp = qa('#form-habitos .field-row:not(.hab-dia) .field-ic-wrap input');
      const sub = q('#form-habitos > button[type=submit]'), mapa = q('#reg-habitos #hab-mapa');
      return {
        segIc: segs.map(s => !!s.querySelector('svg.ic')), segTxt: segs.map(s => s.textContent.trim().replace(/\s+/g, ' ')),
        intro: [cs(q('#reg-habitos .hab-intro')).fontSize, cs(q('#reg-habitos .hab-intro')).lineHeight, cs(q('#reg-habitos .hab-intro')).color === soft],
        dseg: [bx(dseg).h, cs(dseg).borderRadius, cs(dseg).paddingTop, dbs.map(x => bx(x).h), dbs.map(x => x.textContent), dbs.map(x => x.getAttribute('aria-pressed')), cs(dbs[0]).backgroundColor === acc, cs(dbs[0]).borderRadius, cs(dbs[0]).fontSize, cs(dbs[0]).fontWeight, cs(dbs[1]).color === soft],
        hint: [cs(q('#hab-janela')).fontSize, cs(q('#hab-janela')).color === muted],
        dataOculta: cs(q('#form-habitos .field-row.hab-dia')).display === 'none',
        lab: lab.map(l => [l.textContent.trim(), !!l.querySelector('svg.ic'), cs(l).fontSize, cs(l).fontWeight, cs(l).textTransform, cs(l).flexDirection, cs(l).color === soft]),
        inp: inp.map(i => [bx(i).h, cs(i).fontSize, cs(i).fontWeight, /Barlow/.test(cs(i).fontFamily), cs(i).borderRadius]),
        linha: [...new Set(inp.slice(0, 3).map(i => bx(i).t))].length === 1, larg: inp.slice(0, 3).map(i => bx(i).w),
        sub: [bx(sub).h, bx(sub).w, cs(sub).fontSize, cs(sub).fontWeight, cs(sub).boxShadow, bx(q('#form-habitos')).w],
        pane: [cs(q('#reg-habitos')).rowGap, cs(q('#form-habitos')).columnGap],
        mapa: !!mapa, mapaBorda: mapa && cs(mapa).borderTopWidth, mapaPad: mapa && cs(mapa).paddingTop,
        tit: q('#hab-mapa .hmap-t').textContent.replace(/\s+/g, ' ').trim(), titCs: [cs(q('#hab-mapa .hmap-t')).fontSize, cs(q('#hab-mapa .hmap-t')).fontWeight, cs(q('#hab-mapa .hmap-t')).textTransform],
        tip: !!q('#hab-mapa .hmap-t button.info-tip[data-tip=hab]'),
        rows: qa('#hab-mapa .hrow').length, cel: qa('#hab-mapa .hcl').length, hrowIc: qa('#hab-mapa .hrow .hl svg.ic').length,
        cell: bx(q('#hab-mapa .hcl')), hhd: bx(q('#hab-mapa .hhd')).h, gapMapa: cs(q('#hab-mapa .hmap')).rowGap,
        cartaoSemMapa: !q('#habitos-card .hmap'), cartaoDia: !!q('#habitos-card .hab-det summary'),
        ordem: [q('#reg-habitos .hab-intro'), dseg, q('#h-sono'), sub, mapa].map(e => e.getBoundingClientRect().top).every((v, i, a) => !i || v >= a[i - 1]),
        sw: document.documentElement.scrollWidth - innerWidth
      };
    });
    t(L + 'segmentado Medição/Hábitos com ícone (régua e lua) ao lado do texto', m.segIc.join() === 'true,true' && /^Medição$/.test(m.segTxt[0]) && /^Hábitos/.test(m.segTxt[1]), JSON.stringify([m.segIc, m.segTxt]));
    t(L + 'texto de introdução: 13 px, entrelinha 1,5, cor do texto suave', m.intro[0] === '13px' && m.intro[1] === '19.5px' && m.intro[2], JSON.stringify(m.intro));
    t(L + 'seletor do dia: caixa de 52 px (recuo 3, cantos 12), dois botões de 44 px, "Hoje · 11 nov" ativo em cor de destaque (cantos 9, 13 px/600)', Math.abs(m.dseg[0] - 52) <= 0.5 && m.dseg[1] === '12px' && m.dseg[2] === '3px' && m.dseg[3].every(h => h >= 43.5) && m.dseg[4].join('|') === 'Hoje · 11 nov|Ontem · 10 nov' && m.dseg[5].join() === 'true,false' && m.dseg[6] && m.dseg[7] === '9px' && m.dseg[8] === '13px' && m.dseg[9] === '600' && m.dseg[10], JSON.stringify(m.dseg));
    t(L + 'dica da janela em 12 px, cor muted; o campo de data fica oculto por trás do seletor', m.hint[0] === '12px' && m.hint[1] && m.dataOculta, JSON.stringify([m.hint, m.dataOculta]));
    t(L + 'rótulos com ícone (lua, pegadas, coração, gota), 13 px/600, sem caixa alta, ícone ao lado do texto', m.lab.length === 4 && m.lab.every(l => l[1] && l[2] === '13px' && l[3] === '600' && l[4] === 'none' && l[5] === 'row' && l[6]) && m.lab.map(l => l[0]).join('|') === 'Sono (h)|Passos|Cárdio (min)|Água (L)', JSON.stringify(m.lab));
    t(L + 'sono, passos e cárdio na mesma linha; campos de 48 px, Barlow Condensed 20/600, cantos 12', m.linha && m.inp.every(i => i[0] >= 47.5 && i[0] <= 50 && i[1] === '20px' && i[2] === '600' && i[3] && i[4] === '12px'), JSON.stringify([m.linha, m.larg, m.inp[0]]));
    t(L + 'botão Salvar hábitos do dia: largura toda, 48 px, 15 px/700, sem sombra', m.sub[0] >= 47.5 && Math.abs(m.sub[1] - m.sub[5]) <= 1 && m.sub[2] === '15px' && m.sub[3] === '700' && m.sub[4] === 'none', JSON.stringify(m.sub));
    t(L + 'espaço de 14 px entre os blocos', m.pane[0] === '14px', JSON.stringify(m.pane));
    t(L + 'mapa dos últimos 7 dias dentro do cartão Registrar: filete em cima, 12 px de recuo, título 13 px/600 sem caixa alta e "?" à direita', m.mapa && m.mapaBorda === '1px' && m.mapaPad === '12px' && /^Últimos 7 dias · 4 de 7 registrados\s*\?$/.test(m.tit) && m.titCs[0] === '13px' && m.titCs[1] === '600' && m.titCs[2] === 'none' && m.tip, JSON.stringify([m.mapaBorda, m.mapaPad, m.tit, m.titCs, m.tip]));
    t(L + 'mapa: 3 linhas com ícone × 7 células quadradas e 12 px de espaço', m.rows === 3 && m.cel === 21 && m.hrowIc === 3 && Math.abs(m.cell.w - m.cell.h) <= 1 && m.gapMapa === '12px', JSON.stringify([m.rows, m.cel, m.hrowIc, m.cell, m.gapMapa]));
    t(L + 'ordem: introdução, seletor do dia, campos, Salvar e mapa; "Seus hábitos" já não repete o mapa e guarda o dia a dia', m.ordem && m.cartaoSemMapa && m.cartaoDia, JSON.stringify([m.ordem, m.cartaoSemMapa, m.cartaoDia]));
    t(L + 'sem rolagem lateral', m.sw <= 0, m.sw);
    // comportamento: escolher "Ontem" muda o dia, preenche os campos daquele dia e salva nele
    await p.click('#hab-dia-seg [data-hab-dia="1"]'); await p.waitForTimeout(400);
    const o = await p.evaluate(() => ({ v: document.getElementById('h-data').value, on: [...document.querySelectorAll('#hab-dia-seg > button')].map(x => x.getAttribute('aria-pressed')).join(), sono: document.getElementById('h-sono').value }));
    t(L + 'escolher "Ontem": o campo de data vira 10 nov, o botão marca e os campos vêm vazios (ontem sem registro)', o.v === '2026-11-10' && o.on === 'false,true' && o.sono === '', JSON.stringify(o));
    await p.fill('#h-sono', '8'); await p.click('#form-habitos button[type=submit]'); await p.waitForTimeout(600);
    const g = await p.evaluate(() => { const s = __ngTest.state().checkins; return { ontem: s['2026-11-10'] && s['2026-11-10'].hab, hoje: s['2026-11-11'] && s['2026-11-11'].hab }; });
    t(L + 'salvar com "Ontem" marcado grava só em 10 nov (hoje fica como estava)', g.ontem && g.ontem.sono === 8 && g.hoje && g.hoje.sono === 7.5, JSON.stringify(g));
    t(L + 'o mapa passa a contar 5 de 7 registrados', /5 de 7 registrados/.test(await p.textContent('#hab-mapa .hmap-t')));
    await c.close();
  }
  { const { c, p } = await mk(b, 390, []);
    const e = await p.evaluate(() => ({ tit: document.querySelector('#hab-mapa .hmap-t').textContent, cel: document.querySelectorAll('#hab-mapa .hcl').length, l0: document.querySelectorAll('#hab-mapa .hcl.l0').length }));
    t('sem hábitos: o mapa continua no cartão, com 0 de 7 e as 21 células vazias', /0 de 7 registrados/.test(e.tit) && e.cel === 21 && e.l0 === 21, JSON.stringify(e));
    await c.close(); }
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
