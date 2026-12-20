#!/usr/bin/env python3
"""Etapa final do build: tira o CSS e o JS embutidos do index.html e grava app.<hash>.css / app.<hash>.js.
Assim o CSP pode dispensar 'unsafe-inline' em script-src e style-src (elementos), e o navegador guarda os arquivos
com cache 'immutable' (o nome muda quando o conteúdo muda).
Módulos carregados sob demanda (import()): cada arquivo extra vira <nome>.<hash>.js e o app.js passa a apontar para ele (o texto "./<nome>.js"
entre aspas é trocado pelo nome com hash). Uso: python3 externaliza.py <pasta site> [arquivo-do-modulo.js ...]"""
import sys, re, glob, os, hashlib
site = sys.argv[1]
args = sys.argv[2:]
modulos = [a for a in args if not a.endswith('.json')]   # ex.: .build/cardapio.js
dados_json = [a for a in args if a.endswith('.json')]    # ex.: .build/dados.json -> dados.<hash>.js (window.NG_DADOS), <script src> antes do app.js
idx = os.path.join(site, 'index.html')
html = open(idx, encoding='utf-8').read()

assert 'app.' not in re.findall(r'<link rel="stylesheet" href="(app\.[^"]+)"', html) or True

# 1) CSS: todos os <style> em ordem -> um arquivo, no lugar do primeiro
estilos = list(re.finditer(r'<style[^>]*>(.*?)</style>', html, re.S))
assert estilos, 'nenhum <style> encontrado'
css = '\n'.join(m.group(1).strip() + '\n' for m in estilos)

def tira_comentarios_css(t):
    """Remove /* ... */ do CSS publicado (os comentários continuam no fonte). Respeita aspas e url(); mantém /*! ... */ (licenças)."""
    out = []; i = 0; n = len(t)
    while i < n:
        c = t[i]
        if c in '"\'':
            j = i + 1
            while j < n and t[j] != c:
                j += 2 if t[j] == '\\' else 1
            out.append(t[i:j + 1]); i = j + 1
        elif t.startswith('url(', i):
            j = t.find(')', i); j = n - 1 if j < 0 else j
            out.append(t[i:j + 1]); i = j + 1
        elif t.startswith('/*', i):
            j = t.find('*/', i + 2); j = n - 2 if j < 0 else j
            if t.startswith('/*!', i): out.append(t[i:j + 2])
            i = j + 2
        else:
            out.append(c); i += 1
    r = ''.join(out)
    r = re.sub(r'[ \t]+\n', '\n', r)      # espaço sobrando no fim da linha
    return re.sub(r'\n{3,}', '\n\n', r)   # linhas em branco em sequência
css_com_comentarios = css
css = tira_comentarios_css(css)
h_css = hashlib.sha256(css.encode('utf-8')).hexdigest()[:10]
nome_css = 'app.%s.css' % h_css
# monta de trás para frente para não invalidar posições
partes = []; ultimo = 0
for n, m in enumerate(estilos):
    partes.append(html[ultimo:m.start()])
    if n == 0:
        partes.append('<script src="ng-cedo.js"></script>\n<link rel="stylesheet" href="%s">\n<link rel="stylesheet" id="ng-nuvem-css" href="ng-nuvem.css">' % nome_css)
    ultimo = m.end()
partes.append(html[ultimo:])
html = ''.join(partes)

# 2) JS: <script> sem src -> arquivo
scripts = [m for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', html, re.S)]
assert len(scripts) == 1, 'esperava 1 script embutido, achei %d' % len(scripts)
m = scripts[0]
js = m.group(1).strip('\n') + '\n'
# 2b) módulos sob demanda: grava <nome>.<hash>.js e troca a referência no app.js ANTES de calcular o hash do app.js
nomes_modulos = []
for cam in modulos:
    base = os.path.splitext(os.path.basename(cam))[0]
    cod = open(cam, encoding='utf-8').read()
    nome_mod = '%s.%s.js' % (base, hashlib.sha256(cod.encode('utf-8')).hexdigest()[:10])
    ref = '"./%s.js"' % base
    assert js.count(ref) == 1, 'esperava 1 referência %s no app.js, achei %d' % (ref, js.count(ref))
    js = js.replace(ref, '"./%s"' % nome_mod)
    nomes_modulos.append((base, nome_mod, cod))
# 2b') PR-44: o app.js publicado passa pelo esbuild SEM minificar nomes (mesmos nomes, mesma ordem, sem comentários); ng-modular-188 acrescentou --minify-whitespace (sem espaços e quebras de linha; 242 -> 222 KB gzip):
#      menos bytes na rede (o texto do fonte, com os comentários de explicação, continua em fonte/app.html). Se o esbuild não estiver
#      instalado, publica o texto original (o CI instala as dependências e confere o resultado).
import subprocess
_esb = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'node_modules', '.bin', 'esbuild')
if os.path.exists(_esb):
    _r = subprocess.run([_esb, '--loader=js', '--target=es2020', '--charset=utf8', '--legal-comments=none', '--minify-whitespace', '--log-level=error'],
                        input=js.encode('utf-8'), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    assert _r.returncode == 0 and _r.stdout, 'esbuild falhou ao reformatar o app.js: ' + _r.stderr.decode('utf-8', 'replace')[:400]
    js = _r.stdout.decode('utf-8')
else:
    print('aviso: esbuild não encontrado; app.js publicado sem reformatar')
h_js = hashlib.sha256(js.encode('utf-8')).hexdigest()[:10]
nome_js = 'app.%s.js' % h_js
# 2c) dados (exercícios e planos): dados.<hash>.js define window.NG_DADOS; carregado por <script src> síncrono ANTES do app.js
nome_dados = None; cod_dados = ''
if dados_json:
    bruto = open(dados_json[0], encoding='utf-8').read().replace('<', '\\u003c')
    cod_dados = 'window.NG_DADOS=%s;\n' % bruto
    nome_dados = 'dados.%s.js' % hashlib.sha256(cod_dados.encode('utf-8')).hexdigest()[:10]
# defer: dados e app baixam com prioridade baixa e rodam depois do HTML pronto, na mesma ordem; assim não disputam banda com o que monta a tela de entrada (vendor-supabase, ng-nuvem, bff-runtime)
tag_dados = ('<script defer src="%s"></script>\n' % nome_dados) if nome_dados else ''
html = html[:m.start()] + tag_dados + '<script defer src="%s"></script>' % nome_js + html[m.end():]

# 3) grava e apaga as versões antigas
manter = {nome_css, nome_js} | {n for _, n, _ in nomes_modulos} | ({nome_dados} if nome_dados else set())
velhos = glob.glob(os.path.join(site, 'app.*.css')) + glob.glob(os.path.join(site, 'app.*.js'))
for base, _, _ in nomes_modulos:
    velhos += glob.glob(os.path.join(site, base + '.*.js'))
velhos += glob.glob(os.path.join(site, 'dados.*.js'))
for velho in velhos:
    if os.path.basename(velho) in manter:
        continue
    try:
        os.remove(velho)
    except OSError as e:   # ambientes sem permissão de apagar: avisa e segue (apague à mão antes do commit)
        print('AVISO: não consegui apagar', velho, '-', e, file=sys.stderr)
open(os.path.join(site, nome_css), 'w', encoding='utf-8').write(css)
open(os.path.join(site, nome_js), 'w', encoding='utf-8').write(js)
for _, n, cod in nomes_modulos:
    open(os.path.join(site, n), 'w', encoding='utf-8').write(cod)
if nome_dados:
    open(os.path.join(site, nome_dados), 'w', encoding='utf-8').write(cod_dados)
open(idx, 'w', encoding='utf-8').write(html)

# 4) o service worker passa a guardar os arquivos novos já na instalação (a linha marcada é regravada)
sw = os.path.join(site, 'sw.js')
t = open(sw, encoding='utf-8').read()
lista = [nome_css, nome_js] + ([nome_dados] if nome_dados else []) + [n for _, n, _ in nomes_modulos]
linha = 'const ARQUIVOS_APP = [%s, "./ng-nuvem.css"]; /*build:app*/' % ', '.join('"./%s"' % n for n in lista)
t2, n = re.subn(r'const ARQUIVOS_APP = .*?/\*build:app\*/', linha, t)
assert n == 1, 'marcador /*build:app*/ não encontrado no sw.js'
open(sw, 'w', encoding='utf-8').write(t2)
print('ok', nome_css, len(css), nome_js, len(js), 'index.html', len(html), *['%s %d' % (n, len(c)) for _, n, c in nomes_modulos])
