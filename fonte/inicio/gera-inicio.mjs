// Gera site/inicio.html (página de apresentação, antes do login) a partir de fonte/inicio/inicio.template.html e site/novidades.html (histórico completo) a partir de novidades.template.html.
// As atualizações vêm de fonte/inicio/novidades.json, a fonte única: daqui saem a lista da página e a linha "Novidade" da tela de entrada do app (em ng-nuvem.js).
// Saída estática (sem JavaScript para montar a lista), então o texto já está no HTML na primeira resposta. Uso: node gera-inicio.mjs <pasta site>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(process.argv[2] || path.join(aqui, '../../site'));

// A lista completa de atualizações mora em fonte/inicio/novidades.json (a mais recente primeiro). O app só baixa a versão mais recente,
// gravada aqui por este script entre /*NOV*/ e /*FIM*/ em site/ng-nuvem.js (a tela de entrada mostra só "v61" e o título).
const NOV = JSON.parse(fs.readFileSync(path.join(aqui, 'novidades.json'), 'utf8'));
if (!Array.isArray(NOV) || !NOV.length) throw new Error('novidades.json vazio');
for (const n of NOV) if (!n.v || !n.data || !n.titulo || !Array.isArray(n.itens) || !n.itens.length) throw new Error('versão incompleta em novidades.json: ' + JSON.stringify(n.v));
const arqNuvem = path.join(site, 'ng-nuvem.js');
const nuvem = fs.readFileSync(arqNuvem, 'utf8');
const rx = /\/\*NOV\*\/[\s\S]*?\/\*FIM\*\//;
if (!rx.test(nuvem)) throw new Error('marcas /*NOV*/ ... /*FIM*/ não encontradas em ng-nuvem.js');
const nuvemNova = nuvem.replace(rx, () => '/*NOV*/{ v: ' + JSON.stringify(NOV[0].v) + ', titulo: ' + JSON.stringify(NOV[0].titulo) + ' }/*FIM*/');
if (nuvemNova !== nuvem) fs.writeFileSync(arqNuvem, nuvemNova);

const ROTULO = { novo: 'Novo', melhoria: 'Melhoria', correcao: 'Correção' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const versao = (v) => esc(String(v).replace('ng-modular-', 'Versão '));
const itens = (n) => '<ul class="nov-itens">' + n.itens.map((i) => {
  if (!ROTULO[i.t]) throw new Error('tipo de item desconhecido: ' + i.t);
  return '<li><span class="nov-tag nov-' + i.t + '">' + ROTULO[i.t] + '</span><span class="nov-x">' + esc(i.x) + '</span></li>';
}).join('') + '</ul>';

const n0 = NOV[0];
const atualDe = (n, h) => '<article class="nov-atual" aria-labelledby="nov-t0">'
  + '<p class="nov-meta"><span class="nov-selo">Mais recente</span> ' + versao(n.v) + ' · ' + esc(n.data) + '</p>'
  + '<' + h + ' id="nov-t0">' + esc(n.titulo) + '</' + h + '>' + itens(n) + '</article>';
const detalhe = (n) => '<details class="nov-ant"><summary><span class="nov-sv">' + versao(n.v) + '</span><span class="nov-st">' + esc(n.titulo) + '</span><span class="nov-sd">' + esc(n.data) + '</span></summary>' + itens(n) + '</details>';
// Na apresentação ficam só a mais recente e as 5 anteriores (o HTML não cresce a cada versão); o histórico completo vai para novidades.html.
const VISIVEIS = 5, ant = NOV.slice(1);
let anteriores = ant.slice(0, VISIVEIS).map(detalhe).join('\n');
if (ant.length > VISIVEIS) anteriores += '\n<p class="nov-hist"><a class="nov-hist-link" href="novidades.html">Ver o histórico completo (' + NOV.length + ' versões)</a></p>';
const link = '<a class="novo-link" href="#atualizacoes"><span class="novo-t">Novidade</span><span class="novo-x">' + esc(n0.titulo) + '</span><span class="novo-seta" aria-hidden="true">›</span></a>';

let html = fs.readFileSync(path.join(aqui, 'inicio.template.html'), 'utf8');
const troca = (marca, valor) => { if (!html.includes(marca)) throw new Error('marca ausente no modelo: ' + marca); html = html.replace(marca, () => valor); };
troca('<!--NOVIDADE_LINK-->', link);
troca('<!--NOVIDADE_ATUAL-->', atualDe(n0, 'h3'));
troca('<!--NOVIDADES_ANTERIORES-->', anteriores);
troca('<!--ANTERIORES_TOTAL-->', String(Math.min(VISIVEIS, ant.length)));
fs.writeFileSync(path.join(site, 'inicio.html'), html);

// Histórico completo: a versão mais recente em destaque e todas as outras em <details> (HTML estático, sem JavaScript).
let hist = fs.readFileSync(path.join(aqui, 'novidades.template.html'), 'utf8');
const trocaH = (marca, valor) => { if (!hist.includes(marca)) throw new Error('marca ausente no modelo de novidades: ' + marca); hist = hist.replace(marca, () => valor); };
trocaH('<!--NOVIDADE_ATUAL-->', atualDe(n0, 'h2'));
trocaH('<!--NOVIDADES_ANTERIORES-->', ant.map(detalhe).join('\n'));
trocaH('<!--ANTERIORES_TOTAL-->', String(ant.length));
fs.writeFileSync(path.join(site, 'novidades.html'), hist);
console.log('ok inicio.html', Buffer.byteLength(html), 'bytes; novidades.html', Buffer.byteLength(hist), 'bytes;', NOV.length, 'versões; mais recente', n0.v);
