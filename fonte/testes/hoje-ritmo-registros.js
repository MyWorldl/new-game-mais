// ng-101 (PR-2, Hoje): sem o rótulo "Ferro", semana com estados legíveis (feito / ficou para depois / próximo / hoje) + legenda,
// "Tudo em dia por aqui" quando não há avisos, cartão "Seu ritmo" (só você contra você) e "Registros de hoje" (sono, passos, cárdio).
// Uso: node hoje-ritmo-registros.js http://localhost:8791
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 320) : '')); };
const ex = n => [{ nome: 'Ex ' + n + ' 1', series: 3, reps: '8-12', metaReps: 30, musculos: ['peito'] }, { nome: 'Ex ' + n + ' 2', series: 3, reps: '8-12', metaReps: 30, musculos: ['costas'] }];
const R = (nome, ativo = true, n = nome) => ({ nome, ativo, exercicios: ativo ? ex(n) : [] });
// hoje = quarta 11/11/2026. Semana: seg feita, ter (perdida ou feita), qua = hoje, qui próximo, sex descanso, sab treino, dom descanso.
const HOJE = '2026-11-11', SEG = '2026-11-09', TER = '2026-11-10';
const rot = { seg: R('Treino A'), ter: R('Treino B'), qua: R('Treino C'), qui: R('Treino D'), sex: R('Descanso', false), sab: R('Treino E'), dom: R('Descanso', false) };
const feito = (d, dia) => ({ data: d, dia, concluido: true });
(async () => {
  const b = await chromium.launch();
  const mk = async ({ checkins, medicoes = {}, w = 360, px = 16 }) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 } });
    await c.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await c.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); localStorage.setItem('bff_rest_auto', '0'); localStorage.setItem('ng_test_hooks', '1'); } catch (e) { } });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push('PE ' + e.message));
    await p.goto(URL_); await p.waitForTimeout(1200);
    await p.evaluate(async ([rotina, checkins, medicoes]) => {
      const db = await window.claude.use('db');
      await db.doc('config/perfil').set({ nomeCompleto: 'Teste', nomeUsuario: 't', sexo: 'M', idade: 30, alturaCm: 178, ativo: true, nivelAtividade: 'ativo', objetivo: 'manutencao', experiencia: 'intermediario', local: 'academia', criadoEm: '2026-10-01' });
      for (const [k, d] of Object.entries(rotina)) await db.doc('rotina/' + k).set(d);
      for (const [d, ck] of Object.entries(checkins)) await db.doc('checkins/' + d).set(ck);
      for (const [d, m] of Object.entries(medicoes)) await db.doc('medicoes/' + d).set(m);
    }, [rot, checkins, medicoes]);
    await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(px => { document.querySelectorAll('.modal-backdrop').forEach(x => x.remove()); const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [sh]; }, px);
    return { c, p };
  };
  const sobrou = p => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  const dots = p => p.evaluate(() => [...document.querySelectorAll('#week-dots .dot')].map(d => ({ cls: d.className.replace('dot', '').trim(), g: d.textContent.trim(), gl: d.querySelector('.d-s').innerHTML, tt: d.title || d.getAttribute('aria-label') || '' })));
  const semana = { [SEG]: feito(SEG, 'seg'), ['2026-11-02']: feito('2026-11-02', 'seg'), ['2026-11-03']: feito('2026-11-03', 'ter'), ['2026-11-04']: Object.assign(feito('2026-11-04', 'qua'), { cargas: { 'Supino reto': 55 } }), ['2026-10-20']: { data: '2026-10-20', dia: 'ter', concluido: false, cargas: { 'Supino reto': 50 } } };

  // ---------- A) terça perdida ----------
  let { c, p } = await mk({ checkins: semana });
  t('sem o rótulo "Ferro" na Hoje (nem no HTML do narrador)', await p.evaluate(() => !/\bFerro\b/.test(document.getElementById('tab-painel').innerText) && !document.querySelector('.narrator-name')));
  const dA = await dots(p);
  t('semana: 7 dias; segunda "✓ feito"', dA.length === 7 && /done/.test(dA[0].cls) && dA[0].gl.includes('M20 6 9 17'), JSON.stringify(dA[0]));
  t('semana: terça sem treino vira "✕ ficou para depois" (glifo + texto, não só cor)', /lost/.test(dA[1].cls) && dA[1].gl.includes('M18 6 6 18') && /ficou para depois/.test(dA[1].tt), JSON.stringify(dA[1]));
  t('semana: hoje tem o anel pulsando e quinta (pendente) um ponto, com hoje destacado', /today/.test(dA[2].cls) && dA[2].gl.includes('d-hoje') && dA[3].gl.includes('d-fut') && !/lost/.test(dA[2].cls + dA[3].cls), JSON.stringify([dA[2], dA[3]]));
  t('semana: sexta (descanso) fica vazia', /rest/.test(dA[4].cls) && dA[4].g === 'Sex', JSON.stringify(dA[4]));
  const lg = await p.evaluate(() => { const e = document.getElementById('wk-legenda'); const r = e.getBoundingClientRect(); return { vis: r.width > 2 || r.height > 2, txt: e.textContent.replace(/\s+/g, ' '), dir: r.right <= innerWidth + 0.5 }; });
  t('legenda da semana fora da tela (o protótipo não tem), mas com os 5 estados escritos para leitores de tela', !lg.vis && lg.dir && /feito/.test(lg.txt) && /protegido/.test(lg.txt) && /ficou para depois/.test(lg.txt) && /próximo/.test(lg.txt) && /hoje/.test(lg.txt), lg.txt);
  t('com aviso de dia perdido, a linha "Tudo em dia" NÃO aparece', await p.evaluate(() => { const td = document.getElementById('hoje-tudo-em-dia'); return td.hidden || td.getBoundingClientRect().height === 0; }));

  // ---------- Seu ritmo ----------
  const rit = await p.evaluate(() => { const e = document.getElementById('hoje-ritmo'), r = e.getBoundingClientRect(); return { vis: !e.hidden && r.height > 0, tiles: [...e.querySelectorAll('.ritmo-c')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), frase: document.getElementById('ritmo-frase').innerText, dir: r.right <= innerWidth + 0.5 }; });
  t('"Seu ritmo" (PR-24): três números grandes, como no protótipo', rit.vis && rit.tiles.length === 3, JSON.stringify(rit.tiles));
  t('"Seu ritmo": 1º número = treinos do mês (4) contra o mês anterior no mesmo ponto', /^4 treinos neste mês\. Em outubro, no mesmo ponto, foram 0\.$/.test(rit.tiles[0]), rit.tiles[0]);
  t('"Seu ritmo": 2º número = maior ganho de carga (Supino reto 50 → 55 kg em 2 semanas)', /^\+5 kg na carga de Supino reto em 2 semanas \(50 → 55 kg\)\.$/.test(rit.tiles[1]), rit.tiles[1]);
  t('"Seu ritmo": 3º número = sequência atual e recorde', /^\d+ treinos? em sequência ?\. O seu recorde é \d+\.$|^\d+ dias? seguidos?\. O seu recorde é \d+\.$/.test(rit.tiles[2]), rit.tiles[2]);
  t('"Seu ritmo": frase final compara só com você, sem ranking', /Sem comparar com ninguém\./.test(await p.evaluate(() => document.getElementById('ritmo-fecho').innerText)));
  t('"Seu ritmo": frase compara só com você ("Faltam 2 treinos para igualar a semana passada.")', /Faltam 2 treinos para igualar a semana passada/.test(rit.frase), rit.frase);
  t('"Seu ritmo": sem palavras de ranking/comparação com outras pessoas', !/ranking|amigos|posição|melhor que/i.test(await p.evaluate(() => document.getElementById('hoje-ritmo').innerText)));
  t('sem rolagem lateral (360 px)', !(await sobrou(p)) && rit.dir);

  // ---------- Registros de hoje ----------
  await p.evaluate(() => { const b = document.querySelector('#hoje-registros .reg-toggle'); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); }); await p.waitForTimeout(200);
  const reg = await p.evaluate(() => { const q = id => document.getElementById(id), r = q('rh-salvar').getBoundingClientRect(); return { h2: q('reg-t').textContent, btnH: Math.round(r.height), linhaH: Math.min(...[...document.querySelectorAll('.reg-linha')].map(l => Math.round(l.getBoundingClientRect().height))), inH: Math.min(...['rh-sono', 'rh-passos', 'rh-cardio'].map(i => Math.round(q(i).getBoundingClientRect().height))), modos: ['rh-sono', 'rh-passos', 'rh-cardio'].map(i => q(i).inputMode), lab: ['rh-sono', 'rh-passos', 'rh-cardio'].map(i => q(i).labels && q(i).labels.length) }; });
  t('"Registros de hoje": título, linhas de toque ≥44 px, campos ≥40 px com rótulo e teclado numérico; sem nada novo o botão Salvar fica escondido', reg.h2 === 'Registros de hoje' && reg.btnH === 0 && reg.linhaH >= 44 && reg.inH >= 40 && reg.modos.every(m => m === 'decimal' || m === 'numeric') && reg.lab.every(n => n === 1), JSON.stringify(reg));
  const lerHab = () => p.evaluate(async (hoje) => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + hoje).get(); const v = d && (typeof d.data === 'function' ? d.data() : d); return (v && v.hab) || null; }, HOJE);
  // validação: sono fora da faixa não grava
  await p.fill('#rh-sono', '20'); await p.click('#rh-salvar'); await p.waitForTimeout(300);
  t('validação: sono 20 h é recusado com mensagem e nada é gravado', /Sono: informe entre 0 e 16 horas/.test(await p.textContent('#rh-msg')) && !(await lerHab()));
  await p.fill('#rh-sono', ''); await p.click('#rh-salvar'); await p.waitForTimeout(300);
  t('validação: tudo vazio pede ao menos um campo', /ao menos um campo/.test(await p.textContent('#rh-msg')));
  // grava 7,5 h / 8000 passos / 30 min
  await p.fill('#rh-sono', '7.5'); await p.fill('#rh-passos', '8000'); await p.fill('#rh-cardio', '30');
  await p.click('#rh-salvar'); await p.waitForTimeout(700);
  let h = await lerHab();
  t('grava sono 7,5 / passos 8000 / cárdio 30 em checkins/<hoje>.hab', h && h.sono === 7.5 && h.passos === 8000 && h.cardio === 30, JSON.stringify(h));
  t('avisa com "Registros de hoje salvos." e oferece Desfazer', await p.evaluate(() => { const tt = document.getElementById('toast'); return /Registros de hoje salvos/.test(tt.innerText) && !!tt.querySelector('.toast-act'); }));
  t('o treino do dia NÃO foi marcado como concluído por causa do registro', await p.evaluate(async (hoje) => { const db = await window.claude.use('db'); const d = await db.doc('checkins/' + hoje).get(); const v = d && (typeof d.data === 'function' ? d.data() : d); return !(v && v.concluido); }, HOJE));
  // regravar só passos preserva sono e cárdio
  await p.fill('#rh-passos', '9500'); await p.click('#rh-salvar'); await p.waitForTimeout(700);
  h = await lerHab();
  t('salvar só os passos mantém sono e cárdio já registrados', h && h.passos === 9500 && h.sono === 7.5 && h.cardio === 30, JSON.stringify(h));
  // os campos voltam preenchidos depois de recarregar
  await p.reload(); await p.waitForTimeout(1600);
  t('depois de recarregar, os campos mostram o que foi salvo', await p.evaluate(() => document.getElementById('rh-sono').value === '7.5' && document.getElementById('rh-passos').value === '9.500' && document.getElementById('rh-cardio').value === '30'));
  // Desfazer volta ao estado anterior (passos 8000)
  await p.fill('#rh-passos', '1234'); await p.click('#rh-salvar'); await p.waitForTimeout(500);
  await p.click('#toast .toast-act'); await p.waitForTimeout(700);
  h = await lerHab();
  t('Desfazer restaura o registro anterior (passos 9500)', h && h.passos === 9500, JSON.stringify(h));
  // fim da página: o último botão (Organizar a Hoje) não pode ficar por baixo do + flutuante da barra inferior
  const fim = await p.evaluate(() => { const a = document.querySelector('#hoje-organizar [data-ho="abrir"]'); a.scrollIntoView({ block: 'end' }); window.scrollTo(0, document.documentElement.scrollHeight); const ar = a.getBoundingClientRect(), f = document.getElementById('nav-fab').getBoundingClientRect(); return { abrirFundo: Math.round(ar.bottom), fabTopo: Math.round(f.top) }; });
  t('no fim da página, o último botão fica acima do botão + flutuante', fim.abrirFundo <= fim.fabTopo, JSON.stringify(fim));
  t('sem erros de página (A)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- B) tudo em dia: terça também feita ----------
  ({ c, p } = await mk({ checkins: Object.assign({}, semana, { [TER]: feito(TER, 'ter') }), medicoes: { [SEG]: { pesoKg: 80 } } }));   // ng-modular-212: só está tudo em dia com o peso da semana registrado
  const dB = await dots(p);
  t('terça feita: nenhum dia "ficou para depois"', dB.every(d => !/lost/.test(d.cls)) && /done/.test(dB[1].cls), JSON.stringify(dB.map(d => d.cls)));
  const td = await p.evaluate(() => { const e = document.getElementById('hoje-tudo-em-dia'), r = e.getBoundingClientRect(); return { vis: !e.hidden && r.height > 0, txt: e.innerText.trim(), perdido: !document.getElementById('hoje-perdido').hidden }; });
  t('sem avisos: aparece o cartão "Tudo em dia por aqui / A semana segue na ordem." (igual ao protótipo) e o cartão de avisos some', td.vis && td.txt.replace(/\s+/g, ' ') === 'Tudo em dia por aqui A semana segue na ordem.' && !td.perdido, JSON.stringify(td));
  t('"Seu ritmo": 5 treinos no mês e frase "Falta 1 treino para igualar a semana passada."', await p.evaluate(() => /^5\s+treinos neste mês/.test(document.querySelectorAll('.ritmo-c')[0].innerText) && /Falta 1 treino para igualar a semana passada\./.test(document.getElementById('ritmo-frase').innerText)));
  t('sem erros de página (B)', p.errs.length === 0, p.errs.join(' | '));
  await c.close();

  // ---------- C) fonte 130 % em 360 px: nada estoura ----------
  ({ c, p } = await mk({ checkins: semana, w: 360, px: 20.8 }));
  await p.evaluate(() => { const b = document.querySelector('#hoje-registros .reg-toggle'); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); }); await p.waitForTimeout(200);
  await p.fill('#rh-sono', '7');
  const g = await p.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); return { l: r('wk-legenda').right <= innerWidth + 0.5, rit: r('hoje-ritmo').right <= innerWidth + 0.5, reg: r('hoje-registros').right <= innerWidth + 0.5, btn: Math.round(r('rh-salvar').height) }; });
  t('fonte 130 % a 360 px: legenda, ritmo e registros cabem sem rolagem lateral', g.l && g.rit && g.reg && g.btn >= 44 && !(await sobrou(p)), JSON.stringify(g));
  await c.close();

  await b.close();
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
