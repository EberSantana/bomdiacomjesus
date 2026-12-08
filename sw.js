const CACHE='bdcj-v10-5-oracao';
const ASSETS=["./","./manifest.webmanifest","./assets/v10-1/amanhecer.webp","./assets/v10-1/biblia.webp","./assets/v10-1/logo.webp","./index.html","./home-v10-1.css","./assets/v10-1/icone-app.svg","./assets/v10-1/icone-192.png","./assets/v10-1/icone-512.png","./assets/v10-1/icone-maskable.svg"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bdcj-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==self.location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r}).catch(async()=>{const match=await caches.match(e.request);if(match)return match;if(e.request.mode==='navigate')return caches.match('./index.html');return Response.error()}))});
