const cacheName = 'valdraex-app-life-v17';
const shell = ['index.html', 'style.css','life.css','life.mjs','planner.mjs','reports.mjs', 'ui.mjs', 'core.mjs','journal.mjs', 'icons.mjs', 'controls.mjs', 'icon.svg',
  'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'cinzel.woff2','dawn840.webp','crew840.webp','zoro540.webp','inter.woff2','wave720.webp','haki.webp','relics.webp','emblems.webp','bangers.woff2',
  'alpenglow.webp', 'waikato.webp', 'ridges.webp', 'stars.webp', 'chamonix.webp'].map(x => '/os/'+x);
self.addEventListener('install', e => e.waitUntil(caches.open(cacheName).then(c => c.addAll(shell))));
self.addEventListener('activate', e => e.waitUntil((async() => {
  for (const key of await caches.keys())if (key.startsWith('valdraex-app-') && key !== cacheName)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async() => {
    const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    const workspace = windows.find(client => ['/', '/os/', '/os/index.html'].includes(new URL(client.url).pathname));
    if (workspace)await workspace.focus();
    else await self.clients.openWindow('/');
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin)return;
  if (req.mode === 'navigate' && ['/', '/os/', '/os/index.html'].includes(url.pathname)){
    e.respondWith((async() => {
      const c = await caches.open(cacheName);
      try {
        const r = await fetch(req);
        if (r.ok && !r.redirected) await c.put(url.pathname, r.clone());
        return r;
      } catch {
        return await c.match(url.pathname) || await c.match('/os/index.html') || Response.error();
      }
    })());
    return
  }
  if (['/os/wave1560.webp','/os/dawn1920.webp','/os/crew1560.webp'].includes(url.pathname) || shell.includes(url.pathname) || url.pathname.startsWith('/_next/static/'))e.respondWith((async() => {
    const c = await caches.open(cacheName);
    try{
      const r = await fetch(req);
      if (r.ok)await c.put(req, r.clone());
      return r
    }catch{
      const saved = await c.match(req);
      return saved || Response.error()
    }
  })())
});

