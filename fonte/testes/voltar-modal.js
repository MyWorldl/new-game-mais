// Botão Voltar do Android com pop-up aberto: fecha o pop-up e não sai do app (achado no celular real).
// Uso: node voltar-modal.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
const aberto = p => p.evaluate(() => !!document.querySelector('#modal-root .modal'));
const clicaRotina = p => p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /editar rotina/i.test(x.textContent) && x.getClientRects().length); if (e) e.click(); return !!e; });
// "limpo": nenhuma camada de pop-up/menu sobrando; a única entrada permitida é a da aba (Voltar→Hoje) quando se está fora da Hoje
const limpo = p => p.evaluate(() => { const c = window.ngVoltar.camadas(), fora = document.getElementById('view-painel').hidden; return history.state === null ? c === 0 : (!!history.state.ngOv && fora && c === 1); });
const voltar = async p => { await p.goBack().catch(() => null); await p.waitForTimeout(500); };
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 1280]) {
    const { c, p } = await abre(b, w, 'dark'); const L = w + ': ';
    await p.goto((process.argv[2] || 'http://localhost:8791') + '/index.html'); await p.waitForTimeout(1500);   // navegação nova: o preparo deixa uma entrada de histórico suja (tira o pop-up do DOM na mão)
    await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(1200);
    const url0 = p.url();

    // 1) Voltar fecha o pop-up e fica no app
    const tem = await clicaRotina(p); await p.waitForTimeout(700);
    const st = await p.evaluate(() => JSON.stringify(history.state));
    t(L + 'Editar rotina abre e usa uma entrada do histórico', tem && (await aberto(p)) && st.includes('ngOv'), st);
    t(L + 'o foco fica dentro do pop-up quando ele abre (não em BODY)', await p.evaluate(() => document.getElementById('modal-root').contains(document.activeElement)), await p.evaluate(() => document.activeElement.tagName + '.' + String(document.activeElement.className).slice(0, 20)));
    await p.keyboard.press('Tab'); await p.waitForTimeout(150);
    t(L + 'Tab dentro do pop-up mantém o foco dentro dele e sem erro de JS', await p.evaluate(() => document.getElementById('modal-root').contains(document.activeElement)) && p.errs.length === 0, p.errs.join(' | '));
    await voltar(p);
    t(L + 'Voltar fecha o pop-up', !(await aberto(p)));
    t(L + 'Voltar com pop-up aberto não sai do app (mesma página, tela liberada, ainda no Treino)', p.url() === url0 && await p.evaluate(() => !document.querySelector('.app').inert && !document.getElementById('view-treino').hidden), p.url());

    // 2) Fechar pelo botão da tela devolve a entrada
    await clicaRotina(p); await p.waitForTimeout(700);
    await p.click('#rotina-cancel'); await p.waitForTimeout(600);
    t(L + 'Cancelar fecha e deixa o histórico limpo', !(await aberto(p)) && (await limpo(p)));
    await clicaRotina(p); await p.waitForTimeout(700);
    await voltar(p);
    t(L + 'abrir de novo depois de Cancelar: Voltar continua fechando só o pop-up', !(await aberto(p)) && p.url() === url0);

    // 3) Esc também devolve a entrada
    await clicaRotina(p); await p.waitForTimeout(700);
    await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    t(L + 'Esc fecha o pop-up e deixa o histórico limpo', !(await aberto(p)) && (await limpo(p)));

    // 4) Fechar e abrir de novo no mesmo instante não derruba o segundo pop-up
    await clicaRotina(p); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById('rotina-cancel').click(); const e = [...document.querySelectorAll('button')].find(x => /editar rotina/i.test(x.textContent) && x.getClientRects().length); e.click(); });
    await p.waitForTimeout(800);
    t(L + 'fechar e abrir outro no mesmo instante: o segundo pop-up fica aberto', await aberto(p));
    await voltar(p);
    t(L + '… e Voltar fecha o segundo sem sair do app', !(await aberto(p)) && p.url() === url0);

    // 5) Salvar também libera a entrada
    await clicaRotina(p); await p.waitForTimeout(700);
    await p.click('#rotina-save'); await p.waitForTimeout(800);
    t(L + 'Salvar rotina fecha o pop-up e deixa o histórico limpo', !(await aberto(p)) && (await limpo(p)));

    // 6) Menu "+" (celular): Voltar fecha só o menu
    if (w < 480) {
      const exp = () => p.evaluate(() => document.getElementById('nav-fab').getAttribute('aria-expanded'));
      await p.evaluate(() => document.getElementById('tab-painel').click()); await p.waitForTimeout(700);
      await p.click('#nav-fab'); await p.waitForTimeout(500);
      const stF = await p.evaluate(() => JSON.stringify(history.state));
      t(L + 'menu "+" abre e usa uma entrada do histórico', (await exp()) === 'true' && stF.includes('ngOv'), stF);
      await voltar(p);
      t(L + 'Voltar fecha o menu "+" e fica no app', (await exp()) === 'false' && p.url() === url0 && await p.evaluate(() => !document.getElementById('view-painel').hidden));
      await p.click('#nav-fab'); await p.waitForTimeout(400); await p.click('#nav-fab'); await p.waitForTimeout(600);
      t(L + 'abrir e fechar o menu "+" pelo botão deixa o histórico limpo', (await exp()) === 'false' && (await limpo(p)));
      await p.click('#nav-fab'); await p.waitForTimeout(400);
      await p.evaluate(() => document.getElementById('tab-treino').click()); await p.waitForTimeout(700);
      t(L + 'trocar de aba com o menu "+" aberto fecha o menu e deixa o histórico limpo', (await exp()) === 'false' && (await limpo(p)));
      await clicaRotina(p); await p.waitForTimeout(700);
      t(L + 'pop-up depois do menu "+": Voltar fecha o pop-up', await aberto(p));
      await voltar(p);
      t(L + '… e fecha só o pop-up', !(await aberto(p)) && p.url() === url0);
    }

    t(L + 'sem rolagem horizontal e sem erro de console', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && p.errs.length === 0, p.errs.join(' | '));
    await c.close();
  }

  // 6) Cadastro inicial (não pode ser dispensado): Voltar não fecha
  {
    const ctx = await b.newContext({ viewport: { width: 360, height: 700 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('ng_dev_semnuvem', '1'); localStorage.setItem('ng_tutorial_visto', '1'); } catch (e) { } });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto((process.argv[2] || 'http://localhost:8791') + '/index.html'); await p.waitForTimeout(2500);
    const url0 = p.url();
    t('cadastro inicial aparece para quem é novo', await aberto(p));
    await voltar(p);
    t('cadastro inicial: Voltar não fecha o pop-up', await aberto(p) && p.url() === url0);
    await voltar(p);
    t('cadastro inicial: nem no segundo Voltar (a entrada é reposta)', await aberto(p));
    t('cadastro inicial: sem erro de console', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})();
