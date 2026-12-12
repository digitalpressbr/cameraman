// Guarda o jogo no aparelho para abrir sem internet depois da primeira vez.
const CACHE = 'cameraman-v0.1.2';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './css/jogo.css',
  './js/jogo.js', './js/config.js', './js/salvar.js', './js/som.js', './js/controles.js', './js/modelos.js', './js/mundo.js',
  './vendor/three.module.min.js', './vendor/three.core.min.js', './img/digitalpress.png', './img/icone-192.png', './img/icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  // busca a versão nova quando há internet; sem internet usa a guardada
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
