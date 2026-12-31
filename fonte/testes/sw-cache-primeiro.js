// ng-modular-165: o service worker abre o app do aparelho (cache primeiro), atualiza reaproveitando o que não mudou e guarda a versão anterior.
// Sobe o próprio servidor com uma CÓPIA do site e registra cada requisição. Uso: node sw-cache-primeiro.js [urlIgnorada]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ng-sw-'));
  fs.cpSync(process.env.SITE_DIR || path.join(__dirname, '..', '..', 'site'), tmp, { recursive: true });
  let log = [];
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); log.push(p); if (p === '/') p = '/index.html';
    const f = path.join(tmp, p);
    if (!f.startsWith(tmp) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nao'); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(f));   // no-store: o cache HTTP não "ajuda" o teste
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const U = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  await ctx.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) {} });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const vers = () => (fs.readFileSync(path.join(tmp, 'sw.js'), 'utf8').match(/VERSAO = "([^"]+)"/) || [])[1];
  const publica = (v) => {   // publica uma "versão nova": troca VERSAO e deixa uma marca no HTML; o resto (arquivos com hash) continua igual
    const swf = path.join(tmp, 'sw.js'); fs.writeFileSync(swf, fs.readFileSync(swf, 'utf8').replace(/VERSAO = "[^"]+"/, 'VERSAO = "ng-modular-' + v + '"'));
    const ix = path.join(tmp, 'index.html'); fs.writeFileSync(ix, fs.readFileSync(ix, 'utf8').replace(/<!--marca-\d+-->/g, '') + '<!--marca-' + v + '-->');
  };
  const pegaMarca = () => p.evaluate(async () => { const h = await (await fetch('./index.html?x=' + Math.random(), { cache: 'no-store' })).text(); return (/<!--(marca-\d+)-->/.exec(h) || [])[1] || null; });
  publica(9001);
  await p.goto(U); await p.evaluate(async () => { await navigator.serviceWorker.ready; }); await p.waitForTimeout(2500);
  await p.reload(); await p.waitForTimeout(1500);
  t('página controlada pelo service worker', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const nomes = fs.readdirSync(tmp);
  const hash = nomes.filter(n => /^(app|dados|cardapio|mapa)\.[0-9a-f]{10}\.(js|css)$/.test(n));
  t('o site tem os 5 arquivos com hash (app.js, app.css, dados, cardápio, mapa)', hash.length === 5, hash.join());
  // 1) segunda abertura: nada de rede para o HTML nem para os arquivos do app
  log = []; await p.goto(U); await p.waitForTimeout(2500);
  const pedidos = log.filter(x => x !== '/sw.js');
  t('abrir de novo não pede à rede o HTML, os scripts nem o CSS (só confere o sw.js)', pedidos.filter(x => x === '/' || x === '/index.html' || /\.(js|css)$/.test(x)).length === 0, pedidos.join(' '));
  t('o app abre (aba Hoje presente e script do app rodando)', await p.evaluate(() => !!document.getElementById('tab-painel') && typeof window.claude === 'object'));
  // 2) sem internet
  await ctx.setOffline(true); await p.goto(U); await p.waitForTimeout(1500);
  t('sem internet: abre do aparelho', await p.evaluate(() => !!document.getElementById('tab-painel') && typeof window.claude === 'object'));
  const off2 = await p.goto(U + 'index.html?utm=1').then(r => r && r.status()).catch(() => 0);
  t('sem internet: /index.html?parâmetro também abre (ignora a busca)', off2 === 200 && await p.evaluate(() => !!document.getElementById('tab-painel')), off2);
  await ctx.setOffline(false);
  // 3) versão nova: só o que mudou é baixado
  await p.goto(U); await p.waitForTimeout(800);
  const versaoAntes = await p.evaluate(async () => (await caches.keys()).sort());
  await p.mouse.click(3, 3);   // ng-modular-213: sem nenhum toque a versão nova entraria sozinha; aqui o assunto é o cache
  publica(9002); log = [];
  await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await p.waitForSelector('#ng-atualiza', { timeout: 15000 }).catch(() => {});
  t('versão nova: aparece "Nova versão disponível"', await p.evaluate(() => !!document.getElementById('ng-atualiza')));
  const baixou = [...new Set(log)];
  t('a atualização NÃO baixa de novo arquivos com hash nem fontes (reaproveita)', baixou.filter(x => hash.some(h => x.endsWith('/' + h)) || /^\/fonts\//.test(x)).length === 0, baixou.join(' '));
  t('a atualização baixa o HTML e o sw.js de verdade (cópia desta versão)', baixou.includes('/') || baixou.includes('/index.html'), baixou.slice(0, 6).join(' '));
  t('a página aberta continua com a cópia antiga até recarregar; depois, a nova', (await p.evaluate(() => (/<!--(marca-\d+)-->/.exec(document.documentElement.outerHTML) || [])[1] || null)) !== 'marca-9002');
  await p.reload(); await p.waitForTimeout(2000);
  t('depois de recarregar, o HTML novo (marca da versão 9002) é servido do aparelho', await p.evaluate(async () => { const c = await caches.open('ng-modular-9002'); const h = await (await c.match('./')).text(); return /<!--marca-9002-->/.test(h); }));
  // 4) guarda a versão atual e a anterior, apaga as mais velhas
  publica(9003);
  await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); }); await p.waitForTimeout(3000);
  publica(9004);
  await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); }); await p.waitForTimeout(3000);
  const ks = await p.evaluate(async () => (await caches.keys()).sort());
  t('guarda só a versão atual e a anterior (9004 e 9003)', ks.join() === 'ng-modular-9003,ng-modular-9004', ks.join());
  // 5) 404 não vira cache e arquivo fora do app vem da rede
  const r404 = await p.evaluate(async () => { const r = await fetch('/nao-existe.js'); const c = await caches.open('ng-modular-9004'); return { s: r.status, guardou: !!(await c.match('/nao-existe.js')) }; });
  t('404 não é guardado no cache', r404.s === 404 && !r404.guardou, JSON.stringify(r404));
  await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
