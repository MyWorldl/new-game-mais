/* Relógio fixo da bateria (ng-modular-149).
   Antes, vários testes dependiam do dia real em que rodavam: o seed tem rotina de segunda a sábado, então testes
   de "treino em aberto" pulavam no domingo e a série em andamento só aparecia em dia com treino (aos sábados o CI
   da main ficaria vermelho). Analogia: em vez de esperar a quarta-feira chegar, a gente gira o relógio da sala para
   uma quarta-feira escolhida, e o relógio continua andando normalmente.
   Como usar: `node --require ./relogio-fixo.js teste.js URL`, com NG_DATA=2026-12-09T12:00:00Z (ISO). Sem NG_DATA não faz nada.
   Faz duas coisas: (1) o Date do Node (que os testes usam para calcular o dia esperado) passa a andar com deslocamento
   fixo; (2) todo contexto aberto pelo Playwright recebe um script de inicialização com o mesmo deslocamento, então a página vê a mesma data.
   O tempo continua correndo (só o ponto de partida muda), por isso timeouts e animações seguem reais. */
'use strict';
const alvo = process.env.NG_DATA;
if (alvo) {
  const t0 = Date.parse(alvo);
  if (Number.isNaN(t0)) throw new Error('NG_DATA inválida: ' + alvo);
  const desloc = t0 - Date.now();
  const RealDate = Date;
  class DataDeslocada extends RealDate {
    constructor(...a) { if (a.length === 0) super(RealDate.now() + desloc); else super(...a); }
    static now() { return RealDate.now() + desloc; }
  }
  global.Date = DataDeslocada;

  /* A página recebe o mesmo deslocamento por um script de inicialização. (O context.clock.install do Playwright
     não serve aqui: ele consulta o Date do próprio Node, que já está deslocado, e acaba voltando à data real.) */
  const script = '(()=>{const R=Date,off=' + desloc + ';class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D})()';
  const instala = async (ctx) => { await ctx.addInitScript(script); return ctx; };
  const pw = require('playwright');
  for (const nome of ['chromium', 'firefox', 'webkit']) {
    const tipo = pw[nome];
    if (!tipo || tipo.__relogioFixo) continue;
    tipo.__relogioFixo = true;
    const launch = tipo.launch.bind(tipo);
    tipo.launch = async (...a) => {
      const b = await launch(...a);
      const newContext = b.newContext.bind(b);
      b.newContext = async (...c) => instala(await newContext(...c));
      b.newPage = async (...c) => { const ctx = await b.newContext(...c); const pg = await ctx.newPage(); return pg; };   // newPage do Playwright cria o contexto por dentro: refazemos pelo caminho com relógio
      return b;
    };
  }
}
