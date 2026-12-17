#!/bin/sh
# Gera ../site/: módulo do cardápio (esbuild) -> visual v2 -> ajustes standalone/NG+ -> externaliza (app.<hash>.js/css, cardapio.<hash>.js e dados.<hash>.js)
set -e
cd "$(dirname "$0")"
# esbuild fixado em ../package.json (versão exata + package-lock.json); instala só se faltar
[ -x ../node_modules/.bin/esbuild ] || (cd .. && npm ci --no-audit --no-fund --ignore-scripts)
mkdir -p .build
# empacota o cardápio (engine.js + ui.js) em UM módulo ES, carregado sob demanda pelo app com import(); sem minificar (legível, como o app.js)
../node_modules/.bin/esbuild cardapio/ui.js --bundle --format=esm --target=es2020 --charset=utf8 --log-level=warning --outfile=.build/cardapio.js
# ilha React + TypeScript do mapa corporal (módulo ES sob demanda, minificado; React empacotado, sem CDN)
../node_modules/.bin/tsc -p mapa/tsconfig.json
../node_modules/.bin/esbuild mapa/entrada.tsx --bundle --format=esm --target=es2020 --charset=utf8 --minify --jsx=automatic --define:process.env.NODE_ENV='"production"' --log-level=warning --outfile=.build/mapa.js
python3 gera-dados.py .build/dados.json
node ds/gera-temas.mjs
python3 visual/aplica-visual.py app.html /tmp/app-v2.html
python3 aplica-standalone.py /tmp/app-v2.html ../site/index.html
python3 externaliza.py ../site .build/cardapio.js .build/mapa.js .build/dados.json
# página de apresentação (antes do login): inicio.html é gerado do modelo + lista fonte/inicio/novidades.json (que também grava a versão mais recente em site/ng-nuvem.js); inicio.css/inicio.js são escritos à mão em site/
node inicio/gera-inicio.mjs ../site
# orçamento de tamanho (segundos): falha o build se app.js/css/dados passarem do limite, avisa quando chegar a 90% (fonte/orcamento-tamanho.json)
node tamanho.mjs ../site
