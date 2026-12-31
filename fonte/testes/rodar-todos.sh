#!/bin/sh
# Roda a bateria de testes contra o site/ servido COM os cabeçalhos de produção (_headers, inclusive a CSP).
# Pré-requisitos: node 22+, `npm i playwright` (NODE_PATH) e chromium instalado. Uso: sh fonte/testes/rodar-todos.sh
# Fatias (CI em paralelo): FATIA=2/4 sh fonte/testes/rodar-todos.sh roda só os testes da fatia 2 (ver fatias.txt).
# Sem FATIA roda tudo. Teste novo: acrescente a linha em fatias.txt (sem ela, roda na fatia 1 e avisa).
set -u
cd "$(dirname "$0")"
export SP="${SP:-$(mktemp -d)}"
# vários testes usam o axe-core em $SP/axe/node_modules (versão fixada)
[ -f "$SP/axe/node_modules/axe-core/axe.min.js" ] || npm install --prefix "$SP/axe" axe-core@4.10.2 --no-audit --no-fund --silent
python3 servidor-com-headers.py 8791 ../../site & S1=$!
python3 servidor-com-headers.py 8792 ../../site & S2=$!
trap 'kill $S1 $S2 2>/dev/null' EXIT
sleep 1
# Relógio fixo (ng-modular-149): a bateria roda sempre numa quarta-feira (dia de treino no seed), não no dia real do CI.
# Para testar outra data: NG_DATA=2026-12-13T12:00:00Z sh rodar-todos.sh (domingo, dia de descanso). NG_DATA= (vazio) usa o dia real.
export NG_DATA="${NG_DATA-2026-12-09T12:00:00Z}"
export NODE_OPTIONS="${NODE_OPTIONS:-} --require $PWD/relogio-fixo.js"   # sem NG_DATA o arquivo não faz nada
falhas=0
FATIA="${FATIA:-}"
quer() {   # este teste é da fatia atual?
  [ -z "$FATIA" ] && return 0
  qual="${FATIA%/*}"
  linha=$(grep -E "^[0-9]+ $1\$" fatias.txt | head -1)
  if [ -z "$linha" ]; then
    [ "$qual" = 1 ] && echo "::warning::teste '$1' sem fatia em fatias.txt; rodando na fatia 1" && return 0
    return 1
  fi
  [ "${linha%% *}" = "$qual" ]
}
roda() {   # nome, comando...
  nome="$1"; shift
  quer "$nome" || return 0
  saida=$(timeout "${TEMPO:-280}" "$@" 2>&1); rc=$?
  echo "=== $nome (rc=$rc)"; echo "$saida" | tail -2
  if [ $rc -ne 0 ] || echo "$saida" | grep -q '^FAIL'; then falhas=$((falhas+1)); echo "!!! $nome FALHOU"; echo "$saida" | grep '^FAIL' | head -5; echo "$saida" | grep -v '^PASS' | tail -12; fi
}
for t in voltar-aba texto-alvos escala-controles treino-foco-alternador treino-serie-detalhe treino-lista-fluxo treino-foco-fim-sync topo-ao-vivo hoje-reordenar hoje-ritmo-registros hoje-painel-dia movimento-burst-pop teclado-numerico revisao-celular-pr18 revisao-celular-pr19 fab-folga-fim dieta-meta-direcao topo-titulo-cabe treino-alvos-toque treino-layout-prototipo hoje-estrutura-prototipo hoje-semana-pr23 hoje-ritmo-registros-medidas topo-barra-prototipo corpo-registrar-medicao corpo-registrar-habitos corpo-composicao corpo-evolucao corpo-historico-medicoes corpo-titulos-cartoes corpo-historico-fotos dieta-metas dieta-cardapio-topo dieta-cardapio-refeicoes dieta-cardapio-painel-alimentos perfil-seus-dados perfil-nivel-xp perfil-secoes perfil-conquistas-prototipo perfil-ranking-privacidade dieta-cardapio-alimentos-inline subabas-rolagem editar-rotina-busca ranking-variacao treino-tela-ligada mobile-economia-atalho semantica-claro ds-tokens-app ds-gerado tabelas-sombra-rolagem base-guias filtro-alternativas planos-situacoes perfil-situacoes regra-dia-treino meta-semanal-teto xp-ng-plus formato-semana-auto modelos-rotina plano-personalizado habitos-janela missoes-hoje sub-abas topo-mobile topo-xp-card faixa-treino-andamento ranking-posicao-fixa cargas-seletor alinhamentos config-grupos reagenda hoje-avisos-dia-concluido treino-foco-seletor treino-resumo-descanso scroll-dieta rolagem-render rolagem-clique perfil-foto-foco login-turnstile login-launcher espera-reenvio pedir-acesso admin-acesso relogin-inatividade como-estou-hoje tutorial lateral-foto-analise semana-casa banner-instalar treino-f1 ranking-series telas-dados paletas nav-acoes hoje-v3 habitos-v3 corpo-v3 corpo-polimento perfil-polimento hoje-polimento treino-polimento ranking-abas voltar-modal hoje-humor desfazer-polimento cardapio-polimento perfil-v3 melhorias-n1 melhorias-n2 responsivo-n2 dieta-v3 dieta-formas cardapio-emoji-grupos corpo-registrar-ultimo perfil-ng-conquistas ranking-podio-series movimento-ranking-hero cardapio-dia-refeicao cardapio-n3 treino-anel treino-f2 treino-f3 politica instalar fontes acessibilidade-sw atualizacao-sw sw-cache-primeiro backup-ida-e-volta innerhtml-lint; do
  roda "$t" node "$t.js"
done
TEMPO=900; roda auditoria-v3 node auditoria-v3.js http://localhost:8791; TEMPO=280   # auditoria final do redesign v3 (~7 min)
roda hoje-semana-unica node hoje-semana-unica.js http://localhost:8791
roda hoje-meta-unica node hoje-meta-unica.js http://localhost:8791
roda texto-cortado node texto-cortado.js http://localhost:8791
roda corpo-bases node corpo-bases.js http://localhost:8791
roda progresso-resumo node progresso-resumo.js http://localhost:8791
roda movimento-mola node movimento-mola.js http://localhost:8791
roda veu-calculadoras node veu-calculadoras.js http://localhost:8791
roda assimetria-nudge node assimetria-nudge.js http://localhost:8791
roda hoje-reordenar-flip node hoje-reordenar-flip.js http://localhost:8791
roda evolucao-rolagem node evolucao-rolagem.js http://localhost:8791
roda treino-morph node treino-morph.js http://localhost:8791
roda folha-arrasta node folha-arrasta.js http://localhost:8791
roda sequencia-unica node sequencia-unica.js http://localhost:8791
roda data-fixa node data-fixa.js http://localhost:8791
roda redesign-r2 node redesign-r2.js http://localhost:8791
roda troca-sem-repeticao node troca-sem-repeticao.js http://localhost:8791
roda nivel-avancado node nivel-avancado.js http://localhost:8791
roda ranking-amigos node ranking-amigos.js http://localhost:8791
roda editar-rotina-treino node editar-rotina-treino.js http://localhost:8791
roda unilaterais node unilaterais.js http://localhost:8791
roda analise-categorias node analise-categorias.js http://localhost:8791
roda volume-feito node volume-feito.js http://localhost:8791
roda cardapio-e2e node cardapio-e2e.js http://localhost:8791
roda cardapio-nos node cardapio-nos.js http://localhost:8791
roda cardapio-sob-demanda node cardapio-sob-demanda.js http://localhost:8791
roda cardapio-sim node cardapio-sim.mjs
roda cardapio-rotina node cardapio-rotina.js http://localhost:8791
roda temporada-inicio node temporada-inicio.js http://localhost:8791
roda visual-28dez node visual-28dez.js http://localhost:8791
roda atualiza-sozinho node atualiza-sozinho.js
roda melhorias-31dez node melhorias-31dez.js http://localhost:8791
roda conselhos node conselhos.js http://localhost:8791
roda cardapio-modulo node cardapio-modulo.mjs
roda cardapio-trocas-motor node cardapio-trocas.mjs
roda cardapio-meus-motor node cardapio-meus.mjs
roda cardapio-favoritos-motor node cardapio-favoritos.mjs
roda cardapio-grao-motor node cardapio-grao.mjs
roda seletores-deslizam node seletores-deslizam.js http://localhost:8791
roda botao-principal-efeito node botao-principal-efeito.js http://localhost:8791
roda quest-anel-pequeno node quest-anel-pequeno.js http://localhost:8791
roda treino-foco-compacto node treino-foco-compacto.js http://localhost:8791
roda lista-medalhas-sistema node lista-medalhas-sistema.js http://localhost:8791
roda topo-dia-progresso node topo-dia-progresso.js http://localhost:8791
roda hoje-aneis-meta node hoje-aneis-meta.js http://localhost:8791
roda ng-anim-telas node ng-anim-telas.js http://localhost:8791
roda comecar-treino-aba node comecar-treino-aba.js http://localhost:8791
roda mes-um-calculo node mes-um-calculo.js http://localhost:8791
roda hoje-semana-pr23 node hoje-semana-pr23.js http://localhost:8791
roda hoje-registros-recolhido node hoje-registros-recolhido.js http://localhost:8791
roda hoje-ritmo-registros node hoje-ritmo-registros.js http://localhost:8791
roda hoje-ritmo-registros-medidas node hoje-ritmo-registros-medidas.js http://localhost:8791
roda perfil-ficha-recolhida node perfil-ficha-recolhida.js http://localhost:8791
roda perfil-polimento node perfil-polimento.js http://localhost:8791
roda telas-dados node telas-dados.js http://localhost:8791
roda app-js-compacto node app-js-compacto.js http://localhost:8791
roda ds-tokens-app node ds-tokens-app.js http://localhost:8791
roda contas-23dez node contas-23dez.js http://localhost:8791
roda refino-23dez node refino-23dez.js http://localhost:8791
roda revisao-celular-pr19 node revisao-celular-pr19.js http://localhost:8791
roda progresso-partes node progresso-partes.js http://localhost:8791
roda visoes-juntas node visoes-juntas.js http://localhost:8791
roda computador-colunas node computador-colunas.js http://localhost:8791
roda codigo-vivo node codigo-vivo.js http://localhost:8791
roda peso-media-7 node peso-media-7.js http://localhost:8791
roda aquecimento-exercicio node aquecimento-exercicio.js http://localhost:8791
roda pausa-viagem node pausa-viagem.js http://localhost:8791
roda refeicao-comida node refeicao-comida.js http://localhost:8791
roda comi-fora node comi-fora.js http://localhost:8791
roda proximo-recorde node proximo-recorde.js http://localhost:8791
roda fechamento-semana node fechamento-semana.js http://localhost:8791
roda treino-30-minutos node treino-30-minutos.js http://localhost:8791
roda dia-de-medir node dia-de-medir.js http://localhost:8791
roda desafio-grupo node desafio-grupo.js http://localhost:8791
roda bi-set-drop node bi-set-drop.js http://localhost:8791
roda temporada node temporada.js http://localhost:8791
roda movimento-toque node movimento-toque.js http://localhost:8791
roda modal-tema node modal-tema.js http://localhost:8791
roda mapa-corporal node mapa-corporal.js http://localhost:8791
roda medicao node medicao.js http://localhost:8791
roda medicao-ritmo node medicao-ritmo.js http://localhost:8791
roda rolagem-dieta-webkit node rolagem-dieta-webkit.js http://localhost:8791
roda login-rapido node login-rapido.js http://localhost:8791
roda login-sem-app node login-sem-app.js http://localhost:8791
roda inicio node inicio.js http://localhost:8791
roda cardapio-meus node cardapio-meus.js http://localhost:8791
roda cardapio-trocas node cardapio-trocas.js http://localhost:8791
roda cardapio-trocas-ativas node cardapio-trocas-ativas.js http://localhost:8791
roda cardapio-painel-unico node cardapio-painel-unico.js http://localhost:8791
roda cardapio-compras node cardapio-compras.js http://localhost:8791
roda cardapio-pdf node cardapio-pdf.js http://localhost:8791
roda unit-lembretes node --experimental-strip-types unit-lembretes.mjs
roda unit-treinador node --experimental-strip-types unit-treinador.mjs
roda backend-pedir-acesso node --experimental-strip-types --import ./backend/registra.mjs backend/pedir-acesso.mjs
roda backend-gerir-acesso node --experimental-strip-types --import ./backend/registra.mjs backend/gerir-acesso.mjs
roda backend-delete-account node --experimental-strip-types --import ./backend/registra.mjs backend/delete-account.mjs
# Dia de descanso (domingo): as telas que mudam sem treino em aberto precisam passar também nesse dia.
NG_DATA_DO_CI="$NG_DATA"; export NG_DATA=2026-12-13T12:00:00Z
for t in nav-acoes texto-alvos topo-titulo-cabe sub-abas regra-dia-treino; do
  roda "descanso-$t" node "$t.js" http://localhost:8791
done
export NG_DATA="$NG_DATA_DO_CI"
echo "------ testes com falha: $falhas"
exit $falhas
