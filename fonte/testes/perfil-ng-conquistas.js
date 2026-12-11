// PR-8 (PER-03, PER-11, PER-12, PER-14, PER-15): foto de perfil recortada em 384 px, título "De onde vem o XP", seção "Depois do Titã: NG+",
// conquistas com filtro por categoria, ícone e barra geral, e cartão "Ranking e privacidade" no Perfil.
// Uso: node perfil-ng-conquistas.js http://localhost:8791
const { chromium } = require('playwright');
const zlib = require('zlib');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const addDia = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ex = n => [{ nome: 'Ex ' + n, series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }];
const ROT = {}; ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].forEach(k => { ROT[k] = { nome: 'T ' + k, ativo: true, exercicios: ex(k) }; });
const perfil = (c, idade) => ({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', pesoMetaKg: 80, criadoEm: c, focos: ['corpo_todo'] });
// PNG 800x600 gerado na hora (maior que 384, para provar a redução e o recorte quadrado)
function png(w, h) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = (x * 255 / w) | 0; raw[o + 1] = (y * 255 / h) | 0; raw[o + 2] = 160; } }
  const T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = b => { let r = 0xffffffff; for (const x of b) r = T[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
  const ch = (tp, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(tp), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
async function cenario(b, { inicio, fim, hoje, w = 390, idade = 30 }) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark' });
  await c.clock.setFixedTime(new Date(hoje + 'T10:00:00'));
  await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_test_hooks', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('ng_tutorial_visto', '1'); localStorage.setItem('bff_rest_auto', '0'); } catch (e) { } });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1200);
  const dias = []; for (let d = inicio; d <= fim; d = addDia(d, 1)) dias.push(d);
  await p.evaluate(async ([dias, ROT, perfil]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set(perfil);
    for (const [k, v] of Object.entries(ROT)) await db.doc('rotina/' + k).set(v);
    for (const d of dias) await db.doc('checkins/' + d).set({ data: d, concluido: true });
  }, [dias, ROT, perfil(inicio, idade)]);
  await p.reload(); await p.waitForTimeout(2000);
  await p.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()));
  await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(900);
  return { c, p };
}
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390]) {
    const L = '[' + w + '] ';
    // A) antes do Titã (20 dias seguidos = 2.130 XP)
    const { c, p } = await cenario(b, { inicio: '2026-12-01', fim: '2026-12-20', hoje: '2026-12-20', w });
    const a = await p.evaluate(() => {
      const src = document.getElementById('nivel-src'), ng = document.getElementById('ng-card');
      return { tit: (src.querySelector('.nivel-src-t') || {}).textContent, primeiro: src.firstElementChild && src.firstElementChild.className,
        tag: ng.tagName, aberto: ng.open, alt: ng.querySelector('summary').getBoundingClientRect().height, h2: ng.querySelector('summary h2').textContent.trim(),
        hint: document.getElementById('ng-card-hint').textContent, marcos: [...ng.querySelectorAll('.ng-marco')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), txt: ng.textContent.replace(/\s+/g, ' ') };
    });
    t(L + 'PER-12: o detalhamento do XP tem o título "De onde vem o XP" no topo', a.tit === 'De onde vem o XP' && /nivel-src-t/.test(a.primeiro), JSON.stringify([a.tit, a.primeiro]));
    t(L + 'PER-11: "Depois do Titã: NG+" é um <details> recolhido antes do Titã, com alvo ≥ 44 px', a.tag === 'DETAILS' && !a.aberto && a.alt >= 44 && a.h2 === 'Depois do Titã: NG+', JSON.stringify(a));
    t(L + 'PER-11: antes do Titã o resumo diz que libera ao fechar o Titã e mostra quanto falta', /libera ao fechar o Titã/.test(a.hint) && /Faltam 8\.270 XP/.test(a.txt), a.hint + ' | ' + a.txt);
    t(L + 'PER-11: os 4 títulos do NG+ (10, 25, 50, 100) aparecem com o XP de cada um', a.marcos.length === 4 && /NG\+ 10\s*Titã Ascendente\s*a partir de 16\.400 XP/.test(a.marcos[0]) && /NG\+ 100\s*Titã Mítico\s*a partir de 70\.400 XP/.test(a.marcos[3]), JSON.stringify(a.marcos));
    await p.click('#ng-card > summary'); await p.waitForTimeout(500);
    t(L + 'PER-11: toca no título e a seção abre', await p.evaluate(() => document.getElementById('ng-card').open && document.getElementById('ng-body').checkVisibility()));
    // PER-14: filtro por categoria
    const f = await p.evaluate(() => {
      document.querySelector('#achievements-grid .ach-cats').open = true;
      const chips = [...document.querySelectorAll('#achievements-grid .ach-chip')];
      return { rot: chips.map(x => x.querySelector('span').textContent), alt: Math.min(...chips.map(x => x.getBoundingClientRect().height)), todas: chips[0].getAttribute('aria-pressed'),
        n: document.querySelectorAll('#achievements-grid .badge-item').length, glifo: [...document.querySelectorAll('#achievements-grid .badge-item')].every(x => x.querySelector('.badge-cat svg')),
        barra: document.querySelector('#achievements-grid .ach-bar-total i').style.width, cont: document.querySelector('#achievements-grid .ach-pill').innerText.replace(/\s+/g, ' ') };
    });
    t(L + 'PER-14: 6 filtros (Todas + 5 categorias) com alvo ≥ 44 px, "Todas" ativo', f.rot.length === 6 && f.rot[0] === 'Todas' && f.alt >= 44 && f.todas === 'true', JSON.stringify(f));
    t(L + 'PER-14: as 34 conquistas aparecem e cada uma tem o ícone da sua categoria', f.n === 34 && f.glifo, JSON.stringify([f.n, f.glifo]));
    t(L + 'PER-14: barra geral e contador batem com o total desbloqueado', /^\d+ de 34/.test(f.cont) && /^\d+%$/.test(f.barra), JSON.stringify([f.cont, f.barra]));
    await p.click('#achievements-grid [data-ach-f="seq"]'); await p.waitForTimeout(400);
    const s = await p.evaluate(() => ({ pr: document.querySelector('#achievements-grid [data-ach-f="seq"]').getAttribute('aria-pressed'), todas: document.querySelector('#achievements-grid [data-ach-f="todas"]').getAttribute('aria-pressed'),
      nomes: [...document.querySelectorAll('#achievements-grid .badge-item .badge-name')].map(x => x.textContent), foco: document.activeElement && document.activeElement.getAttribute('data-ach-f') }));
    t(L + 'PER-14: "Sequência" filtra só as 8 conquistas de sequência e mantém o foco no botão', s.pr === 'true' && s.todas === 'false' && s.nomes.length === 8 && s.nomes.includes('Semana de Ferro') && !s.nomes.includes('Primeiro Passo') && s.foco === 'seq', JSON.stringify(s));
    await p.click('#achievements-grid [data-ach-f="todas"]'); await p.waitForTimeout(400);
    t(L + 'PER-14: "Todas" volta às 34', await p.evaluate(() => document.querySelectorAll('#achievements-grid .badge-item').length) === 34);
    // PER-15: cartão Ranking e privacidade
    const r = await p.evaluate(() => { const e = document.getElementById('perfil-rk-card'); return { vis: !!e && e.checkVisibility(), h2: e.querySelector('h2').textContent, st: document.getElementById('perfil-rk-status').textContent, alt: document.getElementById('perfil-rk-gerir').getBoundingClientRect().height, esc: document.documentElement.scrollWidth <= innerWidth }; });
    t(L + 'PER-15: cartão "Ranking e privacidade" no Perfil mostra a situação (no ranking) e o botão tem ≥ 44 px', r.vis && r.h2 === 'Ranking e privacidade' && /Você está no ranking/.test(r.st) && r.alt >= 44, JSON.stringify(r));
    t(L + 'sem rolagem horizontal no Perfil', r.esc);
    await p.click('#perfil-rk-gerir'); await p.waitForTimeout(1200);
    const g = await p.evaluate(() => { const e = document.getElementById('cfg-ranking-card'); return { vis: !!e && e.offsetParent !== null, chk: !!document.getElementById('cfg-ranking') }; });
    t(L + 'PER-15: "Gerenciar" leva ao interruptor em Configurações', g.vis && g.chk, JSON.stringify(g));
    t(L + 'sem erro de página', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  // menor de 18: o cartão avisa que o ranking é só para adultos
  { const { c, p } = await cenario(b, { inicio: '2026-12-01', fim: '2026-12-05', hoje: '2026-12-05', idade: 16 });
    const m = await p.evaluate(() => ({ st: document.getElementById('perfil-rk-status').textContent, bt: document.getElementById('perfil-rk-gerir').textContent }));
    t('PER-15: menor de 18 vê que o ranking é só para maiores de 18 anos', /só para maiores de 18 anos/.test(m.st) && /Ver em Configurações/.test(m.bt), JSON.stringify(m));
    await c.close(); }
  // B) já no NG+ (Titã + NG+ 15 com 460 XP no nível)
  { const { c, p } = await cenario(b, { inicio: '2026-01-01', fim: '2026-11-12', hoje: '2026-11-12' });
    const n = await p.evaluate(() => { const ng = document.getElementById('ng-card'); return { aberto: ng.open, hint: document.getElementById('ng-card-hint').textContent, txt: ng.innerText.replace(/\s+/g, ' '),
      feito: [...ng.querySelectorAll('.ng-marco.feito')].map(x => x.querySelector('b').textContent), todos: [...ng.querySelectorAll('.ng-marco')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) }; });
    t('PER-11: já no NG+, a seção abre sozinha e o resumo mostra "NG+ 15"', n.aberto && /NG\+ 15/.test(n.hint), JSON.stringify(n));
    t('PER-11: mostra o título atual (Titã Ascendente) e 460 de 600 XP', /NG\+ 15 · Titã Ascendente/.test(n.txt) && /460 de 600 XP/.test(n.txt), n.txt);
    t('PER-11: só o NG+ 10 está conquistado; os outros mostram o XP necessário', JSON.stringify(n.feito) === '["Titã Ascendente"]' && /NG\+ 25 Titã Imortal a partir de 25\.400 XP/.test(n.todos[1]), JSON.stringify(n.todos));
    await c.close(); }
  // PER-03: a foto de perfil é recortada em quadrado de 384 px
  { const { c, p } = await cenario(b, { inicio: '2026-12-01', fim: '2026-12-05', hoje: '2026-12-05', w: 1000 });
    await p.evaluate(() => document.getElementById('btn-edit-perfil').click()); await p.waitForTimeout(500);
    await p.setInputFiles('#p-foto-arq', { name: 'foto.png', mimeType: 'image/png', buffer: png(800, 600) }); await p.waitForTimeout(1200);
    await p.evaluate(() => document.getElementById('p-save').click()); await p.waitForTimeout(900);
    const d = await p.evaluate(async () => {
      const db = await window.claude.use('db'); const x = await db.doc('config/perfil').get(); const v = x.data ? x.data() : x; const f = v.fotoPerfil || '';
      const dim = await new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res([0, 0]); i.src = f; });
      return { len: f.length, jpeg: /^data:image\/jpeg;base64,/.test(f), dim };
    });
    t('PER-03: foto salva como JPEG quadrado de 384 × 384 px (e ≤ 60 KB)', d.jpeg && d.dim[0] === 384 && d.dim[1] === 384 && d.len < 60000, JSON.stringify(d));
    t('sem erro de página (foto)', p.errs.length === 0, p.errs.join('|'));
    await c.close(); }
  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
