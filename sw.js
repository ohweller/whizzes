// Keeps a copy of the game on the phone. Online, the page always comes from the network; the copy is only for when that fails.
// Nothing here changes from build to build: the page itself carries its build number (see src/fresh.js).
const CACHE='whizzes-1',HOME=new URL('./',self.registration.scope).href,EXTRAS=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'].map(f=>HOME+f);
const SLOW=4000; // on a very slow line the copy opens after this long, and the page then looks for a newer one by itself
const good=async r=>r.ok&&!r.redirected&&r.type==='basic'&&(await r.clone().text()).includes('<meta name="build"'); // never keep a half page or an error page
// Puts a copy away. A full or blocked store must not stop the game from opening.
const keep=async(key,r)=>{try{if(key!==HOME?r.ok:await good(r))await(await caches.open(CACHE)).put(key,r.clone());}catch{}return r;};
const copy=async key=>{try{return await(await caches.open(CACHE)).match(key);}catch{}};
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const r=await fetch(HOME,{cache:'no-cache'});if(!await good(r))throw new Error('no page');await(await caches.open(CACHE)).put(HOME,r);
  await Promise.all(EXTRAS.map(u=>fetch(u,{cache:'no-cache'}).then(x=>keep(u,x)).catch(()=>{})));await self.skipWaiting();})()));
// Other games share this address, so only ever clear our own old copies.
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('whizzes-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url),at=(u.origin+u.pathname).replace(/\/index\.html$/,'/');if(q.method!=='GET'||at!==HOME&&!EXTRAS.includes(at))return;
  const net=fetch(q,{cache:'no-cache'}).then(r=>keep(at,r));e.waitUntil(net.catch(()=>{}));
  if(at===HOME&&q.mode!=='navigate'){e.respondWith(net);return;} // the page asking for the newest version wants the truth, not the copy
  e.respondWith((async()=>{const slow=new Promise(ok=>setTimeout(ok,SLOW));let r;
    try{r=await Promise.race([net,slow]);}catch{}
    if(r&&(r.ok||r.type==='opaqueredirect'||r.status===304))return r;
    return await copy(at)||r||net;})());
});
