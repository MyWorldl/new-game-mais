// Tema claro padrão (ng-modular-169; etapa 2 da migração: apoio e destaque secundário): good/warn/crit da camada base :root precisam de 4,5:1
// para o texto do chip (cor sobre 16% da própria cor) sobre as superfícies claras.
// Uso: node semantica-claro.js   (não precisa de servidor)
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); };
const i = html.indexOf('@layer legacy{');
const bloco = html.slice(i, html.indexOf('}', html.indexOf(':root{', i)));
const v = (n) => { const m = bloco.match(new RegExp('--' + n + ':\\s*(#[0-9a-fA-F]{6})')); return m && m[1]; };
const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const lum = (c) => { const [r, g, b] = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (f, b, a) => f.map((x, k) => Math.round(x * a + b[k] * (1 - a)));
const fundos = { branco: '#ffffff', bg: v('bg') };
t('camada base lida', !!bloco && !!v('bg') && !!v('good'));
for (const n of ['good', 'warn', 'crit']) {
  const cor = v(n);
  for (const [fn, fh] of Object.entries(fundos)) {
    const f = rgb(fh), c = rgb(cor), r = ratio(c, mix(c, f, 0.16));
    t(`${n} ${cor} sobre ${fn} >= 4,5:1`, r >= 4.5, r.toFixed(2));
  }
}
// etapa 2 da migração: as cores de apoio e o destaque secundário do claro são usados como texto/traço, então precisam de 4,5:1 sobre as superfícies claras
for (const n of ['teal', 's-blue', 's-orange', 's-aqua', 's-yellow', 's-magenta', 's-violet']) {
  const cor = v(n);
  for (const [fn, fh] of Object.entries(fundos)) { const r = ratio(rgb(cor), rgb(fh)); t(`${n} ${cor} sobre ${fn} >= 4,5:1`, r >= 4.5, r.toFixed(2)); }
}
t('valores iguais aos dos temas pastel', v('good') === '#126a2f' && v('warn') === '#7d5000' && v('crit') === '#a8211a');
console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
