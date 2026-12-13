// Guarda o jogo no aparelho para abrir sem internet. Arquivo gerado por montar_sw.py: não editar à mão.
// Cada versão publicada tem um código novo; o aparelho baixa tudo de novo, troca de uma vez e o jogo recarrega.
const CACHE = 'cameraman-v0.12.0-946df56c';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './css/jogo.css', './js/clima.js', './js/config.js', './js/controles.js', './js/instalar.js', './js/jogo.js', './js/modelos.js', './js/modelos2.js', './js/modelos3.js', './js/modelos4.js', './js/mundo.js', './js/ranking.js', './js/realista.js', './js/salvar.js', './js/som.js', './js/texturas.js', './vendor/three.core.min.js', './vendor/three.module.min.js', './img/digitalpress.png', './img/icone-192.png', './img/icone-512.png', './img/icone-mascara.png', './img/tex/camuflagem.jpg', './img/tex/casca.jpg', './img/tex/casca_pinho.jpg', './img/tex/ceu.jpg', './img/tex/chapa.jpg', './img/tex/grama.jpg', './img/tex/madeira.jpg', './img/tex/pedra.jpg', './img/tex/pedra_relevo.jpg', './img/tex/terra.jpg', './som/canhao.mp3', './som/canhao2.mp3', './som/escopeta.mp3', './som/estouro.mp3', './som/explosao.mp3', './som/motor.wav', './som/tiro1.mp3', './som/tiro2.mp3', './som/tiro3.mp3'];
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
