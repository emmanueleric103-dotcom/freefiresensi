// HEFGE PWA v32 admin user profiles password reset - blur all + 60s - FIX: old SW cached homepage as /account, causing loop back to home.
// New version wipes old cache. HTML pages are network-first, never cached as fallback.
const CACHE='hefge-v32-admin-user-profile-password-reset';
const SHELL=['/','/index.html','/customize.html','/packages.html','/download.html','/regenerate.html','/adjust.html','/account.html','/styles.css','/app.js?v=32','/manifest.webmanifest','/icon-192.png','/apple-touch-icon.png'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{}))); self.skipWaiting(); });
self.addEventListener('activate', e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e=>{
  const u=new URL(e.request.url);
  if(u.origin!==self.location.origin) return; // never intercept PayPal/AdSense/etc
  if(u.pathname.startsWith('/api/')){ e.respondWith(fetch(e.request).catch(()=>new Response(JSON.stringify({ok:false,error:'Offline'}),{headers:{'Content-Type':'application/json'}}))); return; }
  if(e.request.method!=='GET'){ return; }
  // Navigation / HTML: network first, never serve cached homepage for another page
  const isHTML = e.request.mode==='navigate' || u.pathname.endsWith('.html') || u.pathname==='/';
  if(isHTML){
    e.respondWith(fetch(e.request).then(res=>{
      if(res.ok && u.pathname.endsWith('.html')){
        const cl=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, cl));
      }
      return res;
    }).catch(()=>caches.match(e.request).then(hit=>hit || caches.match('/index.html'))));
    return;
  }
  // CSS/JS/images: cache-first
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(res=>{ if(res.ok){ const cl=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, cl)); } return res; }).catch(()=>hit);
    return hit||net;
  }));
});
