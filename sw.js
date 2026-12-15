const CACHE_NAME='aethernfall-v4001';
const CORE=['./','./index.html','./style.css?v=4001','./game.js?v=4001','./manifest.json?v=4001','./mods/economy.js?v=4001','./mods/quests.js?v=4001','./mods/life.js?v=4001','./mods/fun.js?v=4001',
 './assets/textures/grass.png','./assets/textures/dirt.png','./assets/textures/stone.png','./assets/textures/water.png',
 './assets/icon-192.png','./assets/icon-512.png'];

self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(CORE).catch(()=>{})).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys()
  .then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim()));
});

// App shell: network first, cache fallback. Images: cache first.
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==location.origin)return;
 if(/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname)){
  event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy))}
   return res;
  })));
  return;
 }
 event.respondWith(fetch(req,{cache:'no-store'}).then(res=>{
  if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy))}
  return res;
 }).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
});
