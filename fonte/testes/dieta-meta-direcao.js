// ng-modular-146: Dieta › Metas — o prazo até a meta de peso só aparece quando o objetivo calórico anda NA DIREÇÃO da meta.
// Antes: déficit + meta acima do peso atual prometia "faltam 13 semanas"; o anel contava como progresso andar para longe da meta.
// Uso: node dieta-meta-direcao.js http://localhost:8798
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

async function cenario(b, objetivo, meta, pesos) {
  const { c, p } = await abre(b, 390, 'dark', true);
  await p.evaluate(async ([objetivo, meta, pesos, ds]) => {
    const db = await window.claude.use('db');
    await db.doc('config/perfil').set({ nomeCompleto:'Teste', nomeUsuario:'teste.v4', sexo:'M', idade:30, alturaCm:178, ativo:true, nivelAtividade:'ativo', objetivo, pesoMetaKg: meta, experiencia:'intermediario', criadoEm: ds[89] });
    for (const [ago, peso] of pesos) await db.doc('medicoes/' + ds[ago]).set({ pesoKg: peso, cinturaCm: 88, quadrilCm: 96, pescocoCm: 38 });
  }, [objetivo, meta, pesos, Array.from({ length: 90 }, (_, i) => iso(Date.now() - i * 864e5))]);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => document.getElementById('tab-dieta').click()); await p.waitForTimeout(700);
  const r = await p.evaluate(() => {
    const el = document.querySelector('#meta-peso-body'); if (!el) return null;
    const eta = el.querySelector('.metaring-eta');
    return { eta: eta ? eta.textContent : '', aviso: !!(eta && eta.classList.contains('aviso')), pct: (el.querySelector('.metaring-label') || {}).textContent || '', semanas: /faltam aproximadamente \d+ semana/.test(el.textContent) };
  });
  await c.close(); return r;
}

(async () => {
  const b = await chromium.launch();
  // pesos: 63 dias atrás 74,5 (início) → 7 dias atrás 74,0 (atual); as medições do meio (seed) ficam em 86 e não entram na conta do 1º/último? o seed grava a série inteira, por isso reescrevemos todas
  const serie = [[63, 74.5], [56, 74.4], [49, 74.4], [42, 74.3], [35, 74.3], [28, 74.2], [21, 74.2], [14, 74.1], [7, 74.0]];
  let r;
  r = await cenario(b, 'deficit', 80, serie);
  t('[déficit, meta 80 > atual 74] avisa o conflito de direção', r && r.aviso && /acima do seu peso atual/.test(r.eta), JSON.stringify(r));
  t('[déficit, meta 80 > atual 74] NÃO promete semanas', r && !r.semanas, JSON.stringify(r));
  t('[déficit, meta 80 > atual 74] anel não conta o recuo como progresso (0%)', r && /^0\s*%$/.test(r.pct.trim()), r && r.pct);
  r = await cenario(b, 'deficit', 70, serie);
  t('[déficit, meta 70 < atual 74] estima o prazo normalmente, sem aviso', r && !r.aviso && r.semanas, JSON.stringify(r));
  r = await cenario(b, 'superavit', 70, serie);
  t('[superávit, meta 70 < atual 74] avisa o conflito de direção', r && r.aviso && /abaixo do seu peso atual/.test(r.eta) && !r.semanas, JSON.stringify(r));
  r = await cenario(b, 'superavit', 80, serie);
  t('[superávit, meta 80 > atual 74] estima o prazo normalmente, sem aviso', r && !r.aviso && r.semanas, JSON.stringify(r));
  r = await cenario(b, 'manutencao', 80, serie);
  t('[manutenção] mantém o texto de ajustar o objetivo, sem o aviso de direção', r && !r.aviso && /Ajuste o objetivo/.test(r.eta), JSON.stringify(r));
  await b.close(); console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
