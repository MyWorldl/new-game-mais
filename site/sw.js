/* Service worker do NG+ (New Game+) — só deixa o app abrir sem internet.
   Os DADOS ficam no IndexedDB (bff-runtime.js), não aqui. Para publicar uma versão nova, mude VERSAO. */
const VERSAO = "ng-modular-176";
const ARQUIVOS = ["./", "./bff-runtime.js", "./ng-nuvem.js", "./ng-cedo.js", "./vendor-supabase.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./instalar.html", "./instalar.css", "./instalar.js", "./instalar-qr.svg", "./inicio.html", "./novidades.html", "./politica.html", "./inicio.css", "./inicio.js", "./fonts/barlow-condensed-latin-500-normal.woff2", "./fonts/barlow-condensed-latin-600-normal.woff2", "./fonts/barlow-condensed-latin-700-normal.woff2", "./fonts/work-sans-latin-wght-normal.woff2", "./fonts/ibm-plex-mono-latin-500-normal.woff2", "./fonts/ibm-plex-mono-latin-600-normal.woff2", "./fonts/big-shoulders-display-latin-800-normal.woff2"];
const ARQUIVOS_APP = ["./app.4250dd5be7.css", "./app.c75b4a988b.js", "./dados.0f24b2dccb.js", "./cardapio.4ab968513d.js", "./mapa.65a43bc213.js", "./ng-nuvem.css"]; /*build:app*/   // regravada por fonte/externaliza.py (nomes com hash do app.css e app.js)
/* Estratégia (ng-modular-165): cada VERSAO guarda uma cópia COMPLETA do app na instalação; depois disso tudo abre do aparelho, sem esperar a rede.
   O app novo aparece quando o service worker novo termina de instalar: o aviso "Nova versão disponível" (bff-runtime.js) oferece recarregar.
   Arquivos com hash no nome (app.*, dados.*, cardapio.*, mapa.*) e fontes nunca mudam de conteúdo: a instalação reaproveita a cópia que já existe em versões anteriores. */
const IMUTAVEL = /\/(?:app|dados|cardapio|mapa)\.[0-9a-f]{10}\.(?:js|css)$|\/fonts\//;
self.addEventListener("install", e=>{
  e.waitUntil((async ()=>{
    const novo = await caches.open(VERSAO);
    await Promise.all(ARQUIVOS.concat(ARQUIVOS_APP).map(async u=>{
      const url = new URL(u, self.registration.scope).href;
      if(IMUTAVEL.test(url)){ const antigo = await caches.match(url); if(antigo){ await novo.put(url, antigo); return; } }
      const res = await fetch(new Request(url, {cache: "reload"}));   // "reload": ignora o cache HTTP, para a cópia ser mesmo a desta versão
      if(!res.ok) throw new Error("falha ao guardar " + u + " (" + res.status + ")");
      await novo.put(url, res);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e=>{
  e.waitUntil((async ()=>{
    // guarda a versão atual e a anterior: a tela que já estava aberta ainda pode pedir, por exemplo, o mapa corporal da versão antiga
    const ks = await caches.keys(), n = k=> Number((/(\d+)$/.exec(k) || [])[1]) || 0;
    const anterior = ks.filter(k=>k !== VERSAO).sort((a, b)=>n(b) - n(a))[0];
    await Promise.all(ks.filter(k=>k !== VERSAO && k !== anterior).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
function semRedirecionamento(hit){
  // Cópia guardada que veio de um redirecionamento (a Cloudflare manda /x.html para /x): o navegador recusa responder uma navegação com ela. Copiamos para uma resposta nova, sem a marca de redirecionamento.
  return hit.redirected ? hit.blob().then(b=>new Response(b, {status: hit.status, statusText: hit.statusText, headers: hit.headers})) : hit;
}
self.addEventListener("fetch", e=>{
  const r = e.request, u = new URL(r.url);
  if(r.method !== "GET" || u.origin !== location.origin) return;
  if(/\.apk$/i.test(u.pathname)) return;   // download do app Android: direto da rede, sem passar pelo service worker (não guarda 4 MB nem trava o download)
  e.respondWith((async ()=>{
    const atual = await caches.open(VERSAO), nav = r.mode === "navigate";
    // páginas secundárias (/inicio.html, /instalar.html…): rede primeiro, para a hospedagem poder redirecionar para /inicio, /instalar; sem internet, a cópia guardada
    if(nav && /\.html$/.test(u.pathname) && !/\/index\.html$/.test(u.pathname)){
      try{ return await fetch(r); }catch(_){ const c = await atual.match(r, {ignoreSearch: true}); return c ? semRedirecionamento(c) : Response.error(); }
    }
    // 1) a cópia desta versão (navegação: ignora ?parâmetros e trata /index.html e /x como "./" e "./x.html")
    let hit = await atual.match(r, {ignoreSearch: nav});
    if(!hit && nav){
      const p = u.pathname;
      const alvo = (p === "/" || /\/index\.html$/.test(p)) ? "./" : (/\.[a-z0-9]+$/i.test(p) ? null : "." + p.replace(/\/$/, "") + ".html");
      if(alvo) hit = await atual.match(new URL(alvo, self.registration.scope).href);
    }
    // 2) arquivo com hash que só a versão anterior tem (tela aberta antes da atualização pedindo um módulo de carregamento sob demanda)
    if(!hit && IMUTAVEL.test(u.pathname)) hit = await caches.match(r);
    if(hit) return semRedirecionamento(hit);
    // 3) o que não foi guardado vem da rede (e só guarda respostas OK: nada de 404/500/redirecionamento)
    try{
      const res = await fetch(r);
      if(res.ok && res.type === "basic" && !res.redirected){ atual.put(r, res.clone()).catch(()=>{}); }
      return res;
    }catch(_){
      // O HTML de reserva vale apenas para navegação — um .js/.css/fonte que falha nunca vira HTML.
      if(nav){ const home = await atual.match(new URL("./", self.registration.scope).href); if(home) return semRedirecionamento(home); }
      return Response.error();
    }
  })());
});

/* Lembretes de treino (Web Push): o servidor manda {titulo, corpo, url}; o toque abre/foca o app. */
self.addEventListener("push", e=>{
  let d = {}; try{ d = e.data ? e.data.json() : {}; }catch(_){ d = {corpo: e.data ? e.data.text() : ""}; }
  e.waitUntil(self.registration.showNotification(String(d.titulo || "NG+").slice(0, 80), {
    body: String(d.corpo || "").slice(0, 200), icon: "icon-192.png", badge: "icon-192.png", tag: "ng-lembrete", renotify: false, data: {url: d.url || "./"}
  }));
});
self.addEventListener("notificationclick", e=>{
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(cs=>{
    for(const c of cs){ if(c.url.startsWith(self.registration.scope) && "focus" in c) return c.focus(); }
    return self.clients.openWindow(alvo);
  }));
});
