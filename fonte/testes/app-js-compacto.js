// ng-modular-188: o app.js publicado sai sem espaços e quebras de linha (--minify-whitespace), mas com os mesmos nomes de função. Uso: node app-js-compacto.js [url]
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = path.join(__dirname, '..', '..', 'site');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 200) : '')); };
const f = fs.readdirSync(dir).find(n => /^app\.[0-9a-f]{10}\.js$/.test(n));
t('existe o app.<hash>.js publicado', !!f, f);
const js = fs.readFileSync(path.join(dir, f), 'utf8'), gz = zlib.gzipSync(js, { level: 9 }).length / 1024;
const linhas = js.split('\n').length;
t('compacto: menos de 200 linhas(era ~16 mil)', linhas < 200, linhas + ' linhas');
t('gzip abaixo de 235 KB (era 242 KB)', gz < 235, gz.toFixed(1) + ' KB');
t('os nomes de função continuam (nada de renomear)', ['function showTabAnimated', 'function iniciaSessaoTreino', 'function statsMes', 'function renderHojeRegistros'].every(n => js.includes(n)));
t('sem erro de sintaxe ao carregar como script', (() => { try { new Function(js); return true; } catch (e) { return String(e).slice(0, 120); } })() === true);
console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
