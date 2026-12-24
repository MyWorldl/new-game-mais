// ng-modular-195: nenhuma função de primeiro nível do app.html fica sem uso e as falhas de verdade vão para o Diagnóstico. Uso: node codigo-vivo.js
const fs = require('fs'), path = require('path'); const F = path.join(__dirname, '..');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); };
const app = fs.readFileSync(path.join(F, 'app.html'), 'utf8'); const le = (d, re) => fs.readdirSync(path.join(F, d)).filter(f => re.test(f)).map(f => fs.readFileSync(path.join(F, d, f), 'utf8')).join('\n');
const tudo = app + le('visual', /\.(js|py)$/) + le('.', /\.py$/) + le('../site', /^(ng-|bff-).*\.js$/);
const conta = {}; for (const w of tudo.match(/[A-Za-z_$][\w$]*/g)) conta[w] = (conta[w] || 0) + 1;
const nomes = [...app.matchAll(/^(?:async )?function ([\w$]+)\(/gm)].map(m => m[1]); const mortas = nomes.filter(n => conta[n] === 1);
t('mais de 300 funções lidas', nomes.length > 300, nomes.length); t('nenhuma função de primeiro nível sem uso', mortas.length === 0, mortas.join(' '));
for (const c of ['wakeSync()', 'atualizaAvisoSerie()', 'c.run()', 'f()']) t('falha de ' + c + ' vai para o Diagnóstico', !app.includes('try{ ' + c + '; }catch(e){}'));
console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
