"""Visual v2 (Fases 1-3): CSS + marcação/JS do radar. Uso: python3 aplica-visual.py in.html out.html"""
import sys
base=__file__.rsplit('/',1)[0]
src=open(sys.argv[1],encoding='utf8').read()
def rep(old,new):
    global src
    assert src.count(old)==1,(old[:70],src.count(old))
    src=src.replace(old,new)
css=open(base+'/visual-v2.css',encoding='utf8').read()
rep('</style>\n\n<div class="app">','</style>\n<style id="visual-v2">\n'+css+'</style>\n\n<div class="app">')
# Fase 3 — radar da ficha de personagem
js=open(base+'/radar.js',encoding='utf8').read()
rep('<div class="attrs-grid" id="attrs-grid"></div>','<p class="hint ficha-nota">Seus dados reais, contados como atributos de jogo.</p>\n      <div class="attrs-grid" id="attrs-grid"></div>\n      <div class="attrs-radar" id="attrs-radar"></div>')   # PR-39: os 3 cartões do protótipo vêm primeiro; radar e atributos (extras do app) ficam logo abaixo
rep('function renderAttrs(){\n', js+'function renderAttrs(){\n')
rep('perfil: [renderAttrs, renderPerfilSummary, renderAchievements]','perfil: [renderRadar, renderAttrs, renderPerfilSummary, renderAchievements]')

# (a bolinha das paletas agora nasce em app.html: PALETAS.lima/violeta/ouro)
# Fase 6 — gráfico/tile de peso usam a série 1 (limão no tema padrão; azul nos demais)
rep('label:"Peso", color:"var(--s-blue)",','label:"Peso", color:"var(--viz-1)",')
rep('statTileV2({eyebrow:"Peso atual", value:num(med.pesoKg,1), unit:"kg", accent:"var(--s-blue)", iconBg:"color-mix(in srgb, var(--s-blue) 18%, transparent)", iconColor:"var(--s-blue)"','statTileV2({eyebrow:"Peso atual", value:num(med.pesoKg,1), unit:"kg", accent:"var(--viz-1)", iconBg:"color-mix(in srgb, var(--viz-1) 18%, transparent)", iconColor:"var(--viz-1)"')

# Ficha de personagem: remove o subtítulo "seus dados reais, com metáfora de RPG" (pedido do Gabriel)
rep('\n        <span class="hint">seus dados reais, com metáfora de RPG</span>','')

# ===== Melhorias v3 (referências): conquistas com progresso, próximos marcos, calendário mensal, grade de hábitos, água =====
conq=open(base+'/ng-conquistas.js',encoding='utf8').read()
cal=open(base+'/ng-calendario.js',encoding='utf8').read()
habjs=open(base+'/ng-habitos.js',encoding='utf8').read()

# (1) conquistas: renderAchievements novo (o antigo é renomeado e fica sem uso) + card "Próximos marcos"
rep('function renderAchievements(){\n', conq+'function renderAchievementsLegado(){\n')
rep('<details class="card sec-card" id="conquistas-card" open>',
    '<details class="card sec-card" id="marcos-card" open>\n      <summary class="card-head">\n        <h2>Próximos marcos</h2>\n        <span class="hint">o que falta para o próximo passo</span>\n        <svg class="cc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>\n      </summary>\n      <ul class="marcos-list" id="marcos-list"></ul>\n    </details>\n    <details class="card sec-card" id="conquistas-card" open>')
rep('perfil: [renderRadar, renderAttrs, renderPerfilSummary, renderAchievements]','perfil: [renderRadar, renderAttrs, renderPerfilSummary, renderMarcos, renderAchievements]')

# (2) calendário mensal na Constância (Treino)
rep('function renderHeatmap(){\n', cal.replace('function renderHeatmap(){\n  if(constanciaModo','function renderHeatmap(){\n  if(constanciaModo')+'function renderHeatmapSemanas(){\n')
rep('<span class="hint">Cada barra é uma semana</span>','<span class="hint" id="constancia-hint">Cada barra é uma semana</span>')
rep('      <div class="seg seg-slide u-mb12" id="constancia-period">',
    '      <div class="seg seg-slide u-mb12" id="constancia-modo" role="group" aria-label="Modo de visualização"><button type="button" data-modo="semanas" class="active" aria-pressed="true">Semanas</button><button type="button" data-modo="mes" aria-pressed="false">Mês</button></div>\n      <div id="constancia-semanas">\n      <div class="seg seg-slide u-mb12" id="constancia-period">')
rep('Sem dado (antes do seu cadastro ou semana ainda não chegou)</div>\n      </div>\n    </div>\n',
    'Sem dado (antes do seu cadastro ou semana ainda não chegou)</div>\n      </div>\n      </div>\n      <div id="constancia-mes" hidden></div>\n    </div>\n')

# (3) hábitos: água opcional (dentro de checkins/<iso>.hab, sem mudar o formato do backup) + grade de 12 semanas
rep('<div class="field-row hab-um">\n          <div class="field-ic-group"><label for="h-cardio"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-heart"/></svg>Cárdio (min)</label><div class="field-ic-wrap">\n            <input type="number" step="1" min="0" max="600" id="h-cardio" placeholder="30" inputmode="numeric"></div></div>\n        </div>',
    '<div class="field-row hab-num">\n          <div class="field-ic-group"><label for="h-cardio"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-heart"/></svg>Cárdio (min)</label><div class="field-ic-wrap">\n            <input type="number" step="1" min="0" max="600" id="h-cardio" placeholder="30" inputmode="numeric"></div></div>\n          <div class="field-ic-group"><label for="h-agua"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-droplet"/></svg>Água (L)</label><div class="field-ic-wrap">\n            <input type="number" step="0.25" min="0" max="10" id="h-agua" placeholder="2" inputmode="decimal"></div></div>\n        </div>')
rep('Sono, passos e cárdio leve ajudam na recuperação.','Sono, passos e cárdio leve ajudam na recuperação; a água entra só como registro.')
rep('const sono = rd("h-sono"), passos = rd("h-passos"), cardio = rd("h-cardio");','const sono = rd("h-sono"), passos = rd("h-passos"), cardio = rd("h-cardio"), agua = rd("h-agua");')
rep('if(cardio != null && !(cardio >= 0 && cardio <= 600)){ habMsg("Cárdio: informe entre 0 e 600 minutos."); return; }',
    'if(cardio != null && !(cardio >= 0 && cardio <= 600)){ habMsg("Cárdio: informe entre 0 e 600 minutos."); return; }\n  if(agua != null && !(agua >= 0 && agua <= 10)){ habMsg("Água: informe entre 0 e 10 litros."); return; }')
rep('if(cardio != null) hab.cardio = Math.round(cardio);','if(cardio != null) hab.cardio = Math.round(cardio);\n  if(agua != null) hab.agua = Math.round(agua*100)/100;')
rep('set("h-sono", h.sono); set("h-passos", h.passos); set("h-cardio", h.cardio);','set("h-sono", h.sono); set("h-passos", h.passos); set("h-cardio", h.cardio); set("h-agua", h.agua);')
rep('const sono = med("sono"), passos = med("passos");','const sono = med("sono"), passos = med("passos"), agua = med("agua");')
rep("  if(cardioTot > 0) linhas.push(","  if(agua != null) linhas.push('<li><b>Água média: '+String(Math.round(agua*100)/100).replace('.', ',')+' L/dia</b> — só um registro; o app não define meta de água.</li>');\n  if(cardioTot > 0) linhas.push(")
rep("if(x.h.cardio != null) partes.push(x.h.cardio+' min de cárdio');","if(x.h.cardio != null) partes.push(x.h.cardio+' min de cárdio');\n    if(x.h.agua != null) partes.push(String(x.h.agua).replace('.', ',')+' L de água');")
rep('t:"Hábitos · sono, passos e cárdio leve"','t:"Hábitos · sono, passos, água e cárdio leve"')
rep('a intensidade certa é aquela em que você ainda consegue conversar.",','a intensidade certa é aquela em que você ainda consegue conversar. A água é só um registro opcional: o app não define meta.",')
rep('<div id="hab-resumo"></div>','<div id="hab-resumo"></div>\n      <div id="hab-grade"></div>')
rep('function renderHabitos(){\n', habjs+'function renderHabitos(){\n')
rep('renderHabitos, renderEvolucaoChart','renderHabitos, renderGradeHabitos, renderEvolucaoChart')


# ===== Topo e menu lateral (referência Kinora) =====
nav=open(base+'/ng-nav.js',encoding='utf8').read()
IC_SEARCH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/></svg>'
IC_PANEL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></svg>'
rep('<div class="brand">\n      <div class="mark">BFF</div>',
    '<div class="brand">\n      <button type="button" class="top-icon nav-toggle" id="nav-toggle" aria-label="Recolher ou expandir o menu lateral" aria-pressed="false">'+IC_PANEL+'</button>\n      <div class="top-title"><span class="top-greet" id="top-greet"></span><strong class="top-sec" id="top-sec">Hoje</strong></div>\n      <button type="button" class="mark" data-goto="painel" aria-label="NG+: ir para a tela Hoje">BFF</button>')
rep('<button type="button" class="cmdk-chip" id="cmdk-open" aria-haspopup="dialog" aria-label="Abrir paleta de comandos (Ctrl K)">Comandos <kbd>Ctrl K</kbd></button>\n    </div>',
    '<button type="button" class="cmdk-chip" id="cmdk-open" aria-haspopup="dialog" aria-label="Abrir paleta de comandos (Ctrl K)">'+IC_SEARCH+'<span>Buscar ou ir para…</span> <kbd>Ctrl K</kbd></button>\n      <button type="button" class="top-icon top-search" id="top-search" aria-haspopup="dialog" aria-label="Buscar ou ir para (paleta de comandos)">'+IC_SEARCH+'</button>\n      <span class="top-xu"><span class="top-xt" id="top-xt" data-goto="perfil" aria-hidden="true"><b>NG+</b><i id="top-xp"></i></span><button type="button" class="top-avatar" id="top-avatar" data-goto="perfil" aria-label="Abrir o perfil"><span id="top-avatar-ini">—</span><span class="top-lv" id="top-lv" aria-hidden="true"></span></button></span>\n    </div>')
rep('<div class="bottomnav" id="bottomnav">\n    <nav class="tabs"',
    '<div class="bottomnav" id="bottomnav" role="navigation" aria-label="Navegação principal">\n    <div class="side-brand" aria-hidden="true"><div class="mark">BFF</div><div class="side-name"><b>BFF</b><small>New Game+</small></div></div>\n    <nav class="tabs"')
IC_MAIS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
rep('    </nav>\n    <!-- v98 Fase 3: o botão "Mais" saiu;',
    '    </nav>\n    <div class="side-streak" id="side-streak" role="group" aria-label="Sequência atual"></div>\n    <button type="button" class="nav-fab" id="nav-fab" aria-haspopup="menu" aria-expanded="false" aria-controls="nav-acoes" aria-label="Ações rápidas">'+IC_MAIS+'</button>\n    <div class="nav-acoes" id="nav-acoes" role="menu" aria-label="Ações rápidas" hidden></div>\n    <!-- v98 Fase 3: o botão "Mais" saiu;')
acoes=open(base+'/ng-acoes.js',encoding='utf8').read()
rep('function renderNivel(){\n', nav+acoes+'function renderNivel(){\n')
rep('renderNivel();            // aparece','renderNivel(); renderNavExtras();            // aparece')
rep('if(mainName === "treino") renderWeekTrail();','navTitulo(name);\n  if(mainName === "treino") renderWeekTrail();')

# ===== Fase 3 (v3) — tela Hoje: anel duplo, carrossel de métricas e missões de hoje =====
hoje=open(base+'/ng-hoje.js',encoding='utf8').read()
rep('<circle class="today-ring-fill" id="today-ring" cx="40" cy="40" r="34"/>',
    '<circle class="today-ring-fill" id="today-ring" cx="40" cy="40" r="34"/>\n          <circle class="today-ring-track today-ring-track2" cx="40" cy="40" r="25"/>\n          <circle class="today-ring-fill today-ring-fill2" id="today-ring-semana" cx="40" cy="40" r="25"/>')
rep('<div class="today-ring">','<div class="today-ring" id="today-ring-box" role="img" aria-label="">')
rep('  if(hero) hero.classList.toggle("is-done", !!done);\n}',
    '  if(hero) hero.classList.toggle("is-done", !!done);\n  hojeAtualizaAnelSemana(cur, total);\n}')
# ordem da tela Hoje: Quest de hoje > aviso de treino perdido > patente > Missões (Hoje | Esta semana | Este mês); o carrossel de métricas e o resto vêm depois
rep('<section class="card cc-fixo cc-semana-card" id="cc-semana" aria-labelledby="semana-t">',
    '<section class="hoje-metricas" id="hoje-metricas" aria-labelledby="hm-t">\n      <h2 class="sr-only" id="hm-t">Resumo de hoje</h2>\n      <div class="hm-trilho" id="hm-trilho" role="group" aria-label="Métricas de hoje"></div>\n    </section>\n\n    <section class="card cc-fixo cc-semana-card" id="cc-semana" aria-labelledby="semana-t">')
# Missões unificadas: o seletor que já existia ganha "Hoje" (missões do dia) antes de "Esta semana" e "Este mês"
rep('<div class="card-head"><h2 id="missoes-t">Missões</h2><span class="hint" id="challenges-count">0 de 6 concluídos</span></div>\n      <div class="seg chal-tabs" id="chal-tabs">\n        <button type="button" data-scope="semana" class="active">Esta semana</button>\n        <button type="button" data-scope="mes">Este mês</button>\n      </div>\n      <div id="chal-grid"></div>',
    '<div class="card-head"><h2 id="missoes-t">Missões</h2><span class="cnt" id="hmi-count"></span><span class="cnt" id="challenges-count" hidden>0 de 6 concluídos</span></div>\n'
    '      <div class="pgb" id="chal-pgb" role="img" aria-label="Progresso das missões" hidden><i></i></div>\n'
    '      <div class="seg seg-slide seg-fill chal-tabs" id="chal-tabs" role="group" aria-label="Período das missões">\n        <button type="button" data-scope="hoje" class="active" aria-pressed="true">Hoje</button>\n        <button type="button" data-scope="semana" aria-pressed="false">Esta semana</button>\n        <button type="button" data-scope="mes" aria-pressed="false">Este mês</button>\n      </div>\n'
    '      <div class="hoje-missoes" id="hoje-missoes"><ul class="hmi-lista" id="hmi-lista"></ul></div>\n      <div id="chal-grid" hidden></div>')
rep('function renderNivel(){\n', hoje+'function renderNivel(){\n')
# ===== Ranking entre cadastrados (tabela ranking no Supabase; card em Hoje, sub-aba Treino › Ranking, chave em Configurações) =====
rkjs=open(base+'/ng-ranking.js',encoding='utf8').read()
rep('function renderNivel(){\n', rkjs+'function renderNivel(){\n')
rep('renderTodayCard, renderChallenges','renderTodayCard, renderHojeMetricas, renderHojeMissoes, renderHojeHumor, corpoResumosSec, renderChallenges')

# ===== Fase 7 (v3) — Corpo: KPIs com mini-gráficos e radar de músculos da semana =====
corpo=open(base+'/ng-corpo.js',encoding='utf8').read()
# PR-32: o protótipo do Corpo termina no Histórico; os extras do app (quatro números, hábitos, músculos) ficam depois dele
rep('<div class="corpo-extras" id="corpo-extras">\n      <div class="card" id="habitos-card">\n        <div class="card-head"><h2>Seus hábitos <span class="hab-opt">opcional</span></h2></div>\n        <div id="hab-resumo"></div>\n      <div id="hab-grade"></div>\n      </div>\n    </div>',
    '<div class="corpo-extras" id="corpo-extras">\n'
    '      <section class="corpo-kpis" id="corpo-kpis" aria-label="Resumo do corpo"></section>\n\n'
    '      <div class="card" id="habitos-card">\n        <div class="card-head"><h2>Seus hábitos <span class="hab-opt">opcional</span></h2></div>\n        <div id="hab-resumo"></div>\n      <div id="hab-grade"></div>\n      </div>\n\n'
    '      <div class="card" id="musculos-card">\n        <div class="card-head"><h2>Músculos da semana</h2><span class="hint">últimos 7 dias</span></div>\n        <div class="attrs-radar ck-radar" id="musculos-body"></div>\n      </div>\n    </div>')
rep('<div class="card">\n      <div class="card-head"><h2>Evolução</h2></div>',
    '<div class="card" id="evolucao-card">\n      <div class="card-head"><h2>Evolução</h2></div>')
rep('function renderNivel(){\n', corpo+'function renderNivel(){\n')
rep('corpo: [renderAtalhoMedidas, renderComoMedir, renderComposicao, renderHabitos, renderGradeHabitos, renderEvolucaoChart,','corpo: [renderCorpoKpis, renderAtalhoMedidas, renderComoMedir, renderComposicao, renderHabitos, renderGradeHabitos, renderMusculosSemana, renderEvolucaoChart,')

# ===== Fases 8 e 9 (v3) — Perfil: moldura do avatar (CSS puro) =====
perf=open(base+'/ng-perfil.js',encoding='utf8').read()
rep('<div class="perfil-avatar" id="perfil-avatar-initials">—</div>',
    '<div class="perfil-avatar-wrap" id="perfil-avatar-wrap" role="img" aria-label="Moldura do avatar" data-moldura="1">'
    '<span class="pa-orn" aria-hidden="true"></span><span class="pa-xp" aria-hidden="true"></span><span class="pa-gems" aria-hidden="true"></span>'
    '<div class="perfil-avatar" id="perfil-avatar-initials">—</div><span class="pa-lv" aria-hidden="true">1</span></div>')
rep('function renderNivel(){\n', perf+'function renderNivel(){\n')
rep('renderNivel(); renderNavExtras();            // aparece','renderNivel(); renderNavExtras(); renderMolduras();            // aparece')

# ===== Fase 6 (v3) — Dieta: anel de calorias e macros (só visual) =====
dieta=open(base+'/ng-dieta.js',encoding='utf8').read()
# (o contêiner #dieta-anel agora já vem em app.html, dentro do cartão "Calorias e macros")
rep('function renderNivel(){\n', dieta+'function renderNivel(){\n')
rep('  renderMetaPeso(med, p, kcalAlvo, tdee);\n  renderCardapio(kcalAlvo, macros);\n}','  renderMetaPeso(med, p, kcalAlvo, tdee);\n  renderDietaAnel(kcalAlvo, macros);\n  renderCardapio(kcalAlvo, macros);\n}')
rep('    renderCardapio(null, null);\n    return;\n  }\n\n  const tmb','    renderDietaAnel(null, null);\n    renderCardapio(null, null);\n    return;\n  }\n\n  const tmb')


# ===== Configurações em grupos =====
cfgjs=open(base+'/ng-config.js',encoding='utf8').read()
rep('function renderNivel(){\n', cfgjs+'function renderNivel(){\n')

# ===== Seletor próprio (lista do app no lugar da lista nativa) =====
ngsel=open(base+'/ng-select.js',encoding='utf8').read()
rep('function renderNivel(){\n', ngsel+'function renderNivel(){\n')

# (PR-27) o calendário próprio saiu: o dia dos hábitos agora é o seletor Hoje/Ontem

# ===== Teclado numérico próprio (folha com teclas; só em tela de toque) =====
ngkb=open(base+'/ng-teclado.js',encoding='utf8').read()
rep('function renderNivel(){\n', ngkb+'function renderNivel(){\n')

open(sys.argv[2],'w',encoding='utf8').write(src); print("ok",len(src))
