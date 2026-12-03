const V='jfam-v10';
const FONTS='jfam-fonts';
const SHELL=['./','index.html','manifest.webmanifest','css/app.css','js/core.js','js/seed.js','js/plan-dec2026.js','js/ui.js','js/store.js','js/app.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png'];
// Saved files are keyed by their address without the ?v=N part, so a version bump can never serve an old file next to a new one.
const key=u=>{const x=new URL(u,self.location.href);x.search='';x.hash='';return x.href};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r&&r.ok)return c.put(key(u),r)}).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==FONTS).map(x=>caches.delete(x)))));self.clients.claim()});
// Only JFam's own files are cached. Sheet calls always go to the network.
// Network first so a new version shows up right away; the saved copy opens if offline or slower than 4 seconds.
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const host=new URL(req.url).hostname;
 // Google Fonts: saved copy first, refreshed in the background. If they never loaded, the page just uses the phone's own fonts.
 if(host==='fonts.googleapis.com'||host==='fonts.gstatic.com'){
  e.respondWith(caches.open(FONTS).then(c=>c.match(req).then(m=>{
   const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>m||Response.error());
   return m||net;
  })));
  return;
 }
 if(new URL(req.url).origin!==self.location.origin)return;
 e.respondWith(new Promise(res=>{
  let done=false;
  const give=r=>{if(!done){done=true;res(r)}};
  const cached=()=>caches.match(key(req.url),{ignoreSearch:true}).then(m=>m||(req.mode==='navigate'?caches.match(key('./'),{ignoreSearch:true}):null));
  const t=setTimeout(()=>{cached().then(m=>{if(m)give(m)})},4000);
  fetch(req,{cache:'no-cache'}).then(r=>{
   clearTimeout(t);
   if(r&&r.ok){const c=r.clone();caches.open(V).then(x=>x.put(key(req.url),c))}
   give(r);
  }).catch(()=>{clearTimeout(t);cached().then(m=>give(m||Response.error()))});
 }));
});
