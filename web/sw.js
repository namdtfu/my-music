const cacheName='may-6'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','./index.html','./land.svg','./app.js','./catalog.js','./seed.json','./chart.json'])))
self.onfetch=e=>{let u=new URL(e.request.url);if(u.origin===location.origin&&['/','/index.html','/land.svg','/app.js','/catalog.js','/seed.json','/chart.json'].includes(u.pathname))e.respondWith(fetch(e.request).catch(()=>caches.open(cacheName).then(c=>c.match(e.request,{ignoreSearch:true}))))}
self.onactivate=e=>e.waitUntil(self.clients.claim())
