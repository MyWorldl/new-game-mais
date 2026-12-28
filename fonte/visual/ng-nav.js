/* NG+ — topo e menu lateral (referência Kinora): título da seção + saudação, avatar, card de sequência no menu e
   botão de recolher o menu. Só leitura dos dados que o app já calcula; a única preferência guardada é a do menu
   (recolhido/expandido), no navegador (localStorage, com try/catch). */
const NAV_TITULOS = {painel:"Hoje", treino:"Treino", dieta:"Dieta", corpo:"Corpo", recomendacoes:"Dicas", perfil:"Perfil", config:"Configurações", sobre:"Sobre"};
/* Linha pequena acima do título (protótipo v40): em cada seção, o que ela é para você; na Hoje, a saudação. */
const NAV_OLHO = {treino:"Sua rotina", dieta:"Sua alimentação", corpo:"Sua evolução", recomendacoes:"Sua evolução", perfil:"Sua conta", config:"Sua conta", sobre:"Sua conta"};
/* Versão curta da linha pequena, usada só quando a longa não cabe nem no tamanho mínimo (celular de 360 px ou texto ampliado). */
const NAV_OLHO_CURTO = {treino:"Rotina", dieta:"Alimentação", corpo:"Evolução", recomendacoes:"Evolução", perfil:"Conta", config:"Conta", sobre:"Conta"};
function navTitulo(id){
  const el = document.getElementById("top-sec");
  if(el) el.textContent = NAV_TITULOS[id] || "NG+";
  const g = document.getElementById("top-greet");
  if(g){
    const longo = NAV_OLHO[id] || navSaudacao();
    g.dataset.longo = longo;
    g.dataset.curto = NAV_OLHO_CURTO[id] || longo.split(",")[0];   // na saudação, o curto é só "Bom dia" (sem o nome)
    g.textContent = longo;
  }
  navAjustaTopo();
}
/* ng-modular-148: ajuste fino do título do topo. Em tela estreita (360 px) ou com texto ampliado (escala 1,3 do Android),
   "Configurações", "Sua alimentação" e "Boa madrugada, Nome" estouravam a largura e viravam "Config…" / "Sua alime…".
   Analogia: a etiqueta de prateleira: se o nome não cabe, a letra diminui um pouco; se nem assim, usa o nome abreviado.
   Ordem: (1) reduz a fonte em passos de 0,5 px até o piso (título 15 px; linha pequena 12 px, o mínimo de texto do app);
   (2) zera o espaçamento entre letras; (3) só na linha pequena, troca pela versão curta ("Alimentação"); (4) por fim vale a reticência do CSS.
   O estilo é aplicado pela CSSOM (el.style.fontSize), que a CSP permite; no desktop o título fica oculto e nada acontece. */
const NAV_TOPO_PISO = {"top-sec":15, "top-greet":12};
function navCabe(el){ return el.scrollWidth <= el.clientWidth + 0.5; }
function navEncolhe(el, piso){
  el.style.fontSize = ""; el.style.letterSpacing = "";   // volta ao tamanho do CSS antes de medir de novo
  let fs = parseFloat(getComputedStyle(el).fontSize);
  if(!(fs > 0)) return true;
  while(!navCabe(el) && fs > piso){
    fs = Math.max(piso, fs - 0.5);
    el.style.fontSize = fs + "px";
  }
  if(!navCabe(el)) el.style.letterSpacing = "0";
  return navCabe(el);
}
function navAjustaTopo(){
  const sec = document.getElementById("top-sec");
  if(sec) navEncolhe(sec, NAV_TOPO_PISO["top-sec"]);
  const g = document.getElementById("top-greet");
  if(!g) return;
  if(g.dataset.longo) g.textContent = g.dataset.longo;   // sempre começa pela versão completa
  if(!navEncolhe(g, NAV_TOPO_PISO["top-greet"]) && g.dataset.curto && g.dataset.curto !== g.dataset.longo){
    g.textContent = g.dataset.curto;
    navEncolhe(g, NAV_TOPO_PISO["top-greet"]);
  }
}
let navTopoRaf = 0;
function navAjustaTopoAgendado(){
  if(navTopoRaf) return;
  navTopoRaf = requestAnimationFrame(()=>{ navTopoRaf = 0; navAjustaTopo(); });
}
window.addEventListener("resize", navAjustaTopoAgendado);
window.addEventListener("orientationchange", navAjustaTopoAgendado);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(navAjustaTopoAgendado);   // a fonte condensada muda a largura quando termina de carregar
function navPrimeiroNome(){
  const p = state.perfil;
  return (p && p.nomeCompleto) ? String(p.nomeCompleto).trim().split(/\s+/)[0] : "";
}
function navSaudacao(){
  const h = new Date().getHours();
  const g = h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const n = navPrimeiroNome();
  return n ? g+", "+n : g;
}
const SS_FLAME = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-1.7.8-3 1.7-4.2.3 1.2 1 1.9 1.8 2C11 7.5 11 4.5 12 2Z"/></svg>';
function renderSideStreak(){
  const box = document.getElementById("side-streak");
  if(!box) return;
  const eng = computeStreakEngine();
  const hoje = todayISO(), seg = mondayOfISO(hoje), start = getTrackingStartISO();
  const NOMES = {feito:"treino feito", hoje:"hoje", falta:"sem registro", descanso:"descanso", futuro:"ainda vai chegar"};
  const dots = [], falas = [];
  for(let i = 0; i < 7; i++){
    const iso = addDaysISO(seg, i), key = dayKeyFromISO(iso);
    const ativo = treinoAtivoKey(key) && treinaNoDia(iso);
    const c = state.checkins[iso];
    let st;
    if(c && c.concluido) st = "feito";
    else if(iso === hoje) st = "hoje";
    else if(iso > hoje) st = ativo ? "futuro" : "descanso";
    else if(iso < start || !ativo) st = "descanso";
    else st = "falta";
    dots.push('<span class="ss-d"><i class="ss-l">'+DAY_LABEL[key].charAt(0)+'</i><i class="ss-dot st-'+st+(st === "hoje" && c && c.concluido ? " feito" : "")+'"></i></span>');
    falas.push(DAY_LABEL[key]+": "+(iso === hoje && st !== "feito" ? "hoje, "+(ativo ? "treino em aberto" : "descanso") : NOMES[st]));
  }
  box.setAttribute("aria-label", "Sequência atual: "+eng.streak+(eng.streak === 1 ? " treino" : " treinos")+". Esta semana, "+falas.join("; ")+".");
  box.innerHTML =
    '<span class="ss-head">'+SS_FLAME+'<span class="ss-eyebrow">Sequência atual</span></span>'+
    '<span class="ss-num"><b>'+eng.streak+'</b><span class="ss-unit">'+(eng.streak === 1 ? "treino" : "treinos")+'</span></span>'+
    '<span class="ss-dots" aria-hidden="true">'+dots.join("")+'</span>';
}
function renderNavExtras(){
  const av = document.getElementById("top-avatar"), ini = document.getElementById("top-avatar-ini");
  const p = state.perfil, n = navPrimeiroNome();
  if(ini){
    const foto = p ? fotoPerfilValida(p.fotoPerfil) : null;
    ini.textContent = "";
    if(foto) ini.appendChild(fotoPerfilImg(foto)); else ini.textContent = p ? perfilInitials(p.nomeCompleto) : "?";
    if(av) av.classList.toggle("has-foto", !!foto);
  }
  if(av) av.setAttribute("aria-label", n ? "Abrir o perfil de "+n : "Abrir o perfil");
  navTitulo(visibleViewId());
  renderSideStreak();
}
function navAplicar(modo){
  document.documentElement.setAttribute("data-nav", modo);
  const b = document.getElementById("nav-toggle");
  if(b) b.setAttribute("aria-pressed", modo === "rail" ? "true" : "false");
}
(function setupNavExtras(){
  let modo = "wide";
  try{ if(localStorage.getItem("ng-nav") === "rail") modo = "rail"; }catch(e){}
  navAplicar(modo);
  const t = document.getElementById("nav-toggle");
  if(t) t.addEventListener("click", ()=>{
    modo = document.documentElement.getAttribute("data-nav") === "rail" ? "wide" : "rail";
    navAplicar(modo);
    try{ localStorage.setItem("ng-nav", modo); }catch(e){}
  });
  const s = document.getElementById("top-search");
  if(s) s.addEventListener("click", ()=>{ const c = document.getElementById("cmdk-open"); if(c) c.click(); });
})();
/* PR-16 — sub-abas que não cabem (Treino a 130 % de fonte: "Ranking" ficava cortado, sem sinal de que havia mais): a borda com conteúdo
   escondido ganha um esmaecido (data-mais-esq / data-mais-dir) e a aba escolhida é trazida para dentro da vista. */
(function setupSubabasRolagem(){
  const barras = () => document.querySelectorAll(".subnav-host .subtabs-wrap");
  function marca(nav){
    const max = nav.scrollWidth - nav.clientWidth, x = Math.abs(nav.scrollLeft);
    nav.dataset.maisEsq = max > 2 && x > 2 ? "1" : "0";
    nav.dataset.maisDir = max > 2 && x < max - 2 ? "1" : "0";
  }
  function traz(nav){
    const a = nav.querySelector('[aria-selected="true"]'); if(!a || !nav.clientWidth) return;
    const r = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if(r.left < n.left + 8 || r.right > n.right - 8){
      const reduz = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      nav.scrollTo({left: nav.scrollLeft + (r.left - n.left) - (n.width - r.width) / 2, behavior: reduz ? "auto" : "smooth"});
    }
  }
  function liga(nav){
    if(nav._ngRol) return; nav._ngRol = true;
    nav.addEventListener("scroll", ()=>marca(nav), {passive:true});
    new MutationObserver(()=>{ marca(nav); traz(nav); }).observe(nav, {attributes:true, subtree:true, attributeFilter:["aria-selected","hidden"]});
    marca(nav);
  }
  const todas = () => barras().forEach(n=>{ liga(n); marca(n); });
  todas();
  addEventListener("resize", todas, {passive:true});
  const host = document.getElementById("subnav-host");
  if(host) new MutationObserver(()=>{ todas(); barras().forEach(traz); }).observe(host, {attributes:true, attributeFilter:["hidden"], subtree:true});
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(todas);
  setTimeout(todas, 600);
})();

/* ng-modular-181: linha de 2 px no fim do topo com o progresso do treino de hoje (chamada por setTodayRing) */
window.ngTopoDia = function(cur, total, done){
  const el = document.getElementById("tb-dia"); if(!el) return;
  const frac = total > 0 ? Math.max(0, Math.min(1, cur/total)) : (done ? 1 : 0), pct = Math.round(frac*100);
  el.setAttribute("aria-valuenow", String(pct)); el.style.setProperty("--p", pct+"%"); el.classList.toggle("on", pct > 0);
};

/* ng-modular-183 · ng-anim: ao abrir uma tela, a classe ng-anim fica nela por ~0,9 s e os cartões entram em cascata (só deslocamento, sem mexer na opacidade) */
(function(){
  const vistos = new WeakMap();
  function liga(v){
    if(!v || v.hidden) return;
    v.classList.add("ng-anim"); clearTimeout(vistos.get(v));
    vistos.set(v, setTimeout(()=> v.classList.remove("ng-anim"), 900));
  }
  const obs = new MutationObserver(ms=>{ for(const m of ms){ if(m.target.classList && m.target.classList.contains("view") && !m.target.hidden) liga(m.target); } });
  document.querySelectorAll(".view").forEach(v=> obs.observe(v, {attributes:true, attributeFilter:["hidden"]}));
})();
