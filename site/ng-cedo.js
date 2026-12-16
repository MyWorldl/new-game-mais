/* Tema guardado: o app só escolhe o tema depois que o script dele roda; até lá a página usava o ciano padrão e o esqueleto "piscava" nessa cor
   antes do verde (ou do tema pastel) da pessoa. Aqui, ainda no <head>, repete o que applyGameMode() faz com o que ficou guardado no aparelho
   ("bff-tema" = tema|modo e "ng-paleta"). O app continua mandando: quando o banco responde, applyGameMode() reescreve estes mesmos atributos. */
(function () {
  try {
    var r = document.documentElement, ls = window.localStorage, v = (ls.getItem('bff-tema') || '').split('|');
    /* Só quem já usou o app neste aparelho (sessão ou tema guardado) vê o app logo ao abrir; para quem ainda vai entrar, a tela de entrada fica como sempre foi. */
    if (!ls.getItem('sb-gjoxrgnkwmjvcfiywtcs-auth-token') && !ls.getItem('bff-tema') && !ls.getItem('ng-paleta')) throw 0;
    if (v[0] === 'rosa' || v[0] === 'roxo' || v[0] === 'azul') {
      r.setAttribute('data-game', 'off'); r.setAttribute('data-tema', v[0]); r.setAttribute('data-modo', v[1] === 'escuro' ? 'escuro' : 'claro');
    } else {
      r.setAttribute('data-game', 'on');
      var pa = ls.getItem('ng-paleta'); if (pa === 'violeta' || pa === 'ouro') r.setAttribute('data-paleta', pa);
    }
  } catch (e) { }
})();
/* Roda no <head>, antes de qualquer desenho (por isso é um arquivo à parte: a política de segurança não aceita script dentro da página).
   Sem sessão guardada neste aparelho, a tela de entrada vai aparecer por cima do app. Marcar isso já aqui impede o navegador de montar
   o app escondido e de baixar as fontes dele, que disputavam banda com o que a tela de entrada precisa (ng-nuvem.css esconde o app
   enquanto a classe existir; ng-nuvem.js tira a classe quando a pessoa entra). Com sessão guardada nada muda: o app aparece como sempre.
   A chave abaixo é a mesma que ng-nuvem.js lê em lerSessao(). */
(function () {
  try {
    var d = document.documentElement, ls = window.localStorage;
    if (location.hostname === 'localhost' && ls.getItem('ng_dev_semnuvem') === '1') return;   // chave de teste (mesma condição de ng-nuvem.js)
    if (ls.getItem('sb-gjoxrgnkwmjvcfiywtcs-auth-token')) return;                              // já tem sessão (mesmo vencida: o app abre com os dados do aparelho)
    if (/[?&#](code|access_token|error)=/.test(location.search + location.hash)) return;       // voltando do link do e-mail: a sessão sai logo em seguida
    d.classList.add('ng-sem-sessao');
    setTimeout(function () { if (!document.querySelector('.ng-login')) d.classList.remove('ng-sem-sessao'); }, 8000);   // rede lenta ou script bloqueado: nunca deixa a tela em branco
  } catch (e) { }
})();
/* Modo economia: mesma regra de visual/ng-economia.js, aplicada antes do primeiro desenho (ng_economia = 1 liga, 0 desliga; sem escolha segue o Save-Data do aparelho). */
(function () {
  try {
    var p = window.localStorage.getItem('ng_economia'), sd = !!(navigator.connection && navigator.connection.saveData);
    document.documentElement.setAttribute('data-economia', (p === '1' || (p !== '0' && sd)) ? '1' : '0');
  } catch (e) { }
})();
