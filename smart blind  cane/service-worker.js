const CACHE_NAME = 'smart-cane-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/favorites.html',
    '/map.html',
    '/settings.html',
    '/css/style.css',
    '/js/app.js',
    '/js/ble.js',
    '/js/emergency.js',
    '/js/gps.js',
    '/js/input.js',
    '/js/tts.js',
    '/js/ui.js',
    '/manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request);
        })
    );
});
