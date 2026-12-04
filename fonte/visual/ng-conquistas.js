/* NG+ — progresso das conquistas + "Próximos marcos".
   Tudo é DERIVADO dos dados que o app já guarda (nada novo é gravado, o formato do backup não muda). */
function achProgressList(){
  const eng = computeStreakEngine(), ni = computeNivelInfo(), tr = countTotalTreinos();
  const sem = statsSemana(mondayOfISO(todayISO()));
  const P = (cur, max, un, extra)=> ({cur:Math.max(0, Math.min(cur, max)), max:max, un:un, extra:extra||""});
  return {
    "Primeiro Passo":     P(tr, 1, "treino"),
    "Semana de Ferro":    P(eng.best, 7, "dias de sequência", "Conta a sua melhor sequência até hoje."),
    "Guerreiro do Mês":   P(eng.best, 30, "dias de sequência", "Conta a sua melhor sequência até hoje."),
    "Inabalável":         P(eng.best, 90, "dias de sequência", "Conta a sua melhor sequência até hoje."),
    "Centurião":          P(tr, 100, "treinos", "Dia leve não entra nesta conta."),
    "Patente Resistente": P(ni.tierIndex, 4, "degraus de patente", "Você está na patente "+ni.tierName+"."),
    "Patente Titã":       P(ni.tierIndex, 9, "degraus de patente", "Você está na patente "+ni.tierName+"."),
    "Recorde Pessoal":    P(hasCargaRegistrada() ? 1 : 0, 1, "registro de carga"),
    "Congelado no Tempo": P(eng.freezesUsedTotal, 1, "congelamento usado", "O congelamento entra sozinho quando você falta e ainda tem saldo."),
    "Aquecendo": P(tr, 10, "treinos"), "Pegando Ritmo": P(tr, 25, "treinos"), "Meio Século": P(tr, 50, "treinos"), "Maratonista": P(tr, 250, "treinos"), "Lenda da Academia": P(tr, 500, "treinos"),
    "Quinzena Firme": P(eng.best, 14, "dias de sequência", "Conta a sua melhor sequência até hoje."), "Dois Meses de Fogo": P(eng.best, 60, "dias de sequência", "Conta a sua melhor sequência até hoje."),
    "Meio Ano de Constância": P(eng.best, 180, "dias de sequência", "Conta a sua melhor sequência até hoje."), "Ano Inteiro": P(eng.best, 365, "dias de sequência", "Conta a sua melhor sequência até hoje."),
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

function abrirConquista(i){
  const a = ACHIEVEMENTS[i]; if(!a) return;
  const p = achProgressList()[a.nome] || {cur:0, max:1, un:"", extra:""};
  const feita = a.check();
  const body = document.createElement("div");
  body.innerHTML =
    '<h2>'+escapeHtml(a.nome)+'</h2>'+
    '<div class="sub">'+escapeHtml(a.desc)+'</div>'+
    '<div class="ach-det">'+
      (feita
        ? '<p class="ach-det-ok"><b>Conquista desbloqueada.</b> Ela fica com você, mesmo se a sequência quebrar.</p>'
        : '<div class="ach-det-top"><b>'+achProgTxt(p)+'</b><span>'+escapeHtml(p.un)+'</span></div>'+
          '<div class="ach-bar" aria-hidden="true"><i style="width:'+Math.round(p.cur/p.max*100)+'%"></i></div>'+
          (p.extra ? '<p class="ach-det-extra">'+escapeHtml(p.extra)+'</p>' : ''))+
    '</div>'+
    '<div class="modal-actions"><button class="btn primary" type="button" id="ach-close">Fechar</button></div>';
  openModal(body);
  body.querySelector("#ach-close").addEventListener("click", closeModal);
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
  const htmls = ACHIEVEMENTS.map((a,i)=>{
    const unlocked = flags[i];
    const p = prog[a.nome] || {cur:0, max:1, un:""};
    const color = ACHIEVEMENT_COLORS[i % ACHIEVEMENT_COLORS.length];
    const lbl = a.nome+": "+(unlocked ? "desbloqueada" : "bloqueada, "+achProgTxt(p)+" "+p.un)+". Toque para ver detalhes.";
    const novo = !!(vistas && unlocked && !vistas[i]);
    return '<button type="button" class="badge-item'+(unlocked?'':' locked')+(novo?' pop':'')+'" data-ach="'+i+'" aria-label="'+escapeHtml(lbl)+'">'+
      '<span class="badge-ic" style="'+(unlocked?('background:color-mix(in srgb, '+color+' 20%, transparent); border-color:color-mix(in srgb, '+color+' 45%, transparent); color:'+color+'; box-shadow:0 0 12px 1px color-mix(in srgb, '+color+' 40%, transparent);'):'')+'">'+
        BADGE_SHIELD_SVG +
        '<span class="badge-cat" aria-hidden="true">'+ic(catIco(a.nome))+'</span>'+
        (unlocked?'':'<span class="badge-lock">'+BADGE_LOCK_SVG+'</span>')+
      '</span>'+
      '<span class="badge-name">'+escapeHtml(a.nome)+'</span>'+
      (unlocked
        ? '<span class="badge-prog done" aria-hidden="true">Feita</span>'
        : '<span class="badge-bar" aria-hidden="true"><i style="width:'+Math.round(p.cur/p.max*100)+'%"></i></span><span class="badge-prog" aria-hidden="true">'+achProgTxt(p)+'</span>')+
    '</button>';
  });
  const secao = (titulo, lista, cls, nota)=> lista.length
    ? '<section class="vit-sec"><h3 class="vit-h">'+titulo+' <span>'+lista.length+'</span></h3>'+(nota ? '<p class="vit-nota">'+nota+'</p>' : '')+'<div class="vit-lista '+cls+'">'+lista.join("")+'</div></section>' : '';
  const vis = i=> achFiltro === "todas" || achCatDe(ACHIEVEMENTS[i].nome) === achFiltro;
  const ganhas = htmls.filter((_,i)=> flags[i] && vis(i)), faltam = htmls.filter((_,i)=> !flags[i] && vis(i));
  const pctTotal = Math.round(unlockedCount/ACHIEVEMENTS.length*100);
  const chip = (k, rot, ico, feitas, tot)=>
    '<button type="button" class="ach-chip" data-ach-f="'+k+'" aria-pressed="'+(achFiltro === k)+'">'+(ico ? ic(ico) : '')+'<span>'+escapeHtml(rot)+'</span><small>'+feitas+'/'+tot+'</small></button>';
  const filtros =
    '<div class="ach-total"><div class="ach-total-top"><b>'+unlockedCount+' de '+ACHIEVEMENTS.length+'</b><span>'+pctTotal+'%</span></div>'+
      '<div class="ach-bar" aria-hidden="true"><i style="width:'+pctTotal+'%"></i></div></div>'+
    '<div class="ach-filtros" role="group" aria-label="Filtrar conquistas por categoria">'+
      chip("todas", "Todas", "", unlockedCount, ACHIEVEMENTS.length)+
      ACH_CATS.map(c=>{ const ids = ACHIEVEMENTS.map((a,i)=> achCatDe(a.nome) === c.k ? i : -1).filter(i=> i >= 0); return chip(c.k, c.rot, c.ico, ids.filter(i=> flags[i]).length, ids.length); }).join("")+
    '</div>';
  el.innerHTML = filtros + secao("Na vitrine", ganhas, "vit-shelf") +
    (ganhas.length || achFiltro !== "todas" ? '' : '<p class="vit-vazia">A vitrine começa vazia: a primeira conquista aparece aqui assim que sair.</p>') +
    secao("Em progresso", faltam, "vit-grid", "Toque para ver o quanto falta.");
  el.onclick = function(ev){
    const f = ev.target.closest && ev.target.closest("[data-ach-f]");
    if(f){ achFiltro = f.dataset.achF; renderAchievements(); const novo = el.querySelector('[data-ach-f="'+achFiltro+'"]'); if(novo) novo.focus({preventScroll:true}); return; }
    const b = ev.target.closest && ev.target.closest("[data-ach]");
    if(b) abrirConquista(Number(b.dataset.ach));
  };
}

function renderMarcos(){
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
    '<div class="marco-sub">'+num(ni.xp)+' XP no total'+(eng.streak ? ' · sequência de '+eng.streak+(eng.streak === 1 ? ' dia' : ' dias') : '')+'.</div></li>');
  // 1) próxima patente
  if(ni.isMax){
    rows.push('<li class="marco"><div class="marco-top"><b>Patente máxima</b><span>'+escapeHtml(ni.tierName)+'</span></div><div class="marco-sub">Você chegou ao topo. Agora é manter o ritmo.</div></li>');
  } else {
    const falta = Math.max(0, ni.tierNeed - ni.xpInTier);
    rows.push(row(ni.proximaTier ? "Próxima patente: "+ni.proximaTier : "Concluir a patente "+ni.tierName, ni.xpInTier+" de "+ni.tierNeed+" XP", ni.xpInTier/ni.tierNeed,
      "Faltam "+falta+" XP, o equivalente a cerca de "+ni.treinosParaProxima+(ni.treinosParaProxima === 1 ? " treino." : " treinos.")));
  }
  // 2) próximo marco de sequência que ainda rende XP
  if(ni.proximoMarco){
    rows.push(row("Próximo marco de sequência", eng.streak+" de "+ni.proximoMarco+" dias", eng.streak/ni.proximoMarco,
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
