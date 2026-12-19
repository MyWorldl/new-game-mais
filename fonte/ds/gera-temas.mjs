// Etapa 1 da migração para o design system: os valores de cor das famílias migradas deixam de ser
// escritos à mão e passam a vir de fonte/ds/tokens.json. Em app.html e visual/visual-v2.css, cada trecho
// entre /*ds:<familia>:<tema>*/ e /*ds:fim*/ tem os valores reescritos a partir do sistema (só o valor; o
// resto do CSS, a ordem e a cascata não mudam).
// Uso: node gera-temas.mjs          reescreve os arquivos
//      node gera-temas.mjs --check  só confere (sai com 1 se algo estiver fora de sincronia)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url));
const ds = JSON.parse(fs.readFileSync(path.join(aqui, 'tokens.json'), 'utf8'));
const checar = process.argv.includes('--check');
const ARQUIVOS = ['../app.html', '../visual/visual-v2.css'].map((f) => path.join(aqui, f));
// família -> nomes das variáveis do APP (o sistema às vezes usa outro nome: ver NOME)
const FAMILIAS = {
  superficie: ['bg', 'surface', 'surface-2', 'line', 'line-strong', 'rest', 'ink', 'ink-soft', 'muted'],
  destaque: ['accent', 'accent-ink', 'accent-soft', 'accent-fg'],
  claro: ['bg', 'surface', 'surface-2', 'line', 'line-strong', 'rest', 'ink', 'ink-soft', 'muted', 'accent', 'accent-ink', 'accent-soft', 'good', 'warn', 'crit', 'viz-1', 'viz-2', 'viz-3', 'teal', 'teal-soft', 's-blue', 's-orange', 's-aqua', 's-yellow', 's-magenta', 's-violet', 'accent-2-ink', 's-green', 'medal-1', 'medal-2', 'medal-3'],
  estados: ['good', 'warn', 'crit', 'viz-1', 'viz-2', 'viz-3', 'teal', 'teal-soft', 's-blue', 's-orange', 's-aqua', 's-yellow', 's-magenta', 's-violet', 'accent-2-ink', 's-green', 'medal-1', 'medal-2', 'medal-3'],
};
// variáveis que o app só define em alguns temas (accent-fg existe só nos pastel): se estiverem no trecho, são geradas; se não, tudo bem
const OPCIONAIS = new Set(['accent-fg', 'good', 'warn', 'crit', 'viz-1', 'viz-2', 'viz-3', 'teal', 'teal-soft', 's-blue', 's-orange', 's-aqua', 's-yellow', 's-magenta', 's-violet', 'accent-2-ink', 's-green', 'medal-1', 'medal-2', 'medal-3']);
// um trecho pode valer para vários temas ("lima+violeta+ouro"): só se gera a variável cujo valor for o mesmo em todos eles; as que diferem são sobrescritas por tema em outro trecho
const NOME_DS = {}; // nome no app -> nome no sistema
for (const [dsNome, app] of Object.entries({ 'accent-2': 'teal', 'accent-2-soft': 'teal-soft' })) NOME_DS[app] = dsNome;
for (const c of ['blue', 'orange', 'aqua', 'yellow', 'magenta', 'violet', 'green']) NOME_DS['s-' + c] = 'support-' + c;
const tok = Object.fromEntries(ds.color.tokens.map((t) => [t.name, t]));
let erros = 0, trocas = 0;
const re = /\/\*ds:([a-z0-9-]+):([a-z0-9-]+)\*\/([\s\S]*?)\/\*ds:fim\*\//g;
for (const arq of ARQUIVOS) {
  const antes = fs.readFileSync(arq, 'utf8');
  const depois = antes.replace(re, (todo, fam, tema, corpo) => {
    const nomes = FAMILIAS[fam]; if (!nomes) { console.error(`${path.basename(arq)}: família desconhecida "${fam}"`); erros++; return todo; }
    const novo = corpo.replace(/--([a-z0-9-]+):\s*([^;]+);/g, (m, nome, valor) => {
      if (!nomes.includes(nome)) return m;
      const t = tok[NOME_DS[nome] || nome]; const temas = tema.split('+');
      const vs = temas.map((x) => (t && typeof t.value === 'object' ? t.value[x] : undefined));
      if (vs.some((x) => !x)) { console.error(`${path.basename(arq)}: o sistema não tem --${nome} no tema ${tema}`); erros++; return m; }
      if (new Set(vs).size > 1) return m; // difere entre os temas do trecho: gerada no trecho de cada tema
      const v = vs[0];
      if (v !== valor.trim()) trocas++;
      return `--${nome}:${v};`;
    });
    for (const n of nomes) if (fam !== 'claro' && !OPCIONAIS.has(n) && !new RegExp('--' + n + ':').test(novo)) { console.error(`${path.basename(arq)} (${tema}): falta --${n} no trecho`); erros++; }
    return `/*ds:${fam}:${tema}*/${novo}/*ds:fim*/`;
  });
  if (depois !== antes) { if (checar) { console.error(`${path.basename(arq)} fora de sincronia com tokens.json (rode: node fonte/ds/gera-temas.mjs)`); erros++; } else fs.writeFileSync(arq, depois); }
}
console.log(checar ? (erros ? 'FALHA' : 'ok: app em sincronia com o sistema') : `gerado (${trocas} valores atualizados)`);
process.exit(erros ? 1 : 0);
