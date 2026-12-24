/* NG+ — Ranking entre os cadastrados (Combinado, XP/nível, sequência de dias e treinos; por semana, mês ou geral).
   Analogia: é o placar do grupo da academia. Cada um escreve só o próprio resultado no quadro; ninguém vê peso, medidas, fotos ou hábitos de ninguém.
   Como funciona: o app calcula as 3 métricas no aparelho e chama a função publicar_ranking (Supabase). O SERVIDOR lê o apelido e a idade do próprio perfil
   da pessoa (não confia no que o aparelho diz): menor de 18 anos, ou sem idade informada, nunca entra e a linha é apagada. Todos os adultos entram por padrão;
   quem sai (Configurações ou aba Treino › Ranking) tem a linha apagada e também deixa de ver o quadro. Sem login ou sem internet, o ranking some sem erro. */
/* as colunas "xpP", "treinosP" e "comb" não vêm do servidor: são calculadas no aparelho para o período escolhido (rkLinhasP) */
const RK_METRICAS = [
  {k:"comb", rot:"Combinado",  col:"comb",      sec:"xpP"},
  {k:"xp",   rot:"Nível e XP", col:"xpP",       sec:"sequencia"},
  {k:"seq",  rot:"Sequência",  col:"sequencia", sec:"xpP"},
  {k:"tre",  rot:"Treinos",    col:"treinosP",  sec:"xpP"}
];
const RK_PERIODOS = [{k:"semana", rot:"Semana"}, {k:"mes", rot:"Mês"}, {k:"geral", rot:"Geral"}];
const RK_PESOS = {xp:0.5, seq:0.3, tre:0.2};   // Combinado = 50% XP + 30% sequência + 20% treinos, cada um dividido pelo líder do grupo visível
let rkEscadaAberta = false, rkMetrica = "xp", rkPeriodo = "geral", rkCache = null, rkEu = null, rkErro = false, rkCarregando = false, rkTentou = 0, rkUltPub = 0, rkUltHash = "", rkSaidaOk = false;
function rkNuvem(){ const n = window.ngNuvem; return n && n.client ? n : null; }
function rkIdade(){ const n = Number((state.perfil || {}).idade); return isFinite(n) && n > 0 ? Math.floor(n) : null; }
function rkAdulto(){ const i = rkIdade(); return i != null && i >= 18; }
function rkOculto(){ return !!(state.settings && state.settings.rankingOculto); }
/* segunda-feira da semana de hoje (AAAA-MM-DD) e mês de hoje (AAAA-MM): as mesmas referências que o servidor confere */
function rkRefs(){ const t = todayISO(); return {semana: addDaysISO(t, -((new Date(t+"T00:00:00").getDay() + 6) % 7)), mes: t.slice(0, 7)}; }
function rkMeus(){
  const info = computeNivelInfo();
  return {xp:info.xp, nivel:info.tierIndex + 1, sequencia:computeStreak(), treinos:info.treinos, treinos_semana:info.treinosSemana, treinos_mes:info.treinosMes,
          xp_semana:info.xpSemana, xp_mes:info.xpMes, semana_ref:info.semanaRef, mes_ref:info.mesRef};
}
/* valores do período escolhido; linha com referência de outro período (a pessoa não abriu o app nesta semana ou neste mês) vale zero */
function rkLinhasP(linhas, periodo){
  const ref = rkRefs(), per = periodo || "geral";
  const l = (linhas || []).map(r=>{
    let xpP = Number(r.xp) || 0, trP = Number(r.treinos) || 0;
    if(per === "semana"){ const ok = r.semana_ref === ref.semana; xpP = ok ? Number(r.xp_semana) || 0 : 0; trP = ok ? Number(r.treinos_semana) || 0 : 0; }
    else if(per === "mes"){ const ok = r.mes_ref === ref.mes; xpP = ok ? Number(r.xp_mes) || 0 : 0; trP = ok ? Number(r.treinos_mes) || 0 : 0; }
    return Object.assign({}, r, {xpP, treinosP:trP, sequencia:Number(r.sequencia) || 0});
  });
  const mx = (f)=> Math.max(0, ...l.map(f));
  const mXp = mx(r=> r.xpP), mSeq = mx(r=> r.sequencia), mTre = mx(r=> r.treinosP);
  const fr = (v, m)=> m > 0 ? v / m : 0;
  l.forEach(r=>{ r.comb = Math.round(100 * (RK_PESOS.xp * fr(r.xpP, mXp) + RK_PESOS.seq * fr(r.sequencia, mSeq) + RK_PESOS.tre * fr(r.treinosP, mTre)) * 10) / 10; });
  return l;
}
/* posição com empate: quem tem o mesmo valor ocupa a mesma posição (1, 2, 2, 4) */
function rkOrdena(linhas, mk, periodo){
  const m = RK_METRICAS.find(x=> x.k === mk) || RK_METRICAS[0];
  const l = rkLinhasP(linhas, periodo || rkPeriodo).sort((a, b)=> (b[m.col] - a[m.col]) || (b[m.sec] - a[m.sec]) || String(a.apelido).localeCompare(String(b.apelido), "pt-BR"));
  return l.map(r=> Object.assign({}, r, {pos: 1 + l.filter(o=> o[m.col] > r[m.col]).length}));
}
function rkValor(r, mk){
  if(mk === "seq") return r.sequencia + (r.sequencia === 1 ? " treino" : " treinos");
  if(mk === "tre") return r.treinosP + (r.treinosP === 1 ? " treino" : " treinos");
  if(mk === "comb") return Number(r.comb).toLocaleString("pt-BR", {maximumFractionDigits:1}) + " pts";
  return "Nível " + r.nivel + " · " + Number(r.xpP != null ? r.xpP : r.xp).toLocaleString("pt-BR") + " XP";
}
/* quanto falta para passar quem está logo acima, na métrica escolhida; null quando a pessoa já lidera */
function rkProxima(l, meu, mk){
  if(!meu || meu.pos <= 1) return null;
  const m = RK_METRICAS.find(x=> x.k === mk) || RK_METRICAS[0], mine = Number(meu[m.col]) || 0;
  const acima = l.filter(r=> (Number(r[m.col]) || 0) > mine).map(r=> Number(r[m.col]) || 0);
  if(!acima.length) return null;
  const alvo = Math.min.apply(null, acima), falta = alvo - mine;
  const alvoPos = 1 + l.filter(r=> (Number(r[m.col]) || 0) > alvo).length;
  const un = mk === "seq" ? (falta === 1 ? "dia" : "dias") : mk === "tre" ? (falta === 1 ? "treino" : "treinos") : mk === "comb" ? "pts" : "XP";
  const f = mk === "comb" ? Math.round(falta * 10) / 10 : falta;
  return {falta:f, alvo, alvoPos, mine, txt: "faltam "+f.toLocaleString("pt-BR", {maximumFractionDigits:1})+" "+un+" para o "+alvoPos+"º lugar"};
}
/* barra "Sua posição": só aparece fixa abaixo do topo quando o resumo saiu da tela (rolando a lista) */
let rkFixaObs = null, rkFixaRo = null;
function rkFixaHtml(l, meu, mk){
  if(!meu) return "";
  const pr = rkProxima(l, meu, mk);
  const pct = pr ? Math.max(4, Math.min(100, Math.round(pr.mine / pr.alvo * 100))) : 100;
  return '<div class="rk-fixa" id="rk-fixa" hidden role="status" aria-label="Sua posição no ranking">'+
    '<b class="rk-fixa-pos">'+meu.pos+'º<small> de '+l.length+'</small></b> '+
    '<span class="rk-fixa-txt">'+(pr ? escapeHtml(pr.txt) : 'Você está na frente')+'</span>'+
    '<span class="rk-fixa-barra" aria-hidden="true"><i style="inline-size:'+pct+'%"></i></span></div>';
}
function rkLimpaFixa(){
  if(rkFixaObs){ rkFixaObs.disconnect(); rkFixaObs = null; }
  if(rkFixaRo){ rkFixaRo.disconnect(); rkFixaRo = null; }
  document.querySelectorAll("body > #rk-fixa").forEach(e=> e.remove());
}
/* MOV-18 · a barra "Sua posição" entra e sai com um deslize curto; sem movimento (ou ao trocar de tela) some na hora */
function rkFixaMostra(fixa, mostrar, imediato){
  clearTimeout(fixa._saida); fixa.classList.remove("saindo");
  if(mostrar){ fixa.hidden = false; return; }
  if(fixa.hidden) return;
  if(imediato || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)){ fixa.hidden = true; return; }
  fixa.classList.add("saindo");
  fixa._saida = setTimeout(()=>{ fixa.classList.remove("saindo"); fixa.hidden = true; }, 200);
}
function rkLigaFixa(box){
  rkLimpaFixa();
  const fixa = box.querySelector("#rk-fixa"), alvo = box.querySelector(".rk-resumo");
  if(!fixa || !alvo || !window.IntersectionObserver) return;
  document.body.appendChild(fixa);   // fora das telas: um ancestral com transform (animação de troca de tela) prenderia o "fixed" dentro dele
  /* o IntersectionObserver não avisa quando a tela some (display:none) com o resumo já fora da vista: a barra ficava sobre Hoje, Dieta e Perfil.
     Quem avisa é o ResizeObserver (a caixa passa a ter tamanho zero, e volta a ter ao reabrir); os dois usam a mesma conta. */
  const confere = () => {
    const fora = box.offsetParent === null;
    if(fora){ rkFixaMostra(fixa, false, true); return; }
    const r = alvo.getBoundingClientRect();
    const visivel = r.bottom > 72 && r.top < (window.innerHeight || document.documentElement.clientHeight);
    rkFixaMostra(fixa, !visivel, false);
  };
  rkFixaObs = new IntersectionObserver(confere, {rootMargin:"-72px 0px 0px 0px"});
  rkFixaObs.observe(alvo);
  if(window.ResizeObserver){ rkFixaRo = new ResizeObserver(confere); rkFixaRo.observe(box); }
}
function rkQuando(em){ const m = Math.round((Date.now() - em) / 60000); return m < 1 ? "agora há pouco" : "há " + m + " min"; }
async function rkSessaoId(){
  if(rkEu) return rkEu;
  const N = rkNuvem(); if(!N) return null;
  try{ const r = await N.client.auth.getSession(); rkEu = r && r.data && r.data.session ? r.data.session.user.id : null; }catch(e){}
  return rkEu;
}
async function rkPublicar(forca){
  const N = rkNuvem(); if(!N || !rkAdulto() || rkOculto() || navigator.onLine === false) return null;
  const d = rkMeus(), h = JSON.stringify(d), agora = Date.now();
  if(!forca && (agora - rkUltPub < 60e3 || (h === rkUltHash && agora - rkUltPub < 6 * 3600e3))) return null;
  try{
    const r = await N.client.rpc("publicar_ranking", {p_xp:d.xp, p_nivel:d.nivel, p_sequencia:d.sequencia, p_treinos:d.treinos, p_treinos_semana:d.treinos_semana, p_treinos_mes:d.treinos_mes,
      p_xp_semana:d.xp_semana, p_xp_mes:d.xp_mes, p_semana_ref:d.semana_ref, p_mes_ref:d.mes_ref});
    if(r.error) return null;
    rkUltPub = agora; rkUltHash = h; return r.data;
  }catch(e){ return null; }
}
async function rkLer(forca){
  const N = rkNuvem(); if(!N) return null;
  if(!forca && rkCache && Date.now() - rkCache.em < 5 * 60e3) return rkCache.linhas;
  const r = await N.client.from("ranking").select("user_id,apelido,xp,nivel,sequencia,treinos,treinos_semana,treinos_mes,xp_semana,xp_mes,semana_ref,mes_ref,atualizado_em").limit(200);
  if(r.error) throw r.error;
  rkCache = {linhas:r.data || [], em:Date.now()};
  return rkCache.linhas;
}
/* garante a linha apagada de quem saiu ou deixou de ser elegível (uma vez por abertura do app) */
async function rkRetiraSeNecessario(){
  const N = rkNuvem(); if(!N || rkSaidaOk || navigator.onLine === false) return;
  if(rkIdade() == null && !rkOculto()) return;
  if(!rkOculto() && rkAdulto()) return;
  try{ const r = await N.client.rpc("sair_do_ranking"); if(!r.error) rkSaidaOk = true; }catch(e){}
}
async function rkAtualizar(forca){
  if(rkCarregando || !rkNuvem()) return;
  rkCarregando = true; rkTentou = Date.now();
  try{
    await rkRetiraSeNecessario();
    if(rkAdulto() && !rkOculto()){
      await rkPublicar(!!forca);
      await rkSessaoId();
      await rkLer(true);
      rkErro = false;
    }
  }catch(e){ rkErro = true; }
  rkCarregando = false;
  renderRankingTreino(true); renderRankingConfig();
}
/* o ranking só existe para quem está na nuvem, é adulto e não saiu; em qualquer outro caso o cartão de Hoje fica escondido */
function rkPrecisaAtualizar(){
  if(!rkNuvem() || rkCarregando) return false;
  if(!rkCache) return Date.now() - rkTentou > 60e3;
  return Date.now() - rkCache.em > 5 * 60e3 && Date.now() - rkTentou > 60e3;
}
function rkPatente(r){ const t = NIVEL_TIERS[Math.max(0, Math.min(NIVEL_TIERS.length, Number(r.nivel) || 1) - 1)]; return t ? t.name : ""; }
function rkMax(linhas, mk){ const m = RK_METRICAS.find(x=> x.k === mk) || RK_METRICAS[0]; return Math.max(1, ...linhas.map(r=> Number(r[m.col]) || 0)); }
function rkPct(r, mk, max){ const m = RK_METRICAS.find(x=> x.k === mk) || RK_METRICAS[0]; return Math.max(2, Math.min(100, Math.round(((Number(r[m.col]) || 0) / max) * 100))); }
/* linha da lista. Com `max`, ganha a barra proporcional ao líder e (em telas largas) as outras duas métricas em colunas. */
function rkLinhaHtml(r, mk, eu, max){
  const voce = eu && r.user_id === eu;
  const medalha = r.pos <= 3 ? '<span class="rk-med rk-med'+r.pos+'" aria-hidden="true">'+r.pos+'</span>' : '<span class="rk-pos" aria-hidden="true">'+r.pos+'º</span>';
  let extra = "", barra = "", pat = "";
  if(max){
    barra = '<span class="rk-barra" aria-hidden="true"><i style="inline-size:'+rkPct(r, mk, max)+'%"></i></span>';
    pat = '<span class="rk-pat" style="--pat:var(--t'+(Math.max(1, Math.min(NIVEL_TIERS.length, Number(r.nivel) || 1)))+')">'+escapeHtml(rkPatente(r))+'</span>';
    extra = '<span class="rk-extra" aria-hidden="true">'+RK_METRICAS.filter(m=> m.k !== mk && m.k !== "comb").map(m=> '<span>'+escapeHtml(rkValor(r, m.k))+'</span>').join("")+'</span>';
  }
  return '<li class="rk-item'+(voce ? ' rk-eu' : '')+(max ? ' rk-comb' : '')+'">'+medalha+
    '<span class="rk-nome"><span class="sr-only">'+r.pos+'º lugar: </span>'+escapeHtml(r.apelido)+(voce ? ' <small>(você)</small>' : '')+'</span>'+pat+extra+
    '<b class="rk-val">'+escapeHtml(rkValor(r, mk))+'</b>'+barra+'</li>';
}
/* pódio em degraus: 2º, 1º, 3º. O 1º é o mais alto. */
/* RNK-05 · pódio com coroa no 1º, avatar com iniciais (a foto, quando é você) e a marca "você". A foto de ninguém mais sai do aparelho: o quadro só traz apelido e números. */
const RK_COROA = '<svg class="rk-coroa" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z" fill="currentColor"/><rect x="5" y="19.5" width="14" height="1.8" rx=".9" fill="currentColor"/></svg>';
function rkIniciais(apelido){
  const t = String(apelido || "").replace(/[^\p{L}\p{N}\s._-]/gu, "").trim();
  if(!t) return "?";
  const partes = t.split(/[\s._-]+/).filter(Boolean);
  const ini = partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : t.slice(0, 2);
  return ini.toUpperCase();
}
function rkPodioHtml(l, mk, eu){
  const topo = l.slice(0, 3); if(!topo.length) return "";
  const ordem = topo.length >= 3 ? [topo[1], topo[0], topo[2]] : topo.length === 2 ? [topo[1], topo[0]] : [topo[0]];
  return '<ol class="rk-podio" aria-label="Pódio">'+ordem.map(r=>{
    const voce = eu && r.user_id === eu;
    return '<li class="rk-pd rk-pd'+Math.min(r.pos, 3)+(voce ? ' rk-eu' : '')+'">'+
      '<span class="rk-pd-avw" aria-hidden="true">'+(r.pos === 1 ? RK_COROA : "")+'<span class="rk-pd-av">'+escapeHtml(rkIniciais(r.apelido))+'</span></span>'+
      '<span class="rk-pd-nome"><span class="sr-only">'+r.pos+'º lugar: </span>'+escapeHtml(r.apelido)+(voce ? ' <small class="rk-voce-tag">(você)</small>' : '')+'</span>'+
      '<b class="rk-pd-val">'+escapeHtml(rkValor(r, mk))+'</b>'+
      '<span class="rk-pd-deg" aria-hidden="true">'+r.pos+'</span></li>';
  }).join("")+'</ol>';
}
/* a foto é minha: só no meu avatar do pódio, e só se existir no perfil deste aparelho */
function rkPodioFoto(box){
  const av = box && box.querySelector(".rk-pd.rk-eu .rk-pd-av"); if(!av) return;
  const p = state.perfil, foto = p ? fotoPerfilValida(p.fotoPerfil) : null;
  if(foto){ av.classList.add("has-foto"); av.textContent = ""; av.appendChild(fotoPerfilImg(foto)); }
}
/* RNK-09 · "Suas séries": medalhas dos últimos 30 dias, calculadas no aparelho com os mesmos registros do Treino (nada novo vai para o servidor) */
function rkSeriesDados(){
  const hoje = todayISO(), ini = addDaysISO(hoje, -29);
  const n = {ouro:0, prata:0, bronze:0, cinza:0}, ouros = {};
  Object.keys(state.checkins || {}).forEach(iso=>{
    if(iso < ini || iso > hoje) return;
    const c = state.checkins[iso]; if(!c) return;
    const dia = state.rotina[c.dia || treinoKey(iso)];
    ((dia && dia.exercicios) || []).forEach((ex, i)=>{
      const sets = setsDe(c, i, ex); if(!sets.length) return;
      rankSeries(sets).forEach(m=>{ n[m.k]++; if(m.k === "ouro") ouros[ex.nome] = (ouros[ex.nome] || 0) + 1; });
    });
  });
  const total = n.ouro + n.prata + n.bronze + n.cinza;
  const melhor = Object.keys(ouros).sort((a, b)=> ouros[b] - ouros[a] || (a < b ? -1 : 1))[0] || null;
  return {n, total, melhor, melhorN: melhor ? ouros[melhor] : 0};
}
function renderRankingSeries(){
  const box = document.getElementById("rk-t-series"); if(!box) return;
  const d = rkSeriesDados();
  if(!d.total){
    box.innerHTML = '<div class="rk-series vazio"><h3 class="rk-series-t">Suas séries</h3><p class="hint">Registre as repetições de cada série no Treino. As melhores do dia ganham ouro, prata e bronze, e elas aparecem aqui.</p></div>';
    return;
  }
  const med = (k, rot)=> '<li class="rk-sm rk-sm-'+k+'"><span class="rk-sm-bola" aria-hidden="true">'+ic("medal")+'</span><b class="rk-sm-n">'+d.n[k]+'</b><span class="rk-sm-r">'+rot+'</span></li>';
  box.innerHTML = '<div class="rk-series"><h3 class="rk-series-t">Suas séries <small>últimos 30 dias</small></h3>'+
    '<ul class="rk-sm-lista" aria-label="Medalhas das suas séries nos últimos 30 dias">'+med("ouro", d.n.ouro === 1 ? "ouro" : "ouros")+med("prata", d.n.prata === 1 ? "prata" : "pratas")+med("bronze", d.n.bronze === 1 ? "bronze" : "bronzes")+'</ul>'+
    '<p class="hint rk-series-f">'+d.total+(d.total === 1 ? " série registrada" : " séries registradas")+'.'+
    (d.melhor ? ' Mais ouros: <b>'+escapeHtml(d.melhor)+'</b> ('+d.melhorN+').' : '')+' Só você vê isso: não vai para o quadro.</p></div>';
}
/* Variação de posição (▲/▼): sem servidor nem rotina agendada. O próprio aparelho guarda a sua posição vista em cada dia (ng_rk_pos) e compara com a
   última vez que você viu o ranking em outro dia. A chave inclui a semana ou o mês, então ao virar o período a comparação recomeça. Só você vê isso. */
function rkVarChave(){ const r = rkRefs(); return rkPeriodo + (rkPeriodo === "semana" ? ":"+r.semana : rkPeriodo === "mes" ? ":"+r.mes : "") + "|" + rkMetrica; }
function rkVariacao(pos){
  let h = {};
  try{ h = JSON.parse(localStorage.getItem("ng_rk_pos") || "{}") || {}; }catch(e){ h = {}; }
  if(!h || typeof h !== "object" || Array.isArray(h)) h = {};
  const k = rkVarChave(), hoje = todayISO();
  let lista = Array.isArray(h[k]) ? h[k].filter(x=> x && typeof x.d === "string" && isFinite(x.p)) : [];
  const ant = lista.filter(x=> x.d < hoje).sort((a, b)=> a.d < b.d ? 1 : -1)[0] || null;
  h[k] = lista.filter(x=> x.d !== hoje).concat([{d:hoje, p:pos}]).sort((a, b)=> a.d < b.d ? -1 : 1).slice(-3);
  const chaves = Object.keys(h);
  if(chaves.length > 30){ chaves.sort((a, b)=> String((h[a][h[a].length-1] || {}).d) < String((h[b][h[b].length-1] || {}).d) ? -1 : 1).slice(0, chaves.length - 30).forEach(c=> { delete h[c]; }); }
  try{ localStorage.setItem("ng_rk_pos", JSON.stringify(h)); }catch(e){}
  return ant ? {delta: ant.p - pos, d: ant.d} : null;
}
function rkVarHtml(v){
  if(!v) return "";
  const dd = v.d.slice(8, 10)+"/"+v.d.slice(5, 7);
  if(v.delta === 0) return '<span class="rk-var rk-var-ig">= igual a '+dd+'</span>';
  const n = Math.abs(v.delta), sobe = v.delta > 0;
  return '<span class="rk-var '+(sobe ? "rk-var-up" : "rk-var-dn")+'"><span aria-hidden="true">'+(sobe ? "▲" : "▼")+' '+n+'</span><span class="sr-only">'+(sobe ? "subiu " : "caiu ")+n+(n === 1 ? " posição" : " posições")+'</span> desde '+dd+'</span>';
}
function rkResumoHtml(l, meu, v){
  const cel = (rot, val, extra)=> '<div class="rk-res-c"><span class="rk-res-r">'+rot+'</span><b class="rk-res-v">'+val+'</b>'+(extra ? '<small>'+extra+'</small>' : '')+'</div>';
  return '<div class="rk-resumo">'+
    cel("Participantes", String(l.length), l.length === 1 ? "pessoa no quadro" : "pessoas no quadro")+
    cel("Sua posição", meu ? meu.pos+"º" : "—", meu ? "de "+l.length+rkVarHtml(v) : "ainda sem números")+
    cel("Sua patente", meu ? escapeHtml(rkPatente(meu)) : "—", meu ? "nível "+meu.nivel+" de "+NIVEL_TIERS.length : "")+
  '</div>';
}
/* escada das 10 patentes: quantas pessoas estão em cada uma e onde você está */
function rkEscadaHtml(l, meu){
  const por = {}; l.forEach(r=>{ const n = Math.max(1, Math.min(NIVEL_TIERS.length, Number(r.nivel) || 1)); por[n] = (por[n] || 0) + 1; });
  const meuN = meu ? Math.max(1, Math.min(NIVEL_TIERS.length, Number(meu.nivel) || 1)) : 0;
  const linhas = NIVEL_TIERS.map((t, i)=>({n:i + 1, nome:t.name})).reverse().map(t=>{
    const q = por[t.n] || 0, eh = t.n === meuN;
    return '<li class="rk-es'+(eh ? ' rk-es-eu' : '')+(q ? '' : ' vazio')+'" style="--pat:var(--t'+t.n+')">'+
      '<span class="rk-es-n" aria-hidden="true">'+t.n+'</span><span class="rk-es-nome">'+escapeHtml(t.nome)+'</span>'+
      '<span class="rk-es-q">'+(q ? q+(q === 1 ? " pessoa" : " pessoas") : "ninguém ainda")+'</span>'+
      (eh ? '<span class="rk-es-voce">você está aqui</span>' : '')+'</li>';
  }).join("");
  return '<details class="rk-escada"'+(rkEscadaAberta ? ' open' : '')+'><summary>Escada de patentes</summary><ol class="rk-es-lista">'+linhas+'</ol></details>';
}
/* ng-modular-205 (L): desafio do grupo no mês. Usa só o que o quadro já mostra (treinos concluídos no mês de cada participante): a meta é 12 treinos por pessoa ativa no mês, somados.
   Ninguém aparece como quem "deve": o cartão mostra a soma do grupo e a sua parte. Meta batida com 4 treinos seus ou mais fica guardada em settings.desafiosGrupo (lista de meses). */
const DG_POR_PESSOA = 12, DG_MINIMO = 4;
function rkDesafio(linhas, eu){
  const mes = todayISO().slice(0, 7), l = rkLinhasP(linhas, "mes").filter(r=> r.mes_ref === mes);
  const soma = l.reduce((a, r)=> a + r.treinosP, 0), meu = l.find(r=> r.user_id === eu), meta = l.length * DG_POR_PESSOA;
  const ult = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
  return {mes, n:l.length, soma, meta, meus: meu ? meu.treinosP : 0, dias: ult - Number(todayISO().slice(8, 10)), ok: l.length >= 2 && soma >= meta};
}
function rkDesafioHtml(d){
  if(d.n < 2) return "";
  const nome = new Date(d.mes+"-15T12:00:00").toLocaleDateString("pt-BR", {month:"long"}), falta = Math.max(0, d.meta - d.soma), feitos = ((state.settings || {}).desafiosGrupo || []).length;
  const f = (n, um, mais)=> num(n, 0)+" "+(n === 1 ? um : mais);
  return '<section class="dg" aria-labelledby="dg-t"><h3 id="dg-t">Desafio do grupo em '+nome+'</h3>'+
    '<p class="dg-n"><b>'+num(d.soma, 0)+'</b> de '+num(d.meta, 0)+' treinos somados</p><span class="dg-bar" role="img" aria-label="'+num(Math.min(100, d.soma/d.meta*100), 0)+'% da meta do grupo"><i style="--p:'+Math.min(1, d.soma/d.meta).toFixed(3)+'"></i></span>'+
    '<p class="hint">'+(d.ok ? 'Meta do grupo batida! ' : 'Faltam '+f(falta, "treino", "treinos")+' e '+f(d.dias, "dia", "dias")+'. ')+'Você somou '+f(d.meus, "treino", "treinos")+'. A meta é '+DG_POR_PESSOA+' por pessoa que treinou neste mês ('+num(d.n, 0)+' participantes).</p>'+
    (feitos ? '<p class="dg-f">'+f(feitos, "desafio em grupo completo", "desafios em grupo completos")+'</p>' : '')+'</section>';
}
function rkGuardaDesafio(d){
  if(!d.ok || d.meus < DG_MINIMO) return;
  const l = (state.settings && Array.isArray(state.settings.desafiosGrupo)) ? state.settings.desafiosGrupo : [];
  if(l.includes(d.mes)) return;
  state.settings = Object.assign({}, state.settings, {desafiosGrupo: l.concat(d.mes).slice(-60)}); saveDoc("config/settings", state.settings);
  showToast("Meta do grupo batida! Desafio de "+new Date(d.mes+"-15T12:00:00").toLocaleDateString("pt-BR", {month:"long"})+" completo.");
}
function renderRankingTreino(semBusca){
  const box = document.getElementById("rk-t-corpo"); if(!box) return;
  renderRankingSeries();
  rkLimpaFixa();
  const N = rkNuvem(), idade = rkIdade();
  const sub = document.getElementById("rk-t-sub");
  const msg = (txt, extra)=>{ box.innerHTML = '<p class="hint rk-aviso">'+txt+'</p>'+(extra || ""); if(sub) sub.textContent = ""; };
  if(!N){ msg("O ranking aparece quando você está com a conta conectada e com internet."); return; }
  if(idade == null){ msg("Para participar do ranking, informe sua idade no Perfil. Ele é só para maiores de 18 anos."); return; }
  if(idade < 18){ msg("O ranking é só para maiores de 18 anos. Seus dados não aparecem para ninguém."); return; }
  if(rkOculto()){
    msg("Você está fora do ranking: seu apelido e seus números não aparecem para ninguém, e você também não vê o quadro.",
      '<button type="button" class="btn primary" id="rk-voltar">Voltar a aparecer no ranking</button>');
    const b = document.getElementById("rk-voltar"); if(b) b.addEventListener("click", ()=> rkDefineVisivel(true));
    return;
  }
  if(!semBusca && rkPrecisaAtualizar()) rkAtualizar(false);
  if(!rkCache){
    msg(rkErro ? "Não consegui carregar o ranking agora." : "Carregando o ranking…", rkErro ? '<button type="button" class="btn small ghost" id="rk-retry">Tentar de novo</button>' : "");
    const r = document.getElementById("rk-retry"); if(r) r.addEventListener("click", ()=> rkAtualizar(true));
    return;
  }
  const l = rkOrdena(rkCache.linhas, rkMetrica), eu = rkEu;
  if(sub) sub.textContent = l.length + (l.length === 1 ? " pessoa" : " pessoas");
  const meu = l.find(r=> r.user_id === eu), max = rkMax(l, rkMetrica);
  const dg = rkDesafio(rkCache.linhas, eu); try{ rkGuardaDesafio(dg); }catch(e){ ngReporta(e, "desafio-grupo"); }
  box.innerHTML =
    rkResumoHtml(l, meu, meu ? rkVariacao(meu.pos) : null)+rkDesafioHtml(dg)+rkFixaHtml(l, meu, rkMetrica)+
    '<div class="seg seg-slide rk-seg rk-per" id="rk-per" role="group" aria-label="Período">'+
      RK_PERIODOS.map(m=> '<button type="button" data-rkp="'+m.k+'" aria-pressed="'+(m.k === rkPeriodo)+'" class="'+(m.k === rkPeriodo ? "active" : "")+'">'+m.rot+'</button>').join("")+
    '</div>'+
    '<div class="seg seg-slide rk-seg" id="rk-seg" role="group" aria-label="Ordenar por">'+
      RK_METRICAS.map(m=> '<button type="button" data-rk="'+m.k+'" aria-pressed="'+(m.k === rkMetrica)+'" class="'+(m.k === rkMetrica ? "active" : "")+'">'+m.rot+'</button>').join("")+
    '</div>'+
    rkPodioHtml(l, rkMetrica, eu)+
    '<ol class="rk-lista" id="rk-t-lista" aria-label="Todos os participantes">'+l.map(r=> rkLinhaHtml(r, rkMetrica, eu, max)).join("")+'</ol>'+
    rkEscadaHtml(l, meu)+
    '<p class="hint rk-pe">'+(meu ? 'Você está em '+meu.pos+'º lugar. ' : 'Seus números ainda não chegaram ao quadro; abra a aba Hoje com internet. ')+
    'Atualizado '+rkQuando(rkCache.em)+'. <button type="button" class="link-btn" id="rk-atualizar">Atualizar agora</button></p>';
  box.querySelectorAll("[data-rk]").forEach(b=> b.addEventListener("click", ()=>{ rkMetrica = b.dataset.rk; renderRankingTreino(true); }));
  box.querySelectorAll("[data-rkp]").forEach(b=> b.addEventListener("click", ()=>{ rkPeriodo = b.dataset.rkp; renderRankingTreino(true); }));
  rkLigaFixa(box); rkPodioFoto(box);
  const esc = box.querySelector(".rk-escada"); if(esc) esc.addEventListener("toggle", ()=>{ rkEscadaAberta = esc.open; });
  const a = document.getElementById("rk-atualizar"); if(a) a.addEventListener("click", ()=> rkAtualizar(true));
}
/* PER-15 · cartão "Ranking e privacidade" no Perfil: mostra a situação e leva ao interruptor (que continua num só lugar, em Configurações) */
function rkTextoSituacao(idade, adulto){
  return idade == null ? "Informe sua idade no cartão do Perfil para participar. O ranking é só para maiores de 18 anos."
    : !adulto ? "O ranking é só para maiores de 18 anos. Seus dados não aparecem para ninguém."
    : rkOculto() ? "Você está fora do ranking: ninguém vê seus números e você não vê o quadro."
    : "Você está no ranking: seu apelido, nível, XP, sequência e treinos concluídos aparecem para os outros cadastrados.";
}
function renderRankingPerfil(){
  const st = document.getElementById("perfil-rk-status"); if(!st) return;
  const idade = rkIdade(), adulto = idade != null && idade >= 18;
  st.textContent = rkTextoSituacao(idade, adulto);
  // PR-41 · como no protótipo: situação em pílula + botão Sair / Voltar ao ranking aqui mesmo; desde a ng-modular-193 este é o único lugar do controle
  const chip = document.getElementById("perfil-rk-chip"), tg = document.getElementById("perfil-rk-toggle");
  const fora = adulto && rkOculto();
  if(chip){ chip.textContent = !adulto ? "Indisponível" : (fora ? "Fora do ranking" : "Aparece no ranking"); chip.dataset.s = !adulto ? "menor" : (fora ? "fora" : "dentro"); }
  if(tg){ tg.textContent = fora ? "Voltar ao ranking" : "Sair do ranking"; tg.disabled = !adulto; tg.classList.toggle("primary", fora); tg.classList.toggle("ghost", !fora); }
}
function rkIrParaPrivacidade(){
  withTransition(()=>{
    showTab("perfil");
    setTimeout(()=>{ const alvo = document.getElementById("perfil-rk-card"), b = document.getElementById("perfil-rk-toggle");
      if(alvo) alvo.scrollIntoView({block:"center"}); if(b && !b.disabled) b.focus({preventScroll:true}); }, 80);
  }, {nav:true, dir:null});
}
function renderRankingConfig(){ renderRankingPerfil(); }
async function rkDefineVisivel(visivel){
  state.settings = Object.assign({}, state.settings, {rankingOculto: !visivel});
  saveDoc("config/settings", state.settings);
  rkCache = null; rkSaidaOk = false; rkErro = false;
  renderRankingConfig(); renderRankingTreino(true);
  if(visivel){ await rkAtualizar(true); }
  else{
    const N = rkNuvem();
    if(N){ try{ const r = await N.client.rpc("sair_do_ranking"); if(!r.error) rkSaidaOk = true; }catch(e){} }
    renderRankingTreino(true);
  }
}
(function ligaRanking(){
  const priv = document.getElementById("rk-priv");
  if(priv) priv.addEventListener("click", rkIrParaPrivacidade);
  const tgl = document.getElementById("perfil-rk-toggle");
  if(tgl) tgl.addEventListener("click", ()=>{
    if(!rkAdulto()) return;
    const estavaFora = rkOculto();
    rkDefineVisivel(estavaFora);
    showToast(estavaFora ? "Você voltou ao ranking." : "Você saiu do ranking. Seus números foram apagados.", {action:{label:"Desfazer", fn:()=> rkDefineVisivel(!estavaFora)}});
  });
  const corpo = document.getElementById("perfil-corpo-link");
  if(corpo) corpo.addEventListener("click", ()=> withTransition(()=> showTab("corpo"), {nav:true, dir:null}));
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "visible" && rkNuvem() && rkAdulto() && !rkOculto()) rkAtualizar(false); });
})();
window.ngRanking = {atualizar: rkAtualizar, meus: rkMeus, ordena: rkOrdena, definirVisivel: rkDefineVisivel};
