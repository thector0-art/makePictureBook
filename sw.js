const V = 'picbook-v11';
const SHELL = ['./', 'index.html', 'style.css', 'reader.css', 'rot.js', 'assets.js', 'stories.js', 'branches.js', 'fx.js', 'brushes.js', 'quiz.js', 'reader.js', 'app.js', 'qrcode.js', 'magic.js', 'share.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return; // AI 요청(api.anthropic.com)은 건드리지 않아요
  if (u.pathname.includes('/books/')) { // 게시된 책: 네트워크 우선
    e.respondWith(fetch(r).then(x => { const c = x.clone(); caches.open(V).then(ch => ch.put(r, c)); return x; }).catch(() => caches.match(r))); return;
  }
  // 앱 파일: 네트워크 우선(새 버전 바로 반영), 안 되면 저장해 둔 것
  e.respondWith(fetch(r).then(x => { if (x.ok) { const c = x.clone(); caches.open(V).then(ch => ch.put(r, c)); } return x; }).catch(() => caches.match(r, { ignoreSearch: true })));
});
