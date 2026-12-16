/* NG+ — Modo economia. A escolha fica em localStorage "ng_economia" ("1" liga, "0" desliga); sem escolha, segue o pedido do aparelho
   de economizar dados (navigator.connection.saveData). O atributo data-economia no <html> é lido pelo CSS; ng-cedo.js repete a mesma regra
   antes do primeiro desenho. */
(function(){
  const lsGet = () => { try{ return localStorage.getItem("ng_economia"); }catch(e){ return null; } };
  const lsSet = v => { try{ if(v == null) localStorage.removeItem("ng_economia"); else localStorage.setItem("ng_economia", v); }catch(e){} };
  const pedido = () => { try{ return !!(navigator.connection && navigator.connection.saveData); }catch(e){ return false; } };
  const liga = () => { const p = lsGet(); return p === "1" || (p !== "0" && pedido()); };
  const aplica = () => { document.documentElement.setAttribute("data-economia", liga() ? "1" : "0"); };
  aplica();
  function ligaInterruptor(){
    const sw = document.getElementById("cfg-economia"); if(!sw || sw.dataset.ngEcoOk) return;
    sw.dataset.ngEcoOk = "1";
    sw.checked = liga();
    sw.addEventListener("change", ()=>{ lsSet(sw.checked ? "1" : "0"); aplica(); });
  }
  ligaInterruptor();
})();
