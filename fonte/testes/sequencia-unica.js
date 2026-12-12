// Sequência: computeStreakEngine() e computeNivelInfo() usam a MESMA varredura (varrerSequencia). O teste compara, em 150 histórias
// sorteadas (semente fixa, com dia de hoje feito, em aberto e sem treino), o resultado novo com cópias das duas contas antigas
// (laços separados). Tudo igual, exceto que o campo streakAtual do nível antes contava "hoje em aberto" como dia perdido (0) e
// agora acompanha a sequência oficial. Uso: node sequencia-unica.js http://localhost:8791
const { chromium } = require('playwright');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 400) : '')); };
const URL_ = (process.argv[2] || 'http://localhost:8791') + '/index.html';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 400, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem('ng_test_hooks', '1'); localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_recup_pulo', '9999-12-31'); } catch (e) {} });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL_); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const T = __ngTest, st = T.state();
    const { getTrackingStartISO, treinoAtivoKey, treinoKey, xpDoTreino, multiplicadorSequencia, FREEZE_EARN_DAYS, FREEZE_MAX, NIVEL_TIERS, STREAK_MILESTONES, MS_DAY, NIVEL_XP_POR_LEVE, NIVEL_XP_POR_MARCO, todayISO, addDaysISO } = T;
    const hoje = T.todayISO();
    // --- cópias fiéis das duas contas ANTIGAS (antes do ng-modular-150) ---
    function refEngine() {
      const start = getTrackingStartISO(), today = todayISO(), todayAtivo = treinoAtivoKey(treinoKey(today)), todayDone = st.checkins[today]?.concluido;
      const end = (todayAtivo && !todayDone) ? addDaysISO(today, -1) : today;
      let iso = start, cur = 0, best = 0, fb = 0, fut = 0, daysElapsed = 0, ini = null; const fud = [];
      while (iso <= end) {
        daysElapsed++; if (daysElapsed % FREEZE_EARN_DAYS === 0 && fb < FREEZE_MAX) fb++;
        const key = treinoKey(iso);
        if (treinoAtivoKey(key)) {
          if (st.checkins[iso]?.concluido) { cur++; if (cur === 1) ini = iso; }
          else if (fb > 0) { fb--; fut++; fud.push(iso); }
          else { cur = 0; ini = null; }
        }
        if (cur > best) best = cur; iso = addDaysISO(iso, 1);
      }
      const perfect = cur > 0 && ini != null && !fud.some(d => d >= ini);
      return { streak: cur, best, freezeBalance: fb, freezesUsedTotal: fut, freezeUsedDates: fud, end, streakStartIso: ini, perfect };
    }
    function refNivel() {
      const boundaries = [0]; NIVEL_TIERS.forEach(x => boundaries.push(boundaries[boundaries.length - 1] + x.need));
      let iso = getTrackingStartISO(); const end = todayISO();
      let cur = 0, treinos = 0, leves = 0, xp = 0, tierIndex = 0, fb = 0, xpTreinos = 0, xpBonusSeq = 0, tierStart = iso; const marcos = new Set(); let de = 0;
      const semanaRef = addDaysISO(end, -((new Date(end + 'T00:00:00').getDay() + 6) % 7)), mesRef = end.slice(0, 7);
      let xpSemana = 0, xpMes = 0, treinosSemana = 0, treinosMes = 0;
      while (iso <= end) {
        de++; if (de % FREEZE_EARN_DAYS === 0 && fb < FREEZE_MAX) fb++;
        const key = treinoKey(iso);
        if (treinoAtivoKey(key)) {
          if (st.checkins[iso]?.concluido) {
            cur++;
            if (st.checkins[iso].leve) leves++; else { treinos++; if (iso >= semanaRef) treinosSemana++; if (iso.slice(0, 7) === mesRef) treinosMes++; const base = xpDoTreino(st.checkins[iso], st.rotina[key]), g = Math.round(base * multiplicadorSequencia(cur, iso)); xpTreinos += g; xpBonusSeq += g - base; }
            STREAK_MILESTONES.forEach(m => { if (cur >= m) marcos.add(m); });
          } else if (fb > 0) { fb--; } else { cur = 0; }
        }
        const nx = xpTreinos + leves * NIVEL_XP_POR_LEVE + marcos.size * NIVEL_XP_POR_MARCO;
        if (nx > xp) { if (iso >= semanaRef) xpSemana += nx - xp; if (iso.slice(0, 7) === mesRef) xpMes += nx - xp; xp = nx; while (tierIndex < NIVEL_TIERS.length - 1 && xp >= boundaries[tierIndex + 1]) { tierIndex++; tierStart = iso; } }
        iso = addDaysISO(iso, 1);
      }
      return { xp, treinos, leves, marcos: marcos.size, xpBonusSeq, xpTreinos: xpTreinos - xpBonusSeq, xpSemana, xpMes, treinosSemana, treinosMes, tierIndex, streakAtualAntigo: cur,
               diasNaPatente: Math.max(0, Math.round((new Date(end + 'T00:00:00') - new Date(tierStart + 'T00:00:00')) / MS_DAY)) + 1 };
    }
    // --- sorteio com semente fixa ---
    let seed = 20261209; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const CH = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'], dia = iso => CH[new Date(iso + 'T12:00:00').getDay()];
    const out = { n: 0, difEngine: [], difNivel: [], streakAtualOk: 0, abertos: 0, abertosDiferentes: 0, comCongelamento: 0, comBonus: 0 };
    for (let s = 0; s < 150; s++) {
      const dias = 8 + Math.floor(rnd() * 50), inicio = addDaysISO(hoje, -dias);
      st.perfil = Object.assign({}, st.perfil || {}, { criadoEm: inicio });
      st.rotina = {}; const ativos = new Set();
      for (const k of CH) if (rnd() < 0.7) { ativos.add(k); st.rotina[k] = { nome: 'T ' + k, ativo: true, exercicios: [{ nome: 'Supino', series: 3, reps: '8-12', musculos: ['peito'] }] }; }
      if (!ativos.size) { ativos.add('qua'); st.rotina.qua = { nome: 'T qua', ativo: true, exercicios: [{ nome: 'Supino', series: 3, reps: '8-12', musculos: ['peito'] }] }; }
      const taxa = [0.35, 0.6, 0.85, 1][s % 4]; st.checkins = {}; st.medicoes = st.medicoes || {};
      for (let i = dias; i >= 0; i--) { const iso = addDaysISO(hoje, -i); if (ativos.has(dia(iso)) && rnd() < taxa) st.checkins[iso] = rnd() < 0.15 ? { data: iso, concluido: true, leve: true } : { data: iso, concluido: true }; }
      const modo = s % 3;   // 0 = hoje como veio, 1 = hoje em aberto (dia de treino sem check-in), 2 = hoje concluído
      if (modo === 1) { st.rotina[dia(hoje)] = st.rotina[dia(hoje)] || { nome: 'T', ativo: true, exercicios: [{ nome: 'Supino', series: 3, reps: '8-12', musculos: ['peito'] }] }; delete st.checkins[hoje]; }
      if (modo === 2) { st.rotina[dia(hoje)] = st.rotina[dia(hoje)] || { nome: 'T', ativo: true, exercicios: [{ nome: 'Supino', series: 3, reps: '8-12', musculos: ['peito'] }] }; st.checkins[hoje] = { data: hoje, concluido: true }; }
      const novoE = T.computeStreakEngine(), novoN = T.computeNivelInfo(), antE = refEngine(), antN = refNivel();
      out.n++;
      if (JSON.stringify(novoE) !== JSON.stringify(antE)) out.difEngine.push({ s, novoE, antE });
      const cmp = ['xp', 'treinos', 'leves', 'marcos', 'xpBonusSeq', 'xpTreinos', 'xpSemana', 'xpMes', 'treinosSemana', 'treinosMes', 'tierIndex', 'diasNaPatente'];
      const dn = cmp.filter(k => novoN[k] !== antN[k]);
      if (dn.length) out.difNivel.push({ s, dn, novo: dn.map(k => novoN[k]), ant: dn.map(k => antN[k]) });
      if (novoN.streakAtual === novoE.streak) out.streakAtualOk++;
      const aberto = treinoAtivoKey(treinoKey(hoje)) && !st.checkins[hoje]?.concluido;
      if (aberto) { out.abertos++; if (antN.streakAtualAntigo !== novoE.streak) out.abertosDiferentes++; }
      if (novoE.freezesUsedTotal > 0) out.comCongelamento++;
      if (novoN.xpBonusSeq > 0) out.comBonus++;
    }
    return out;
  });
  t('150 histórias sorteadas', r.n === 150, r.n);
  t('computeStreakEngine idêntico à conta antiga (sequência, melhor, congelamentos, datas, fim, perfeita)', r.difEngine.length === 0, JSON.stringify(r.difEngine[0]));
  t('computeNivelInfo idêntico à conta antiga (XP, treinos, marcos, bônus, semana/mês, patente, dias na patente)', r.difNivel.length === 0, JSON.stringify(r.difNivel[0]));
  t('streakAtual do nível == sequência oficial em todas as histórias', r.streakAtualOk === 150, r.streakAtualOk + '/150');
  t('o sorteio cobre hoje em aberto, congelamento e bônus de sequência (cobertura)', r.abertos >= 30 && r.comCongelamento >= 20 && r.comBonus >= 20, JSON.stringify({ abertos: r.abertos, cong: r.comCongelamento, bonus: r.comBonus }));
  t('a conta antiga do nível divergia em hoje em aberto (prova de que o teste enxerga o defeito)', r.abertosDiferentes > 0, r.abertosDiferentes);
  t('sem erros de JS', p.errs.length === 0, p.errs.join('|'));
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas');
  process.exit(bad ? 1 : 0);
})();
