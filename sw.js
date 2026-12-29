const CACHE='wadhikr-v26';
const RECITER_CACHE='wadhikr-reciter-dussary-v1';
const STORIES_CACHE='wadhikr-stories-v1';
const KEEP=[CACHE,RECITER_CACHE,STORIES_CACHE];
const CORE=['./','index.html','manifest.webmanifest','icon.svg','fonts.css','quran-data.js','prophets-data.js','quiz-data-v25.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>KEEP.indexOf(k)<0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function audioFromCache(cacheName,request,contentType,cacheOnFetch){
 const cache=await caches.open(cacheName);
 const cached=await cache.match(request.url);
 const range=request.headers.get('range');
 if(cached&&range){
  const buf=await cached.arrayBuffer();
  const m=/bytes=(\d+)-(\d*)/.exec(range);
  if(m){const start=+m[1];const end=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
   return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':contentType,'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});}
 }
 if(cached)return cached;
 try{
  const res=await fetch(request);
  if(cacheOnFetch){
   if(res.status===200){cache.put(request.url,res.clone())}
   else if(res.status===206){fetch(request.url).then(r=>{if(r.ok)cache.put(request.url,r)}).catch(()=>{})}
  }
  return res;
 }catch(err){return new Response('',{status:504})}
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.hostname==='everyayah.com'){
  e.respondWith(audioFromCache(RECITER_CACHE,e.request,'audio/mpeg',true));
  return;
 }
 if(url.origin!==location.origin)return;
 if(url.pathname.endsWith('.m4a')){
  e.respondWith(audioFromCache(STORIES_CACHE,e.request,'audio/mp4',true));
  return;
 }
 if(url.pathname.endsWith('/quiz-data-v25.js')||url.pathname.endsWith('/quiz-data.js')){
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put('quiz-data-v25.js',copy))}
   return res;
  }).catch(()=>caches.match('quiz-data-v25.js')));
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
