/* Offline cache for the app shell. Bump VERSION on every release. */
var VERSION = 'cremaxa-app-v1-12';
var SHELL = ['./', 'index.html', 'app.css?v=12', 'app.js?v=12', 'manifest.webmanifest', 'icons/logo.png', 'icons/logo-dark.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.svg',
  'img/wear-1-cleanse.jpg', 'img/wear-2-straps.jpg', 'img/wear-3-button.jpg', 'img/wear-4-relax.jpg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // fonts, images from cremaxa.com: network
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) { var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, cp); }); return r; }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
