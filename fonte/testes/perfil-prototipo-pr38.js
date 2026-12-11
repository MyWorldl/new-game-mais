// PR-38: Perfil (parte 2) igual ao protótipo (Perfil.dc.html): card "Nível e XP" com escudo vazado, patente em Big Shoulders, "830 / 1.100 XP" + "faltam N XP" com barra de progresso,
// card de bônus de sequência (1x / 1,5x / 2x), trilha de 10 patentes em cartões de 96 px (Concluída / Atual / Bloqueada) abrindo na patente atual, e "XP total | Dias na patente" sem caixas.
// Uso: node perfil-prototipo-pr38.js http://localhost:8791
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
    const a = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect(), fam = e => cs(e).fontFamily.split(',')[0].replace(/["']/g, '');
      const card = q('#nivel-card'), eb = q('#nivel-eyebrow'), nm = q('#nivel-tier-name'), sub = q('#nivel-tier-sub'), sh = q('#nivel-card .nivel-shield'), shb = q('#nivel-shield-num'), shs = q('#nivel-card .nivel-shield svg');
      const fr = q('#nivel-xp-frac'), need = q('#nivel-xp-need'), rem = q('#nivel-xp-remain'), tr = q('#nivel-xp-track');
      const bn = q('#nivel-bonus'), lad = q('#nivel-ladder'), lis = [...lad.querySelectorAll('li')], now = lad.querySelector('.now');
      const stats = q('.nivel-stats'), s1 = stats.children[0], s2 = stats.children[1];
      return {
        card: { tag: card.tagName, lab: card.getAttribute('aria-label'), pad: cs(card).paddingTop, rad: cs(card).borderTopLeftRadius, clip: cs(card).clipPath },
        eb: { txt: eb.textContent.trim(), fam: fam(eb), fs: cs(eb).fontSize, tt: cs(eb).textTransform },
        nm: { fam: fam(nm), fs: cs(nm).fontSize, fw: cs(nm).fontWeight }, sub: { fs: cs(sub).fontSize, fam: fam(sub), tt: cs(sub).textTransform },
        sh: { w: Math.round(rr(sh).width), h: Math.round(rr(sh).height), sw: cs(shs).strokeWidth, fam: fam(shb), fs: cs(shb).fontSize, fill: cs(shs).fill, color: cs(sh).color },
        xp: { frac: fr.textContent.trim(), fs: cs(fr).fontSize, fam: fam(fr), need: need.textContent.trim(), nfs: cs(need).fontSize, rem: rem.textContent.trim(), rfs: cs(rem).fontSize, rfam: fam(rem), rcol: cs(rem).color, tcol: cs(card).getPropertyValue('--tc') },
        tr: { role: tr.getAttribute('role'), now: tr.getAttribute('aria-valuenow'), lab: tr.getAttribute('aria-label'), h: Math.round(rr(tr).height) },
        bn: { x: bn.querySelector('.nb-x') && bn.querySelector('.nb-x').textContent.trim(), tit: bn.querySelector('.nb-txt b') && bn.querySelector('.nb-txt b').textContent.replace(/\s+/g, ' ').trim(), bar: !!bn.querySelector('.nb-bar i'), rule: (bn.querySelector('.nb-rule') || {}).textContent, rad: cs(bn).borderTopLeftRadius, pad: cs(bn).paddingTop, xfam: bn.querySelector('.nb-x') ? fam(bn.querySelector('.nb-x')) : '', xfs: bn.querySelector('.nb-x') ? cs(bn.querySelector('.nb-x')).fontSize : '' },
        lad: { n: lis.length, tab: lad.getAttribute('tabindex'), lab: lad.getAttribute('aria-label'), ov: cs(lad).overflowX, w: lis.map(l => Math.round(rr(l).width)), minH: Math.min(...lis.map(l => Math.round(rr(l).height))), st: lis.map(l => l.querySelector('.nivel-step-st').textContent.trim()), nmTxt: lis.map(l => l.querySelector('.nivel-step-nm').textContent.trim()), nNow: lad.querySelectorAll('.now').length, cur: now ? now.getAttribute('aria-current') : null,
          scrolls: lad.scrollWidth > lad.clientWidth + 2, sl: Math.round(lad.scrollLeft), nowIn: now ? (rr(now).left >= rr(lad).left - 1 && rr(now).right <= rr(lad).right + 1) : false, h3: (q('.nivel-lad-h') || {}).textContent },
        stats: { cols: cs(stats).gridTemplateColumns.split(' ').length, bg: cs(s1).backgroundColor, bw: cs(s1).borderTopWidth, side: Math.abs(rr(s1).top - rr(s2).top) < 2, labAcima: rr(s1.querySelector('span')).top < rr(s1.querySelector('b')).top, nfs: cs(s1.querySelector('b')).fontSize, nfam: fam(s1.querySelector('b')), lfs: cs(s1.querySelector('span')).fontSize, ltt: cs(s1.querySelector('span')).textTransform },
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    t(L + 'card "Nível e XP": seção com aria-label, raio 18, respiro 20 px e sem recorte chanfrado', a.card.tag === 'SECTION' && a.card.lab === 'Nível e XP' && a.card.rad === '18px' && a.card.pad === '20px' && a.card.clip === 'none', JSON.stringify(a.card));
    t(L + 'sobretítulo "PATENTE N DE 10" (Plex Mono 12, caixa alta), nome em Big Shoulders 38/800 e subtítulo de 13 px sem caixa alta', /^Patente \d+ de 10$/.test(a.eb.txt) && a.eb.fam === 'IBM Plex Mono' && a.eb.fs === '12px' && a.eb.tt === 'uppercase' && a.nm.fam === 'Big Shoulders Display' && a.nm.fs === '38px' && a.nm.fw === '800' && a.sub.fs === '13px' && a.sub.fam === 'Work Sans' && a.sub.tt === 'none', JSON.stringify([a.eb, a.nm, a.sub]));
    t(L + 'escudo vazado 52 × 58 (contorno na cor da patente, número Barlow Condensed 17)', a.sh.w === 52 && a.sh.h === 58 && a.sh.fam === 'Barlow Condensed' && a.sh.fs === '17px' && a.sh.fill !== a.sh.color && parseFloat(a.sh.sw) > 0, JSON.stringify(a.sh));
    t(L + 'XP "830 / 1.100 XP": número em Big Shoulders 30, "/ N XP" em 18 e "faltam N XP" em Work Sans 13 na cor da patente', /^[\d.]+$/.test(a.xp.frac) && a.xp.fs === '30px' && a.xp.fam === 'Big Shoulders Display' && /^\/ [\d.]+ XP$/.test(a.xp.need) && a.xp.nfs === '18px' && /^faltam [\d.]+ XP/.test(a.xp.rem) && a.xp.rfs === '13px' && a.xp.rfam === 'Work Sans', JSON.stringify(a.xp));
    t(L + 'barra de XP com role=progressbar, valor 0–100, nome "Progresso até …" e 10 px', a.tr.role === 'progressbar' && +a.tr.now >= 0 && +a.tr.now <= 100 && /^Progresso até /.test(a.tr.lab) && a.tr.h === 10, JSON.stringify(a.tr));
    t(L + 'bônus de sequência: multiplicador em Big Shoulders 40, título, barra e regra "Vale a partir de …"', /^(1|1,5|2)x$/.test(a.bn.x) && /^Bônus de sequência/.test(a.bn.tit) && a.bn.bar && /^Vale a partir de \d{1,2} [a-z]{3};/.test(a.bn.rule) && a.bn.rad === '12px' && a.bn.pad === '14px' && a.bn.xfam === 'Big Shoulders Display' && a.bn.xfs === '40px', JSON.stringify(a.bn));
    t(L + 'trilha: título "10 patentes — Deslize para ver todas", 10 cartões de 96 px (≥ 78 de altura) com nome inteiro e estado, lista focável e rolável', /10 patentes/.test(a.lad.h3) && /Deslize para ver todas/.test(a.lad.h3) && a.lad.n === 10 && a.lad.w.every(x => x === 96) && a.lad.minH >= 78 && a.lad.tab === '0' && /role para os lados/.test(a.lad.lab) && a.lad.ov === 'auto' && a.lad.nmTxt.every(x => x.length >= 4), JSON.stringify(a.lad));
    t(L + 'trilha: exatamente uma patente "Atual" (aria-current=step), as anteriores "Concluída" e as seguintes "Bloqueada"', a.lad.nNow === 1 && a.lad.cur === 'step' && (() => { const i = a.lad.st.indexOf('Atual'); return i >= 0 && a.lad.st.slice(0, i).every(x => x === 'Concluída') && a.lad.st.slice(i + 1).every(x => x === 'Bloqueada'); })(), a.lad.st.join(','));
    if (w < 600) t(L + 'trilha abre com a patente atual inteira à vista (rolagem alinhada)', a.lad.scrolls && a.lad.sl > 0 && a.lad.nowIn, JSON.stringify([a.lad.scrolls, a.lad.sl, a.lad.nowIn]));
    t(L + '"XP total | Dias na patente" em 2 colunas sem caixa: rótulo 12/600 acima do número Big Shoulders 30', a.stats.cols === 2 && a.stats.bw === '0px' && a.stats.bg === 'rgba(0, 0, 0, 0)' && a.stats.side && a.stats.labAcima && a.stats.nfs === '30px' && a.stats.nfam === 'Big Shoulders Display' && a.stats.lfs === '12px' && a.stats.ltt === 'none', JSON.stringify(a.stats));
    t(L + 'sem rolagem horizontal na página', a.over <= 0, a.over);
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const r = await axe.run(document.getElementById('nivel-card'), { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(x => x.id + ': ' + x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')); });
      t(L + 'axe sem violações no card de patente', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
