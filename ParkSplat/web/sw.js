/* Keeps a copy of the game on the device so it opens and plays with no connection.
   The two lines below are written by `npm run stamp`; `npm test` fails if they are out of date. */
const VERSION = 'bc2b3fe9cfdc';
const FILES = ["fonts/figtree.woff2","fonts/grandstander.woff2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon.svg","./","js/anim.js","js/art.js","js/computer.js","js/install.js","js/main.js","js/rules.js","js/screen.js","js/sound.js","js/store.js","manifest.webmanifest","style.css"];

const PREFIX = 'park-splat-', CACHE = PREFIX + VERSION;
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('message', e => { if (e.data === 'take over') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const wanted = e.request.url.replace(/[?#].*$/, '').replace(/\/index\.html$/, '/');
  e.respondWith(caches.open(CACHE).then(c => c.match(wanted)).then(hit => hit ?? fetch(e.request)));
});
