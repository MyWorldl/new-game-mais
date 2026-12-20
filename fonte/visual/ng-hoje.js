/* NG+ v3 · Fase 3 — tela Hoje: anel duplo, carrossel de métricas e missões de hoje.
   Só LÊ o que o app já calcula (computeStreakEngine, statsSemana, medições, check-in de hoje); nenhum dado novo é gravado.
   As ações reaproveitam botões e funções que já existem (iniciar treino, peso, hábitos). */
function hojeAtualizaAnelSemana(cur, total){
  const r = document.getElementById("today-ring-semana"), box = document.getElementById("today-ring-box");
  if(!r) return;
  const s = statsSemana(mondayOfISO(todayISO())), alvo = s.meta || s.cap;
  const frac = alvo ? Math.max(0, Math.min(1, s.feitos / alvo)) : 0, c = 2*Math.PI*25;
  r.setAttribute("stroke-dasharray", c.toFixed(1));
  r.setAttribute("stroke-dashoffset", (c*(1-frac)).toFixed(1));
  hojeAneisMeta();
  if(box) box.setAttribute("aria-label", "Hoje: "+(total > 0 ? cur+" de "+total+" exercícios" : "dia sem treino")+". Semana: "+(alvo ? s.feitos+" de "+alvo+" treinos da meta" : "sem treinos agendados")+".");
}
/* ng-modular-182 · anel duplo de metas na tela Hoje: anel de fora = treinos da meta da semana; anel de dentro = treinos concluídos no mês */
function hojeAneisMeta(){
  const hero = document.getElementById("today-hero"); if(!hero) return;
  let box = document.getElementById("hoje-aneis");
  if(!box){
    box = document.createElement("section"); box.id = "hoje-aneis"; box.className = "card hoje-aneis";
    box.setAttribute("aria-label", "Metas de treino: semana e mês");
    box.innerHTML = '<div class="ha-svgw"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="ha-trilha" cx="48" cy="48" r="40"/><circle class="ha-sem" id="ha-sem" cx="48" cy="48" r="40" transform="rotate(-90 48 48)"/><circle class="ha-trilha" cx="48" cy="48" r="28"/><circle class="ha-mes" id="ha-mes" cx="48" cy="48" r="28" transform="rotate(-90 48 48)"/><circle class="ha-ritmo" id="ha-ritmo" cx="48" cy="20" r="3"/></svg>'+
      '<div class="ha-centro"><b id="ha-num">0/0</b><small>TREINOS</small></div></div>'+
      '<ul class="ha-leg"><li><i class="ha-dot sem" aria-hidden="true"></i><span id="ha-t-sem"></span></li><li><i class="ha-dot mes" aria-hidden="true"></i><span id="ha-t-mes"></span></li></ul>';
    hero.after(box);
  }
  const s = statsSemana(mondayOfISO(todayISO())), alvo = s.meta || s.cap || 0, feitos = s.feitos || 0;
  const M = statsMes(), mes = M.feitos, alvoMes = M.alvo, ritmo = M.ritmo;   /* ng-modular-185: o mês vem de statsMes (um cálculo só) */
  const ring = (id, r, frac) => { const e = document.getElementById(id), c = 2*Math.PI*r; e.setAttribute("stroke-dasharray", c.toFixed(1)); e.setAttribute("stroke-dashoffset", (c*(1-Math.max(0, Math.min(1, frac)))).toFixed(1)); };
  ring("ha-sem", 40, alvo ? feitos/alvo : 0); ring("ha-mes", 28, alvoMes ? mes/alvoMes : 0);
  /* marcador de ritmo: onde o anel do mês deveria estar hoje, pela meta */
  const tk = document.getElementById("ha-ritmo");
  if(tk){ const ang = -Math.PI/2 + 2*Math.PI*(alvoMes ? Math.min(1, ritmo/alvoMes) : 0); tk.setAttribute("cx", (48 + 28*Math.cos(ang)).toFixed(1)); tk.setAttribute("cy", (48 + 28*Math.sin(ang)).toFixed(1)); tk.style.display = alvoMes ? "" : "none"; }
  const bonus = alvo ? Math.max(0, feitos - alvo) : 0;
  document.getElementById("ha-num").textContent = alvo ? Math.min(feitos, alvo)+"/"+alvo : "—";
  const lin = (id, rot, txt) => { const e = document.getElementById(id); e.textContent = ""; const b = document.createElement("b"); b.textContent = rot; e.append(b, " · " + txt); };
  lin("ha-t-sem", "Semana", alvo ? Math.min(feitos, alvo)+" de "+alvo+" treinos da meta"+(bonus ? " · +"+bonus+" bônus" : "") : "sem meta definida");
  lin("ha-t-mes", "Mês", mes+(alvoMes ? " de "+alvoMes : "")+" treino"+(mes === 1 ? "" : "s")+" concluído"+(mes === 1 ? "" : "s")+(alvoMes ? " · ritmo até hoje: "+ritmo : ""));
  box.setAttribute("aria-label", "Metas de treino. Semana: "+(alvo ? feitos+" de "+alvo+" treinos da meta" : "sem meta")+". Mês: "+mes+(alvoMes ? " de "+alvoMes+", ritmo da meta até hoje "+ritmo : "")+" treinos concluídos.");
  box.classList.toggle("meta-ok", !!alvo && feitos >= alvo);
}
function hojeIrHabitos(){
  Promise.resolve(showTabAnimated("corpo")).then(()=> setTimeout(()=>{ const i = document.getElementById("h-sono"); if(i){ revelaPainelDe(i); i.scrollIntoView({block:"center"}); i.focus({preventScroll:true}); } }, 60));
}
function hojeDiasDesde(iso){
  const a = new Date(iso+"T12:00:00"), b = new Date(todayISO()+"T12:00:00");
  return Math.max(0, Math.round((b - a) / 864e5));
}
function hojeHabitosHoje(){
  const c = state.checkins[todayISO()], h = (c && c.hab) || {};
  const tem = v => v !== undefined && v !== null && v !== "" && Number(v) > 0;
  const itens = [];
  if(tem(h.sono)) itens.push(num(Number(h.sono), 1)+" h de sono");
  if(tem(h.passos)) itens.push(Number(h.passos).toLocaleString("pt-BR")+" passos");
  if(tem(h.cardio)) itens.push(h.cardio+" min de cárdio");
  return itens;
}
function hojeMetricas(){
  const hoje = todayISO(), out = [];
  // PR D: sequência e peso saíram do carrossel (a sequência tem o cartão grande e a lateral; o peso tem o tile do Painel)
  // ng-modular-150: o cartão "Treinos da semana 2/5" saiu daqui: o progresso da semana mora em "Sua semana" (grade, anel e meta), sem repetir em outro cartão
  // hábitos de hoje
  const hb = hojeHabitosHoje();
  out.push({id:"hab", rot:"Hábitos de hoje", valor:hb.length+"/3", unid:"registros", sub: hb.length ? hb.join(" · ") : "Nada registrado hoje (opcional)",
    ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>', barra: Math.round(hb.length/3*100)});
  return out;
}
function renderHojeMetricas(){
  const tr = document.getElementById("hm-trilho");
  if(!tr) return;
  const ms = hojeMetricas();
  tr.innerHTML = ms.map((m, i)=>
    '<button type="button" class="hm-card" data-hm="'+m.id+'" aria-label="'+(i+1)+' de '+ms.length+': '+escapeHtml(m.rot)+', '+escapeHtml(m.valor+(m.unid ? ' '+m.unid : ''))+'. '+escapeHtml(m.sub)+'">'+
      '<span class="hm-top"><span class="hm-ic" aria-hidden="true">'+m.ic+'</span><span class="eyebrow">'+escapeHtml(m.rot)+'</span></span>'+
      '<span class="hm-val"><b>'+escapeHtml(m.valor)+'</b>'+(m.unid ? '<small>'+escapeHtml(m.unid)+'</small>' : '')+'</span>'+
      '<span class="hm-sub">'+escapeHtml(m.sub)+'</span>'+
      (m.barra != null ? '<span class="hm-bar" aria-hidden="true"><i data-w="'+m.barra+'"></i></span>' : '')+
    '</button>').join("");
  tr.querySelectorAll(".hm-bar i").forEach(i=>{ i.style.setProperty("--p", i.dataset.w/100); });
}
function hojeMissoes(){
  const hoje = todayISO(), day = state.rotina[treinoKey(hoje)], c = state.checkins[hoje];
  const live = document.getElementById("btn-treino-ao-vivo");
  const lista = [];
  if(!state.perfil) lista.push({id:"cadastro", txt:"Fazer o seu cadastro", sub:"Leva 1 minuto e libera o treino e a dieta", feita:false, acao:"Começar"});
  else if(!day || !day.ativo || !(day.exercicios||[]).length) lista.push({id:"descanso", txt:"Descansar hoje", sub:"Dia sem treino: sono, proteína e uma caminhada leve contam", feita:true, descanso:true});
  else lista.push({id:"treino", txt: c && c.concluido ? "Treino de hoje concluído" : "Concluir o treino de hoje", sub: day.nome, feita: !!(c && c.concluido), acao: live && !live.disabled ? "Abrir" : ""});
  const hb = hojeHabitosHoje();
  lista.push({id:"hab", txt: hb.length ? "Hábitos de hoje registrados" : "Registrar sono, passos e cárdio", sub: hb.length ? hb.join(" · ") : "Opcional · não vale XP e não entra na sequência", feita: hb.length > 0, acao: hb.length ? "" : "Registrar"});
  const rec = pesoRecente();
  lista.push({id:"peso", txt: rec ? "Peso registrado esta semana" : "Registrar o seu peso", sub: rec ? "Última medição nos últimos 7 dias" : "Faz mais de 7 dias da última medição", feita: rec, acao: rec ? "" : "Registrar"});
  return lista;
}
const HOJE_IC_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const HOJE_IC_LUA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>';
/* Polimento das telas: contador em pílula (.cnt) e barra fina (.pgb) no cartão de Missões; a barra segue a aba escolhida (Hoje, semana ou mês) */
function pgbMissoes(){
  const bar = document.getElementById("chal-pgb"); if(!bar) return;
  let feitas, total;
  if(challengeScope === "hoje"){ const ms = hojeMissoes(); total = ms.length; feitas = ms.filter(m=> m.feita).length; }
  else { const w = computeWeeklyChallenges(), m = computeMonthlyChallenges(); total = w.length + m.length; feitas = w.filter(i=> i.done).length + m.filter(i=> i.done).length; }
  const pct = total ? Math.round(feitas / total * 100) : 0;
  bar.hidden = !total;
  bar.querySelector("i").style.width = pct+"%";
  bar.setAttribute("aria-label", feitas+" de "+total+" missões feitas");
  ["hmi-count","challenges-count"].forEach(id=>{ const e = document.getElementById(id); if(e) e.classList.toggle("done", total > 0 && feitas === total); });
}
/* Humor do dia (Hoje): 3 toques gravam a energia (a mesma resposta de "Como você está hoje?" das Configurações) e a sugestão do dia acompanha. */
const HOJE_HUMOR_TXT = [
  "Sem pressão: faça o treino mais curto ou registre um dia leve (caminhada, cárdio leve ou mobilidade). Os dois contam e a sequência segue.",
  "Plano completo. Siga o treino de hoje no seu ritmo.",
  "Plano completo. Se sobrar fôlego, uma série extra no último exercício, sem obrigação."
];
function renderHojeHumor(){
  const box = document.getElementById("hoje-humor"); if(!box) return;
  const iso = todayISO(), key = treinoKey(iso);
  const ativo = !!state.perfil && treinoAtivoKey(key) && !(state.checkins[iso] && state.checkins[iso].concluido);
  box.hidden = !ativo;
  if(!ativo) return;
  const v = recupDia(iso).energia;
  box.querySelectorAll("button[data-humor]").forEach(b=>{
    const on = Number(b.dataset.humor) === v;
    b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  document.getElementById("humor-txt").textContent = v == null ? "Toque em como você está: a sugestão do dia acompanha. É opcional." : HOJE_HUMOR_TXT[v];
  document.getElementById("humor-leve").hidden = v !== 0;
}
function renderHojeMissoes(){
  const ul = document.getElementById("hmi-lista"), cnt = document.getElementById("hmi-count");
  if(!ul) return;
  const ms = hojeMissoes(), feitas = ms.filter(m=> m.feita).length;
  if(cnt) cnt.textContent = feitas+" de "+ms.length+" feitas";
  pgbMissoes();
  const fo = ms.findIndex(m=> !m.feita);
  ul.innerHTML = ms.map((m, i)=>
    '<li class="hmi-item'+(m.feita ? ' feita' : '')+(i === fo ? ' hl' : '')+'" data-hmi="'+m.id+'">'+
      '<span class="hmi-st" aria-hidden="true">'+(m.descanso ? HOJE_IC_LUA : m.feita ? HOJE_IC_OK : '')+'</span>'+
      '<span class="hmi-tx"><b>'+escapeHtml(m.txt)+'</b><small>'+escapeHtml(m.sub)+'</small></span>'+
      '<span class="hmi-estado">'+(m.descanso ? 'Descanso' : m.feita ? 'Feita' : 'Em aberto')+'</span>'+
      (m.acao ? '<button type="button" class="btn hmi-go" data-hmi-go="'+m.id+'">'+m.acao+'</button>' : '')+
    '</li>').join("");
}
(function setupHoje(){
  const tr = document.getElementById("hm-trilho"), mis = document.getElementById("hoje-missoes");
  if(tr){
    tr.addEventListener("click", (e)=>{
      const b = e.target.closest(".hm-card"); if(!b) return;
      const id = b.dataset.hm;
      if(id === "peso") irParaPeso();
      else if(id === "hab") hojeIrHabitos();
      else { const s = document.getElementById("cc-semana"); if(s) s.scrollIntoView({block:"start"}); }
    });
  }
  const hum = document.getElementById("hoje-humor");
  if(hum) hum.addEventListener("click", (e)=>{
    const b = e.target.closest("button[data-humor]");
    if(b){ saveRecup(todayISO(), "energia", Number(b.dataset.humor)); renderHojeHumor(); renderRecupConfig(); return; }
    if(e.target.closest("#humor-leve")) registrarDiaLeve();
  });
  if(mis) mis.addEventListener("click", (e)=>{
    const b = e.target.closest("[data-hmi-go]"); if(!b) return;
    const id = b.dataset.hmiGo;
    if(id === "peso") irParaPeso();
    else if(id === "hab") hojeIrHabitos();
    else { const live = document.getElementById("btn-treino-ao-vivo"); if(live && !live.disabled) live.click(); }
  });
})();
