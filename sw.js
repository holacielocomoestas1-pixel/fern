'use strict';
/* Fern service worker — app shell offline. Generado por gen-sw.js; no editar a mano. */
const CACHE = 'fern-v8.7.0';
const SHELL = [
  './',
  'index.html',
  'app.js',
  'assets/hero/fern-reading-1254.webp',
  'assets/hero/fern-reading-640.webp',
  'assets/hero/fern-reading-960.webp',
  'assets/hero/mascot-hero-1200.webp',
  'assets/icons/app-icon-192.png',
  'assets/icons/app-icon-512.png',
  'assets/icons/app-icon-maskable-512.png',
  'assets/icons/apple-touch-icon-180.png',
  'assets/icons/favicon-64.png',
  'assets/loading/mascota-cargando-estatica.png',
  'assets/loading/mascota-cargando.gif',
  'assets/loading/mascota-cargando.webp',
  'assets/png/avatar.png',
  'assets/png/complete.png',
  'assets/png/correct.png',
  'assets/png/empty.png',
  'assets/png/goal.png',
  'assets/png/guide-mirrored.png',
  'assets/png/guide.png',
  'assets/png/hint.png',
  'assets/png/home.png',
  'assets/png/listen.png',
  'assets/png/offline.png',
  'assets/png/practice.png',
  'assets/png/ranking.png',
  'assets/png/retry.png',
  'assets/png/return.png',
  'assets/png/speak.png',
  'assets/png/streak.png',
  'assets/png/welcome.png',
  'assets/screenshots/home-narrow.png',
  'assets/screenshots/home-wide.png',
  'assets/splash/splash-1125x2436.png',
  'assets/splash/splash-1170x2532.png',
  'assets/splash/splash-1179x2556.png',
  'assets/splash/splash-1242x2208.png',
  'assets/splash/splash-1242x2688.png',
  'assets/splash/splash-1284x2778.png',
  'assets/splash/splash-1290x2796.png',
  'assets/splash/splash-1536x2048.png',
  'assets/splash/splash-1668x2224.png',
  'assets/splash/splash-1668x2388.png',
  'assets/splash/splash-2048x2732.png',
  'assets/splash/splash-640x1136.png',
  'assets/splash/splash-750x1334.png',
  'assets/splash/splash-828x1792.png',
  'assets/webp/avatar.webp',
  'assets/webp/avatar@2x.webp',
  'assets/webp/complete.webp',
  'assets/webp/complete@2x.webp',
  'assets/webp/correct.webp',
  'assets/webp/correct@2x.webp',
  'assets/webp/empty.webp',
  'assets/webp/empty@2x.webp',
  'assets/webp/goal.webp',
  'assets/webp/goal@2x.webp',
  'assets/webp/guide-mirrored.webp',
  'assets/webp/guide-mirrored@2x.webp',
  'assets/webp/guide.webp',
  'assets/webp/guide@2x.webp',
  'assets/webp/hint.webp',
  'assets/webp/hint@2x.webp',
  'assets/webp/home.webp',
  'assets/webp/home@2x.webp',
  'assets/webp/listen.webp',
  'assets/webp/listen@2x.webp',
  'assets/webp/offline.webp',
  'assets/webp/offline@2x.webp',
  'assets/webp/practice.webp',
  'assets/webp/practice@2x.webp',
  'assets/webp/ranking.webp',
  'assets/webp/ranking@2x.webp',
  'assets/webp/retry.webp',
  'assets/webp/retry@2x.webp',
  'assets/webp/return.webp',
  'assets/webp/return@2x.webp',
  'assets/webp/speak.webp',
  'assets/webp/speak@2x.webp',
  'assets/webp/streak.webp',
  'assets/webp/streak@2x.webp',
  'assets/webp/welcome.webp',
  'assets/webp/welcome@2x.webp',
  'audio.js',
  'catalogo.html',
  'data.js',
  'fern-academia/app.css',
  'fern-academia/app.mjs',
  'fern-academia/assets/avatar.webp',
  'fern-academia/assets/cheer.webp',
  'fern-academia/assets/games/canopy-grove.webp',
  'fern-academia/assets/games/fern-rally.webp',
  'fern-academia/assets/guide.webp',
  'fern-academia/assets/reader.webp',
  'fern-academia/core.mjs',
  'fern-academia/games/match.css',
  'fern-academia/games/match.mjs',
  'fern-academia/games/race.mjs',
  'fern-academia/games/rally3d/assets/avatar.webp',
  'fern-academia/games/rally3d/assets/fern-cargando.gif',
  'fern-academia/games/rally3d/assets/fern-grid.webp',
  'fern-academia/games/rally3d/assets/horizon-alpine.webp',
  'fern-academia/games/rally3d/assets/horizon-aurora.webp',
  'fern-academia/games/rally3d/assets/horizon-caldera.webp',
  'fern-academia/games/rally3d/assets/horizon-citadel.webp',
  'fern-academia/games/rally3d/assets/horizon-coast.webp',
  'fern-academia/games/rally3d/assets/horizon-mangrove.webp',
  'fern-academia/games/rally3d/assets/horizon-orchard.webp',
  'fern-academia/games/rally3d/assets/horizon-quarry.webp',
  'fern-academia/games/rally3d/assets/horizon-twilight.webp',
  'fern-academia/games/rally3d/assets/horizon-woodland.webp',
  'fern-academia/games/rally3d/assets/pilot-0.webp',
  'fern-academia/games/rally3d/assets/pilot-1.webp',
  'fern-academia/games/rally3d/assets/pilot-2.webp',
  'fern-academia/games/rally3d/assets/pilot-3.webp',
  'fern-academia/games/rally3d/assets/pilot-4.webp',
  'fern-academia/games/rally3d/assets/pilot-5.webp',
  'fern-academia/games/rally3d/assets/prop-blossom.webp',
  'fern-academia/games/rally3d/assets/prop-crag.webp',
  'fern-academia/games/rally3d/assets/prop-palm.webp',
  'fern-academia/games/rally3d/assets/prop-pine.webp',
  'fern-academia/games/rally3d/assets/software-kart-0.webp',
  'fern-academia/games/rally3d/assets/software-kart-1.webp',
  'fern-academia/games/rally3d/assets/software-kart-2.webp',
  'fern-academia/games/rally3d/assets/software-kart-3.webp',
  'fern-academia/games/rally3d/assets/software-kart-4.webp',
  'fern-academia/games/rally3d/assets/software-kart-5.webp',
  'fern-academia/games/rally3d/atmosphere.mjs',
  'fern-academia/games/rally3d/audio.mjs',
  'fern-academia/games/rally3d/audio.test.mjs',
  'fern-academia/games/rally3d/camera-fixture.mjs',
  'fern-academia/games/rally3d/camera.mjs',
  'fern-academia/games/rally3d/camera.test.mjs',
  'fern-academia/games/rally3d/classic/race-art.mjs',
  'fern-academia/games/rally3d/classic/race-model.mjs',
  'fern-academia/games/rally3d/classic/race.css',
  'fern-academia/games/rally3d/classic/race.mjs',
  'fern-academia/games/rally3d/courses.mjs',
  'fern-academia/games/rally3d/courses.test.mjs',
  'fern-academia/games/rally3d/drone-camera.test.mjs',
  'fern-academia/games/rally3d/fern-mark.mjs',
  'fern-academia/games/rally3d/game.mjs',
  'fern-academia/games/rally3d/gamepad.mjs',
  'fern-academia/games/rally3d/gamepad.test.mjs',
  'fern-academia/games/rally3d/gyro-power.mjs',
  'fern-academia/games/rally3d/gyro-power.test.mjs',
  'fern-academia/games/rally3d/item-quiz.mjs',
  'fern-academia/games/rally3d/item-quiz.test.mjs',
  'fern-academia/games/rally3d/kart-mesh.mjs',
  'fern-academia/games/rally3d/karts.mjs',
  'fern-academia/games/rally3d/karts.test.mjs',
  'fern-academia/games/rally3d/model.mjs',
  'fern-academia/games/rally3d/model.test.mjs',
  'fern-academia/games/rally3d/multi-touch.mjs',
  'fern-academia/games/rally3d/multi-touch.test.mjs',
  'fern-academia/games/rally3d/pilot.mjs',
  'fern-academia/games/rally3d/pilot.test.mjs',
  'fern-academia/games/rally3d/powers.mjs',
  'fern-academia/games/rally3d/powers.test.mjs',
  'fern-academia/games/rally3d/presentation.mjs',
  'fern-academia/games/rally3d/profile.mjs',
  'fern-academia/games/rally3d/profile.test.mjs',
  'fern-academia/games/rally3d/render-math.mjs',
  'fern-academia/games/rally3d/render-shaders.mjs',
  'fern-academia/games/rally3d/renderer.mjs',
  'fern-academia/games/rally3d/renderer.test.mjs',
  'fern-academia/games/rally3d/software-light.mjs',
  'fern-academia/games/rally3d/software-model.mjs',
  'fern-academia/games/rally3d/software-scenery.mjs',
  'fern-academia/games/rally3d/software.mjs',
  'fern-academia/games/rally3d/sound-worlds.mjs',
  'fern-academia/games/rally3d/style.css',
  'fern-academia/games/rally3d/sun-shadow.mjs',
  'fern-academia/games/rally3d/world-fixtures.mjs',
  'fern-academia/games/rally3d/world-flora.mjs',
  'fern-academia/games/rally3d/world-geometry.mjs',
  'fern-academia/games/rally3d/world-scenery.mjs',
  'fern-academia/games/rally3d/world-track.mjs',
  'fern-academia/games/rally3d/world.mjs',
  'fern-academia/games/rally3d/world.test.mjs',
  'fern-academia/index.html',
  'fern-academia/interview.mjs',
  'fern-academia/launcher.js',
  'fern-academia/teach-content.js',
  'fern-academia/teach.css',
  'fern-academia/teach.js',
  'fern-academia/views.mjs',
  'fern-push.js',
  'fern-ui.js',
  'fern.css',
  'firebase-sync.mjs',
  'manifest.webmanifest',
  'podcast.css',
  'podcast.js',
  'podcast/english.webp',
  'podcast/episodes.json',
  'podcast/general.webp',
  'podcast/it.webp',
  'podcast/law.webp',
  'podcast/saraban.webp',
  'podcast/thai.webp',
  'preview/catalog.js',
  'preview/preview.css',
  'preview/preview.js',
  'teach-content.js',
  'teach.css',
  'teach.js',
  'tour.css',
  'tour.js',
  'web/mascot-states.json',
  'web/mascot.css'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Audio de Podcast: no interceptar. El <audio> nativo conserva Range,
  // seek y reproducción en segundo plano sin respuestas parciales en caché.
  if (url.pathname.includes('/podcast/') && url.pathname.toLowerCase().endsWith('.mp3')) return;
  if (event.request.mode === 'navigate') {
    // La navegación cache-first debe servir la página correcta: la Academy
    // tiene su propio index.html y sin esto siempre cargaría el de la app.
    const fallback = url.pathname.includes('/fern-academia/') ? 'fern-academia/index.html' : 'index.html';
    event.respondWith(
      caches.match(fallback).then(cached => cached || fetch(event.request))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => caches.match('index.html'));
    })
  );
});

// Notificaciones push (v8.7.0, Web Push + VAPID): la suscripción la crea
// fern-push.js y el envío llega con { title, body, url }. Al tocar la
// notificación se abre (o se enfoca) la app.
self.addEventListener('push', event => {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = {}; }
  var title = data.title || 'Fern';
  var body = data.body || 'วันนี้ทบทวนบทเรียนแล้วหรือยัง?';
  var url = data.url || './';
  event.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: 'assets/icons/app-icon-192.png',
    badge: 'assets/icons/favicon-64.png',
    tag: 'fern-review',
    data: { url: url },
    lang: 'th'
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ('focus' in list[i]) return list[i].focus();
    }
    if (clients.openWindow) return clients.openWindow(url);
  }));
});
