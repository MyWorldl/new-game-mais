/* NG+ — progresso das conquistas + "Próximos marcos".
   Tudo é DERIVADO dos dados que o app já guarda (nada novo é gravado, o formato do backup não muda). */
function achProgressList(){
  const eng = computeStreakEngine(), ni = computeNivelInfo(), tr = countTotalTreinos();
  const sem = statsSemana(mondayOfISO(todayISO()));
  const P = (cur, max, un, extra)=> ({cur:Math.max(0, Math.min(cur, max)), max:max, un:un, extra:extra||""});
  return {
    "Primeiro Passo":     P(tr, 1, "treino"),
    "Semana de Ferro":    P(eng.best, 7, "treinos em sequência", "Conta a sua melhor sequência até hoje."),
    "Guerreiro do Mês":   P(eng.best, 30, "treinos em sequência", "Conta a sua melhor sequência até hoje."),
    "Inabalável":         P(eng.best, 90, "treinos em sequência", "Conta a sua melhor sequência até hoje."),
    "Centurião":          P(tr, 100, "treinos", "Dia leve não entra nesta conta."),
    "Patente Resistente": P(ni.tierIndex, 4, "degraus de patente", "Você está na patente "+ni.tierName+"."),
    "Patente Titã":       P(ni.tierIndex, 9, "degraus de patente", "Você está na patente "+ni.tierName+"."),
    "Recorde Pessoal":    P(hasCargaRegistrada() ? 1 : 0, 1, "registro de carga"),
    "Congelado no Tempo": P(eng.freezesUsedTotal, 1, "congelamento usado", "O congelamento entra sozinho quando você falta e ainda tem saldo."),
    "Aquecendo": P(tr, 10, "treinos"), "Pegando Ritmo": P(tr, 25, "treinos"), "Meio Século": P(tr, 50, "treinos"), "Maratonista": P(tr, 250, "treinos"), "Lenda da Academia": P(tr, 500, "treinos"),
    "Quinzena Firme": P(eng.best, 14, "treinos em sequência", "Conta a sua melhor sequência até hoje."), "Dois Meses de Fogo": P(eng.best, 60, "treinos em sequência", "Conta a sua melhor sequência até hoje."),
    "Meio Ano de Constância": P(eng.best, 180, "treinos em sequência", "Conta a sua melhor sequência até hoje."), "Ano Inteiro": P(eng.best, 365, "treinos em sequência", "Conta a sua melhor sequência até hoje."),
    "Patente Praticante": P(ni.tierIndex, 2, "degraus de patente", "Você está na patente "+ni.tierName+"."), "Patente Atleta": P(ni.tierIndex, 5, "degraus de patente", "Você está na patente "+ni.tierName+"."), "Patente Campeão": P(ni.tierIndex, 7, "degraus de patente", "Você está na patente "+ni.tierName+"."),
    "Primeira Medida": P(countMedicoesCompletas(), 1, "medição completa", "Conta só quando peso, cintura, quadril e pescoço estão preenchidos na mesma medição."), "Olho no Progresso": P(countMedicoesRegistradas(), 10, "medições"),
    "Registro Visual": P(countFotosRegistradas(), 1, "foto"), "Álbum do Progresso": P(countFotosRegistradas(), 5, "fotos"),
    "Mês Perfeito": P(countSemanasPerfeitas(), 4, "semanas perfeitas"), "Trimestre Impecável": P(countSemanasPerfeitas(), 12, "semanas perfeitas"),
    "Hábitos em Dia": P(countDiasComHabito(), 7, "dias com hábitos"), "Mês de Hábitos": P(countDiasComHabito(), 30, "dias com hábitos"),
    "Cargas na Mão": P(countDiasComCarga(), 10, "dias com carga"), "Explorador de Exercícios": P(countExerciciosComCarga(), 10, "exercícios com carga"),
    "Um Mês de Jornada": P(diasDeJornada(), 30, "dias de jornada"), "Três Meses de Jornada": P(diasDeJornada(), 90, "dias de jornada"),
    "Regularidade Total": sem.cap > 0
      ? P(sem.feitos, sem.cap, "treinos desta semana", "Vale também uma semana perfeita no passado: aqui mostramos a semana atual.")
      : P(0, 1, "semana", "Sem treinos agendados nesta semana.")
  };
}
function achProgTxt(p){ return p.cur+" de "+p.max; }

/* PER-14 · categorias das conquistas (derivadas do nome; nada novo é gravado), com um ícone por categoria */
const ACH_CATS = [
  {k:"treino", rot:"Treinos", ico:"zap"},
  {k:"seq", rot:"Sequência", ico:"flame"},
  {k:"patente", rot:"Patentes", ico:"medal"},
  {k:"corpo", rot:"Corpo", ico:"ruler"},
  {k:"jornada", rot:"Hábitos e jornada", ico:"target"}
];
const ACH_CAT_DE = {
  "Primeiro Passo":"treino","Centurião":"treino","Aquecendo":"treino","Pegando Ritmo":"treino","Meio Século":"treino","Maratonista":"treino","Lenda da Academia":"treino",
  "Recorde Pessoal":"treino","Cargas na Mão":"treino","Explorador de Exercícios":"treino","Regularidade Total":"treino","Mês Perfeito":"treino","Trimestre Impecável":"treino",
  "Semana de Ferro":"seq","Guerreiro do Mês":"seq","Inabalável":"seq","Congelado no Tempo":"seq","Quinzena Firme":"seq","Dois Meses de Fogo":"seq","Meio Ano de Constância":"seq","Ano Inteiro":"seq",
  "Patente Resistente":"patente","Patente Titã":"patente","Patente Praticante":"patente","Patente Atleta":"patente","Patente Campeão":"patente",
  "Primeira Medida":"corpo","Olho no Progresso":"corpo","Registro Visual":"corpo","Álbum do Progresso":"corpo",
  "Hábitos em Dia":"jornada","Mês de Hábitos":"jornada","Um Mês de Jornada":"jornada","Três Meses de Jornada":"jornada"
};
const achCatDe = nome => ACH_CAT_DE[nome] || "treino";
let achFiltro = "todas";

/* PR-40 · Conquistas como no protótipo: contador + barra, abas Todas/Desbloqueadas/Bloqueadas, cartão "Mais perto de desbloquear"
   (toque num selo troca o cartão, sem abrir janela) e grade compacta de 6 colunas. As categorias (PER-14) continuam, fora do caminho. */
let achAba = 0, achSel = -1;
const ACH_ABAS = ["Todas", "Feitas", "Faltam"];   // rótulos curtos: "Desbloqueadas" vazava do botão a 320–390 px

function achTextoProg(a, p, feita){
  if(feita) return "Conquista desbloqueada. Ela fica com você, mesmo se a sequência quebrar.";
  return achProgTxt(p)+" "+p.un+". "+(p.max - p.cur === 1 ? "Falta 1" : "Faltam "+(p.max - p.cur))+"."+(p.extra ? " "+p.extra : "");
}

function renderAchievements(){
  const el = document.getElementById("achievements-grid");
  const countEl = document.getElementById("achievements-count");
  if(!el) return;
  const flags = ACHIEVEMENTS.map(a=>a.check());
  const prog = achProgressList();
  const unlockedCount = flags.filter(Boolean).length;
  if(countEl) countEl.textContent = unlockedCount+" de "+ACHIEVEMENTS.length+" desbloqueadas";
  if(achFiltro !== "todas" && !ACH_CATS.some(c=> c.k === achFiltro)) achFiltro = "todas";
  const vistas = renderAchievements._f;   // MOV-05: só o selo que acabou de abrir "pula"; ao redesenhar nada se repete
  renderAchievements._f = flags;
  const catIco = n => (ACH_CATS.find(c=> c.k === achCatDe(n)) || ACH_CATS[0]).ico;
  const P = i => prog[ACHIEVEMENTS[i].nome] || {cur:0, max:1, un:"", extra:""};
  // selecionada: a que a pessoa tocou; senão, a bloqueada mais perto de sair
  let sel = achSel;
  const porPerto = ACHIEVEMENTS.map((a,i)=> i).filter(i=> !flags[i]).sort((x,y)=> P(y).cur/P(y).max - P(x).cur/P(x).max);
  const primeira = sel < 0;
  if(sel < 0 || sel >= ACHIEVEMENTS.length) sel = porPerto.length ? porPerto[0] : 0;
  const vis = i=> (achFiltro === "todas" || achCatDe(ACHIEVEMENTS[i].nome) === achFiltro) && (achAba === 0 || (achAba === 1 ? flags[i] : !flags[i]));
  const itens = ACHIEVEMENTS.map((a,i)=> i).filter(vis);
  const celulas = itens.map(i=>{
    const a = ACHIEVEMENTS[i], unlocked = flags[i], p = P(i);
    const color = ACHIEVEMENT_COLORS[i % ACHIEVEMENT_COLORS.length];
    const lbl = a.nome+": "+(unlocked ? "desbloqueada" : "bloqueada, "+achProgTxt(p)+" "+p.un)+".";
    const novo = !!(vistas && unlocked && !vistas[i]);
    return '<button type="button" class="badge-item'+(unlocked?'':' locked')+(novo?' pop':'')+(i === sel ? ' sel' : '')+'" data-ach="'+i+'" aria-pressed="'+(i === sel)+'" aria-label="'+escapeHtml(lbl)+'"'+
      (unlocked ? ' style="--bc:'+color+'"' : '')+'>'+
      '<span class="badge-ic">'+BADGE_SHIELD_SVG+'<span class="badge-cat" aria-hidden="true">'+ic(catIco(a.nome))+'</span>'+
      (unlocked ? '' : '<span class="badge-lock">'+BADGE_LOCK_SVG+'</span>')+'</span>'+
      '<span class="badge-name">'+escapeHtml(a.nome)+'</span></button>';
  });
  const as = ACHIEVEMENTS[sel], ps = P(sel), fs = flags[sel];
  const tag = fs ? "Desbloqueada" : (primeira ? "Mais perto de desbloquear" : "Bloqueada");
  const cor = fs ? ACHIEVEMENT_COLORS[sel % ACHIEVEMENT_COLORS.length] : "var(--warn)";
  const pctSel = fs ? 100 : Math.round(ps.cur/ps.max*100);
  const pctTotal = Math.round(unlockedCount/ACHIEVEMENTS.length*100);
  const chip = (k, rot, ico, feitas, tot)=>
    '<button type="button" class="ach-chip" data-ach-f="'+k+'" aria-pressed="'+(achFiltro === k)+'">'+(ico ? ic(ico) : '')+'<span>'+escapeHtml(rot)+'</span><small>'+feitas+'/'+tot+'</small></button>';
  const catAtiva = achFiltro === "todas" ? "" : (ACH_CATS.find(c=> c.k === achFiltro) || {}).rot;
  const cats =
    '<details class="ach-cats"'+(achFiltro !== "todas" ? ' open' : '')+'><summary>Filtrar por categoria'+(catAtiva ? ': <b>'+escapeHtml(catAtiva)+'</b>' : '')+'</summary>'+
    '<div class="ach-filtros" role="group" aria-label="Filtrar conquistas por categoria">'+
      chip("todas", "Todas", "", unlockedCount, ACHIEVEMENTS.length)+
      ACH_CATS.map(c=>{ const ids = ACHIEVEMENTS.map((a,i)=> achCatDe(a.nome) === c.k ? i : -1).filter(i=> i >= 0); return chip(c.k, c.rot, c.ico, ids.filter(i=> flags[i]).length, ids.length); }).join("")+
    '</div></details>';
  const nOk = unlockedCount;
  const abas = [ACHIEVEMENTS.length, nOk, ACHIEVEMENTS.length - nOk];
  const segs =
    '<div class="seg seg-slide ach-abas" role="group" aria-label="Mostrar conquistas">'+
      ACH_ABAS.map((r,k)=> '<button type="button" data-ach-aba="'+k+'" aria-pressed="'+(achAba === k)+'">'+r+' ('+abas[k]+')</button>').join("")+
    '</div>';
  el.innerHTML =
    '<div class="ach-total"><span class="ach-pill">'+ic("trophy")+'<b>'+unlockedCount+' de '+ACHIEVEMENTS.length+'</b> desbloqueadas</span></div>'+
    '<div class="ach-bar ach-bar-total" role="img" aria-label="'+unlockedCount+' de '+ACHIEVEMENTS.length+' desbloqueadas ('+pctTotal+'%)"><i style="width:'+pctTotal+'%"></i></div>'+
    segs + cats +
    '<div class="ach-sel'+(fs ? ' ok' : '')+'" aria-live="polite" style="--sc:'+cor+'">'+
      '<span class="ach-sel-tag">'+tag+'</span>'+
      '<span class="ach-sel-nome">'+ic(catIco(as.nome))+'<span>'+escapeHtml(as.nome)+'</span></span>'+
      '<span class="ach-sel-desc">'+escapeHtml(as.desc)+'</span>'+
      '<span class="ach-bar" aria-hidden="true"><i style="width:'+pctSel+'%"></i></span>'+
      '<span class="ach-sel-prog">'+escapeHtml(achTextoProg(as, ps, fs))+'</span>'+
    '</div>'+
    (celulas.length ? '<div class="ach-grid" role="group" aria-label="Lista de conquistas">'+celulas.join("")+'</div>'
      : '<p class="vit-vazia">'+(achAba === 1 ? 'A primeira conquista aparece aqui assim que sair.' : 'Nada por aqui neste filtro.')+'</p>');
  el.onclick = function(ev){
    const f = ev.target.closest && ev.target.closest("[data-ach-f]");
    if(f){ achFiltro = f.dataset.achF; renderAchievements(); const novo = el.querySelector('[data-ach-f="'+achFiltro+'"]'); if(novo) novo.focus({preventScroll:true}); return; }
    const t = ev.target.closest && ev.target.closest("[data-ach-aba]");
    if(t){ achAba = Number(t.dataset.achAba); renderAchievements(); const novo = el.querySelector('[data-ach-aba="'+achAba+'"]'); if(novo) novo.focus({preventScroll:true}); return; }
    const b = ev.target.closest && ev.target.closest("[data-ach]");
    if(b){ achSel = Number(b.dataset.ach); renderAchievements(); const novo = el.querySelector('[data-ach="'+achSel+'"]'); if(novo) novo.focus({preventScroll:true}); }
  };
}

/* ng-modular-207 (K): temporadas de 12 semanas (início: ver TEMP_INICIO). Tudo sai dos check-ins: nada é gravado e nada é zerado (XP, patente e conquistas continuam).
   Conta a semana com a meta batida; semana sem nenhum dia de treino previsto (pausa inteira) não entra na conta. Selo: ouro com 5 de cada 6 semanas, prata com 2 de cada 3, bronze com metade. */
/* ng-modular-211: ninguém começa atrasado. As temporadas valem a partir da semana em que chegaram ao app (28/12/2026); quem se cadastra depois começa na semana do cadastro. */
const TEMP_INICIO = "2026-12-28";
const TEMP_SEMANAS = 12, TEMP_SELOS = [{k:"ouro", r:5/6}, {k:"prata", r:2/3}, {k:"bronze", r:1/2}];
function temporadas(){
  const hoje = mondayOfISO(todayISO()), cad = mondayOfISO(getTrackingStartISO()), ini = hoje >= TEMP_INICIO && cad < TEMP_INICIO ? TEMP_INICIO : cad, out = [];
  for(let s = ini, n = 1; s <= hoje && n < 200; s = addDaysISO(s, 7*TEMP_SEMANAS), n++){
    const sem = [];
    for(let i = 0; i < TEMP_SEMANAS; i++){
      const seg = addDaysISO(s, 7*i); if(seg > hoje){ sem.push("futura"); continue; }
      const w = statsSemana(seg); sem.push(w.ok ? "ok" : seg === hoje ? "atual" : !w.cap ? "fora" : "nao");
    }
    const ok = sem.filter(x=> x === "ok").length, validas = TEMP_SEMANAS - sem.filter(x=> x === "fora").length, fim = addDaysISO(s, 7*TEMP_SEMANAS - 1);
    const min = r=> Math.max(1, Math.ceil(validas*r - 1e-9)), selo = validas >= 6 ? (TEMP_SELOS.find(x=> ok >= min(x.r)) || null) : null;
    out.push({n, ini:s, fim, sem, ok, validas, selo: selo && selo.k, min, passou: fim < todayISO()});
  }
  return out;
}
function renderTemporada(){
  const el = document.getElementById("temporada-card"); if(!el) return;
  const l = state.perfil && diasAtivos().length ? temporadas() : []; el.hidden = !l.length; if(!l.length){ el.textContent = ""; return; }
  const t = l[l.length-1], semana = Math.min(TEMP_SEMANAS, t.sem.filter(x=> x !== "futura").length), prox = TEMP_SELOS.slice().reverse().find(x=> t.ok < t.min(x.r)), rest = t.sem.filter(x=> x === "futura" || x === "atual").length;
  const falta = prox ? t.min(prox.r) - t.ok : 0, ROT = {ok:"meta batida", nao:"meta não batida", atual:"em andamento", futura:"ainda por vir", fora:"em pausa"};
  const s = n=> n+" semana"+(n === 1 ? "" : "s");
  const frase = !prox ? "Selo de ouro garantido." : falta <= rest ? (t.selo ? "Selo de "+t.selo+" garantido. " : "")+"Mais "+s(falta)+" com a meta batida para o selo de "+prox.k+"." : (t.selo ? "Selo de "+t.selo+" garantido." : "O selo desta temporada não dá mais, mas cada semana conta para a próxima.");
  const ant = l.slice(0, -1).filter(x=> x.selo).reverse();
  el.innerHTML = '<div class="card-head"><h2 id="temp-t">Temporada '+num(t.n, 0)+'</h2><span class="hint">semana '+num(semana, 0)+' de '+TEMP_SEMANAS+'</span></div>'+
    '<ol class="temp-l" aria-label="Semanas da temporada">'+t.sem.map((x,i)=> '<li class="t-'+x+'"><span class="sr-only">Semana '+(i+1)+': '+ROT[x]+'</span></li>').join("")+'</ol>'+
    '<p class="temp-f"><b>'+num(t.ok, 0)+(t.ok === 1 ? ' semana' : ' semanas')+' com a meta batida.</b> '+escapeHtml(frase)+'</p>'+
    '<p class="hint">Vai até '+fmtDateBR(t.fim)+'. Na próxima, só as semanas recomeçam: XP, patente e conquistas continuam.</p>'+
    (ant.length ? '<ul class="temp-a" aria-label="Selos de temporadas anteriores">'+ant.map(x=> '<li class="s-'+x.selo+'">'+ic("trophy")+'<span>Temporada '+num(x.n, 0)+' · '+x.selo+'</span></li>').join("")+'</ul>' : '');
}
function renderMarcos(){
  try{ renderTemporada(); }catch(e){ ngReporta(e, "temporada"); }
  const ul = document.getElementById("marcos-list");
  if(!ul) return;
  const ni = computeNivelInfo(), eng = computeStreakEngine();
  const prog = achProgressList();
  const rows = [];
  const row = (titulo, texto, ratio, sub)=>
    '<li class="marco prox"><div class="marco-top"><b>'+escapeHtml(titulo)+'</b><span>'+escapeHtml(texto)+'</span></div>'+
    '<div class="ach-bar" aria-hidden="true"><i style="width:'+Math.round(Math.max(0, Math.min(1, ratio))*100)+'%"></i></div>'+
    (sub ? '<div class="marco-sub">'+escapeHtml(sub)+'</div>' : '')+'</li>';
  // 0) você está aqui (etapa 1 do caminho)
  rows.push('<li class="marco atual" aria-current="step"><div class="marco-top"><b>Você está aqui: patente '+escapeHtml(ni.tierName)+'</b><span>nível '+(ni.tierIndex+1)+' de '+NIVEL_TIERS.length+'</span></div>'+
    '<div class="marco-sub">'+num(ni.xp)+' XP no total'+(eng.streak ? ' · sequência de '+eng.streak+(eng.streak === 1 ? ' treino' : ' treinos') : '')+'.</div></li>');
  // 1) próxima patente
  if(ni.isMax){
    rows.push('<li class="marco"><div class="marco-top"><b>Patente máxima</b><span>'+escapeHtml(ni.tierName)+'</span></div><div class="marco-sub">Você chegou ao topo. Agora é manter o ritmo.</div></li>');
  } else {
    const falta = Math.max(0, ni.tierNeed - ni.xpInTier);
    rows.push(row(ni.proximaTier ? "Próxima patente: "+ni.proximaTier : "Concluir a patente "+ni.tierName, num(ni.xpInTier)+" de "+num(ni.tierNeed)+" XP", ni.xpInTier/ni.tierNeed,
      "Faltam "+falta+" XP, o equivalente a cerca de "+ni.treinosParaProxima+(ni.treinosParaProxima === 1 ? " treino." : " treinos.")));
  }
  // 2) próximo marco de sequência que ainda rende XP
  if(ni.proximoMarco){
    rows.push(row("Próximo marco de sequência", eng.streak+" de "+ni.proximoMarco+" treinos", eng.streak/ni.proximoMarco,
      "Ao chegar lá você ganha +"+NIVEL_XP_POR_MARCO+" XP (uma vez só)."));
  } else {
    rows.push('<li class="marco"><div class="marco-top"><b>Marcos de sequência</b><span>todos alcançados</span></div></li>');
  }
  // 3) a conquista bloqueada mais perto de sair
  let melhor = null;
  ACHIEVEMENTS.forEach((a,i)=>{
    if(a.check()) return;
    const p = prog[a.nome]; if(!p) return;
    const r = p.cur / p.max;
    if(!melhor || r > melhor.r) melhor = {a:a, p:p, r:r};
  });
  if(melhor) rows.push(row("Conquista mais perto: "+melhor.a.nome, achProgTxt(melhor.p)+" "+melhor.p.un, melhor.r, melhor.a.desc));
  else rows.push('<li class="marco"><div class="marco-top"><b>Conquistas</b><span>todas desbloqueadas</span></div></li>');
  ul.innerHTML = rows.join("");
}
