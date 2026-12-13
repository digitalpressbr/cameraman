// O jogo mudou para dentro dos Jogos da Varanda. Este arquivo só desfaz a cópia antiga guardada no aparelho
// e leva quem ainda abre o endereço antigo para o novo.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  try { for (const k of await caches.keys()) if (k.indexOf('cameraman-') === 0) await caches.delete(k); } catch (err) {}
  let janelas = [];
  try { await self.clients.claim(); janelas = await self.clients.matchAll({ type: 'window' }); } catch (err) {}
  try { await self.registration.unregister(); } catch (err) {}
  for (const j of janelas) { try { await j.navigate('https://digitalpressbr.github.io/varanda/'); } catch (err) {} }
})()));
