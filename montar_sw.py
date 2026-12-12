# Gera o sw.js (cópia do jogo guardada no aparelho) com a lista de arquivos e um código da versão.
# Rodar SEMPRE antes de publicar: é o código novo que faz o tablet e o celular baixarem a atualização sozinhos.
import os, re, io, hashlib
aqui = os.path.dirname(os.path.abspath(__file__))
PASTAS = ['', 'css', 'js', 'vendor', 'img', 'img/tex', 'som']
FORA = {'sw.js', 'montar_sw.py', 'LEIA-ME.md', '.gitignore', '.nojekyll', 'THREE-LICENSE.txt', 'ceu.json', 'CREDITOS.md'}
arquivos = []
for p in PASTAS:
    if not os.path.isdir(os.path.join(aqui, p)): continue
    for nome in sorted(os.listdir(os.path.join(aqui, p))):
        cam = os.path.join(aqui, p, nome)
        if os.path.isfile(cam) and nome not in FORA and not nome.startswith('_'):
            arquivos.append((p + '/' + nome) if p else nome)
h = hashlib.sha1()
for a in arquivos:
    h.update(a.encode()); h.update(io.open(os.path.join(aqui, a), 'rb').read().replace(b'\r\n', b'\n'))
versao = re.search(r"VERSAO = '([^']+)'", io.open(os.path.join(aqui, 'js', 'config.js'), encoding='utf-8').read()).group(1)
codigo = 'cameraman-v%s-%s' % (versao, h.hexdigest()[:8])
lista = ', '.join("'./%s'" % a for a in arquivos)
sw = """// Guarda o jogo no aparelho para abrir sem internet. Arquivo gerado por montar_sw.py: não editar à mão.
// Cada versão publicada tem um código novo; o aparelho baixa tudo de novo, troca de uma vez e o jogo recarrega.
const CACHE = '%s';
const ARQUIVOS = ['./', %s];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  if (e.request.url.indexOf('checar=') !== -1) return;                    // teste de internet do botão Atualizar: vai direto à rede
  // tudo sai da cópia desta versão (os arquivos nunca se misturam com os de outra versão)
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('./') : null)).then(r => r ||
    fetch(e.request).then(resp => { if (resp.ok) c.put(e.request, resp.clone()); return resp; }))));
});
""" % (codigo, lista)
io.open(os.path.join(aqui, 'sw.js'), 'w', encoding='utf-8', newline='\n').write(sw)
print(codigo, '|', len(arquivos), 'arquivos')
