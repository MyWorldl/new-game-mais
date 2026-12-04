/* ---- NG+ visual v3 · Fase 6 · Dieta: anel de calorias e macros (só visual; usa a meta e os macros que o app já calcula) ---- */
let daJaAnimou = false;
function renderDietaAnel(kcalAlvo, macros){
  const box = document.getElementById("dieta-anel");
  if(!box) return;
  if(!kcalAlvo || !macros){ box.innerHTML = ""; box.classList.add("is-vazio"); return; }
  box.classList.remove("is-vazio");
  const itens = [
    {nome:"Proteína",     cls:"p", d:macros.proteina},
    {nome:"Carboidrato",  cls:"c", d:macros.carbo},
    {nome:"Gordura",      cls:"g", d:macros.gordura}
  ];
  const tot = itens.reduce((t,i)=> t + i.d.kcal, 0) || 1;
  let ini = 0;
  const arcos = itens.map(i=>{
    const f = i.d.kcal / tot * 100, gap = f > 3 ? 1 : 0;
    const el = '<circle class="da-arco da-'+i.cls+'" cx="60" cy="60" r="48" pathLength="100" stroke-dasharray="'+(f - gap).toFixed(2)+' '+(100 - f + gap).toFixed(2)+'" stroke-dashoffset="'+(-ini).toFixed(2)+'" transform="rotate(-90 60 60)"/>';
    ini += f;
    return el;
  }).join("");
  /* PR-6a (DMT-03): cada macro tem também uma FORMA (proteína = círculo, carboidrato = quadrado, gordura = triângulo), para não depender só da cor.
     No anel a forma fica no meio do arco; na lista e na tabela ela é o marcador (.da-sw, ver visual-v2.css). */
  let ini2 = 0;
  const marcas = itens.map(i=>{
    const f = i.d.kcal / tot * 100, ang = (ini2 + f/2) / 100 * 2 * Math.PI - Math.PI/2; ini2 += f;
    if(f < 7) return "";   // fatia muito fina: a forma não cabe no arco (a lista ao lado continua mostrando a forma)
    const x = 60 + 48*Math.cos(ang), y = 60 + 48*Math.sin(ang);
    const forma = i.cls === "p" ? '<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="3.4"/>'
      : i.cls === "c" ? '<rect x="'+(x-3).toFixed(2)+'" y="'+(y-3).toFixed(2)+'" width="6" height="6" rx="1"/>'
      : '<polygon points="'+x.toFixed(2)+','+(y-4).toFixed(2)+' '+(x+4).toFixed(2)+','+(y+3).toFixed(2)+' '+(x-4).toFixed(2)+','+(y+3).toFixed(2)+'"/>';
    return '<g class="da-marca da-'+i.cls+'">'+forma+'</g>';
  }).join("");
  /* Polimento das telas: o título "Sua meta diária" saiu (o cartão já se chama "Calorias e macros" e o objetivo está logo acima);
     cada linha mostra primeiro a fatia das calorias, grande, e embaixo o nome e os gramas. */
  const lista = itens.map(i=>
    '<li><i class="da-sw da-'+i.cls+'" aria-hidden="true"></i><span class="da-tx"><span class="da-pc">'+Math.round(i.d.kcal/tot*100)+'%</span><span class="da-sub"><span class="da-n">'+i.nome+'</span> · <b>'+num(i.d.g,0)+' g</b></span></span></li>').join("");
  const animar = !daJaAnimou; daJaAnimou = true;
  box.classList.toggle("da-anim", animar);
  box.innerHTML =
    '<div class="da-anel"><svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="da-trilho" cx="60" cy="60" r="48"/>'+arcos+'<g class="da-marcas">'+marcas+'</g></svg>'+
      '<div class="da-centro"><b>'+num(kcalAlvo,0)+'</b><small>kcal/dia</small></div></div>'+
    '<div class="da-info"><ul class="da-lista" aria-label="Macronutrientes da meta diária">'+lista+'</ul></div>';
  if(animar) setTimeout(()=> box.classList.remove("da-anim"), 1200);   // não repete ao voltar para a aba
}
