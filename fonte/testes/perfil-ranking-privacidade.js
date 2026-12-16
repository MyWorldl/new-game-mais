// PR-41: Perfil igual ao protótipo (Perfil.dc.html), parte final: cartão "Ranking e privacidade" (texto, pílula de situação, botão Sair/Voltar ao ranking,
// nota de rodapé) e o atalho "Peso, cintura, quadril e pescoço ficam em Corpo." como cartão azul clicável com seta, que leva à aba Corpo.
// Uso: node perfil-ranking-privacidade.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 420) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1600);
    const snap = () => p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect();
      const card = q('#perfil-rk-card'), chip = q('#perfil-rk-chip'), tg = q('#perfil-rk-toggle'), cl = q('#perfil-corpo-link');
      const hints = [...card.querySelectorAll('.hint')].map(x => x.textContent.trim());
      return {
        h2: card.querySelector('h2').textContent, st: q('#perfil-rk-status').textContent, hints,
        chip: chip.textContent, chipS: chip.dataset.s, chipH: Math.round(rr(chip).height), tg: tg.textContent, tgH: Math.round(rr(tg).height), tgDis: tg.disabled,
        mesmaLinha: Math.abs((rr(chip).top + rr(chip).height / 2) - (rr(tg).top + rr(tg).height / 2)) < 4,
        ordem: rr(card).top < rr(cl).top && rr(card).bottom <= rr(cl).top,
        link: { tag: cl.tagName, txt: cl.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(rr(cl).height), w: Math.round(rr(cl).width), cardW: Math.round(rr(card).width), chev: !!cl.querySelector('.callout-chev'), borda: cs(cl).borderTopColor, pad: cs(cl).paddingLeft },
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    const a = await snap();
    t(L + 'cartão: título, texto de situação e as duas notas', a.h2 === 'Ranking e privacidade' && /Você está no ranking/.test(a.st) && a.hints.length === 2 && /18 anos ou mais\. Sair apaga os seus números dele\./.test(a.hints[1]), JSON.stringify([a.h2, a.st, a.hints]));
    t(L + 'pílula "Aparece no ranking" (28 px) e botão "Sair do ranking" (≥ 44 px), lado a lado quando cabe', a.chip === 'Aparece no ranking' && a.chipS === 'dentro' && a.chipH === 28 && a.tg === 'Sair do ranking' && a.tgH >= 44 && (w < 390 || a.mesmaLinha), JSON.stringify(a));
    t(L + 'atalho para Corpo é um botão azul com seta, ≥ 56 px, depois do cartão, na largura do cartão', a.link.tag === 'BUTTON' && /^Peso, cintura, quadril e pescoço ficam em Corpo\.$/.test(a.link.txt) && a.link.chev && a.link.h >= 56 && Math.abs(a.link.w - a.link.cardW) <= 2 && a.ordem, JSON.stringify(a.link));
    t(L + 'sem rolagem horizontal', a.over <= 0, a.over);
    // sair do ranking
    await p.evaluate(() => document.getElementById('perfil-rk-toggle').click()); await p.waitForTimeout(600);
    const s = await snap();
    const toast = await p.evaluate(() => { const e = document.getElementById('toast'); return { txt: e.innerText.replace(/\s+/g, ' ').trim(), des: !!e.querySelector('.toast-act') }; });
    const salvo = await p.evaluate(async () => { const db = await window.claude.use('db'); const d = await db.doc('config/settings').get(); return !!(d.exists && d.data().rankingOculto); });
    t(L + 'Sair do ranking: pílula vira "Fora do ranking", botão vira "Voltar ao ranking", config guarda rankingOculto', s.chip === 'Fora do ranking' && s.chipS === 'fora' && s.tg === 'Voltar ao ranking' && salvo, JSON.stringify([s.chip, s.tg, salvo]));
    t(L + 'aviso com "Desfazer" aparece', /Você saiu do ranking/.test(toast.txt) && toast.des, JSON.stringify(toast));
    t(L + 'texto da situação acompanha ("fora do ranking")', /fora do ranking/.test(s.st), s.st);
    const cfg = await p.evaluate(() => document.getElementById('cfg-ranking').checked);
    t(L + 'interruptor de Configurações acompanha o botão do Perfil', cfg === false, cfg);
    await p.evaluate(() => document.querySelector('#toast .toast-act').click()); await p.waitForTimeout(600);
    const u = await snap();
    t(L + 'Desfazer devolve ao ranking', u.chipS === 'dentro' && u.tg === 'Sair do ranking' && await p.evaluate(async () => { const db = await window.claude.use('db'); const d = await db.doc('config/settings').get(); return !(d.exists && d.data().rankingOculto); }), JSON.stringify([u.chip, u.tg]));
    // menor de 18
    await p.evaluate(async () => { const db = await window.claude.use('db'); const d = await db.doc('config/perfil').get(); await db.doc('config/perfil').set(Object.assign({}, d.data(), { idade: 16 })); });
    await p.reload(); await p.waitForTimeout(1800); await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1200);
    const m = await snap();
    t(L + 'menor de 18: pílula "Indisponível", botão desativado e texto avisa', m.chip === 'Indisponível' && m.chipS === 'menor' && m.tgDis && /só para maiores de 18 anos/.test(m.st), JSON.stringify([m.chip, m.tgDis, m.st]));
    await p.evaluate(async () => { const db = await window.claude.use('db'); const d = await db.doc('config/perfil').get(); await db.doc('config/perfil').set(Object.assign({}, d.data(), { idade: 30 })); });
    await p.reload(); await p.waitForTimeout(1800); await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1200);
    // atalho Corpo
    await p.evaluate(() => document.getElementById('perfil-corpo-link').click()); await p.waitForTimeout(900);
    t(L + 'atalho leva à aba Corpo', await p.evaluate(() => !document.getElementById('view-corpo').hidden && document.getElementById('tab-corpo').getAttribute('aria-selected') === 'true'));
    if (axeSrc) {
      await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(800);
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const out = []; for (const id of ['perfil-rk-card', 'perfil-corpo-link']) { const r = await axe.run(document.getElementById(id), { runOnly: ['wcag2a', 'wcag2aa'] }); r.violations.forEach(x => out.push(id + ' ' + x.id + ': ' + x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' ; '))); } return out; });
      t(L + 'axe sem violações no cartão e no atalho', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
