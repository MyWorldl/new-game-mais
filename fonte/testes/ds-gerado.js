// Etapa 1: os valores das famílias migradas (hoje: superfícies e texto) em app.html e visual-v2.css
// têm de bater com fonte/ds/tokens.json. Sem navegador. Uso: node ds-gerado.js
const { spawnSync } = require('child_process'); const path = require('path'); const fs = require('fs');
const gera = path.join(__dirname, '..', 'ds', 'gera-temas.mjs');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); };
const r = spawnSync('node', [gera, '--check'], { encoding: 'utf8' });
t('app.html e visual-v2.css em sincronia com tokens.json', r.status === 0, (r.stderr || '').trim().split('\n')[0]);
const marcas = ['app.html', 'visual/visual-v2.css'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').match(/\/\*ds:[a-z0-9-]+:[a-z0-9-]+\*\//g) || []).flat();
const temas = new Set(marcas.flatMap((m) => m.split(':')[2].replace('*/', '').split('+')));
t('os 9 temas do app e a camada base do claro têm trecho gerado', temas.size === 10 && temas.has('claro'), [...temas].join(','));
console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
