// ng-117 (PR-17): Editar rotina com busca na biblioteca (por dia). Uso: node editar-rotina-busca.js http://localhost:8791
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const [w, px] of [[390, 16], [1280, 16], [360, 20.8]]) {
    const L = '[' + w + (px > 16 ? ' @130%' : '') + '] ';
    const { c, p } = await abre(b, w, 'dark', w < 600);
    if (px > 16) await p.evaluate(px => { const sh = new CSSStyleSheet(); sh.replaceSync('html{font-size:' + px + 'px}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; }, px);
    const go = async s => { await p.evaluate(x => { const e = document.querySelector(x); e && e.click(); }, s); await p.waitForTimeout(600); };
    await go('#tab-treino'); await go('#subtab-treino-plano'); await go('#btn-edit-rotina');
    await p.locator('#re-tabs .re-tab[data-dia="ter"]').click(); await p.waitForTimeout(300);   // terça: Leg press, Agachamento livre
    const dia = p.locator('.re-day[data-key="ter"]');
    const q = dia.locator('.re-q'), lista = dia.locator('.re-lista'), msg = dia.locator('.re-res');
    const nomes = () => dia.locator('.ex-nome').evaluateAll(e => e.map(x => x.value));
    t(L + 'cada dia tem um campo de busca com rótulo visível', (await p.locator('.re-q').count()) === 7 && /Buscar na biblioteca/.test(await dia.locator('.re-busca-l').innerText()));
    t(L + 'sem digitar nada a lista e a mensagem ficam escondidas', await lista.isHidden() && await msg.isHidden());
    await q.scrollIntoViewIfNeeded(); await q.fill('supin'); await p.waitForTimeout(150);
    const r1 = await p.evaluate(() => { const l = document.querySelector('.re-day[data-key="ter"] .re-lista'); return { n: l.querySelectorAll('.re-item').length, txt: l.innerText.replace(/\s+/g, ' ').slice(0, 160), st: document.querySelector('.re-day[data-key="ter"] .re-res').textContent }; });
    t(L + 'buscar "supin" acha exercícios (mostra músculo, séries×reps e em que dias já aparece)', r1.n >= 1 && /×/.test(r1.txt) && /já em Seg/.test(r1.txt) && /encontrado/.test(r1.st), JSON.stringify(r1));
    const tam = await p.evaluate(() => [...document.querySelectorAll('.re-day[data-key="ter"] .re-item, .re-day[data-key="ter"] .re-q')].map(e => Math.round(e.getBoundingClientRect().height)));
    t(L + 'itens e campo medem ao menos 44 px de altura', tam.length > 1 && tam.every(h => h >= 43.5), JSON.stringify(tam));
    const antes = (await nomes()).length;
    await lista.locator('.re-item').first().click(); await p.waitForTimeout(250);
    const nm = await nomes();
    t(L + 'tocar no resultado adiciona o exercício a este dia, já com músculo e séries', nm.length === antes + 1 && /supino/i.test(nm[nm.length - 1]) && (await dia.locator('.ex-entry').last().locator('.muscle-chip.on').count()) >= 1, JSON.stringify(nm));
    const r2 = await p.evaluate(() => ({ q: document.querySelector('.re-day[data-key="ter"] .re-q').value, st: document.querySelector('.re-day[data-key="ter"] .re-res').textContent, foco: document.activeElement.className, resumo: document.querySelector('.re-day[data-key="ter"] .re-resumo').textContent }));
    t(L + 'depois de adicionar: busca limpa, aviso "Adicionado", foco volta ao campo e o resumo do dia atualiza', r2.q === '' && /Adicionado: /.test(r2.st) && /re-q/.test(r2.foco) && new RegExp((antes + 1) + ' exercício').test(r2.resumo), JSON.stringify(r2));
    await q.fill(nm[nm.length - 1].slice(0, 6)); await p.waitForTimeout(150);
    const r3 = await p.evaluate(() => [...document.querySelectorAll('.re-day[data-key="ter"] .re-item-n')].map(e => e.textContent));
    t(L + 'o que já está no dia não aparece de novo na busca', !r3.some(x => x.toLowerCase() === nm[nm.length - 1].toLowerCase()), JSON.stringify(r3));
    await q.fill('');
    await q.fill('Elevacao'); await p.waitForTimeout(150);   // sem acento
    t(L + 'a busca ignora acento e maiúsculas ("Elevacao" acha "Elevação lateral")', (await lista.locator('.re-item-n').allInnerTexts()).some(x => /Eleva/.test(x)));
    await q.press('Enter'); await p.waitForTimeout(250);
    t(L + 'Enter adiciona o primeiro resultado', /Eleva/i.test((await nomes()).slice(-1)[0] || ''), JSON.stringify(await nomes()));
    await q.fill('zzzxx'); await p.waitForTimeout(150);
    t(L + 'sem resultado: mensagem com dica, lista escondida', await lista.isHidden() && /Nada com/.test(await msg.innerText()), await msg.innerText());
    await q.press('Escape'); t(L + 'Esc limpa a busca sem fechar a janela', (await q.inputValue()) === '' && (await p.locator('.modal').count()) >= 1);
    await q.fill('peito'); await p.waitForTimeout(150);
    await q.press('ArrowDown'); await p.waitForTimeout(80);
    t(L + 'seta para baixo leva o foco ao primeiro resultado; seta para cima volta ao campo', await p.evaluate(() => document.activeElement.classList.contains('re-item')) && (await p.keyboard.press('ArrowUp'), await p.evaluate(() => document.activeElement.classList.contains('re-q'))));
    const sobra = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, modalOver: (() => { const m = document.querySelector('.modal'); return m ? m.scrollWidth - m.clientWidth : 0; })() }));
    t(L + 'sem rolagem lateral (página e janela)', sobra.over <= 0 && sobra.modalOver <= 0, JSON.stringify(sobra));
    // salvar e reabrir
    await q.fill(''); await go('#rotina-save'); await p.waitForTimeout(500);
    await go('#btn-edit-rotina'); await p.locator('#re-tabs .re-tab[data-dia="ter"]').click(); await p.waitForTimeout(300);
    const salvo = await p.locator('.re-day[data-key="ter"] .ex-nome').evaluateAll(e => e.map(x => x.value));
    t(L + 'salvar a rotina guarda o exercício adicionado pela busca', salvo.length >= 4 && salvo.some(x => /supino/i.test(x)) && salvo.some(x => /eleva/i.test(x)), JSON.stringify(salvo));
    t(L + 'sem erros de JavaScript', p.errs.length === 0, p.errs.join('|'));
    await c.close();
  }
  console.log('\n' + ok + ' ok, ' + bad + ' falhas'); await b.close(); process.exit(bad ? 1 : 0);
})();
