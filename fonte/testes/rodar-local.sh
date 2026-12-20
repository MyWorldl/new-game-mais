#!/bin/sh
# Roda UM teste do NG+ na sua máquina do mesmo jeito que o CI: relógio fixo numa quarta-feira, fuso UTC e o servidor com os cabeçalhos de produção.
# Uso (a partir de fonte/testes):  sh rodar-local.sh hoje-meta-unica [outro-teste ...]
# Sem isso, os testes que dependem do dia da semana falham aos domingos/sábados (o seed só tem rotina de seg a sex).
# Exceções conhecidas que SÓ falham fora do CI (não são regressão): conta-nova-topo, modal-tema, texto-alvos ("manifest: dois atalhos"),
# hoje-v3 (axe: label-content-name-mismatch), auditoria-v3 (demora mais de 5 min) e lembretes-ia (precisa do servidor de apoio do CI).
set -e
cd "$(dirname "$0")"
[ $# -ge 1 ] || { echo "uso: sh rodar-local.sh <teste> [<teste> ...]  (sem o .js)"; exit 2; }
export TZ=UTC SP="${SP:-$HOME}" NG_DATA=2026-12-09T12:00:00Z NODE_OPTIONS="--require $PWD/relogio-fixo.js"
[ -d ../../site ] || { echo "falta a pasta site/ : rode antes  sh ../build.sh"; exit 2; }
PORTA=8791
if ! (command -v curl >/dev/null && curl -s -o /dev/null "http://localhost:$PORTA/index.html"); then
  python3 servidor-com-headers.py "$PORTA" ../../site >/tmp/ng-servidor.log 2>&1 &
  SRV=$!; trap 'kill $SRV 2>/dev/null' EXIT; sleep 2
fi
rc=0
for t in "$@"; do
  echo "== $t"
  node "$t.js" "http://localhost:$PORTA" || rc=1
done
exit $rc
