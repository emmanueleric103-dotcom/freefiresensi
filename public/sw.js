// HEFGE PWA v18 - all pages recoded Free/Pro500/Regen200.
// Old cache (hefge-v17-regenerate and older) is deleted on activate.
// HTML + JS + CSS are NETWORK-FIRST so an old app.js can never report an old
// version and bring the update banner back after updating.
const CACHE='hefge-v18';
const SHELL=['/','/index.html','/packages.html','/customize.html','/regenerate.html','/adjust.html','/account.html','/download.html','/styles.css?v=18','/app.js?v=18','/manifest.webmanifest','/icon-192.png'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{}))); self.skipWaiting(); });
self.addEventListener('activate', e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e=>{
  const u=new URL(e.request.url);
  if(u.pathname.startsWith('/api/')){ e.respondWith(fetch(e.request).catch(()=>new Response(JSON.stringify({ok:false,error:'Offline'}),{headers:{'Content-Type':'application/json'}}))); return; }
  if(e.request.method!=='GET'){ return; }
  const isCode = e.request.mode==='navigate' || u.pathname.endsWith('.html') || u.pathname==='/' || u.pathname.endsWith('.js') || u.pathname.endsWith('.css');
  if(isCode){
    e.respondWith(fetch(e.request).then(res=>{
      if(res.ok){ const cl=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, cl)); }
      return res;
    }).catch(()=>caches.match(e.request).then(hit=>hit || caches.match('/index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(res=>{ if(res.ok){ const cl=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, cl)); } return res; }).catch(()=>hit);
    return hit||net;
  }));
});
