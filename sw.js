/* شاري عقار — Service Worker بسيط وآمن
   HTML: الشبكة أولاً (مفيش صفحات قديمة أبداً)، والكاش بديل لو النت قطع.
   الأصول الثابتة والأيقونات: الكاش أولاً.
   طلبات Firebase/Auth وأي طلب مش GET: بيعدي على الشبكة مباشرة من غير كاش. */
const CACHE = 'shari-aqar-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Firebase / Google Auth / أي API خارجي: شبكة مباشرة، مفيش كاش
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (isPage) {
    // الشبكة أولاً — الصفحة دايماً أحدث نسخة، والكاش بس لو النت قطع
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // أصول ثابتة (أيقونات، manifest): الكاش أولاً ثم الشبكة
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
      return res;
    }))
  );
});
