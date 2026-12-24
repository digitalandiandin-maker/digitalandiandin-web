/* sw.js — Service worker: aset statis cache-dulu + segarkan di latar; halaman jaringan-dulu dengan cadangan offline.
   API Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'da-v1.0.3';
var ASET = ['./', './index.html', './klien.html', './admin.html', './manifest.json',
  './css/inti.css?v=1.0.0', './css/publik.css?v=1.0.0', './css/panel.css?v=1.0.0',
  './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/demo-data.js?v=1.0.0', './js/efek.js?v=1.0.0', './js/publik.js?v=1.0.0', './js/cs.js?v=1.0.0',
  './img/dunia-1.webp', './img/dunia-2.webp', './img/avatar.webp', './img/peta.webp', './img/awan-1.webp', './img/awan-2.webp', './img/awan-3.webp', './img/ikon-192.png',
  './fonts/poppins-latin-400-normal.woff2', './fonts/poppins-latin-600-normal.woff2', './fonts/poppins-latin-700-normal.woff2', './fonts/pacifico-latin-400-normal.woff2'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET).catch(function () { }); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname) || u.hostname.indexOf('googleusercontent') > -1 && u.pathname.indexOf('/macros/') > -1) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('./index.html'); }); }));
    return;
  }
  if (u.origin !== location.origin) return;
  if (/\/js\/config\.js$/.test(u.pathname)) {                // alamat server boleh berubah kapan saja → jaringan dulu
    e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    var jar = fetch(e.request).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(e.request, c); }); } return r; }).catch(function () { return hit; });
    return hit || jar;
  }));
});
