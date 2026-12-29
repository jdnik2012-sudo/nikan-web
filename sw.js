const CACHE = 'nikan-v1';
const ASSETS = [
  './', './index.html', './manifest.json',
  './css/style.css', './js/utils.js', './js/db.js', './js/app.js',
  './js/pages/dashboard.js', './js/pages/invoices.js',
  './js/pages/parties.js', './js/pages/items.js',
  './js/pages/finance.js', './js/pages/reports.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});