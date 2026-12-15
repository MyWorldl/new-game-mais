// Varredura de texto cortado: percorre todas as abas e sub-abas a 360 px com letra a 130% e acusa texto que o CSS esconde
// (overflow hidden / ellipsis) e placeholders que não cabem no campo. Uso: node texto-cortado.js http://localhost:8791 [--lista]
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 700) : '')); };
const varre = () => {
  const res = [];
  const rolavel = e => { for (let a = e.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if ((o === 'auto' || o === 'scroll') && a.scrollWidth > a.clientWidth + 1 && a.clientWidth < innerWidth - 8) return true; } return false; };
  const cv = document.createElement('canvas').getContext('2d');
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (!e.offsetParent && cs.position !== 'fixed') continue;
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const r = e.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2) continue;   // sr-only e afins
    if (e.closest('[hidden],[inert],.sr-only')) continue;
    const nome = (e.id ? '#' + e.id : '.' + String(e.className).split(/\s+/)[0]) + ' ' + e.tagName.toLowerCase();
    if (e.matches('input[placeholder],textarea[placeholder]') && !e.value) {
      cv.font = cs.font; const larg = cv.measureText(e.getAttribute('placeholder')).width;
      const util = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (larg > util + 1) res.push(['placeholder', e.getAttribute('placeholder'), Math.round(util), Math.round(larg), nome]);
      continue;
    }
    const txt = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) ? e.textContent.trim().replace(/\s+/g, ' ') : null;
    if (!txt) {   // contêiner que esconde filhos com texto (ex.: seletor de períodos, grupo de botões)
      if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && e.tagName !== 'svg' && !e.closest('svg') && !rolavel(e)) {
        const er = e.getBoundingClientRect();
        for (const d of e.querySelectorAll('*')) {
          const ds = getComputedStyle(d); if (ds.display === 'none' || ds.visibility === 'hidden' || d.closest('svg,[hidden],.sr-only')) continue;
          if (!d.textContent.trim() || rolavel(d)) continue;
          const dr = d.getBoundingClientRect(); if (dr.width <= 2) continue;
          if (dr.right > er.right + 1.5 || dr.left < er.left - 1.5) { res.push(['filho cortado', d.textContent.trim().replace(/\s+/g, ' ').slice(0, 50), Math.round(er.right), Math.round(dr.right), nome]); break; }
        }
      }
      continue;
    }
    // o texto (medido pelo próprio intervalo) passa da borda do ancestral que recorta (ex.: botão de seletor com nowrap dentro de .seg com overflow hidden)
    { const rg = document.createRange(); rg.selectNodeContents(e); const tr = rg.getBoundingClientRect();
      if (tr.width > 2) for (let a = e; a && a !== document.body; a = a.parentElement) {
        const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll') break; if (o !== 'hidden' && o !== 'clip') continue;
        if (rolavel(a)) break; const ar = a.getBoundingClientRect(); if (ar.height < 6 || ar.width < 60) break;   // recolhido (details fechado, animação de altura)
        if (tr.right > ar.right + 1.5 || tr.left < ar.left - 1.5) res.push(['fora do recorte', txt.slice(0, 60), Math.round(ar.right), Math.round(tr.right), nome]);
        break;
      } }
    const corta = cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.textOverflow === 'ellipsis';
    if (corta && e.scrollWidth > e.clientWidth + 1 && !rolavel(e)) res.push(['cortado', txt.slice(0, 60), e.clientWidth, e.scrollWidth, nome]);
    if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 1) res.push(['linhas', txt.slice(0, 60), e.clientHeight, e.scrollHeight, nome]);
  }
  return res;
};
(async () => {
  const b = await chromium.launch(); const lista = process.argv.includes('--lista');
  const achados = new Map(); const erros = [];
  for (const aba of ['painel', 'treino', 'dieta', 'corpo', 'perfil']) {
    // uma página nova por aba: a varredura de uma aba não pode mexer no estado da seguinte
    const { c, p } = await abre(b, 360, 'dark', true);
    await p.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:130%}'); document.adoptedStyleSheets = [sh]; });
    await p.evaluate(a => document.getElementById('tab-' + a).click(), aba); await p.waitForTimeout(1300);
    const subs = await p.evaluate(() => [...document.querySelectorAll('[id^="subtab-"]')].filter(e => e.offsetParent).map(e => e.id));
    for (const s of [null, ...subs]) {
      if (s) { await p.evaluate(i => document.getElementById(i).click(), s); await p.waitForTimeout(900); }
      const r = await p.evaluate(varre);
      for (const x of r) { const k = x.join('|'); if (!achados.has(k)) achados.set(k, aba + (s ? '/' + s.replace('subtab-', '') : '')); }
    }
    erros.push(...p.errs); await c.close();
  }
  if (lista) for (const [k, v] of achados) console.log('  ' + v.padEnd(26) + k);
  t('nenhum texto cortado nem placeholder que não cabe (360 px, letra 130%)', achados.size === 0, [...achados].map(([k, v]) => v + ' ' + k).join(' ;; '));
  t('sem erros de JS', erros.length === 0, erros.join('|'));
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
