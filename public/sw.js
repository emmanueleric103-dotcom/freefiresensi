// HEFGE PWA - cache shell, network-first for API
const CACHE='hefge-v9-1';
const SHELL=['/','/customize','/packages','/styles.css','/app.js','/phones.js','/manifest.webmanifest','/icon-192.png'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{}))); self.skipWaiting(); });
self.addEventListener('activate', e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e=>{
  const u=new URL(e.request.url);
  if(u.pathname.startsWith('/api/')){ e.respondWith(fetch(e.request).catch(()=>new Response(JSON.stringify({ok:false,error:'Offline'}),{headers:{'Content-Type':'application/json'}}))); return; }
  if(e.request.method!=='GET'){ return; }
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(res=>{ if(res.ok){ const cl=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, cl)); } return res; }).catch(()=>hit);
    return hit||net;
  }));
});
