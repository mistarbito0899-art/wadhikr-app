const CACHE='wadhikr-v10';
const CORE=['./','index.html','manifest.webmanifest','icon.svg','fonts.css','quran-data.js','prophets-data.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==location.origin)return;
 if(url.pathname.endsWith('.m4a')){
  e.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const cached=await cache.match(e.request.url);
   const range=e.request.headers.get('range');
   if(cached&&range){
    const buf=await cached.arrayBuffer();
    const m=/bytes=(\d+)-(\d*)/.exec(range);
    if(m){const start=+m[1];const end=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
     return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mp4','Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});}
   }
   if(cached)return cached;
   try{
    const res=await fetch(e.request);
    if(res.status===200){cache.put(e.request.url,res.clone())}
    else if(res.status===206){fetch(e.request.url).then(r=>{if(r.ok)cache.put(e.request.url,r)}).catch(()=>{})}
    return res;
   }catch(err){return new Response('',{status:504})}
  })());
  return;
 }
 const isPage=e.request.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('/index.html');
 if(isPage){
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put('index.html',copy))}
   return res;
  }).catch(()=>caches.match('index.html')));
  return;
 }
 e.respondWith(caches.match(e.request).then(hit=>{
  const net=fetch(e.request).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return res}).catch(()=>hit);
  return hit||net;
 }));
});
