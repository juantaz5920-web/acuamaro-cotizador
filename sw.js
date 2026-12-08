// Acuamaro Cotizador: funciona sin conexión.
// Al publicar cambios, sube el número de VERSION para que los celulares descarguen la versión nueva.
const VERSION = 'acuamaro-v16';
const APP = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './app.js?v=16', './lib/jspdf.umd.min.js', './lib/jspdf.plugin.autotable.min.js'];
const LIBS = [];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP).then(() => Promise.all(LIBS.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // La app: primero la red (para recibir cambios), si no hay conexión usa la copia guardada.
  // La API nunca se guarda en caché.
  if (u.origin === location.origin && u.pathname.includes('/api/')) return;
  if (u.origin === location.origin) {
    // Siempre pregunta al servidor si hay versión nueva (no usa la copia del navegador).
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
    return;
  }
  // Librerías y fuentes: primero la copia guardada.
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
    return res;
  })));
});
