/* เก็บหน้าแอปไว้ในเครื่อง ให้เปิดได้แม้ไม่มีเน็ต (ไม่เก็บข้อมูลคน ข้อมูลอยู่ใน IndexedDB ของแอป) */
const CACHE = 'pw-elder-1.2.0-b0b21a7e';
const FILES = ['./', './index.html', './config.js', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pw-elder-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return; // ข้อมูลที่ส่งไป Apps Script ไม่ยุ่ง
  if (u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com') { // ฟอนต์: เก็บไว้ในเครื่องครั้งแรก แล้วใช้ตลอด
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { c.put(r, res.clone()); return res; }))).catch(() => new Response('', { status: 404 })));
    return;
  }
  if (u.origin !== location.origin) return;
  const key = r.mode === 'navigate' ? './index.html' : r;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }).then(hit => {
    const net = fetch(r).then(res => { if (res.ok && r.mode !== 'navigate' && u.pathname.indexOf('sw.js') < 0) c.put(r, res.clone()); return res; });
    if (hit) { net.catch(() => { }); return hit; }   // มีในเครื่อง: ใช้เลย (เร็ว ไม่ต้องรอเน็ต)
    return net.catch(() => c.match('./index.html'));
  })));
});
