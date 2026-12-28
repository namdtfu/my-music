const prefix='may-music-pages-',version=prefix+'__BUILD__'
const assets=['./','index.html','app.js','sync.js','qrcode.js','pair-qr.js','catalog.js','land.svg','seed.json','chart.json'].map(p=>new URL(p,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const u=new URL(e.request.url);u.search=''
 if(e.request.method!=='GET'||!assets.includes(u.href))return
 e.respondWith(fetch(e.request).then(r=>{if(!r.ok)throw Error();return r}).catch(async()=>await (await caches.open(version)).match(u.href)||Response.error()))
}
