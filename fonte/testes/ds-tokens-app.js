// Etapa 0 da migração para o design system: o que o app calcula (getComputedStyle) tem de ser
// igual ao que o design system define, tema por tema. Rede de segurança das etapas seguintes.
// Uso: node ds-tokens-app.js http://localhost:8791
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
const ds = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ds', 'tokens.json'), 'utf8'));
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); };

// tema do sistema -> atributos do app em <html>. O tema "claro" do sistema não tem equivalente no app
// (o app sempre define data-game ou data-tema), então fica de fora.
const TEMAS = {
  lima: { 'data-game': 'on' },
  violeta: { 'data-game': 'on', 'data-paleta': 'violeta' },
  ouro: { 'data-game': 'on', 'data-paleta': 'ouro' },
  'azul-claro': { 'data-tema': 'azul', 'data-modo': 'claro' }, 'azul-escuro': { 'data-tema': 'azul', 'data-modo': 'escuro' },
  'rosa-claro': { 'data-tema': 'rosa', 'data-modo': 'claro' }, 'rosa-escuro': { 'data-tema': 'rosa', 'data-modo': 'escuro' },
  'roxo-claro': { 'data-tema': 'roxo', 'data-modo': 'claro' }, 'roxo-escuro': { 'data-tema': 'roxo', 'data-modo': 'escuro' },
};
// nome no sistema -> nome no app, quando diferem
const NOME = { 'accent-2': 'teal', 'accent-2-soft': 'teal-soft', 'accent-fg': 'accent-fg' };
for (const c of ['blue', 'orange', 'aqua', 'yellow', 'magenta', 'violet']) NOME['support-' + c] = 's-' + c;
for (let i = 1; i <= 10; i++) NOME['tier-' + i] = 't' + i;
// Divergências CONHECIDAS e decididas (o teste exige que continuem exatamente assim até a etapa que as resolve).
const CONHECIDAS = { 'dur-fast': ['dur-1', '120ms', '120ms'], 'dur-base': ['dur-2', '220ms', '200ms'], 'dur-slow': ['dur-3', '420ms', '300ms'] }; // etapa 3
// tokens do sistema sem variável equivalente no app hoje (ou que o app calcula de outro modo)
const IGNORA = new Set(['ease-out', 'ease-spring', 'gutter']);
// o sistema define accent-fg (accent como texto) nos temas escuros do jogo como alias de accent; o app ainda não define --accent-fg ali (etapa 1 ou 2 adiciona)
const SEM_VARIAVEL_NO_APP = { 'accent-fg': ['lima', 'violeta', 'ouro'] };

const norm = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 360, height: 780 } });
  p.on('pageerror', (e) => t('sem erro de página', false, e.message));
  await p.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); } catch (e) {} });
  await p.goto(URL_); await p.waitForTimeout(1500);
  const ler = (attrs, nomes) => p.evaluate(([attrs, nomes]) => {
    const r = document.documentElement;
    for (const a of r.getAttributeNames()) if (a.startsWith('data-')) r.removeAttribute(a);
    for (const [a, v] of Object.entries(attrs)) r.setAttribute(a, v);
    const cs = getComputedStyle(r); const o = {}; for (const n of nomes) o[n] = cs.getPropertyValue('--' + n).trim(); return o;
  }, [attrs, nomes]);

  const cores = ds.color.tokens.filter((x) => typeof x.value === 'object');
  const constantes = [...ds.color.tokens.filter((x) => typeof x.value === 'string'), ...ds.spacing.tokens, ...ds.radius.tokens, ...(ds.layout ? ds.layout.tokens : [])];
  const nomesApp = [...new Set([...cores, ...constantes].map((x) => NOME[x.name] || x.name).concat(Object.values(CONHECIDAS).map((x) => x[0])))];
  t('tokens.json do sistema lido', cores.length >= 25 && constantes.length > 20, cores.length + ' cores por tema, ' + constantes.length + ' constantes');

  let comparados = 0;
  for (const [tema, attrs] of Object.entries(TEMAS)) {
    const app = await ler(attrs, nomesApp); await p.waitForTimeout(30);
    const falhas = [];
    for (const x of cores) {
      let dv = x.value[tema]; if (!dv) continue;
      if (dv.startsWith('{')) dv = x.value[tema].slice(1, -1) && null; // alias (focus = accent): tratado abaixo
      if (dv === null) { if ((SEM_VARIAVEL_NO_APP[x.name] || []).includes(tema)) { if (app[NOME[x.name] || x.name] !== '') falhas.push(x.name + ' agora existe no app em ' + tema + ': atualize SEM_VARIAVEL_NO_APP'); comparados++; continue; } const alvo = app[NOME[x.name] || x.name], ac = app.accent; if (norm(alvo) !== norm(ac)) falhas.push(x.name + ' (alias de accent) ds=accent app=' + alvo); comparados++; continue; }
      if (IGNORA.has(x.name)) continue;
      const av = app[NOME[x.name] || x.name]; comparados++;
      if (norm(av) !== norm(dv)) falhas.push(`${x.name} ds=${dv} app=${av || '(vazio)'}`);
    }
    t(`tema ${tema}: cores iguais às do sistema`, falhas.length === 0, falhas.slice(0, 6).join(' | '));
  }
  // constantes (iguais em todos os temas): conferidas no tema lima
  const app0 = await ler(TEMAS.lima, nomesApp); const f2 = [];
  for (const x of constantes) {
    if (IGNORA.has(x.name) || CONHECIDAS[x.name]) continue;
    const av = app0[NOME[x.name] || x.name]; if (av === '' || av === undefined) { f2.push(x.name + ' (sem variável no app)'); continue; }
    if (norm(av) !== norm(x.value)) f2.push(`${x.name} ds=${x.value} app=${av}`);
  }
  t('constantes (espaços, raios, camadas, patentes, ouro, chama) iguais', f2.length === 0, f2.slice(0, 8).join(' | '));
  // divergências conhecidas ainda exatamente como decididas
  const dur = ds.duration.tokens; const f3 = [];
  for (const [nome, [vapp, vds, vappEsperado]] of Object.entries(CONHECIDAS)) {
    const d = dur.find((x) => x.name === nome); if (!d || d.value !== vds) f3.push(nome + ' no sistema mudou: ' + (d && d.value));
    if (norm(app0[vapp]) !== vappEsperado) f3.push(nome + ' no app não é mais ' + vappEsperado + ': ' + app0[vapp] + ' (se a etapa 3 foi feita, atualize CONHECIDAS)');
  }
  t('tempos de animação: divergência conhecida (etapa 3) inalterada', f3.length === 0, f3.join(' | '));
  t('comparou valores suficientes', comparados > 200, comparados + ' pares cor x tema');
  await b.close(); console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
