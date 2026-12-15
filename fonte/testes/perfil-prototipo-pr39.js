// PR-39: Perfil (parte 3) igual ao protótipo (Perfil.dc.html): cabeçalhos das seções recolhíveis (NG+, Ficha, Conquistas) numa linha só, com a seta no fim,
// e "Ficha de personagem" com a nota "Seus dados reais, contados como atributos de jogo." e os 3 cartões compactos (Maior carga, Recordes, Séries de ouro) lado a lado, antes do radar.
// Uso: node perfil-prototipo-pr39.js http://localhost:8791
const fs = require('fs');
const { chromium } = require('playwright');
const { abre } = require('./telas-dados-seed.js');
const axeSrc = process.env.SP && fs.existsSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js') ? fs.readFileSync(process.env.SP + '/axe/node_modules/axe-core/axe.min.js', 'utf8') : null;
let ok = 0, bad = 0; const t = (n, c, x = '') => { (c ? ok++ : bad++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 420) : '')); };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1280]) {
    const L = '[' + w + '] ';
    const { c, p } = await abre(b, w, 'dark');
    p.on('pageerror', e => t(L + 'sem erro de página', false, e.message));
    await p.evaluate(() => document.getElementById('tab-perfil').click()); await p.waitForTimeout(1600);
    const a = await p.evaluate(() => {
      const cs = (e, ps) => getComputedStyle(e, ps), q = s => document.querySelector(s), rr = e => e.getBoundingClientRect(), fam = e => cs(e).fontFamily.split(',')[0].replace(/["']/g, '');
      const heads = ['#ng-card', '#ficha-card', '#conquistas-card'].map(id => { const s = q(id + ' > summary'), h2 = s.querySelector('h2'), ch = s.querySelector('.cc-chev'), hint = s.querySelector('.hint'); return { id, umaLinha: rr(h2).height < parseFloat(cs(h2).fontSize) * 1.6, mid: Math.abs((rr(ch).top + rr(ch).height / 2) - (rr(h2).top + rr(h2).height / 2)), sameRow: rr(ch).top < rr(h2).bottom, hintOneLine: !hint || (rr(hint).height < 24 || hint.scrollWidth <= hint.clientWidth + 1), h: Math.round(rr(s).height), hfs: hint ? cs(hint).fontSize : null }; });
      const f = q('#ficha-card'), nota = f.querySelector('.ficha-nota'), g = q('#attrs-grid'), rad = q('#attrs-radar'), tiles = [...g.children];
      const t0 = tiles[0];
      return {
        heads,
        nota: { txt: nota ? nota.textContent.trim() : null, fs: nota ? cs(nota).fontSize : null },
        ordem: !!(nota.compareDocumentPosition(g) & 4) && !!(g.compareDocumentPosition(rad) & 4),
        grid: { cols: cs(g).gridTemplateColumns.split(' ').length, n: tiles.length, mesmaLinha: tiles.every(x => Math.abs(rr(x).top - rr(t0).top) < 2), w: tiles.map(x => Math.round(rr(x).width)), dentro: tiles.every(x => rr(x).right <= rr(f).right) },
        tile: { rad: cs(t0).borderTopLeftRadius, pad: cs(t0).paddingTop + ' ' + cs(t0).paddingLeft, ic: Math.round(rr(t0.querySelector('.attr-ic')).width), icClip: cs(t0.querySelector('.attr-ic')).clipPath, cores: tiles.map(x => cs(x.querySelector('.attr-ic')).color), vfam: fam(t0.querySelector('.attr-val')), vfs: cs(t0.querySelector('.attr-val')).fontSize, lfs: cs(t0.querySelector('.attr-label')).fontSize, lfw: cs(t0.querySelector('.attr-label')).fontWeight, ltt: cs(t0.querySelector('.attr-label')).textTransform, sfs: cs(t0.querySelector('.attr-sub')).fontSize },
        labels: tiles.map(x => x.querySelector('.attr-label').textContent.trim()),
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    t(L + 'cabeçalhos NG+, Ficha e Conquistas: título em uma linha, seta na mesma linha e subtítulo inteiro (quebra para a linha de baixo, sem reticências)', a.heads.every(h => h.umaLinha && h.sameRow && h.mid < 6 && h.hintOneLine), JSON.stringify(a.heads));
    t(L + 'nota "Seus dados reais, contados como atributos de jogo." (12 px) logo no início da Ficha', a.nota.txt === 'Seus dados reais, contados como atributos de jogo.' && a.nota.fs === '12px', JSON.stringify(a.nota));
    t(L + 'ordem na Ficha: nota, depois os 3 cartões, depois o radar (extra do app)', a.ordem);
    t(L + '3 cartões lado a lado, de larguras iguais e dentro do card', a.grid.cols === 3 && a.grid.n === 3 && a.grid.mesmaLinha && Math.max(...a.grid.w) - Math.min(...a.grid.w) <= 1 && a.grid.dentro, JSON.stringify(a.grid));
    t(L + 'cartão: raio 12, respiro 12/10, ícone de 20 px sem recorte e em 3 cores, número Big Shoulders 26, rótulo 12/600 sem caixa alta, apoio de 12 px', a.tile.rad === '12px' && a.tile.pad === '12px 10px' && a.tile.ic === 20 && a.tile.icClip === 'none' && new Set(a.tile.cores).size === 3 && a.tile.vfam === 'Big Shoulders Display' && a.tile.vfs === '26px' && a.tile.lfs === '12px' && a.tile.lfw === '600' && a.tile.ltt === 'none' && a.tile.sfs === '12px', JSON.stringify(a.tile));
    t(L + 'rótulos: Maior carga | Recordes em 30 dias | Séries de ouro em 30 dias', JSON.stringify(a.labels) === JSON.stringify(['Maior carga', 'Recordes em 30 dias', 'Séries de ouro em 30 dias']), JSON.stringify(a.labels));
    t(L + 'sem rolagem horizontal na página', a.over <= 0, a.over);
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const v = await p.evaluate(async () => { const out = []; for (const id of ['ficha-card', 'ng-card']) { const r = await axe.run(document.getElementById(id), { runOnly: ['wcag2a', 'wcag2aa'] }); r.violations.forEach(x => out.push(id + ' ' + x.id + ': ' + x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | '))); } return out; });
      t(L + 'axe sem violações na Ficha e no card NG+', v.length === 0, v.join(' || '));
    }
    await c.close();
  }
  await b.close();
  console.log(ok + ' ok, ' + bad + ' falhas'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
