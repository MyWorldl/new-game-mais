// ng-modular-190: calculadoras com limites e cargas montáveis, abas de Conquistas sem vazar, minigráfico sem cobrir título, textos e plurais. Uso: node refino-23dez.js http://localhost:8791
const { chromium } = require('playwright'); const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 360, 1280]) { const L = '[' + w + '] '; const { c, p } = await abre(b, w, 'dark', w < 768);
    const vai = async (tab, sub) => { await p.evaluate(i => document.getElementById(i).click(), tab); await p.waitForTimeout(350); if (sub) { await p.evaluate(i => document.getElementById(i).click(), sub); } await p.waitForTimeout(700); };
    if (w === 360) { await vai('tab-treino', 'subtab-treino-calculadoras');
      const calc = async (v) => p.evaluate(v => { for (const [i, x] of Object.entries(v)) { const e = document.getElementById('calc-' + i); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); } return ['1rm', 'plate', 'warmup'].map(k => document.getElementById('calc-' + k + '-result').textContent); }, v);
      let r = await calc({ '1rm-peso': '80', '1rm-reps': '8', 'plate-total': '102.5', 'plate-bar': '20', 'warmup-peso': '80' });
      t('1RM de 80 kg × 8 = 101,3 kg', /101,3 kg/.test(r[0]), r[0]);
      t('anilha de 1,25 aparece como 1,25', r[1].startsWith('Por lado: 25 + 15 + 1,25 kg'), r[1]);
      t('aquecimento em múltiplos de 2,5 kg', /^32,5 kg × 8-10 → 47,5 kg × 5-6 → 65 kg × 3-4 → 80 kg/.test(r[2]), r[2]);
      r = await calc({ '1rm-peso': '-10', '1rm-reps': '8', 'plate-total': '15', 'warmup-peso': '42.5' });
      t('carga negativa: pede um valor maior que zero', /maior que zero/.test(r[0]), r[0]);
      t('peso menor que a barra é explicado', /menor que o da barra \(20 kg\)/.test(r[1]), r[1]);
      t('aquecimento nunca sugere menos que a barra nem repete carga', /^20 kg × 8-10 → 25 kg × 5-6 → 35 kg × 3-4 → 42,5 kg/.test(r[2]), r[2]);
      r = await calc({ '1rm-peso': '80', '1rm-reps': '25', 'plate-total': '320', 'warmup-peso': '10' });
      t('acima de 20 repetições: avisa', /1 a 20 repetições/.test(r[0]), r[0]);
      t('anilhas iguais agrupadas', r[1].startsWith('Por lado: 6 × 25 kg'), r[1]);
      t('halter leve: aquecimento de 1 em 1 kg', /^4 kg × 8-10 → 6 kg × 5-6 → 8 kg × 3-4 → 10 kg/.test(r[2]), r[2]);
      r = await calc({ '1rm-peso': '82.5', '1rm-reps': '1', 'plate-total': '20', 'warmup-peso': '' });
      t('1 repetição = a própria carga; só a barra', /82,5 kg/.test(r[0]) && /Só a barra/.test(r[1]) && r[2] === '', r.join(' | ')); }
    await vai('tab-perfil', 'subtab-perfil');
    const a = await p.evaluate(() => ({ v: [...document.querySelectorAll('[data-ach-aba]')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), r = e.getBoundingClientRect(); return [e.textContent, q.left >= r.left - .5 && q.right <= r.right + .5]; }), m: document.getElementById('marcos-list').innerText, s: document.querySelector('.ach-sel-prog').textContent }));
    t(L + 'abas de Conquistas cabem no botão', a.v.length === 3 && a.v.every(x => x[1]) && /^Feitas/.test(a.v[1][0]) && /^Faltam/.test(a.v[2][0]), JSON.stringify(a.v));
    t(L + 'singular e milhar: "Falta 1." e "1.100 XP"', !/Faltam 1\./.test(a.s) && /de 1\.100 XP/.test(a.m), a.s + ' | ' + (a.m.match(/\d+ de [\d.]+ XP/) || [''])[0]);
    await vai('tab-corpo', 'subtab-corpo');
    const e = await p.evaluate(() => [...document.querySelectorAll('#evolucao-tabs .mtl:not(.wide)')].map(x => { const s = x.querySelector('.sp').getBoundingClientRect(); return [...x.querySelectorAll('.k, .v, .dl')].every(q => { const r = q.getBoundingClientRect(); return r.bottom <= s.top + 1 || r.top >= s.bottom - 1; }); }));
    t(L + 'minigráfico não cobre título, valor nem variação', e.length === 4 && e.every(Boolean), JSON.stringify(e));
    if (w === 360) {
      t('Cintura ÷ altura perto do limite mostra 3 casas (0,497)', await p.evaluate(() => document.querySelector('.rce-v').textContent === '0,497'), await p.evaluate(() => document.querySelector('.rce-v').textContent));
      const hab = await p.evaluate(() => document.getElementById('habitos-card').textContent); t('hábitos: "1 dia" no singular', !/Melhor 1 dias/.test(hab.replace(/\s+/g, ' ')) && /Melhor 1 dia/.test(hab.replace(/\s+/g, ' ')));
      await p.evaluate(() => { document.querySelectorAll('#registrar-card input').forEach(x => { x.value = ''; }); const pe = document.getElementById('m-peso'); pe.value = '80'; const ci = document.getElementById('m-cintura'); ci.value = 'abc'; });
      await vai('tab-perfil', 'subtab-sobre'); const g = await p.evaluate(() => { const f = {}; document.querySelectorAll('#glossario-subnav [data-gloscat]').forEach(bt => { bt.click(); f[bt.dataset.gloscat] = document.getElementById('glossario-card').textContent; }); return [/Cintura ÷ altura/.test(f.Corpo), /Cintura ÷ altura/.test(f.Jogo), /Teste da fala/.test(f.Treino), /Teste da fala/.test(f.Jogo)]; });
      t('glossário: Cintura ÷ altura em Corpo e Teste da fala em Treino', g.join() === 'true,false,true,false', g.join());
      await vai('tab-painel'); const h = await p.evaluate(() => { const r = [...document.querySelectorAll('#cc-semana .streak-stat')].map(x => Math.round(x.getBoundingClientRect().top)), hd = document.querySelector('#hoje-registros .card-head h2').getBoundingClientRect(), tg = document.querySelector('.reg-toggle').getBoundingClientRect(); return { r, linha: Math.abs((hd.top + hd.bottom) / 2 - (tg.top + tg.bottom) / 2) }; });
      t('Recorde, Treinos e Proteções na mesma linha; botão dos Registros na linha do título', new Set(h.r).size === 1 && h.linha < 12, JSON.stringify(h)); }
    t(L + 'sem erros e sem rolagem lateral', p.errs.length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.errs.join('|')); await c.close(); }
  await b.close(); console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
