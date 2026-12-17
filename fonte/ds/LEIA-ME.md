# Tokens do design system NG+ (cópia de referência)

`tokens.json` é uma cópia do arquivo de mesmo nome do artifact "NG+" (design system). A fonte da verdade é o artifact; esta cópia existe para o teste `ds-tokens-app` comparar o app com o sistema. Ao mudar o sistema, copie o `tokens.json` novo para cá e rode o teste.

Etapas da migração (uma por PR): 0 rede de segurança (este teste); 1 remover do `app.html` as variáveis duplicadas; 2 tema claro e estados; 3 tempos de animação (120/220/420 ms); 4 uma tela por PR com as classes `ng-*` e `ng-anim`.

## Etapa 1: valores gerados
Trechos de CSS marcados com `/*ds:<familia>:<tema>*/ ... /*ds:fim*/` (em `app.html` e `visual/visual-v2.css`) têm os valores reescritos a partir de `tokens.json` por `node fonte/ds/gera-temas.mjs` (o `build.sh` já roda). Para mudar uma cor dessas famílias, mude no sistema e copie o `tokens.json` novo; não edite o valor à mão (o teste `ds-gerado` acusa). Famílias migradas: `superficie` (bg, surface, surface-2, line, line-strong, rest, ink, ink-soft, muted) e `destaque` (accent, accent-ink, accent-soft, accent-fg). e `estados` (good, warn, crit, viz-1..3, teal, teal-soft, s-*). Um trecho pode valer para vários temas (`lima+violeta+ouro`): só se gera a variável de valor igual em todos; as que diferem são geradas no trecho de cada tema. Etapa 1 concluída para os 9 temas; a camada base do claro de fábrica também é gerada (trecho `/*ds:claro:claro*/`, etapa 2); `--surface-3` e `--accent-fg` nos temas do modo jogo ficam como estão (já existem por herança e fallback, definir de novo mudaria a aparência).

## Etapa 3
Os tempos de animação do app (`--dur-1/2/3`) agora são os do sistema: 120/220/420 ms. O teste `ds-tokens-app` compara os três.
