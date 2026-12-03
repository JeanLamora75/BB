importScripts('/lab/offline-assets.js');
const prefix='bb-lab-v1-',name=prefix+self.BB_OFFLINE.version;
const urls=new Set(self.BB_OFFLINE.paths);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 try{await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));}catch(e){await caches.delete(name);throw e;}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||url.search||!urls.has(url.pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(name);return await cache.match(url.pathname)??fetch(event.request);})());
});
