# Tokens do design system NG+ (cópia de referência)

`tokens.json` é uma cópia do arquivo de mesmo nome do artifact "NG+" (design system). A fonte da verdade é o artifact; esta cópia existe para o teste `ds-tokens-app` comparar o app com o sistema. Ao mudar o sistema, copie o `tokens.json` novo para cá e rode o teste.

Etapas da migração (uma por PR): 0 rede de segurança (este teste); 1 remover do `app.html` as variáveis duplicadas; 2 tema claro e estados; 3 tempos de animação (120/220/420 ms); 4 uma tela por PR com as classes `ng-*` e `ng-anim`.
