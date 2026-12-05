/* NG+ — teclado numérico próprio (PR-15 / TOP-15, MOV-15).
   Em tela de toque, os campos de número do treino (série, carga, medidas, saúde, rotina) deixam de abrir o teclado do Android/iOS e
   abrem uma folha com teclas grandes: 0–9, vírgula (só onde cabe decimal), apagar, − / + no passo do campo, "Próximo" e "Concluir".
   Como funciona: o <input> original continua no DOM e é a fonte da verdade (value, min, max, step). Cada tecla grava o valor nele e
   dispara "input"; "Concluir"/"Próximo"/fechar disparam "change". Nada do app precisa saber que existe um teclado novo.
   Liga sozinho em (hover:none) and (pointer:coarse). Desligar: Configurações > Personalização > "Teclado numérico do app"
   (localStorage ng_teclado = "off"); "on" força ligado (testes). Se o aparelho não tiver Popover API, a folha usa position:fixed. */
(function ngTeclado(){
  const SEL = '[data-ngkb], .sl-in, .sl-kg-in, .quest-carga-input, #lw-carga-input, #m-peso, #m-cintura, #m-quadril, #m-pescoco, '+
    '#h-sono, #h-passos, #h-cardio, #rh-sono, #rh-passos, #rh-cardio, .ex-series, .ex-meta, .pb-semanas, '+
    '#calc-1rm-peso, #calc-1rm-reps, #calc-plate-total, #calc-plate-bar, #calc-warmup-peso';
  const SEL_ACHA = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]):not([type=color]):not([type=date]):not([type=time]), textarea, select';
  const toque = window.matchMedia ? matchMedia("(hover:none) and (pointer:coarse)") : {matches:false};
  const reduz = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lsGet = () => { try{ return localStorage.getItem("ng_teclado"); }catch(e){ return null; } };
  const lsSet = v => { try{ if(v == null) localStorage.removeItem("ng_teclado"); else localStorage.setItem("ng_teclado", v); }catch(e){} };
  const ativo = () => { const p = lsGet(); return p === "on" || (p !== "off" && toque.matches); };
  const IC_MENOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const IC_MAIS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const IC_APAGA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m14 9 4 6M18 9l-4 6"/></svg>';

  let frescoT = 0;
  let est = null;   // {inp, el, val, lab, txt, novo, abriuCom, decimal, passo, min, max, pop}

  const elegivel = el => el instanceof HTMLInputElement && el.matches(SEL) && !el.disabled && !el.readOnly && (el.type === "number" || el.type === "text");
  const num = s => { const t = String(s == null ? "" : s).replace(",", ".").trim(); if(t === "" || t === "." ) return NaN; const n = Number(t); return isFinite(n) ? n : NaN; };
  const arred = n => Math.round(n * 100) / 100;
  /* o tipo original do campo (o teclado troca number por text enquanto está ligado) */
  const tipoNum = inp => (inp.dataset.ngkbType || inp.type) === "number";

  function rotuloDe(inp){
    let t = inp.getAttribute("aria-label") || "";
    if(!t){
      const l = (inp.id && document.querySelector('label[for="'+inp.id+'"]')) || inp.closest("label");
      if(l){ const c = l.cloneNode(true); c.querySelectorAll("input,select,textarea,small,button").forEach(x=>x.remove()); t = c.textContent; }
    }
    if(!t) t = inp.getAttribute("title") || inp.getAttribute("placeholder") || "Número";
    return t.replace(/\s+/g, " ").trim();
  }
  function ehDecimal(inp){
    const im = inp.dataset.ngkbIm || inp.getAttribute("inputmode") || "";
    if(inp.dataset.ngkb === "int") return false;
    if(im === "decimal") return true;
    const st = inp.getAttribute("step");
    return st === "any" || (!!st && isFinite(Number(st)) && Number(st) % 1 !== 0);
  }
  function passoDe(inp){
    if(inp.dataset.ngkbStep) return Number(inp.dataset.ngkbStep) || 1;
    if(inp.classList.contains("sl-kg-in")) return 2.5;
    const st = Number(inp.getAttribute("step"));
    if(st > 0 && isFinite(st)) return st;
    return ehDecimal(inp) ? 0.5 : 1;
  }
  const limite = (inp, a) => { const v = inp.getAttribute(a); const n = v == null || v === "" ? NaN : Number(v); return isFinite(n) ? n : null; };

  function texto(inp){ return String(inp.value == null ? "" : inp.value).replace(".", ","); }

  function monta(){
    const el = document.createElement("div");
    el.className = "ngkb"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "Teclado numérico");
    el.hidden = true;
    if(typeof el.showPopover === "function") el.setAttribute("popover", "manual");
    el.innerHTML =
      '<div class="ngkb-top">'+
        '<div class="ngkb-id"><span class="ngkb-lab"></span><output class="ngkb-val" aria-live="polite"></output></div>'+
        '<div class="ngkb-pm"><button type="button" class="ngkb-k ngkb-pmb" data-k="menos" aria-label="Diminuir">'+IC_MENOS+'</button>'+
        '<button type="button" class="ngkb-k ngkb-pmb" data-k="mais" aria-label="Aumentar">'+IC_MAIS+'</button></div>'+
      '</div>'+
      '<div class="ngkb-grid">'+
        ["1","2","3","4","5","6","7","8","9"].map(d=>'<button type="button" class="ngkb-k ngkb-d" data-k="'+d+'">'+d+'</button>').join("")+
        '<button type="button" class="ngkb-k ngkb-aux" data-k="virg" aria-label="Vírgula">,</button>'+
        '<button type="button" class="ngkb-k ngkb-d" data-k="0">0</button>'+
        '<button type="button" class="ngkb-k ngkb-aux" data-k="apaga" aria-label="Apagar">'+IC_APAGA+'</button>'+
      '</div>'+
      '<div class="ngkb-acoes"><button type="button" class="ngkb-k ngkb-prox" data-k="prox">Próximo</button>'+
      '<button type="button" class="ngkb-k ngkb-ok" data-k="ok">Concluir</button></div>';
    // as teclas não tiram o foco do campo (assim o campo segue "ativo" e o Esc/Tab continuam valendo)
    el.addEventListener("pointerdown", e=>{ if(e.target.closest(".ngkb-k")) e.preventDefault(); });
    el.addEventListener("mousedown", e=>{ if(e.target.closest(".ngkb-k")) e.preventDefault(); });
    el.addEventListener("click", e=>{
      const b = e.target.closest(".ngkb-k"); if(!b || !est) return;
      tecla(b.dataset.k);
    });
    return el;
  }

  function mostraValor(){
    if(!est) return;
    const t = est.txt;
    est.val.textContent = t === "" ? "—" : t;
    est.val.classList.toggle("vazio", t === "");
    if(!reduz() && window.matchMedia && matchMedia("(prefers-reduced-motion: no-preference)").matches){
      est.val.classList.remove("tic"); void est.val.offsetWidth; est.val.classList.add("tic");
    }
  }
  function nao(){
    if(!est || reduz()) return;
    est.el.classList.remove("nao"); void est.el.offsetWidth; est.el.classList.add("nao");
  }
  function grava(s){
    if(!est) return;
    const inp = est.inp;
    est.txt = s;
    let v = s;
    if(tipoNum(inp)){ v = s.replace(/,$/, "").replace(",", "."); }
    est.interno = true;
    try{
      if(inp.value !== v){ inp.value = v; inp.dispatchEvent(new Event("input", {bubbles:true})); }
    } finally { est.interno = false; }
    mostraValor();
  }

  function tecla(k){
    if(!est) return;
    let s = est.novo ? "" : est.txt;
    const eNumero = /^\d$/.test(k);
    if(eNumero || k === "virg"){
      if(est.novo && k === "virg") s = "0";
      if(k === "virg"){
        if(!est.decimal || s.indexOf(",") >= 0){ nao(); return; }
        s = (s === "" ? "0" : s) + ",";
      } else {
        const casas = s.indexOf(",") >= 0 ? s.length - s.indexOf(",") - 1 : 0;
        if(casas >= 2 || s.replace(",", "").length >= 7){ nao(); return; }
        s = (s === "0" ? "" : s) + k;
      }
      const n = num(s);
      if(est.max != null && n > est.max){ nao(); return; }
      est.novo = false; grava(s); return;
    }
    if(k === "apaga"){
      est.novo = false; grava(est.txt.slice(0, -1)); return;
    }
    if(k === "menos" || k === "mais"){
      const base = num(est.txt); const n0 = isNaN(base) ? 0 : base;
      let n = arred(n0 + (k === "mais" ? est.passo : -est.passo));
      const min = est.min != null ? est.min : 0;
      if(n < min){ n = min; if(n0 <= min){ nao(); } }
      if(est.max != null && n > est.max){ n = est.max; nao(); }
      est.novo = false;
      grava(String(n).replace(".", ",")); return;
    }
    if(k === "prox"){ avanca(); return; }
    if(k === "ok"){ fecha(true, true); return; }
  }

  function avanca(){
    if(!est) return;
    const inp = est.inp;
    const esc = inp.closest(".modal, .qc-sheet, dialog, form, .card, section, main") || document.body;
    const lista = [...esc.querySelectorAll(SEL_ACHA)].filter(x=>!x.disabled && x.checkVisibility && x.checkVisibility());
    const i = lista.indexOf(inp), nx = i >= 0 ? lista[i+1] : null;
    if(nx && elegivel(nx)){ confirma(); nx.focus(); }
    else if(nx){ fecha(true, true); nx.focus(); }
    else fecha(true, true);
  }
  function confirma(){
    if(est && est.abriuCom !== est.inp.value){ est.abriuCom = est.inp.value; est.inp.dispatchEvent(new Event("change", {bubbles:true})); }
  }

  function medeFolha(){
    if(!est) return;
    const h = Math.ceil(est.el.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--ngkb-h", h + "px");
  }
  function revela(){
    if(!est || !est.inp.isConnected) return;
    medeFolha();
    est.inp.scrollIntoView({block:"nearest", behavior: reduz() ? "auto" : "smooth"});
  }

  function abre(inp){
    if(!ativo() || !elegivel(inp)) return;
    if(est && est.inp === inp) return;
    if(est) confirma();
    if(!est){
      const el = monta();
      est = {el, val: el.querySelector(".ngkb-val"), lab: el.querySelector(".ngkb-lab")};
    }
    est.inp = inp;
    est.decimal = ehDecimal(inp); est.passo = passoDe(inp); est.min = limite(inp, "min"); est.max = limite(inp, "max");
    est.abriuCom = inp.value; est.txt = texto(inp); est.novo = est.txt !== "";   // o 1º dígito substitui o valor que já estava
    est.lab.textContent = rotuloDe(inp);
    est.el.querySelector('[data-k="virg"]').hidden = !est.decimal;
    est.el.classList.toggle("sem-virg", !est.decimal);
    const prox = est.el.querySelector('[data-k="prox"]');
    const esc = inp.closest(".modal, .qc-sheet, dialog, form, .card, section, main") || document.body;
    const lista = [...esc.querySelectorAll(SEL_ACHA)].filter(x=>!x.disabled && x.checkVisibility && x.checkVisibility());
    prox.hidden = !(lista.indexOf(inp) >= 0 && lista[lista.indexOf(inp) + 1]);
    // em modal nativo (showModal) o resto da página fica inert: a folha tem de morar DENTRO do modal; fora dele, no body
    const pai = inp.closest("dialog[open], [popover]:popover-open") || document.body;
    if(est.el.parentNode !== pai){
      if(est.el.matches(":popover-open")) try{ est.el.hidePopover(); }catch(e){}
      pai.appendChild(est.el);
    }
    mostraValor();
    est.el.hidden = false;
    if(typeof est.el.showPopover === "function" && !est.el.matches(":popover-open")) try{ est.el.showPopover(); }catch(e){}
    clearTimeout(soltaT);
    document.documentElement.classList.add("ngkb-on");
    const novoEl = est.el;
    novoEl.dataset.fresh = "1";
    clearTimeout(frescoT); frescoT = setTimeout(()=>{ delete novoEl.dataset.fresh; }, 400);
    requestAnimationFrame(()=>{ revela(); });
  }

  let soltaT = 0;
  function fecha(commit, tira, suave){
    if(!est) return;
    const e = est; if(commit) confirma();
    est = null;
    try{ if(e.el.matches(":popover-open")) e.el.hidePopover(); }catch(x){}
    e.el.hidden = true;
    if(e.el.parentNode) e.el.parentNode.removeChild(e.el);
    const r = document.documentElement;
    const solta = () => { if(!est){ r.classList.remove("ngkb-on"); r.style.removeProperty("--ngkb-h"); } };
    clearTimeout(soltaT);
    /* toque fora: o que o dedo atingiu não pode mudar de lugar entre o toque e o clique — o espaço da folha só é devolvido depois */
    if(suave) soltaT = setTimeout(solta, 400); else solta();
    if(tira && e.inp && e.inp.isConnected && document.activeElement === e.inp) e.inp.blur();
  }

  /* o campo só vira "sem teclado do sistema" quando o nosso está ligado */
  function prepara(inp){
    if(!(inp instanceof HTMLInputElement) || !inp.matches(SEL)) return;
    if(ativo()){
      if(inp.dataset.ngkbIm == null){
        let im = inp.getAttribute("inputmode") || "";
        /* o app põe o inputmode dos type=number depois (afina): como agora o campo é preparado já ao nascer, guarda o mesmo valor que ele poria */
        if(!im && inp.type === "number"){ const st = inp.getAttribute("step"); im = (!st || /^\d+$/.test(st)) ? "numeric" : "decimal"; }
        inp.dataset.ngkbIm = im;
      }
      if(inp.getAttribute("inputmode") !== "none") inp.setAttribute("inputmode", "none");
      /* Chrome e o teclado Samsung ignoram inputmode="none" em type="number" (S21 FE, Android 16): com type="text" o teclado do sistema não abre */
      if(inp.type === "number"){ inp.dataset.ngkbType = "number"; inp.type = "text"; }
    } else {
      if(inp.dataset.ngkbIm != null){
        if(inp.dataset.ngkbIm) inp.setAttribute("inputmode", inp.dataset.ngkbIm); else inp.removeAttribute("inputmode");
        delete inp.dataset.ngkbIm;
      }
      if(inp.dataset.ngkbType){ inp.type = inp.dataset.ngkbType; delete inp.dataset.ngkbType; }
    }
  }

  document.addEventListener("pointerdown", e=>{
    const t = e.target;
    if(t instanceof HTMLInputElement && t.matches(SEL)){ prepara(t); return; }
    if(est && !(t.closest && t.closest(".ngkb"))) fecha(true, false, true);
  }, true);
  document.addEventListener("focusin", e=>{
    const t = e.target;
    if(t instanceof HTMLInputElement && t.matches(SEL)){ prepara(t); if(ativo() && elegivel(t)) abre(t); return; }
    if(est && !(t.closest && t.closest(".ngkb"))) fecha(true, false, true);
  }, true);
  document.addEventListener("click", e=>{
    const t = e.target;
    if(!est && t instanceof HTMLInputElement && elegivel(t) && ativo() && document.activeElement === t) abre(t);
  }, true);
  document.addEventListener("input", e=>{
    if(est && e.target === est.inp && !est.interno){ est.txt = texto(est.inp); est.novo = false; mostraValor(); }
  }, true);
  document.addEventListener("keydown", e=>{
    if(est && e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); fecha(true, true); }
  }, true);
  addEventListener("resize", ()=>{ if(est) medeFolha(); }, {passive:true});
  // o app repinta telas inteiras: se o campo sumiu do DOM, a folha não fica órfã
  if(window.MutationObserver){
    new MutationObserver(muts=>{
      /* campos que o app desenha depois já nascem sem teclado do sistema, antes do primeiro toque */
      if(ativo()) for(const m of muts) for(const n of m.addedNodes){
        if(n.nodeType !== 1) continue;
        if(n.matches && n.matches(SEL)) prepara(n);
        if(n.querySelectorAll) n.querySelectorAll(SEL).forEach(prepara);
      }
      if(est && !est.inp.isConnected){ const e = est; setTimeout(()=>{ if(est === e && !e.inp.isConnected) fecha(false, false); }, 250); } })
      .observe(document.body, {childList:true, subtree:true});
  }

  /* interruptor em Configurações > Personalização */
  function ligaInterruptor(){
    const sw = document.getElementById("cfg-teclado"); if(!sw || sw.dataset.ngkbOk) return;
    sw.dataset.ngkbOk = "1";
    sw.checked = lsGet() !== "off";
    sw.addEventListener("change", ()=>{
      lsSet(sw.checked ? null : "off");
      if(!sw.checked) fecha(true, false);
      document.querySelectorAll(SEL).forEach(prepara);
    });
  }
  ligaInterruptor();
  document.querySelectorAll(SEL).forEach(prepara);

})();
