// Service worker tối giản để điện thoại cho "cài" app lên màn hình chính (11/11/2026).
// KHÔNG lưu dữ liệu khách: mọi yêu cầu tới Supabase đi thẳng mạng. Tệp của app cũng lấy mạng trước (mỗi bản có ?v= riêng),
// chỉ khi mất mạng mới trả bản đã có để màn hình không trắng.
const KHO = 'vanhanh-v1';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== KHO) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   // Supabase, CDN, phông: không đụng
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.ok) (await caches.open(KHO)).put(e.request, r.clone());
      return r;
    } catch {
      return (await caches.match(e.request)) || (await caches.match('./')) || Response.error();
    }
  })());
});

// 04/12/2026 — nhắc lịch trước 30 phút (edge function nhac-lich gửi). Bấm thông báo thì mở đúng ca.
self.addEventListener('push', (e) => {
  let t = {};
  try { t = e.data ? e.data.json() : {}; } catch { t = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(t.title || 'Home Studio', {
    body: t.body || '', tag: t.tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: t.url || '/#/lich' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const dich = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil((async () => {
    for (const c of await clients.matchAll({ type: 'window', includeUncontrolled: true })) {
      if (c.url.startsWith(self.location.origin)) { await c.focus(); return c.navigate(dich); }
    }
    return clients.openWindow(dich);
  })());
});
