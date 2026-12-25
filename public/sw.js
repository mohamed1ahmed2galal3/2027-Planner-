const CACHE = "planner-v17";
const PAGES = ["/", "/habits", "/calendar", "/money", "/lists", "/reflection", "/stats", "/settings", "/reminders", "/today"];
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (const p of PAGES) {
    const res = await fetch(p);
    if (!res.ok || res.redirected) continue;
    await c.put(p, res.clone());
    const assets = (await res.text()).match(/\/_next\/static\/[^"'\\\s]+\.(js|css)/g) ?? [];
    await c.addAll([...new Set(assets)]);
  }
  self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
// Network first, cache when offline. User data lives in IndexedDB, not here.
self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  e.respondWith(fetch(request).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy))); }
    return res;
  }).catch(async () => (await caches.match(request)) ?? Response.error()));
});
self.addEventListener("push", e => {
  const data = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(data.title ?? "2027 Planner", { body: data.body, icon: "/logo-192.png" }));
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.openWindow("/reminders")); });
