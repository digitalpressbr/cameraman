// Guarda o jogo no aparelho para abrir sem internet. Arquivo gerado por montar_sw.py: não editar à mão.
// Cada versão publicada tem um código novo; o aparelho baixa tudo de novo, troca de uma vez e o jogo recarrega.
const CACHE = 'cameraman-v0.4.0-347fc271';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './css/jogo.css', './js/config.js', './js/controles.js', './js/instalar.js', './js/jogo.js', './js/modelos.js', './js/mundo.js', './js/realista.js', './js/salvar.js', './js/som.js', './js/texturas.js', './vendor/three.core.min.js', './vendor/three.module.min.js', './img/digitalpress.png', './img/icone-192.png', './img/icone-512.png', './img/icone-mascara.png'];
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
