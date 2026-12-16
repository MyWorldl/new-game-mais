// Lint de innerHTML: toda atribuição de HTML que concatena valores sem passar por escapeHtml/textContent precisa estar na lista
// aprovada (innerhtml-baseline.json). Linha nova que concatena e não escapa FALHA; ou escape o valor, ou (se o valor é do próprio app,
// como ícone ou número) acrescente a linha à lista com `node innerhtml-lint.js --atualizar` e explique no PR.
// Uso: node innerhtml-lint.js   |   node innerhtml-lint.js --atualizar
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const raiz = path.join(__dirname, '..');
const arquivos = ['app.html']
  .concat(fs.readdirSync(path.join(raiz, 'visual')).filter(f => f.endsWith('.js')).sort().map(f => 'visual/' + f))
  .concat(fs.readdirSync(path.join(raiz, 'cardapio')).filter(f => f.endsWith('.js')).sort().map(f => 'cardapio/' + f));
const ATRIB = /(innerHTML|outerHTML)\s*\+?=|insertAdjacentHTML\(/;
const CONCATENA = /\+\s*[A-Za-z_$][\w$.\[\]()]*\s*(\+|;|\)|,|$)|\$\{/;
const ESCAPA = /escapeHtml|esc\(|escHtml|safeText|textContent/;
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const achadas = [];
for (const f of arquivos) {
  fs.readFileSync(path.join(raiz, f), 'utf8').split('\n').forEach((l, i) => {
    if (ATRIB.test(l) && CONCATENA.test(l) && !ESCAPA.test(l)) achadas.push({ f, n: i + 1, id: h(l.trim()), t: l.trim().slice(0, 90) });
  });
}
const arq = path.join(__dirname, 'innerhtml-baseline.json');
if (process.argv.includes('--atualizar')) {
  const o = {}; achadas.forEach(a => { (o[a.f] = o[a.f] || {})[a.id] = a.t; });
  fs.writeFileSync(arq, JSON.stringify(o, null, 2) + '\n'); console.log('lista atualizada: ' + achadas.length + ' linhas'); process.exit(0);
}
const base = JSON.parse(fs.readFileSync(arq, 'utf8'));
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
const novas = achadas.filter(a => !(base[a.f] && base[a.f][a.id]));
t('nenhuma atribuição nova de HTML concatena valor sem escapar (' + achadas.length + ' linhas conferidas)', novas.length === 0,
  novas.map(a => a.f + ':' + a.n + ' ' + a.t).join(' | '));
const orfas = []; Object.keys(base).forEach(f => Object.keys(base[f]).forEach(id => { if (!achadas.some(a => a.f === f && a.id === id)) orfas.push(f + ' ' + base[f][id]); }));
t('lista aprovada sem linhas que já não existem (rode --atualizar)', orfas.length === 0, orfas.join(' | '));
// prova de que o detector funciona: uma linha de exemplo precisa ser pega, e a escapada não
const ex1 = 'el.innerHTML = "<b>" + nome + "</b>";', ex2 = 'el.innerHTML = "<b>" + escapeHtml(nome) + "</b>";';
t('detector pega concatenação sem escape', ATRIB.test(ex1) && CONCATENA.test(ex1) && !ESCAPA.test(ex1));
t('detector aceita concatenação com escapeHtml', !(ATRIB.test(ex2) && CONCATENA.test(ex2) && !ESCAPA.test(ex2)));
console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
