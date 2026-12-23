// Bump VERSION whenever you upload changed files, so phones pick up the new copy.
const VERSION = 'nlg-v22';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './img/fire.webp', './img/happy.webp', './img/sad.webp', './img/santa.webp',
  './snd/applause.mp3', './snd/boing.mp3', './snd/cash.mp3', './snd/correct.mp3',
  './snd/drumroll.mp3', './snd/fanfare.mp3', './snd/fire.mp3', './snd/pick.mp3',
  './snd/sad.mp3', './snd/undo.mp3', './snd/whoosh.mp3',
  './snd/host/welcome.mp3', './snd/host/meet.mp3', './snd/host/win-lead.mp3',
  './snd/host/lose-lead.mp3', './snd/host/win-rachel-cory.mp3', './snd/host/win-matt-mel.mp3', './snd/host/win-steven-pria.mp3', './snd/host/win-joshua-brittney.mp3',
  './snd/host/lose-joshua-brittney.mp3', './snd/host/lose-matt-mel.mp3', './snd/host/lose-rachel-cory.mp3', './snd/host/lose-steven-pria.mp3', './snd/host/fine.mp3',
  './snd/host/mem-0.mp3', './snd/host/mem-grandma.mp3', './snd/host/mem-jaime.mp3', './snd/host/mem-steven.mp3',
  './snd/host/mem-final.mp3', './snd/host/mem-rachelcory.mp3', './snd/host/mem-mattmel.mp3', './snd/host/mem-nikki.mp3', './snd/host/mem-dad.mp3', './vid/steven-dad.mp4'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Video requests from Safari ask for byte ranges; answer them from the cached file so offline playback works.
  if (req.headers.has('range')) {
    e.respondWith((async () => {
      const hit = await caches.match(req.url);
      if (!hit) return fetch(req);
      const buf = await hit.arrayBuffer();
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range')) || [];
      const start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
      return new Response(buf.slice(start, end + 1), { status: 206, headers: {
        'Content-Type': hit.headers.get('Content-Type') || 'video/mp4',
        'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
        'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
    })());
    return;
  }
  // Page itself: network first so updates show, cache as backup for offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Everything else (images, sounds, Google Fonts): cache first, fill cache on first use.
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); }
      return r;
    })));
  }
});
