

// APP VERSION v1.1.0 + UPDATE CHECK + NATIVE SCAN + PERMISSION
const HEFGE_APP_VERSION='1.2.0';
function hefgePlatform(){
  const ua=navigator.userAgent||'';
  const isIPad=/iPad/i.test(ua) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  const isIOS=/iPhone|iPad|iPod/i.test(ua) || isIPad;
  const isAndroid=/Android/i.test(ua);
  let isNative=false;
  try{ isNative=!!(window.Capacitor && typeof window.Capacitor.isNativePlatform==='function' && window.Capacitor.isNativePlatform()); }catch(e){}
  const isStandalone=!!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone===true);
  return {ua:ua,isIOS:isIOS,isIPad:isIPad,isAndroid:isAndroid,isNative:isNative,isStandalone:isStandalone,
    name:isIOS?'iPhone':(isAndroid?'Android':'Web')};
}
window.hefgePlatform=hefgePlatform;

function hefgeGetDeviceId(){ try{ let id=localStorage.getItem('hefge_device_id'); if(!id){ id='dev-'+Math.random().toString(36).slice(2,10)+Date.now().toString(36); localStorage.setItem('hefge_device_id', id); } return id; }catch(e){ return 'anon-'+Math.random().toString(36).slice(2,8); } }
async function hefgeCheckUpdate(){
  try{
    const platform=hefgePlatform();
    if(!platform.isNative || !platform.isAndroid) return;
    const r = await fetch(hefgeApiUrl('/api/app/version?v='+encodeURIComponent(HEFGE_APP_VERSION)));
    const j = await r.json().catch(()=>null);
    if(!j || !j.ok) return;
    if(j.outdated){
      // Banner at top - hacking yellow
      if(!document.getElementById('hefgeUpdateBanner')){
        const b=document.createElement('div');
        b.id='hefgeUpdateBanner';
        b.innerHTML='<div style="background:#0A0A02;border:1px solid #FFC107;border-radius:10px;padding:12px;margin:10px 0;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><b style="color:#FFC107">⚠ UPDATE AVAILABLE — v'+j.version+'</b><p style="margin:4px 0 0;font-size:13px;color:#C7D2E0">You are on v'+HEFGE_APP_VERSION+'. New version has real native scan + compound engine. Tap Update to download.</p></div><a href="/download.html" style="background:#FFC107;color:#000;padding:10px 16px;border-radius:8px;font-weight:800;text-decoration:none;white-space:nowrap">UPDATE NOW →</a></div>';
        const main=document.querySelector('main')||document.body;
        if(main) main.insertBefore(b, main.firstChild); else document.body.prepend(b);
      }
      if(j.force_update){
        // Force: show modal blocking? Keep as banner + alert once
        try{ if(!sessionStorage.getItem('hefge_update_alert')){ sessionStorage.setItem('hefge_update_alert','1'); alert('Your HEFGE app is outdated (v'+HEFGE_APP_VERSION+'). Please update to v'+j.version+' from the Download page.'); } }catch(e){}
      }
    }
  }catch(e){}
}
document.addEventListener('DOMContentLoaded', hefgeCheckUpdate);
setTimeout(hefgeCheckUpdate, 1200);
// Permission sheet before native scan
function hefgeAskScanPermission(){
  const platform=hefgePlatform();
  const osLabel=platform.isIOS?'iOS version':(platform.isAndroid?'Android version':'system version');
  const permDetail=platform.isNative
    ? 'Phone model, Screen size, RAM, Refresh rate, '+osLabel
    : 'Browser-exposed hardware hints only (GPU name, CPU cores, RAM bucket, screen pixels, pixel ratio, timed frame rate)';
  const permNote=platform.isNative
    ? 'It stays on your phone to calculate YOUR sensitivity. We do NOT read contacts, photos, messages or files.'
    : 'Exact phone model and screen inches are hidden by your browser — you confirm them in Step 2. We do NOT read contacts, photos, messages or files.';
  return new Promise((resolve)=>{
    // If already granted this session, skip
    try{ if(sessionStorage.getItem('hefge_scan_permission')==='granted'){ resolve(true); return; } }catch(e){}
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML='<div style="background:#04070F;border:1px solid #00FF88;border-radius:16px;padding:20px;max-width:420px;width:100%"><h3 style="margin:0">📱 ALLOW HEFGE TO READ YOUR PHONE?</h3><p style="color:#C7D2E0;font-size:14px;margin:10px 0">HEFGE will read ONLY: <b style="color:#fff">'+permDetail+'</b>.<br>'+permNote+'</p><div style="display:flex;gap:10px"><button id="hefgeAllowScan" style="flex:1;background:#00FF88;color:#02130A;border:none;padding:13px;border-radius:10px;font-weight:800;cursor:pointer">ALLOW — SCAN MY PHONE</button><button id="hefgeDenyScan" style="flex:1;background:#fff;color:#111827;border:1px solid #D1D5DB;padding:13px;border-radius:10px;font-weight:700;cursor:pointer">DON\'T ALLOW</button></div><p style="font-size:12px;color:#888;margin:8px 0 0">If you tap Don\'t Allow, you can still enter your model manually.</p></div>';
    document.body.appendChild(ov);
    ov.querySelector('#hefgeAllowScan').onclick=()=>{ try{ sessionStorage.setItem('hefge_scan_permission','granted'); }catch(e){} ov.remove(); resolve(true); };
    ov.querySelector('#hefgeDenyScan').onclick=()=>{ ov.remove(); resolve(false); };
  });
}
async function hefgeGetNativeDevice(){
  try{
    const plugins = window.Capacitor && window.Capacitor.Plugins;
    if(plugins && plugins.HefgeDevice && plugins.HefgeDevice.getRealDeviceInfo){
      const r = await plugins.HefgeDevice.getRealDeviceInfo();
      if(r && r.model) return {isNative:true, brand:r.brand||'', manufacturer:r.manufacturer||r.brand||'', model:r.model||'', device:r.device||'', androidVersion:r.androidVersion||'', screenInch:r.screenInch||0, widthPixels:r.widthPixels||0, heightPixels:r.heightPixels||0, densityDpi:r.densityDpi||0, refreshRate:r.refreshRate||0, totalRamGB:r.totalRamGB||0, cpuCores:r.cpuCores||0, source:'native'};
    }
    if(plugins && plugins.Device && plugins.Device.getInfo){
      const d = await plugins.Device.getInfo();
      if(d && (d.model||d.manufacturer)) return {isNative:true, brand:d.manufacturer||'', manufacturer:d.manufacturer||'', model:d.model||'', platform:d.platform||'', operatingSystem:d.operatingSystem||'', osVersion:d.osVersion||'', androidVersion:(d.platform==='android'?d.osVersion:'')||'', screenInch:0, refreshRate:0, totalRamGB:0, cpuCores:0, source:'capacitor-device'};
    }
  }catch(e){}
  return null;
}



// API FIX v6: In the APK, origin is https://localhost - /api/* would hit localhost and fail.
// In the app, send API calls to the real Cloudflare Worker. On the website, keep relative.
const HEFGE_API_BASE = (function(){ try{
  const h = (location.hostname||'').toLowerCase();
  if(h==='localhost' || h==='127.0.0.1' || h==='' || (typeof window!=='undefined' && window.Capacitor)) return 'https://freefiresensitivity.hefge.cloud';
} catch(e){} return ''; })();
function hefgeApiUrl(p){ return (typeof p==='string' && p.startsWith('/api/')) ? HEFGE_API_BASE + p : p; }


// BOOT v28: hacking animation, once per app/session open, tap to skip, never stuck.
(function(){
  var loader=document.getElementById('hefgeLoader');
  if(!loader) return;
  try{
    if(sessionStorage.getItem('hefge_boot_seen')){
      loader.classList.add('done');
      document.documentElement.classList.add('hefge-boot-seen');
      return;
    }
  }catch(e){}

  var fill=document.getElementById('loaderFill');
  var pct=document.getElementById('loaderPct');
  var msg=document.getElementById('loaderMsg');
  var lines=Array.prototype.slice.call(loader.querySelectorAll('.boot-line'));
  var reduced=false;
  try{ reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var duration=reduced?750:2200;
  var startTime=performance.now();
  var finished=false;
  var rafId=0;
  var matrixRaf=0;
  var bursts={18:1,47:1,76:1};
  var burstDone={};

  var messages=[
    [0,'CONNECTING TO LAGOS NODE…'],
    [20,'DECRYPTING CALIBRATION MATRIX…'],
    [42,'LOADING DEVICE SCANNER…'],
    [63,'SYNCING SECURE NODE…'],
    [82,'ARMING HEADSHOT ENGINE…'],
    [96,'ACCESS GRANTED']
  ];

  function setProgress(p){
    p=Math.max(0,Math.min(100,p));
    if(fill) fill.style.width=p+'%';
    if(pct) pct.textContent=Math.floor(p)+'%';
    var current=messages[0][1];
    for(var i=0;i<messages.length;i++){ if(p>=messages[i][0]) current=messages[i][1]; }
    if(msg) msg.textContent=current;
    lines.forEach(function(line){
      if(p>=Number(line.getAttribute('data-at')||0)) line.classList.add('show');
    });
    [18,47,76].forEach(function(at){
      if(p>=at && !burstDone[at]){
        burstDone[at]=1;
        loader.classList.add('glitch-burst');
        setTimeout(function(){ loader.classList.remove('glitch-burst'); },190);
      }
    });
  }

  function startMatrix(){
    if(reduced) return;
    var canvas=document.getElementById('bootMatrix');
    if(!canvas || !canvas.getContext) return;
    var ctx=canvas.getContext('2d');
    var chars='01HEFGEFF<>/\\|#*+=:;';
    var fontSize=15;
    var columns=0;
    var drops=[];
    function resize(){
      var dpr=Math.min(window.devicePixelRatio||1,1.5);
      canvas.width=Math.floor(window.innerWidth*dpr);
      canvas.height=Math.floor(window.innerHeight*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      columns=Math.ceil(window.innerWidth/fontSize);
      drops=[];
      for(var i=0;i<columns;i++) drops[i]=Math.random()*-40;
    }
    resize();
    window.addEventListener('resize',resize);
    loader._bootResize=resize;
    var last=0;
    function draw(now){
      if(finished) return;
      matrixRaf=requestAnimationFrame(draw);
      if(now-last<42) return;
      last=now;
      ctx.fillStyle='rgba(1,3,10,0.20)';
      ctx.fillRect(0,0,window.innerWidth,window.innerHeight);
      ctx.font=fontSize+'px ui-monospace, monospace';
      for(var i=0;i<columns;i++){
        var ch=chars.charAt(Math.floor(Math.random()*chars.length));
        ctx.fillStyle=(i%5===0)?'rgba(0,229,255,0.78)':'rgba(0,255,136,0.72)';
        ctx.fillText(ch,i*fontSize,drops[i]*fontSize);
        if(drops[i]*fontSize>window.innerHeight && Math.random()>0.975) drops[i]=0;
        drops[i]++;
      }
    }
    matrixRaf=requestAnimationFrame(draw);
  }

  function cleanup(){
    if(rafId) cancelAnimationFrame(rafId);
    if(matrixRaf) cancelAnimationFrame(matrixRaf);
    if(loader._bootResize) window.removeEventListener('resize',loader._bootResize);
    loader.removeEventListener('click',skip);
    document.removeEventListener('keydown',skip);
  }

  function finish(){
    if(finished) return;
    finished=true;
    setProgress(100);
    loader.classList.add('granted');
    try{ sessionStorage.setItem('hefge_boot_seen','1'); }catch(e){}
    setTimeout(function(){
      cleanup();
      loader.classList.add('hide');
      setTimeout(function(){ loader.classList.add('done'); },400);
    }, reduced?80:260);
  }

  function skip(){
    if(performance.now()-startTime<220) return;
    finish();
  }

  function tick(now){
    if(finished) return;
    var elapsed=now-startTime;
    var raw=Math.min(1,elapsed/duration);
    // Hacking progress: fast, small holds, then final jump.
    var eased=raw<0.72 ? raw*1.08 : 0.7776+((raw-0.72)/0.28)*0.2224;
    setProgress(Math.min(100,eased*100));
    if(raw>=1){ finish(); return; }
    rafId=requestAnimationFrame(tick);
  }

  loader.addEventListener('click',skip);
  document.addEventListener('keydown',skip);
  setProgress(0);
  startMatrix();
  rafId=requestAnimationFrame(tick);
  // Absolute safety: even if a low-end phone drops frames, never trap the user.
  setTimeout(finish,duration+900);
})();


// NAV FIX v4: In the app there is no Cloudflare rewrite, so /account must become /account.html.
// This catches ANY clean link that was missed in HTML and rewrites it before navigation.
(function(){
  const MAP={'/login':'/login.html','/register':'/register.html','/customize':'/customize.html','/packages':'/packages.html','/account':'/account.html','/admin':'/admin.html','/faq':'/faq.html','/privacy':'/privacy.html','/terms':'/terms.html','/about':'/about.html','/adjust':'/adjust.html','/regenerate':'/regenerate.html','/download':'/download.html','/free-fire-sensitivity-calculator':'/free-fire-sensitivity-calculator.html','/best-free-fire-sensitivity-android':'/best-free-fire-sensitivity-android.html','/free-fire-headshot-settings':'/free-fire-headshot-settings.html','/free-fire-sensitivity-guide':'/free-fire-sensitivity-guide.html'};
  document.addEventListener('click', function(e){
    const a = e.target && e.target.closest ? e.target.closest('a[href^="/"]') : null;
    if(!a) return;
    const href = a.getAttribute('href')||'';
    if(href.startsWith('http') || href.startsWith('/api/') || href.includes('.html') || href.includes('.css') || href.includes('.js')) return;
    let path = href.split('?')[0].split('#')[0];
    if(MAP[path]){
      const suffix = href.slice(path.length);
      a.setAttribute('href', MAP[path]+suffix);
    }
  }, true);
})();


// FIX: token is source of truth on page load. NEVER delete it because a background check returned 401.
// Only delete when an ORDER itself fails with 401 (user explicitly tried to pay).
function getToken(){ const t=localStorage.getItem('hefge_token'); if(!t || t==='undefined' || t==='null' || t==='') return null; return t; }
const token=()=>getToken();
const adminToken=()=>{ const t=localStorage.getItem('hefge_admin_token'); if(!t||t==='undefined'||t==='null') return null; return t; };
function updateAuthBtn(){ const b=document.getElementById('authBtn'); if(!b) return; if(getToken()){ b.textContent='MY ACCOUNT'; b.href='/account.html'; b.classList.remove('btn-outline'); } else { b.textContent='SIGN IN'; b.href='/login.html'; b.classList.add('btn-outline'); } }
// Run immediately (script is at end of body) + on DOMContentLoaded, so header never stays stale
updateAuthBtn();
function saveDraft(){ try{ const ids=['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire']; const d={}; let has=false; ids.forEach(id=>{ const el=document.getElementById(id); if(el && el.value){ d[id]=el.value; has=true; } }); if(has) localStorage.setItem('hefge_draft', JSON.stringify(d)); }catch{} }
function restoreDraft(){ try{ const d=JSON.parse(localStorage.getItem('hefge_draft')||'{}'); Object.keys(d).forEach(id=>{ const el=document.getElementById(id); if(el) el.value=d[id]; }); }catch{} }
function esc(s){return String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
async function api(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; const t=getToken(); if(t) h.Authorization='Bearer '+t; try{ const r=await fetch(hefgeApiUrl(path),{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({ok:false, error:'Server returned non-JSON - API not reachable'}))}; }catch(e){ return {status:0, data:{ok:false, error:'Network error - could not reach HEFGE server. Check internet.'}}; } }
async function apiAdmin(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; const t=adminToken(); if(t) h.Authorization='Bearer '+t; try{ const r=await fetch(hefgeApiUrl(path),{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({ok:false, error:'Server returned non-JSON'}))}; }catch(e){ return {status:0, data:{ok:false, error:'Network error'}}; } }

// ===== v34 PAID HUD PER FINGER (PayPal Buttons: yellow PayPal + black Debit or Credit Card): Paystack Nigeria / PayPal International =====
const HEFGE_PAYPAL_PRICES={prod_pro:'1.00', prod_regenerate:'0.59', prod_hud_2:'1.00', prod_hud_3:'1.00', prod_hud_4:'1.00'};
function hefgeOrderUsd(order){ return (order && (HEFGE_PAYPAL_PRICES[order.product_id] || order.price_usd)) || ''; }
async function hefgeStartPaystack(orderId, statusEl){
  if(statusEl) statusEl.textContent='Opening secure Paystack checkout…';
  try{
    const {data}=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:orderId})});
    if(data && data.ok && data.checkout_url){ location.href=data.checkout_url; return; }
    if(statusEl) statusEl.textContent=(data&&data.error)||'Paystack could not start. Try PayPal or try again.';
    else alert((data&&data.error)||'Paystack could not start.');
  }catch(e){ if(statusEl) statusEl.textContent='Network error starting Paystack. Try again.'; }
}
function hefgePayPalBanner(msg){
  let b=document.getElementById('hefgePayPalBanner');
  if(!b){ b=document.createElement('div'); b.id='hefgePayPalBanner'; b.style.cssText='position:fixed;left:12px;right:12px;top:12px;z-index:99999;background:#0A1120;border:1px solid #00FF88;color:#fff;padding:14px;border-radius:10px;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.5)'; document.body.appendChild(b); }
  b.textContent=msg; return b;
}
let hefgePayPalSdkPromise=null;
let hefgePayPalConfigPromise=null;
const hefgePayPalInstances={};
function hefgePayPalReady(namespace){
  const sdk=window[namespace||'paypal'];
  return (sdk && typeof sdk.Buttons==='function') ? sdk : null;
}
function hefgeWaitPayPalButtons(namespace, timeoutMs){
  return new Promise((resolve,reject)=>{
    const started=Date.now();
    const tick=()=>{
      const sdk=hefgePayPalReady(namespace);
      if(sdk) return resolve(sdk);
      if(Date.now()-started>=(timeoutMs||12000)) return reject(new Error('PayPal options did not finish loading.'));
      setTimeout(tick,100);
    };
    tick();
  });
}
async function hefgeLoadPayPalSdkOnce(clientId, namespace){
  const ready=hefgePayPalReady(namespace);
  if(ready) return ready;
  const sc=document.createElement('script');
  sc.src='https://www.paypal.com/sdk/js?client-id='+encodeURIComponent(clientId)+'&currency=USD&intent=capture&components=buttons&enable-funding=card&disable-funding=paylater,venmo';
  sc.async=true;
  if(namespace && namespace!=='paypal') sc.dataset.namespace=namespace;
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('PayPal options took too long to load. Check internet.')),20000);
    sc.onload=()=>{ clearTimeout(timer); resolve(); };
    sc.onerror=()=>{ clearTimeout(timer); reject(new Error('Could not load PayPal options. Check internet.')); };
    document.head.appendChild(sc);
  });
  return hefgeWaitPayPalButtons(namespace,12000);
}
function hefgeLoadPayPalSdk(clientId){
  const ready=hefgePayPalReady('paypal')||hefgePayPalReady('hefgePayPal');
  if(ready) return Promise.resolve(ready);
  if(hefgePayPalSdkPromise) return hefgePayPalSdkPromise;
  hefgePayPalSdkPromise=(async()=>{
    try{ return await hefgeLoadPayPalSdkOnce(clientId,'paypal'); }
    catch(e1){ return await hefgeLoadPayPalSdkOnce(clientId,'hefgePayPal'); }
  })().catch(err=>{ hefgePayPalSdkPromise=null; throw err; });
  return hefgePayPalSdkPromise;
}
function hefgeLoadPayPalConfig(){
  if(hefgePayPalConfigPromise) return hefgePayPalConfigPromise;
  hefgePayPalConfigPromise=(async()=>{
    const cfg=await api('/api/payments/paypal/config');
    if(!cfg.data || !cfg.data.ok || !cfg.data.client_id) throw new Error((cfg.data&&cfg.data.error)||'PayPal not configured yet. Use Paystack for now.');
    return cfg.data;
  })().catch(err=>{ hefgePayPalConfigPromise=null; throw err; });
  return hefgePayPalConfigPromise;
}
async function hefgePayPalRedirectFallback(orderId, getOrderId, validate, status, mode, btn, otherBtn){
  if(validate && !validate()) return;
  [btn,otherBtn].forEach(b=>{ if(b) b.disabled=true; });
  if(status) status.textContent='Opening '+(mode==='card'?'card':'PayPal')+' checkout\u2026';
  try{
    const hefgeOrderId=getOrderId ? await getOrderId() : orderId;
    const r=await api('/api/payments/paypal/create',{method:'POST', body:JSON.stringify({order_id:hefgeOrderId, paypal_mode:mode, checkout_type:'redirect'})});
    if(r.data && r.data.ok && r.data.approve_url){ location.href=r.data.approve_url; return; }
    if(status) status.textContent=(r.data&&r.data.error)||'Checkout could not start. Try again or use Paystack.';
  }catch(e){ if(status) status.textContent=(e&&e.message)||'Network error starting checkout. Try again.'; }
  [btn,otherBtn].forEach(b=>{ if(b) b.disabled=false; });
}
window.hefgeRenderPayPalButtons=async function(orderId, containerId, statusId, opts){
  opts=opts||{};
  const box=document.getElementById(containerId);
  const status=statusId?document.getElementById(statusId):null;
  if(!box) return false;
  let lastOrderId=orderId||null;
  box.innerHTML='<p class="muted small" style="margin:0">Loading PayPal / Card options\u2026</p>';
  if(status) status.textContent='Loading PayPal / Card options\u2026';
  try{
    const cfg=await hefgeLoadPayPalConfig();
    const sdk=await hefgeLoadPayPalSdk(cfg.client_id);
    if(hefgePayPalInstances[containerId] && typeof hefgePayPalInstances[containerId].close==='function'){
      try{ await hefgePayPalInstances[containerId].close(); }catch(e){}
      delete hefgePayPalInstances[containerId];
    }
    box.innerHTML='';
    const buttons=sdk.Buttons({
      style:{layout:'vertical', color:'gold', shape:'rect', label:'paypal'},
      onClick:(data,actions)=>{
        if(opts.validate && !opts.validate()) return actions.reject();
        return actions.resolve();
      },
      createOrder:async(data)=>{
        if(status) status.textContent='Creating PayPal order\u2026';
        lastOrderId=opts.getOrderId ? await opts.getOrderId() : orderId;
        const r=await api('/api/payments/paypal/create',{method:'POST', body:JSON.stringify({order_id:lastOrderId, checkout_type:'sdk', funding_source:(data&&data.fundingSource)||''})});
        if(!r.data || !r.data.ok || !r.data.paypal_order_id){
          if(status) status.textContent=(r.data&&r.data.error)||'PayPal could not create checkout.';
          throw new Error((r.data&&r.data.error)||'PayPal create failed');
        }
        if(status) status.textContent='PayPal order ready: $'+r.data.amount+' USD. Approve in PayPal window.';
        return r.data.paypal_order_id;
      },
      onApprove:async(data)=>{
        if(status) status.textContent='Payment approved. Verifying with PayPal server\u2026 Do not close.';
        const r=await api('/api/payments/paypal/capture',{method:'POST', body:JSON.stringify({order_id:lastOrderId||orderId, paypal_order_id:data.orderID})});
        if(r.data && r.data.ok){
          if(status) status.textContent='PAYMENT VERIFIED. Opening your purchase\u2026';
          location.href=r.data.redirect_url||'/account.html?payment=success&provider=paypal&order_id='+encodeURIComponent(lastOrderId||orderId);
          return;
        }
        if(status) status.textContent=(r.data&&r.data.error)||'PayPal verification failed. If money left your account, open My Account or contact HEFGE with your PayPal receipt.';
      },
      onCancel:()=>{ if(status) status.textContent='Cancelled. Nothing charged. Tap PayPal or Debit or Credit Card again, or use Paystack.'; },
      onError:()=>{ if(status) status.textContent='PayPal error. Nothing unlocked. Tap the option again, or use Paystack if you are in Nigeria.'; }
    });
    if(typeof buttons.isEligible==='function' && !buttons.isEligible()) throw new Error('PayPal options are not available for this buyer right now.');
    hefgePayPalInstances[containerId]=buttons;
    await buttons.render(box);
    if(status) status.textContent='Tap PayPal or Debit or Credit Card below. Price is set by HEFGE server in USD.';
    return true;
  }catch(e){
    hefgePayPalSdkPromise=null;
    const msg=(e&&e.message)||'PayPal options could not load.';
    box.innerHTML='<p class="muted small" style="margin:0 0 10px">'+esc(msg)+' Tap TRY AGAIN, or use backup checkout below.</p>'
      +'<button class="btn btn-outline full" type="button" id="'+containerId+'-retry">TRY LOADING OPTIONS AGAIN</button>'
      +'<button class="btn full" type="button" id="'+containerId+'-fb-paypal" style="margin-top:10px">BACKUP: PAY WITH PAYPAL</button>'
      +'<button class="btn btn-outline full" type="button" id="'+containerId+'-fb-card" style="margin-top:10px">BACKUP: PAY WITH CARD</button>';
    if(status) status.textContent=msg;
    const retry=document.getElementById(containerId+'-retry');
    const fbPaypal=document.getElementById(containerId+'-fb-paypal');
    const fbCard=document.getElementById(containerId+'-fb-card');
    if(retry) retry.onclick=()=>window.hefgeRenderPayPalButtons(orderId, containerId, statusId, opts);
    if(fbPaypal) fbPaypal.onclick=()=>hefgePayPalRedirectFallback(orderId, opts.getOrderId, opts.validate, status, 'paypal', fbPaypal, fbCard);
    if(fbCard) fbCard.onclick=()=>hefgePayPalRedirectFallback(orderId, opts.getOrderId, opts.validate, status, 'card', fbCard, fbPaypal);
    return false;
  }
};
window.hefgeStartPayPal=window.hefgeRenderPayPalButtons;
async function hefgeHandlePayPalReturn(){
  const params=new URLSearchParams(location.search);
  if(params.get('paypal_cancel')){
    hefgePayPalBanner('PayPal cancelled. Nothing charged. Your order is still pending below.');
    try{ history.replaceState(null,'',location.pathname); }catch(e){}
    setTimeout(()=>{ const b=document.getElementById('hefgePayPalBanner'); if(b) b.remove(); },7000);
    return;
  }
  if(!params.get('paypal_return')) return;
  const orderId=params.get('order_id')||'';
  const paypalOrderId=params.get('token')||'';
  if(!orderId){ hefgePayPalBanner('PayPal returned without a HEFGE order ID. Open My Account or contact HEFGE with your PayPal receipt.'); return; }
  if(!getToken()){ location.href='/login.html?return='+encodeURIComponent(location.pathname+location.search); return; }
  hefgePayPalBanner('PayPal approved. Verifying payment with PayPal server\u2026 Do not close.');
  const r=await api('/api/payments/paypal/capture',{method:'POST', body:JSON.stringify({order_id:orderId, paypal_order_id:paypalOrderId})});
  if(r.data && r.data.ok){
    hefgePayPalBanner('PAYMENT VERIFIED. Opening your purchase\u2026');
    location.href=r.data.redirect_url||('/account.html?payment=success&provider=paypal&order_id='+encodeURIComponent(orderId));
    return;
  }
  hefgePayPalBanner(((r.data&&r.data.error)||'PayPal verification failed.')+' If money left your account, do not pay again. Open My Account or contact HEFGE with your PayPal receipt.');
}
window.hefgeShowPaymentChoice=function(order, containerId){
  const box=document.getElementById(containerId); if(!box || !order) return;
  const safe=String(order.id).replace(/[^A-Za-z0-9_-]/g,'');
  const ngn=Math.round((order.price_kobo||0)/100).toLocaleString();
  const usd=hefgeOrderUsd(order);
  box.innerHTML=`<div class="panel" style="border-color:#00FF88"><span class="badge green">CHOOSE PAYMENT</span>
    <h3 style="margin:8px 0 4px">${esc(order.product_name||order.product_name_snapshot||'HEFGE')} — ORDER SAVED</h3>
    <p class="muted small">Order ${esc(order.id)}. Pick where you are paying from. Your purchase unlocks only after server verification.</p>
    <div class="grid cols2" style="margin-top:12px">
      <div class="panel"><span class="badge">NIGERIA</span><h3 style="margin:8px 0 2px">₦${ngn} — PAYSTACK</h3><p class="muted small">Card, bank transfer or USSD.</p><button class="btn full" id="paystackChoice-${safe}" type="button">PAY ₦${ngn} WITH PAYSTACK →</button></div>
      <div class="panel featured"><span class="badge green">INTERNATIONAL</span><h3 style="margin:8px 0 2px">$${usd} USD — PAYPAL</h3><p class="muted small">PayPal balance or card through PayPal.</p><div id="paypalButtons-${safe}" style="margin-top:12px;min-height:110px"><p class="muted small" style="margin:0">Loading PayPal / Card options…</p></div></div>
    </div><p id="payChoiceStatus-${safe}" class="muted small" style="margin-top:10px"></p></div>`;
  const status=document.getElementById('payChoiceStatus-'+safe);
  document.getElementById('paystackChoice-'+safe).onclick=()=>hefgeStartPaystack(order.id, status);
  window.hefgeRenderPayPalButtons(order.id, 'paypalButtons-'+safe, 'payChoiceStatus-'+safe);
  box.scrollIntoView({behavior:'smooth'});
};
async function hefgeCompleteOrder(orderId, btn, productId, priceKobo){
  const box=document.getElementById('pay-choice-'+orderId);
  const order={id:orderId, product_id:productId||'prod_pro', product_name:productId==='prod_regenerate'?'REGENERATE':(String(productId||'').startsWith('prod_hud_')?(String(productId).slice(-1)+' FINGER HUD CODE'):'PRO'), price_kobo:priceKobo||(productId==='prod_regenerate'?20000:50000)};
  if(box){ window.hefgeShowPaymentChoice(order, 'pay-choice-'+orderId); return; }
  if(btn) btn.textContent='STARTING...';
  await hefgeStartPaystack(orderId, null);
  if(btn) btn.textContent='COMPLETE PAYMENT';
}
async function hefgeCancelOrder(orderId){ if(!confirm('Cancel this pending order? You can create a new one after.')) return; try{ const {data}=await api('/api/orders/cancel',{method:'POST', body:JSON.stringify({order_id:orderId})}); if(data && data.ok){ location.reload(); return; } alert((data&&data.error)||'Cancel failed'); }catch(e){ alert('Cancel failed'); } }
function skeleton(n=2){ return Array.from({length:n},()=>`<div class="skeleton-card"><div class="skeleton tall"></div><div class="skeleton"></div></div>`).join(''); }
async function loadPacks(){
  const el=document.getElementById('packs'); if(!el) return;
  // v17: FREE / PRO ₦500 / REGENERATE ₦200. Prices fixed here + enforced on server.
  const cards=[
    {name:'FREE',badge:'FREE INSTANT',price:'₦0',unit:'/ PROFILE',desc:'Calibrated to your phone. Instant free unlock for all 6 numbers.',feats:['General, Red Dot, 2X, 4X, Sniper, Free Look','DPI + fire button guide','Adjust Tool included free'],href:'/customize.html?product=free',cta:'GET FREE',featured:false,foot:'NO PAYMENT · NO TIMER'},
    {name:'PRO',badge:'MOST POPULAR',price:'₦500 / $1.00',unit:'/ PROFILE',desc:'Full profile, no ads. If it feels wrong, adjust it 5 times free.',feats:['Everything in Free, fully tuned','DPI + HUD guide + gyro tuning','5 FREE adjusts, no ads'],href:'/customize.html?product=prod_pro',cta:'CHOOSE PRO',featured:true,foot:'₦500 PAYSTACK · $1.00 PAYPAL'},
    {name:'REGENERATE',badge:'OLD SETTINGS?',price:'₦200 / $0.59',unit:'/ FIX',desc:'Your old sensitivity stopped working? Type it in, pick the problem, we correct it.',feats:['Uses YOUR old numbers','Fixes flying / body / shaking / slow','Saved in My Account'],href:'/regenerate.html',cta:'REGENERATE MINE',featured:false,foot:'₦200 PAYSTACK · $0.59 PAYPAL'}
  ];
  el.innerHTML=cards.map(p=>`<div class="panel ${p.featured?'featured':''}"><div style="display:flex;justify-content:space-between;align-items:start;gap:8px"><h3 style="margin:0">${p.name}</h3><span class="badge ${p.featured?'green':''}">${p.badge}</span></div><p class="muted">${p.desc}</p><div class="price">${p.price} <small>${p.unit}</small></div><ul class="features">${p.feats.map(f=>`<li>${f}</li>`).join('')}</ul><a class="btn ${p.featured?'':'btn-outline'} full" href="${p.href}">${p.cta} &rarr;</a><p class="muted small" style="text-align:center">${p.foot}</p></div>`).join('');
}

function initCustomize(){
  const params=new URLSearchParams(location.search); let pid=params.get('product')||'prod_pro'; if(pid==='prod_basic'||pid==='basic'||pid==='standard') pid='free'; const isPro=pid==='prod_pro';
  restoreDraft();
  const am=document.getElementById('authMsg');
  if(am){ const email=localStorage.getItem('hefge_email')||''; am.innerHTML = getToken() ? `Signed in${email?' as <b>'+esc(email)+'</b>':''}. Tap <b>Payment</b> to continue.` : 'Not signed in yet. Fill the form, tap Payment, sign in on the next page, and your details will be kept.'; }
  // --- PHONE DB ---
  const brandSel=document.getElementById('brandSelect'), modelSel=document.getElementById('modelSelect'), searchEl=document.getElementById('phoneSearch'), card=document.getElementById('phoneCard');
  let selectedPhone=null;
  let scannedPhone=null; window.hefgeScan=null;
  async function measureRefresh(){ return measureRefreshStable(); }
  function cleanGPU(raw){ try{ const s=(raw||'').toString().trim(); const m1=s.match(/Mali-G\d+[A-Z]*/i); if(m1) return 'Mali-'+m1[0].replace(/Mali-/i,'').replace(/Mali/i,''); const m2=s.match(/Adreno\s*\d+[A-Z]*/i); if(m2) return m2[0].replace(/\s+/g,' '); const m3=s.match(/PowerVR\s*[A-Z0-9\-]+/i); if(m3) return m3[0]; const m4=s.match(/Mali-[A-Za-z0-9\-]+/i); if(m4) return m4[0]; if(s.includes('ANGLE')){ const inner=s.replace(/ANGLE\s*\(/i,'').replace(/\)\s*$/,'').split(',')[1]||s; const cleaned=inner.trim().slice(0,48); return (cleaned.includes('(')&&!cleaned.includes(')'))?cleaned.replace(/\s*\([^)]*$/,'').trim()||cleaned:cleaned; } return s.slice(0,48)||'Unknown'; }catch(e){ return 'Unknown'; } }
  function estimateScreen(){ const w=window.innerWidth; let est=6.6, label='Normal (~6.6")'; if(w>=430){ est=6.8; label='Large (~6.8")'; } else if(w>=400){ est=6.7; label='Large (~6.7")'; } else if(w>=380){ est=6.6; label='Normal (~6.6")'; } else if(w>=360){ est=6.6; label='Normal (~6.6")'; } else if(w>=340){ est=6.5; label='Normal (~6.5")'; } else { est=6.4; label='Small (~6.4")'; } return {est, label}; }
  async function measureRefreshStable(){
    // Phone uses ADAPTIVE refresh - it switches 60 <-> 90 <-> 120 to save battery. One quick sample lies.
    // So we measure 3 times while forcing animation, and take the HIGHEST stable value - that's what Free Fire uses when gaming.
    const results=[];
    for(let round=0; round<3; round++){
      const fps=await new Promise((res)=>{
        let frames=0; const start=performance.now();
        // Force a moving pixel so the phone wakes up to high refresh
        const probe=document.createElement('div'); probe.style.cssText='position:fixed;left:-9999px;width:10px;height:10px;background:#00FF88'; document.body.appendChild(probe);
        let x=0;
        function tick(){ frames++; x=(x+1)%20; probe.style.transform='translateX('+x+'px)'; const el=performance.now()-start; if(el<900){ requestAnimationFrame(tick); } else { try{ probe.remove(); }catch(e){} res(Math.round(frames/(el/1000))); } }
        requestAnimationFrame(tick);
      });
      results.push(fps);
      await new Promise(r=>setTimeout(r, 200));
    }
    const max=Math.max(...results), min=Math.min(...results);
    const snap = max>=105?120: max>=75?90:60;
    return {raw:max, min:min, max:max, all:results, snapped:snap, isAdaptive: (snap!== (min>=105?120: min>=75?90:60))};
  }
  function getGPU(){ try{ const c=document.createElement('canvas'); const gl=c.getContext('webgl')||c.getContext('experimental-webgl'); if(!gl) return 'Unknown'; const ext=gl.getExtension('WEBGL_debug_renderer_info'); if(ext){ const raw=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||'Unknown'; return cleanGPU(raw); } return 'Unknown'; }catch(e){ return 'Unknown'; } }
  function guessModelFromUA(ua){ try{ const pats=[/(SM-[A-Z0-9]+)/i, /(TECNO [A-Z0-9\- ]+)/i, /(Infinix [A-Z0-9\- ]+)/i, /(Redmi [A-Za-z0-9 ]+)/i, /(POCO [A-Z0-9 ]+)/i, /(itel [A-Z0-9 ]+)/i, /(Galaxy [A-Za-z0-9 ]+)/i, /(Pixel [0-9a-zA-Z ]+)/i]; for(const p of pats){ const f=ua.match(p); if(f) return f[1].trim(); } if(/iPhone/i.test(ua)) return 'iPhone (exact model confirm below)'; if(/iPad/i.test(ua)) return 'iPad (exact model confirm below)'; if(/Android/i.test(ua)) return 'Android Phone (model hidden by browser)'; return 'Phone (model hidden by browser)'; }catch(e){ return 'Android Phone'; } }
  
  
  // --- REAL SCAN: only measured values, no fake model/inches ---
  window.hefgeRealScan = window.hefgeRealScan || null;
  window.hefgeDragTest = window.hefgeDragTest || null;
  window.hefgeConfirmedScreen = 6.6;
  window.hefgeConfirmedScreenLabel = 'Normal (~6.6")';
  async function runAutoScan(){
    // PERMISSION + NATIVE FIRST - ask, then read real phone, not browser guess
    try{
      const allowed = await hefgeAskScanPermission();
      if(allowed){
        const nat = await hefgeGetNativeDevice();
        if(nat){
          window.hefgeNativeData = nat;
          window.hefgeRealScan = {...(window.hefgeRealScan||{}), native: nat, native_scan: nat};
          // Fill form with REAL values so engine uses them
          try{
            const manuEl=document.getElementById('manu'); if(manuEl && nat.model) manuEl.value=(nat.brand+' '+nat.model).trim();
            const modelEl=document.getElementById('model'); if(modelEl && nat.model) modelEl.value=nat.model;
            const ramEl=document.getElementById('ram'); if(ramEl && nat.totalRamGB) ramEl.value=nat.totalRamGB;
            const refEl=document.getElementById('refresh'); if(refEl && nat.refreshRate) refEl.value=Math.round(nat.refreshRate);
            const scEl=document.getElementById('screenInch'); if(scEl && nat.screenInch) scEl.value=nat.screenInch;
            window.hefgeConfirmedScreen = nat.screenInch || window.hefgeConfirmedScreen;
          }catch(e){}
        }
      }
    }catch(e){}

    const overlay=document.getElementById('scanOverlay');
    const term=document.getElementById('scanTerminal');
    const bar=document.getElementById('scanProgressBar');
    const pct=document.getElementById('scanProgressPct');
    const msg=document.getElementById('scanProgressMsg');
    const btn=document.getElementById('scanBtn');
    const resBox=document.getElementById('scanResult');
    const again=document.getElementById('scanAgainBtn');
    if(btn){ btn.textContent='MEASURING…'; btn.disabled=true; }
    if(overlay) overlay.style.display='flex';
    if(term) term.innerHTML='';
    function logLine(t){ if(!term) return; const d=document.createElement('div'); d.className='scan-line'; d.textContent='▸ '+t; term.appendChild(d); term.scrollTop=term.scrollHeight; }
    function setProg(p,m){ if(bar) bar.style.width=p+'%'; if(pct) pct.textContent=p+'%'; if(msg) msg.textContent=m||''; }
    function setLive(id,v){ const el=document.getElementById(id); if(el) el.textContent=v; }
    try{
      const platform=hefgePlatform();
      setProg(5,'READING GPU VIA WEBGL…'); logLine('READING GPU VIA WEBGL…');
      const gpu=getGPU(); setLive('scanLiveGpu', gpu); logLine('GPU = '+gpu);
      await new Promise(r=>setTimeout(r, 400));
      setProg(20,'READING RAM + CPU…'); logLine('READING RAM BUCKET + CPU CORES…');
      const ram=navigator.deviceMemory||null; const cores=navigator.hardwareConcurrency||null;
      setLive('scanLiveRam', ram?ram+' GB (bucket)':(platform.isIOS?'Safari hides RAM':'Browser hides RAM')); setLive('scanLiveCpu', cores?cores+' cores':'Unknown'); logLine('RAM BUCKET = '+(ram||'hidden')+' | CPU = '+(cores||'unknown'));
      await new Promise(r=>setTimeout(r, 300));
      const w=window.innerWidth, h=window.innerHeight; const dpr=window.devicePixelRatio||1; const touchPts=navigator.maxTouchPoints||0;
      setLive('scanLiveScreen', w+' x '+h+' px'); setLive('scanLiveTouch', 'DPR '+dpr+' • Touch '+touchPts); logLine('SCREEN PIXELS = '+w+'x'+h+' | DPR = '+dpr);
      // Refresh 3 times, live
      setProg(35,'MEASURING REFRESH 1/3…'); logLine('MEASURING REFRESH 1/3…');
      const r1=await measureOneRefresh(); setLive('scanLiveRefresh', r1+' fps'); logLine('REFRESH 1 = '+r1+' fps');
      setProg(55,'MEASURING REFRESH 2/3…'); logLine('MEASURING REFRESH 2/3…');
      const r2=await measureOneRefresh(); const el2=document.getElementById('scanLiveRefresh2'); if(el2) el2.textContent=r2+' fps'; logLine('REFRESH 2 = '+r2+' fps');
      setProg(75,'MEASURING REFRESH 3/3…'); logLine('MEASURING REFRESH 3/3…');
      const r3=await measureOneRefresh(); const el3=document.getElementById('scanLiveRefresh3'); if(el3) el3.textContent=r3+' fps'; logLine('REFRESH 3 = '+r3+' fps');
      const maxR=Math.max(r1,r2,r3), minR=Math.min(r1,r2,r3);
      const refreshMeasured = maxR>=105?120: maxR>=75?90:60;
      const throttleNote = maxR<45 ? ' — browser throttled, 60 Hz fallback used' : '';
      const refreshLabel = (minR!==maxR && maxR>=45) ? refreshMeasured+' Hz (Adaptive '+ (minR>=105?120:minR>=75?90:60) +'-'+refreshMeasured+' Hz, measured '+r1+', '+r2+', '+r3+' fps)' : refreshMeasured+' Hz (measured '+r1+', '+r2+', '+r3+' fps'+throttleNote+')';
      let tier=3, speedLabel='Medium'; if(platform.isIOS && !ram){ if(refreshMeasured>=105){ tier=5; speedLabel='Fast — iPhone ProMotion'; } else if((cores||0)>=6){ tier=4; speedLabel='Fast — iPhone'; } else { tier=3; speedLabel='Medium — iPhone'; } } else if((ram||0)>=8 && (cores||0)>=8 && refreshMeasured>=90){ tier=5; speedLabel='Fast — High-end'; } else if((ram||0)>=6 && (cores||0)>=8){ tier=4; speedLabel='Fast — Mid-high'; } else if((ram||0)>=4){ tier=3; speedLabel='Medium'; } else { tier=2; speedLabel='Slow — Low RAM'; }
      const natPrev = window.hefgeNativeData || (window.hefgeRealScan && window.hefgeRealScan.native) || null;
      window.hefgeRealScan={ platform:platform.isIOS?'ios':(platform.isAndroid?'android':'web'), is_ios:platform.isIOS, is_android:platform.isAndroid, refresh_measured:refreshMeasured, refresh_raw:[r1,r2,r3], refresh_label:refreshLabel, gpu:gpu, ram_gb:ram, ram:ram, cpu_cores:cores, css_w:w, css_h:h, dpr:dpr, touch_points:touchPts, tier:tier, phone_tier:tier, speed_label:speedLabel, scanned_at:new Date().toISOString(), ...(natPrev?{native:natPrev, native_scan:natPrev}:{}) };
      window.hefgeScan=window.hefgeRealScan;
      scannedPhone=window.hefgeRealScan;
      const set=(id,v)=>{ const el=document.getElementById(id); if(el) el.value=v; };
      if(ram) set('ram', ram); set('refresh', refreshMeasured); set('screenInch', window.hefgeConfirmedScreen);
      setProg(100,'REAL SCAN DONE — NOW CONFIRM + DRAG TEST'); logLine('REAL SCAN DONE. Now confirm model + screen, do drag test.');
      await new Promise(r=>setTimeout(r, 600));
      if(overlay) overlay.style.display='none';
      // Show results: MEASURED vs CONFIRM
      if(resBox){ resBox.style.display='block'; resBox.innerHTML=`<div style="border:1px solid #00FF88;border-radius:10px;padding:12px;background:#04120B"><span class="badge green">✓ REAL SCAN DONE — ONLY WHAT BROWSER CAN SEE</span><h3 style="margin:8px 0 4px">MEASURED VALUES (not guessed)</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:10px">${[['REFRESH — 3 MEASUREMENTS', refreshLabel],['GPU (WEBGL)', gpu],['RAM (BROWSER BUCKET)', ram? ram+' GB':(platform.isIOS?'Safari hides RAM':'Browser hides RAM')],['CPU CORES', cores||'Unknown'],['SCREEN PIXELS (REAL)', w+' x '+h+' px'],['PIXEL RATIO', dpr],['TOUCH POINTS', touchPts],['SPEED TIER', speedLabel]].map(([k,v])=>`<div style="background:#071A12;padding:8px;border-radius:8px;overflow-wrap:anywhere"><div class="muted small" style="font-size:11px">${esc(k)}</div><b>${esc(v)}</b></div>`).join('')}</div><div style="margin-top:12px;background:#0A0A02;border:1px solid #FFC107;border-radius:8px;padding:10px"><b style="color:#FFC107">⚠ NOT MEASURED — YOU CONFIRM BELOW:</b><p class="muted small" style="margin:4px 0 0">Exact model + exact screen inches are hidden by the browser. We do NOT invent them. Type your model + tap your screen size below. That + your drag test is what makes it real.</p></div></div>`; }
      if(again) again.style.display='inline-block';
      if(btn){ btn.textContent='REAL SCAN DONE ✓ — SCAN AGAIN'; btn.disabled=false; }
      // Show next steps
      const cp=document.getElementById('confirmPanel'); if(cp) cp.style.display='block';
      const dp=document.getElementById('dragTestPanel'); if(dp) dp.style.display='block';
      const gp=document.getElementById('generatePanel'); if(gp) gp.style.display='block';
      if(card){
        card.style.display='block';
        const natData=(natPrev && typeof natPrev==='object' && natPrev.model)?natPrev:null;
        const natTxt=natData?[((natData.brand||'')+' '+(natData.model||'')).trim(), natData.screenInch?natData.screenInch+'"':null, natData.totalRamGB?natData.totalRamGB+'GB':null, natData.refreshRate?Math.round(natData.refreshRate)+'Hz':null].filter(Boolean).join(' • ')+' [REAL NATIVE]':'';
        card.innerHTML=`<div><span class="badge green">REAL SCAN • MEASURED${natData?' • NATIVE':''}</span><h3 style="margin:8px 0 4px">${esc(natTxt || (gpu+' • '+refreshMeasured+'Hz'))}</h3><p class="muted" style="margin:0">${w}x${h} px • ${ram? ram+'GB':(platform.isIOS?'RAM hidden by Safari':'RAM hidden')} • ${cores||'?'} cores</p></div>`;
      }
      document.getElementById('confirmPanel')?.scrollIntoView({behavior:'smooth'});
    }catch(e){
      if(overlay) overlay.style.display='none';
      if(resBox){ resBox.style.display='block'; resBox.innerHTML=`<p class="muted">Real scan failed (${esc(e.message)}). Use manual list below — it still works.</p>`; }
      if(btn){ btn.textContent='START REAL SCAN'; btn.disabled=false; }
    }
  }
  function measureOneRefresh(){ return new Promise((res)=>{ let frames=0; const start=performance.now(); const probe=document.createElement('div'); probe.style.cssText='position:fixed;left:-9999px;width:10px;height:10px;background:#00FF88'; document.body.appendChild(probe); let x=0; function tick(){ frames++; x=(x+1)%20; probe.style.transform='translateX('+x+'px)'; const el=performance.now()-start; if(el<900){ requestAnimationFrame(tick); } else { try{ probe.remove(); }catch(e){} res(Math.round(frames/(el/1000))); } } requestAnimationFrame(tick); }); }
  // --- REAL DRAG TEST ---
  window.hefgeStartDragTest = function(){
    const area=document.getElementById('dragTestArea'); const dot=document.getElementById('dragDot'); const target=document.getElementById('dragTarget'); const status=document.getElementById('dragTestStatus');
    if(!area||!dot||!target) return;
    let trial=0; const trials=[]; let startTime=0; let startX=0, startY=0, targetX=0, targetY=0; let dragging=false;
    function placeTarget(){
      const aw=area.clientWidth, ah=area.clientHeight;
      targetX=20+Math.random()*(aw-80); targetY=20+Math.random()*(ah-80);
      target.style.left=targetX+'px'; target.style.top=targetY+'px';
      // Dot starts opposite corner
      const sx= targetX>aw/2? 20: aw-70; const sy= targetY>ah/2? 20: ah-70;
      dot.style.left=sx+'px'; dot.style.top=sy+'px'; startX=sx; startY=sy;
      if(status) status.textContent='Trial '+(trial+1)+' / 3 — Drag GREEN dot to YELLOW target, fast but accurate.';
    }
    function onDown(e){ dragging=true; startTime=performance.now(); dot.style.cursor='grabbing'; e.preventDefault(); }
    function onMove(e){
      if(!dragging) return; const rect=area.getBoundingClientRect(); const t=e.touches?e.touches[0]:e; let x=t.clientX-rect.left-22, y=t.clientY-rect.top-22; x=Math.max(0,Math.min(area.clientWidth-44,x)); y=Math.max(0,Math.min(area.clientHeight-44,y)); dot.style.left=x+'px'; dot.style.top=y+'px';
      const dx=x-targetX, dy=y-targetY; const dist=Math.sqrt(dx*dx+dy*dy);
      if(dist<24){ // hit
        dragging=false; const timeMs=performance.now()-startTime; const idealDist=Math.sqrt(Math.pow(targetX-startX,2)+Math.pow(targetY-startY,2)); const speed=idealDist/Math.max(1,timeMs)*1000;
        trials.push({timeMs:Math.round(timeMs), speed:Math.round(speed), dist:Math.round(idealDist)});
        trial++; if(trial<3){ placeTarget(); } else { finish(); }
      }
    }
    function onUp(){ dragging=false; dot.style.cursor='grab'; }
    function finish(){
      dot.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
      dot.removeEventListener('touchstart', onDown); window.removeEventListener('touchmove', onMove); window.removeEventListener('touchend', onUp);
      const avgTime=Math.round(trials.reduce((a,b)=>a+b.timeMs,0)/trials.length); const avgSpeed=Math.round(trials.reduce((a,b)=>a+b.speed,0)/trials.length);
      let control='balanced'; if(avgTime<450) control='fast'; else if(avgTime>900) control='controlled';
      window.hefgeDragTest={trials, avgTime, avgSpeed, control, done:true};
      const resBox=document.getElementById('dragTestResult'); if(resBox){ resBox.style.display='block'; resBox.innerHTML=`<div style="border:1px solid #00FF88;border-radius:10px;padding:12px;background:#04120B"><span class="badge green">✓ DRAG TEST DONE — REAL YOUR FINGER</span><p style="margin:8px 0 0">3 tries: ${trials.map(t=>t.timeMs+'ms').join(' • ')} — Avg <b>${avgTime}ms</b>, Speed <b>${avgSpeed} px/s</b>, Control: <b>${control.toUpperCase()}</b></p><p class="muted small" style="margin:6px 0 0">${control==='fast'?'You drag fast — we will lower sensitivity a bit so you don\'t overshoot.':control==='controlled'?'You drag slow/steady — we will raise sensitivity a bit so you don\'t drag too far.':'Balanced drag — standard calibration.'}</p></div>`; }
      if(status) status.textContent='Drag test done — '+avgTime+'ms avg. Now tap GENERATE.';
      const gp=document.getElementById('generatePanel'); if(gp) gp.style.display='block';
    }
    // Wire events
    dot.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
    dot.addEventListener('touchstart', onDown, {passive:false}); window.addEventListener('touchmove', onMove, {passive:false}); window.addEventListener('touchend', onUp);
    trial=0; placeTarget();
  };
const scanBtn=document.getElementById('scanBtn'); if(scanBtn) scanBtn.onclick=runAutoScan;
  const scanAgainBtn=document.getElementById('scanAgainBtn'); if(scanAgainBtn) scanAgainBtn.onclick=runAutoScan;

  function brands(){ return [...new Set((window.HEFGE_PHONES||[]).map(p=>p[0]))].sort(); }
  function fillBrands(){ if(!brandSel) return; brandSel.innerHTML='<option value="">Select brand…</option>'+brands().map(b=>`<option value="${esc(b)}">${esc(b)}</option>`).join(''); }
  function fillModels(brand, filterText){
    if(!modelSel) return;
    let list=(window.HEFGE_PHONES||[]).filter(p=>!brand||p[0]===brand);
    if(filterText) list=list.filter(p=>(p[1].toLowerCase().includes(filterText.toLowerCase())||p[0].toLowerCase().includes(filterText.toLowerCase())));
    modelSel.innerHTML='<option value="">Select model… ('+list.length+' found)</option>'+list.map(p=>`<option value="${esc(p[0]+' | '+p[1])}">${esc(p[1])} — ${p[3]}Hz • ${p[2]}" • ${p[6]}GB</option>`).join('');
  }
  function showPhone(p){
    if(!card) return;
    if(!p){ card.style.display='none'; return; }
    card.style.display='block';
    card.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="badge green">SAVED PHONE INFO • AUTO-FILLED</span><h3 style="margin:8px 0 4px">${esc(p.brand)} ${esc(p.model)}</h3><p class="muted" style="margin:0">${esc(p.screen)}" screen • ${p.refresh}Hz refresh • ${p.touch}Hz touch • ${p.ram}GB RAM • Chipset tier ${p.tier}/5 • ${p.weight}g</p></div><div style="text-align:right"><div class="price" style="font-size:18px">Auto DPI</div><p class="muted small" style="margin:0">Calculated after FPS pick</p></div></div><p class="muted small" style="margin:8px 0 0">You did not type this — it was saved in HEFGE phone database. Engine v4 uses it to calculate.</p>`;
    const dpiEl=document.getElementById('dpi'); if(dpiEl){ const fps=parseInt(document.getElementById('fps')?.value||60); let dpi = (isPro?442:424) + (p.screen-6.6)*18 + (p.tier-3)*4 - (fps-60)*0.15; dpiEl.value=Math.max(400,Math.min(480,Math.round(dpi))); }
    const fireEl=document.getElementById('fire'); if(fireEl){ const g=document.getElementById('grip')?.value||'claw4'; let f=g==='thumb2'?54:g==='claw3'?50:g==='claw4'?47:g==='claw5'?46:48; if(isPro) f-=2; fireEl.value=f; }
  }
  fillBrands(); fillModels('');
  if(brandSel) brandSel.onchange=()=>{ fillModels(brandSel.value, ''); selectedPhone=null; showPhone(null); };
  if(modelSel) modelSel.onchange=()=>{
    const key=modelSel.value; const p=window.HEFGE_PHONE_MAP?.[key]; selectedPhone=p||null;
    if(p){ const m=document.getElementById('manu'); if(m) m.value=p.brand; const mo=document.getElementById('model'); if(mo) mo.value=p.model; const r=document.getElementById('ram'); if(r) r.value=p.ram; const rf=document.getElementById('refresh'); if(rf) rf.value=p.refresh; const ti=document.getElementById('touchInput'); if(ti) ti.value=p.touch; const sc=document.getElementById('screenInch'); if(sc) sc.value=p.screen; showPhone(p); }
  };
  if(searchEl) searchEl.oninput=()=>{ const q=searchEl.value.trim(); if(q.length>=2){ fillModels('', q); } };
  const notBtn=document.getElementById('notListedBtn'); if(notBtn) notBtn.onclick=()=>{ const b=document.getElementById('manualBox'); if(b) b.style.display=b.style.display==='none'?'block':'none'; };
  ['phoneSpeed','screenSize','grip'].forEach(id=>{ const el=document.getElementById(id); if(el) el.onchange=()=>{ if(selectedPhone) showPhone(selectedPhone); }; });
  (function(){
    const el=document.getElementById('prodSummary'); if(!el) return;
    const name=isPro?'PRO':'FREE'; const price=isPro?500:0;
    const desc=isPro?'Full profile + DPI + HUD + gyro tuning + 5 free adjusts. No ads.':'Instant free unlock. No timer, no payment. Free Adjust Tool included.';
    el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><span class="badge">SELECTED PACKAGE</span><h3 style="margin:8px 0 4px">${name}</h3><p class="muted" style="margin:0">${desc}</p><p class="muted small" style="margin:6px 0 0">Old sensitivity not working? <a href="/regenerate.html" style="color:var(--cyan)">Regenerate it for ₦200 &rarr;</a></p></div><div style="text-align:right"><div class="price">₦${price.toLocaleString()}</div><p class="muted small" style="margin:0">${isPro?'₦500 PAYSTACK · $1.00 PAYPAL':'FREE INSTANT UNLOCK'}</p></div></div>`;
  })();
  function collect(){
    const p=selectedPhone;
    const brand=document.getElementById('manu')?.value||p?.brand||brandSel?.value||'';
    const model=document.getElementById('model')?.value||p?.model||'';
    return {
      manufacturer:brand, brand, model,
      phone_id:p?.id||'', phone_label: p? p.brand+' '+p.model : (brand+' '+model),
      screen_inch: (window.hefgeConfirmedScreen||6.6),
      screen: p? p.screen : (parseFloat(document.getElementById('screenInch')?.value||6.6)||6.6),
      refresh_rate: p? p.refresh : (parseInt(document.getElementById('refresh')?.value||60)||60),
      refresh: p? p.refresh : (parseInt(document.getElementById('refresh')?.value||60)||60),
      touch_sampling: p? p.touch : (parseInt(document.getElementById('touchInput')?.value||180)||180),
      phone_tier: p? p.tier : 3, chipset_tier: p? p.tier : 3,
      ram_gb: p? p.ram : (document.getElementById('ram')?.value||4), ram: p? p.ram : (document.getElementById('ram')?.value||4),
      auto_scan: scannedPhone||window.hefgeScan||null,
      scan_refresh_measured: scannedPhone? scannedPhone.refresh_measured : null,
      scan_screen_estimated: scannedPhone? scannedPhone.screen_estimated : null,
      scan_gpu: scannedPhone? scannedPhone.gpu : '',
      scan_cpu_cores: scannedPhone? scannedPhone.cpu_cores : null,
      phone_speed: document.getElementById('phoneSpeed')?.value||'normal', phoneSpeed: document.getElementById('phoneSpeed')?.value||'normal',
      screen_size_label: document.getElementById('screenSize')?.value||'auto', screenSize: document.getElementById('screenSize')?.value||'auto',
      frame_rate: (document.getElementById('phoneSpeed')?.value==='laggy'?30: document.getElementById('phoneSpeed')?.value==='smooth'?120:60), fps: (document.getElementById('phoneSpeed')?.value==='laggy'?30: document.getElementById('phoneSpeed')?.value==='smooth'?120:60),
      graphics: document.getElementById('graphics')?.value||'smooth',
      phone_condition: document.getElementById('condition')?.value||'good', condition: document.getElementById('condition')?.value||'good',
      gyro: document.getElementById('gyro')?.value||'off', gyro_enabled: (document.getElementById('gyro')?.value==='on'),
      grip: document.getElementById('grip')?.value||'claw4',
      fingers: (document.getElementById('grip')?.value||'claw4').includes('5')?5:(document.getElementById('grip')?.value||'').includes('4')?4:(document.getElementById('grip')?.value||'').includes('3')?3:2,
      play_style: document.getElementById('style')?.value||'balanced', style: document.getElementById('style')?.value||'balanced',
      weapon_category: document.getElementById('weapon')?.value||'all', weapon: document.getElementById('weapon')?.value||'all',
      drag_preference: (window.hefgeDragTest&&window.hefgeDragTest.control)||document.getElementById('drag')?.value||'balanced', drag: (window.hefgeDragTest&&window.hefgeDragTest.control)||document.getElementById('drag')?.value||'balanced', drag_test: window.hefgeDragTest||null, real_scan: window.hefgeRealScan||null,
      dpi: document.getElementById('dpi')?.value||400, fire_button_size: document.getElementById('fire')?.value||50, fire: document.getElementById('fire')?.value||50,
      native_scan: window.hefgeNativeData||(window.hefgeRealScan&&window.hefgeRealScan.native)||null, native: window.hefgeNativeData||(window.hefgeRealScan&&window.hefgeRealScan.native)||null,
      device_fingerprint: hefgeGetDeviceId(), device_id: hefgeGetDeviceId(),
      drag_ms: (window.hefgeDragTest&&window.hefgeDragTest.avg_ms)||(window.hefgeDragTest&&window.hefgeDragTest.avgTime)||0,
      app_version: HEFGE_APP_VERSION
    };
  }
  function renderFreeOnly(freeR){
    const c=collect();
    const rows=[['GENERAL',freeR.general],['RED DOT',freeR.red_dot],['2X SCOPE',freeR.scope_2x],['4X SCOPE',freeR.scope_4x],['SNIPER',freeR.sniper],['FREE LOOK',freeR.free_look]];
    const rs = window.hefgeRealScan||{};
    const dt = window.hefgeDragTest||null;
    const phonePick = (document.getElementById('phone')?.value||document.getElementById('manu')?.value||'').trim();
    const modelVal = phonePick ? phonePick : 'Not typed - using phone you picked in form';
    const gpuClean = (rs.gpu||'Not scanned').replace(/^ANGLE /i,'');
    window._hefgeFreeR = freeR;
    window._hefgeFreeRows = rows;
    const blurred = rows.map(r=>`<div class="free-row" style="display:flex;justify-content:space-between;padding:11px 2px;border-bottom:1px solid var(--line);opacity:.45;filter:blur(5px);user-select:none"><span><b>${r[0]}</b></span><span>...</span></div>`).join('');
    const breakdown = `<div class="panel" style="margin-top:12px;background:#04070F;border-color:#00FF88"><h3 style="margin:0">HOW WE CALCULATED - NO FAKE</h3><p class="muted small">Every number below is from your real scan + your confirm + your drag test. Nothing invented.</p><div style="margin-top:10px;display:grid;gap:6px"><div>• <b>Base Anchor:</b> 182 -10 (HEFGE Anchor v4)</div><div>• <b>Refresh (measured):</b> ${rs.refresh_raw? esc(rs.refresh_raw.join(', ')+' fps — using '+rs.refresh_measured+' Hz tier (highest of 3 samples, snapped to 60/90/120 Hz)') : 'Not scanned yet'}</div><div>• <b>GPU (WebGL, real):</b> ${esc(gpuClean)}</div><div>• <b>RAM bucket (real):</b> ${rs.ram_gb? rs.ram_gb+' GB' : 'Hidden by browser'} • <b>CPU:</b> ${rs.cpu_cores? rs.cpu_cores+' cores' : 'Unknown'}</div><div>• <b>Screen pixels (browser CSS, not inches):</b> ${rs.css_w? rs.css_w+' x '+rs.css_h+' px, DPR '+rs.dpr : 'Not scanned'}</div><div>• <b>Your model (you typed):</b> ${esc(modelVal)}</div><div>• <b>Your screen (you confirmed):</b> ${esc(window.hefgeConfirmedScreenLabel||'Normal (~6.6")')} - estimated ${window.hefgeConfirmedScreen||6.6} inch from your pick, not measured by browser</div><div>• <b>Your drag test:</b> ${dt? 'Avg '+dt.avgTime+'ms, Speed '+dt.avgSpeed+' px/s, Control '+esc(dt.control) : 'Skipped - used Balanced (500ms default)'}</div><div>• <b>Grip:</b> ${esc(document.getElementById('grip')?.value||'claw4')} • <b>Style:</b> ${esc(document.getElementById('style')?.value||'balanced')}</div></div>${(freeR.explanations&&freeR.explanations.length)? `<div style="margin-top:12px"><b>ENGINE SAID:</b><ul style="margin:6px 0 0;padding-left:18px" class="muted small">${freeR.explanations.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}<p class="muted small" style="margin-top:10px">If any input above is wrong, fix it and tap GENERATE again - numbers will change because they come from inputs, not a fixed fake table.</p></div>`;
    return `<div class="panel" style="border-color:#00C2FF"><div><span class="badge">FREE - INSTANT UNLOCK</span><h3 style="margin:8px 0 2px">FREE — INSTANT UNLOCK</h3><p class="muted small" style="margin:0">All 6 numbers are blurred until you tap unlock. Free profile, no payment and no timer.</p></div><div id="freeRows" style="margin-top:12px;display:grid;gap:0">${blurred}</div><div id="freeAdBox" style="margin-top:14px;border:1px dashed #334155;padding:12px;text-align:center;background:#04070F"><p class="muted small" style="margin:0">Free profile. Ads may appear on public pages after AdSense approval.</p><p id="freeAdTimer" class="muted small" style="margin:8px 0 0">Tap unlock to show your free settings immediately.</p></div><button class="btn full" id="freeWatchBtn" style="margin-top:12px" onclick="window.hefgeWatchAdForFree()">UNLOCK FREE SETTINGS</button><button class="btn btn-outline" id="dlFreeBtn" style="display:none;margin-top:10px">DOWNLOAD FREE SETTINGS (.txt)</button><p class="muted small" style="margin-top:8px">Tap once to unblur all 6 Free numbers and show the .txt download button immediately. Need tweaks? Use the free <a href="/adjust.html" style="color:var(--cyan)">Adjust Tool</a>.</p></div><div class="panel" style="margin-top:12px"><div><span class="badge">PRO - ₦500 / $1.00 - LOCKED</span><h3 style="margin:8px 0 2px">PRO - ₦500 / $1.00</h3><p class="muted small" style="margin:0">Full settings after payment + 5 free adjusts, no ads.</p></div><div style="margin-top:12px;display:grid;gap:0;opacity:.45;filter:blur(3px);user-select:none">${rows.map(r=>`<div style="display:flex;justify-content:space-between;padding:10px 2px;border-bottom:1px solid var(--line)"><span><b>${r[0]}</b></span><span>...</span></div>`).join('')}</div><button class="btn full" style="margin-top:12px" onclick="window.hefgeUnlock('prod_pro')">PAY PRO - ₦500 / $1.00</button><a class="btn btn-outline full" style="margin-top:10px" href="/regenerate.html">OLD SENSITIVITY NOT WORKING? REGENERATE - ₦200 / $0.59</a></div><p class="muted small" style="margin-top:10px">Pay once. Full settings in My Account after payment. If it feels wrong, use <a href="/adjust.html" style="color:var(--cyan)">Adjust Tool</a></p>` + breakdown;
  }
  window.hefgeWatchAdForFree = function(){
    const btn=document.getElementById('freeWatchBtn'); const timer=document.getElementById('freeAdTimer');
    const rows=window._hefgeFreeRows||[];
    const box=document.getElementById('freeRows');
    if(box) box.innerHTML=rows.map(r=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:11px 2px;border-bottom:1px solid var(--line)"><span><b>${r[0]}</b></span><span style="font-size:20px;font-weight:900">${r[1]}</span></div>`).join('');
    if(timer) timer.textContent='Unlocked - all 6 numbers shown.';
    if(btn){ btn.disabled=true; btn.textContent='UNLOCKED - FREE SETTINGS SHOWN'; }
    const dl=document.getElementById('dlFreeBtn'); if(dl) dl.style.display='block';
    window._hefgeFreeUnlocked=true;
  };


window.hefgeDownload = function(settings, tierLabel){
    const c=collect();
    const txt = `HEFGE SENSITIVITY LAB - ${tierLabel} PROFILE - ENGINE v4.0\n${tierLabel.includes('FREE')?'*** FREE PREVIEW - GENERIC, NOT CALIBRATED - PAY TO UNLOCK PRO ***\n':''}==========================================\nPhone: ${c.phone_label||'Not selected'}\nScreen: ${c.screen_inch}" - Refresh ${c.refresh_rate}Hz - Touch ${c.touch_sampling}Hz - RAM ${c.ram_gb}GB\nFrame Rate: ${c.frame_rate} FPS - Graphics: ${c.graphics} - Condition: ${c.phone_condition}\nGrip: ${c.grip} - Play Style: ${c.play_style} - Weapon: ${c.weapon_category} - Drag: ${c.drag_preference} - Gyro: ${c.gyro}\n\nFULL SETTINGS (0-200)\nGeneral: ${settings.general}\nRed Dot: ${settings.red_dot}\n2X Scope: ${settings.scope_2x}\n4X Scope: ${settings.scope_4x}\nSniper Scope: ${settings.sniper}\nFree Look: ${settings.free_look}\n\nDPI: ${settings.dpi_recommended}\nGyro Sensitivity: ${settings.gyro_sensitivity||0} (${settings.gyro_enabled?'ON':'OFF'})\nFire Button Size: ${settings.fire_button_size}%\nHUD: ${settings.hud_recommendation}\n\nWHY THESE NUMBERS\n${(settings.explanations||[]).join('\n')}\n\nHOW TO APPLY IN FREE FIRE\n1. Open Free Fire > Settings (gear) > Sensitivity - type each number above.\n2. Settings > DPI / Display - set DPI to ${settings.dpi_recommended} (in phone Developer Options or game settings).\n3. Settings > Controls > Custom HUD - set Fire Button to ${settings.fire_button_size}%.\n4. Go to Training Ground - drag up slowly. If it goes past head, -5 General. If it stops below head, +5 General.\n5. Do NOT change DPI and in-game at same time.\n\nHEFGE SENSITIVITY LAB - Precision. Performance. Control.\nhttps://freefiresensitivity.hefge.cloud/\nSensitivity improves control. It does not guarantee headshots.\n`;
    const blob=new Blob([txt],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`HEFGE-${tierLabel}-${(c.phone_label||'profile').replace(/[^A-Za-z0-9]+/g,'-')}.txt`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
  };
  const prev=document.getElementById('previewBtn'); if(prev){ prev.textContent='GENERATE MY FREE SENSITIVITY →'; prev.onclick=async()=>{
    const box=document.getElementById('preview'); if(box) box.innerHTML='<p class="muted">Generating your FREE preview…</p>';
    const base=collect();
    try{
      const f=await api('/api/engine/calculate',{method:'POST', body:JSON.stringify({...base, tier:'free'})});
      if(!f.data.ok){ if(box) box.innerHTML='<p>'+esc(f.data.error||'Engine error. Try again.')+'</p>'; return; }
      if(box) box.innerHTML=renderFreeOnly(f.data.result);
      const dlF=document.getElementById('dlFreeBtn'); if(dlF) dlF.onclick=()=>window.hefgeDownload(f.data.result,'FREE-PREVIEW');
    }catch(e){ if(box) box.innerHTML='<p>Network error. Try again.</p>'; }
  }; }

  // DIRECT PAY: Unlock button -> create order -> Paystack checkout at once. No second button.
  window.hefgeUnlock = async function(productId){
    try{ localStorage.setItem('hefge_draft', JSON.stringify(collect())); }catch{}
    if(!getToken()){
      localStorage.setItem('hefge_return_to', '/customize.html?product='+productId);
      location.href='/login.html?return='+encodeURIComponent('/customize.html?product='+productId);
      return;
    }
    const box=document.getElementById('checkoutBox');
    if(box) box.innerHTML='<div class="panel"><b>CREATING YOUR ORDER…</b><p class="muted small">Then choose Paystack for Nigeria or PayPal for international. Do not close this page.</p></div>';
    document.getElementById('checkoutBox')?.scrollIntoView({behavior:'smooth'});
    const o=await api('/api/orders',{method:'POST', body:JSON.stringify({product_id:productId, device_input:collect()})});
    if(!o.data.ok){
      if(o.status===401){ localStorage.removeItem('hefge_token'); localStorage.setItem('hefge_return_to','/customize.html?product='+productId); location.href='/login.html?return='+encodeURIComponent('/customize.html?product='+productId); return; }
      if(box) box.innerHTML='<div class="panel"><b>COULD NOT START PAYMENT</b><p class="muted">'+esc(o.data.error||'Order failed')+'</p></div>';
      return;
    }
    window.hefgeShowPaymentChoice(o.data.order, 'checkoutBox');
  };
  const buy=document.getElementById('buyBtn'); if(buy) buy.onclick=()=>{ window.hefgeUnlock(pid); };
  async function checkout(productId){
    const o=await api('/api/orders',{method:'POST', body:JSON.stringify({product_id:productId, device_input:collect()})});
    if(!o.data.ok){
      const msg=(o.data.error||'Order failed'); const isAuth=/sign in|unauthorized|expired|invalid token|no token/i.test(msg)||o.status===401; const box=document.getElementById('checkoutBox');
      if(isAuth){
        localStorage.removeItem('hefge_token'); updateAuthBtn(); try{localStorage.setItem('hefge_draft', JSON.stringify(collect()));}catch{} localStorage.setItem('hefge_return_to','/customize.html?product='+productId);
        if(box) box.innerHTML=`<div class="panel"><b>SERVER SAID SESSION INVALID</b><p class="muted">Login worked but server rejected token when creating order (status ${o.status}: ${esc(msg)}). Please sign in again. Your form is saved.</p><a class="btn" href="/login.html?return=${encodeURIComponent('/customize.html?product='+productId)}">SIGN IN AGAIN &rarr;</a></div>`;
        return;
      }
      if(box) box.innerHTML='<div class="panel"><b>PAYMENT FAILED TO START</b><p class="muted">'+esc(msg)+'</p></div>'; return;
    }
    window.hefgeShowPaymentChoice(o.data.order, 'checkoutBox');
  }
}
function initLogin(){
  const btn=document.getElementById('loginBtn'); if(!btn) return;
  btn.onclick=async()=>{
    const email=document.getElementById('em').value.trim();
    const r=await api('/api/auth/login',{method:'POST', body:JSON.stringify({email, password:document.getElementById('pw').value})});
    if(r.data.ok && r.data.token){
      localStorage.setItem('hefge_token', r.data.token);
      localStorage.setItem('hefge_email', email);
      // Verify it actually saved before leaving
      if(localStorage.getItem('hefge_token')!==r.data.token){ document.getElementById('msg').textContent='Browser blocked saving login. Try another browser / allow site data.'; return; }
      updateAuthBtn();
      const ret=new URLSearchParams(location.search).get('return') || localStorage.getItem('hefge_return_to') || '/account.html';
      localStorage.removeItem('hefge_return_to');
      document.getElementById('msg').textContent='Login successful. Redirecting...';
      setTimeout(()=>{ location.href=ret; }, 400);
    }
    else document.getElementById('msg').textContent=r.data.error||'Login failed';
  };
}
function initRegister(){
  const btn=document.getElementById('regBtn'); if(!btn) return;
  btn.onclick=async()=>{
    const email=document.getElementById('em').value.trim();
    const r=await api('/api/auth/register',{method:'POST', body:JSON.stringify({email, password:document.getElementById('pw').value, display_name:document.getElementById('nm').value})});
    if(r.data.ok && r.data.token){ localStorage.setItem('hefge_token', r.data.token); localStorage.setItem('hefge_email', email); const ret=new URLSearchParams(location.search).get('return') || localStorage.getItem('hefge_return_to') || '/account.html'; localStorage.removeItem('hefge_return_to'); location.href=ret; }
    else document.getElementById('msg').textContent=r.data.error||'Register failed';
  };
}
window.hefgeViewResult=async function(orderId, btn){
  const box=document.getElementById('result-'+orderId);
  if(!box) return;
  if(box.dataset.open==='1'){ box.innerHTML=''; box.dataset.open='0'; if(btn) btn.textContent='VIEW MY SENSITIVITY \u2192'; return; }
  if(btn) btn.textContent='LOADING...';
  const {data}=await api('/api/orders/'+orderId+'/result');
  if(!data.ok){ box.innerHTML='<div class="panel"><b>'+esc(data.error||'Could not load result')+'</b></div>'; if(btn) btn.textContent='VIEW MY SENSITIVITY \u2192'; return; }
  const r=data.result; const s=r.settings_json||{};
  box.dataset.open='1'; if(btn) btn.textContent='HIDE SENSITIVITY';
  box.innerHTML='<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>'+esc(r.profile_name||'Sensitivity Profile')+'</b><p class="muted small">'+esc(r.created_at||'')+' &middot; '+esc(r.engine_version||'v2080')+'</p></div><button class="btn small btn-outline" onclick="navigator.clipboard.writeText(JSON.stringify('+JSON.stringify(JSON.stringify(s)).replace(/"/g,'&quot;')+'));this.textContent=\'COPIED\'">COPY SETTINGS</button></div><div class="spec-grid" style="margin-top:12px">'+[['GENERAL',s.general],['RED DOT',s.red_dot],['2X',s.scope_2x],['4X',s.scope_4x],['SNIPER',s.sniper],['FREE LOOK',s.free_look]].map(([k,v])=>'<div class="spec"><label>'+k+'</label><b>'+v+'</b></div>').join('')+'</div><p class="muted small">Fire '+esc(String(s.fire_button_size||''))+' &middot; DPI '+esc(String(s.dpi_recommended||''))+' &middot; '+esc(s.hud_recommendation||'')+'</p><p class=\"muted small\">'+(s.explanations||[]).map(e=>esc(e)).join('<br>')+'</p><p class="muted small">Apply in Free Fire: Settings &gt; Sensitivity &gt; copy each value above.</p></div>';
  document.getElementById('results')?.scrollIntoView({behavior:'smooth'});
};
function initAccount(){
  const wrap=document.getElementById('accountContent'); if(!wrap) return;
  if(!getToken()){ location.href='/login.html?return='+encodeURIComponent('/account.html'); return; }
  const params=new URLSearchParams(location.search); const payStatus=params.get('payment'); const payRef=params.get('reference')||'';
  wrap.innerHTML=`${payStatus==='success'?`<div class="notice success"><b>PAYMENT SUCCESSFUL.</b> Your settings are below. ${payRef?'Ref: '+esc(payRef):''}</div>`:payStatus==='failed'?`<div class="notice">Payment did not complete. Order still pending. Try again from Customize.</div>`:''}
  <section style="padding:10px 0"><div class="kicker">My Account</div><h1 style="font-size:32px">MY ACCOUNT</h1><p class="muted">Signed in as <b>${esc(localStorage.getItem('hefge_email')||'')}</b></p></section>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-outline small" id="signoutBtn">SIGN OUT</button><a class="btn small" href="/regenerate.html">REGENERATE OLD - ₦200 / $0.59</a><a class="btn btn-outline small" href="/adjust.html">ADJUST TOOL</a></div>
  <div class="stat-row" style="margin-top:14px"><div class="stat"><label>ORDERS</label><b id="statOrders">&mdash;</b></div><div class="stat"><label>PAID RESULTS</label><b id="statResults">&mdash;</b></div><div class="stat"><label>ACCOUNT</label><b style="font-size:16px">ACTIVE</b></div></div>
  <section class="section"><h2>Orders</h2><div id="orders">${skeleton(2)}</div></section>
  <section class="section"><h2>My Results</h2><div id="results">${skeleton(2)}</div></section>`;
  document.getElementById('signoutBtn').onclick=()=>{ localStorage.removeItem('hefge_token'); localStorage.removeItem('hefge_email'); location.href='/login.html'; };
  api('/api/me/orders').then(({status,data})=>{
    if(status===401){ document.getElementById('orders').innerHTML=`<div class="panel"><b>SERVER REJECTED TOKEN (401)</b><p class="muted">Login saved, but server says token is invalid. This is a JWT_SECRET mismatch on the Worker, not D1. Sign out and sign in again on this page. If it still says 401, check Cloudflare Secrets: JWT_SECRET must exist and not have been changed after login.</p><button class="btn" onclick="localStorage.removeItem('hefge_token');location.href='/login.html'">SIGN IN AGAIN</button></div>`; return; }
    const orders=data.orders||[]; const so=document.getElementById('statOrders'); if(so) so.textContent=orders.length;
    document.getElementById('orders').innerHTML=orders.map(o=>{ const isPending=o.status==='pending'; const isPaid=o.status==='paid'; const isHud=String(o.product_id||'').startsWith('prod_hud_'); const hudFinger=isHud?String(o.product_id).slice(-1):''; return `<div class="order-row" style="cursor:pointer"><div><b>${esc(o.product_name_snapshot)}</b><p class="muted small">${esc(o.created_at)} &middot; ${o.payment_provider==='paypal'?'PayPal '+esc(o.paypal_order_id||'-'):'Ref '+esc(o.paystack_reference||'-')} &middot; ${esc(o.id)}</p>${isPending?`<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn small" onclick="event.stopPropagation();hefgeCompleteOrder('${esc(o.id)}',this,'${esc(o.product_id||'prod_pro')}',${Number(o.price_kobo||50000)})">COMPLETE PAYMENT &rarr;</button><button class="btn small btn-outline" onclick="event.stopPropagation();hefgeCancelOrder('${esc(o.id)}')">CANCEL</button></div><p class="muted small">Tap Complete, then choose Paystack Nigeria or PayPal International. Or Cancel to remove this pending order.</p><div id="pay-choice-${esc(o.id)}" style="margin-top:10px"></div>`:isPaid?(isHud?`<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn small" href="/hud.html?finger=${hudFinger}">OPEN MY ${hudFinger}-FINGER HUD CODE &rarr;</a></div><p class="muted small" style="margin-top:8px">Paid HUD unlock. Copy the code on the HUD page.</p>`:`<div style=\"margin-top:10px;display:flex;gap:8px;flex-wrap:wrap\"><button class=\"btn small\" onclick=\"event.stopPropagation();hefgeViewResult('${esc(o.id)}',this)\">VIEW MY SENSITIVITY &rarr;</button></div><div id=\"result-${esc(o.id)}\" style=\"margin-top:10px\"></div><p class=\"muted small\" style=\"margin-top:8px\">Tap View to open your paid settings. They also appear in My Results below.</p>`):`<p class="muted small" style="margin-top:8px">Cancelled</p>`}</div><div style="text-align:right"><div style="font-weight:800">${o.payment_provider==='paypal'&&o.payment_amount_cents?'$'+(o.payment_amount_cents/100).toFixed(2):'N'+(o.price_kobo/100).toLocaleString()}</div><span class="status ${isPaid?'paid':isPending?'pending':'failed'}">${esc(o.status)}</span></div></div>`; }).join('')||'<div class="empty"><h3>No orders yet</h3><p class="muted">Start with a package.</p><a class="btn" href="/customize.html">START &rarr;</a></div>';
  });
  api('/api/me/results').then(({data})=>{
    const results=data.results||[]; const sr=document.getElementById('statResults'); if(sr) sr.textContent=results.length;
    document.getElementById('results').innerHTML=results.map(r=>{ const s=r.settings_json; return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(r.profile_name)}</b><p class="muted small">${esc(r.created_at)} &middot; ${esc(r.engine_version)}</p></div><button class="btn small btn-outline" onclick="navigator.clipboard.writeText(JSON.stringify(${JSON.stringify(JSON.stringify(s)).replace(/"/g,'&quot;')}))">COPY SETTINGS</button></div><div class="spec-grid" style="margin-top:12px">${[['GENERAL',s.general],['RED DOT',s.red_dot],['2X',s.scope_2x],['4X',s.scope_4x],['SNIPER',s.sniper],['FREE LOOK',s.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted small">Fire ${s.fire_button_size} &middot; DPI ${s.dpi_recommended} &middot; ${esc(s.hud_recommendation||'')}</p></div>` }).join('')||'<div class="empty"><h3>No paid results yet</h3><p class="muted">Paid settings appear here after verified payment.</p><a class="btn" href="/customize.html">GET MY SETTINGS &rarr;</a></div>';
  });
}
function initAdmin(){
  const wrap=document.getElementById('adminContent'); if(!wrap) return;
  const fmtDate=v=>v?String(v).replace('T',' ').slice(0,16):'not yet';
  const fmtDay=v=>v?String(v).slice(0,10):'-';
  const moneyN=k=>'₦'+((Number(k)||0)/100).toLocaleString();
  const moneyUsd=c=>'$'+((Number(c)||0)/100).toFixed(2);
  const orderMoney=x=>(x.payment_provider==='paypal'&&x.payment_amount_cents)?moneyUsd(x.payment_amount_cents):moneyN(x.price_kobo);
  const statusClass=x=>x==='paid'?'paid':x==='pending'?'pending':'failed';
  async function copyText(t,btn){ try{ await navigator.clipboard.writeText(t); if(btn){const old=btn.textContent; btn.textContent='COPIED ✓'; setTimeout(()=>btn.textContent=old,1400);} }catch(e){ prompt('Copy this:',t); } }
  if(!adminToken()){
    wrap.innerHTML=`<section style="padding:10px 0"><div class="kicker">Admin // Owner Only</div><h1 style="font-size:32px">ADMIN LOGIN</h1><p class="muted">Owner and staff only. Customers use the Sign In page.</p></section><div class="auth-wrap" style="margin-top:8px"><div class="panel"><h3>SIGN IN AS ADMIN</h3><label>Admin Email</label><input id="aem" autocomplete="username"><label>Password</label><input id="apw" type="password" autocomplete="current-password"><button class="btn full" id="alogin" style="margin-top:14px">SIGN IN AS ADMIN</button><p id="amsg" class="muted small"></p></div><details class="panel" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700;color:var(--muted)">First-time owner setup</summary><p class="muted small" style="margin-top:10px">Requires server ADMIN_SETUP_TOKEN.</p><label>Setup Token</label><input id="setupTok" type="password" autocomplete="off"><label>Owner Email</label><input id="oem"><label>Owner Password (min 12)</label><input id="opw" type="password"><button class="btn btn-outline full" id="setupBtn" style="margin-top:12px">CREATE OWNER ACCOUNT</button></details></div>`;
    document.getElementById('alogin').onclick=async()=>{ const r=await apiAdmin('/api/admin/login',{method:'POST', body:JSON.stringify({email:document.getElementById('aem').value, password:document.getElementById('apw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    document.getElementById('setupBtn').onclick=async()=>{ const r=await apiAdmin('/api/admin/setup',{method:'POST', body:JSON.stringify({setup_token:document.getElementById('setupTok').value, email:document.getElementById('oem').value, password:document.getElementById('opw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    return;
  }
  let overview=null, filter='all', query='';
  function userCard(u){
    const paid=Number(u.paid_count)||0, pending=Number(u.pending_count)||0;
    const badge=paid?`<span class="status paid">${paid} PAID</span>`:pending?`<span class="status pending">${pending} PENDING</span>`:`<span class="status failed">NO ORDER</span>`;
    return `<button type="button" class="admin-user-card" data-open-user="${esc(u.id)}">
      <span class="admin-avatar">${esc(String(u.display_name||u.email||'?').slice(0,1).toUpperCase())}</span>
      <span class="admin-user-main"><b>${esc(u.display_name||'No name')}</b><small>${esc(u.email)}</small><small>Last seen ${esc(fmtDate(u.last_seen_at))} · Joined ${esc(fmtDay(u.created_at))}</small></span>
      <span class="admin-user-side">${badge}<small>${paid} paid / ${Number(u.orders_count)||0} orders</small><small>${moneyN(u.total_spent_kobo)}${Number(u.paypal_spent_cents)?' · '+moneyUsd(u.paypal_spent_cents):''}</small><b class="admin-view">VIEW PROFILE ›</b></span>
    </button>`;
  }
  function renderUsers(){
    const box=document.getElementById('au'); if(!box||!overview) return;
    let users=(overview.users||[]).slice();
    if(filter==='paid') users=users.filter(u=>Number(u.paid_count)>0);
    if(filter==='pending') users=users.filter(u=>Number(u.pending_count)>0);
    if(filter==='noorder') users=users.filter(u=>!(Number(u.orders_count)>0));
    if(query){ const q=query.toLowerCase(); users=users.filter(u=>String(u.email||'').toLowerCase().includes(q)||String(u.display_name||'').toLowerCase().includes(q)); }
    box.innerHTML=users.map(userCard).join('')||'<div class="empty"><p class="muted">No user matches this search.</p></div>';
    box.querySelectorAll('[data-open-user]').forEach(b=>b.onclick=()=>openUser(b.getAttribute('data-open-user')));
    const count=document.getElementById('adminUserCount'); if(count) count.textContent=users.length+' shown';
  }
  function renderDashboard(){
    const o=overview;
    wrap.innerHTML=`
    <section class="admin-head"><div><div class="kicker">Admin // Owner Only</div><h1>ADMIN DASHBOARD</h1><p class="muted small">Tap any user to open their full profile, orders, device info and password reset.</p></div><button class="btn btn-outline small" id="asignout">SIGN OUT</button></section>
    <div class="admin-stats">
      <div class="admin-stat"><label>TOTAL REVENUE</label><b>${moneyN(o.total_revenue_kobo)}</b><small>Paystack paid</small></div>
      <div class="admin-stat"><label>TODAY</label><b>${moneyN(o.today_revenue_kobo)}</b><small>Paid today</small></div>
      <div class="admin-stat"><label>PAYPAL REVENUE</label><b>${moneyUsd(o.paypal_revenue_cents)}</b><small>International</small></div>
      <div class="admin-stat"><label>CUSTOMERS</label><b>${o.total_customers||0}</b><small>Registered users</small></div>
    </div>
    <section class="panel admin-hud-panel">
      <div class="kicker">HUD Codes // Customers Copy</div>
      <h2>SET HUD CODES</h2>
      <p class="muted small">Each finger is separate payment: ₦500 / $1.00. Set each layout in Free Fire, tap Share to generate the code, paste it here and save. Customers only see the code after paying for that finger. Leave blank if not ready, payment will stay disabled.</p>
      <div class="admin-hud-grid">
        <div><label>2-Finger HUD Code</label><input data-admin-hud="2" placeholder="#FFHUD..." autocomplete="off"></div>
        <div><label>3-Finger HUD Code</label><input data-admin-hud="3" placeholder="#FFHUD..." autocomplete="off"></div>
        <div><label>4-Finger HUD Code</label><input data-admin-hud="4" placeholder="#FFHUD..." autocomplete="off"></div>
      </div>
      <button type="button" class="btn full" id="saveHudCodes" style="margin-top:12px">SAVE HUD CODES</button>
      <p id="hudAdminMsg" class="muted small"></p>
      <a class="btn btn-outline small" href="/hud.html" target="_blank" rel="noopener">OPEN CUSTOMER HUD PAGE</a>
    </section>
    <section class="section"><div class="admin-section-head"><h2>Users // Support</h2><span id="adminUserCount" class="muted small"></span></div>
      <input id="adminSearch" class="admin-search" placeholder="Search name or email..." value="${esc(query)}" autocomplete="off">
      <div class="admin-filters">
        <button type="button" data-filter="all" class="${filter==='all'?'active':''}">ALL</button>
        <button type="button" data-filter="paid" class="${filter==='paid'?'active':''}">PAID</button>
        <button type="button" data-filter="pending" class="${filter==='pending'?'active':''}">PENDING</button>
        <button type="button" data-filter="noorder" class="${filter==='noorder'?'active':''}">NO ORDER</button>
      </div>
      <div id="au"></div>
    </section>
    <section class="section"><h2>Recent Orders</h2><div id="ao">${(o.recent_orders||[]).map(x=>`<button type="button" class="admin-order-card" data-open-user="${esc(x.user_id||'')}"><span><b>${esc(x.product_name_snapshot||x.product_id||'Order')}</b><small>${esc(x.customer_email||'')}</small><small>${esc(fmtDate(x.created_at))}</small></span><span class="admin-user-side"><b>${orderMoney(x)}</b><span class="status ${statusClass(x.status)}">${esc(x.status)}</span><small>Tap for profile ›</small></span></button>`).join('')||'<div class="empty"><p class="muted">No orders yet.</p></div>'}</div></section>`;
    document.getElementById('asignout').onclick=()=>{ localStorage.removeItem('hefge_admin_token'); location.reload(); };
    apiAdmin('/api/admin/hud').then(({data})=>{ if(data.ok) (data.huds||[]).forEach(h=>{ const inp=wrap.querySelector('[data-admin-hud="'+h.finger+'"]'); if(inp) inp.value=h.code||''; }); });
    const saveHudBtn=document.getElementById('saveHudCodes');
    if(saveHudBtn) saveHudBtn.onclick=async()=>{
      const msg=document.getElementById('hudAdminMsg');
      const huds=['2','3','4'].map(f=>({finger:f, code:(wrap.querySelector('[data-admin-hud="'+f+'"]')?.value||'').trim()}));
      const bad=huds.find(h=>h.code && !/^#FFHUD[A-Za-z0-9_-]{6,70}$/.test(h.code));
      if(bad){ msg.textContent=bad.finger+'-finger code is not correct. It must start with #FFHUD and have no spaces.'; return; }
      saveHudBtn.disabled=true; saveHudBtn.textContent='SAVING...'; msg.textContent='';
      const r=await apiAdmin('/api/admin/hud',{method:'POST',body:JSON.stringify({huds})});
      saveHudBtn.disabled=false; saveHudBtn.textContent='SAVE HUD CODES';
      msg.innerHTML=r.data.ok?'<b style="color:var(--green)">Saved. Customers who pay for that finger can copy now.</b>':esc(r.data.error||'Save failed.');
    };
    document.getElementById('adminSearch').oninput=e=>{ query=e.target.value; renderUsers(); };
    wrap.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{ filter=b.getAttribute('data-filter'); renderDashboard(); const inp=document.getElementById('adminSearch'); if(inp){inp.focus(); inp.setSelectionRange(inp.value.length,inp.value.length);} });
    wrap.querySelectorAll('#ao [data-open-user]').forEach(b=>b.onclick=()=>{ const id=b.getAttribute('data-open-user'); if(id) openUser(id); });
    renderUsers();
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function settingGrid(settings){
    const s=(settings&&settings.settings)?settings.settings:(settings||{});
    const rows=[['GENERAL',s.general],['RED DOT',s.red_dot],['2X SCOPE',s.scope_2x],['4X SCOPE',s.scope_4x],['SNIPER',s.sniper],['FREE LOOK',s.free_look]].filter(r=>r[1]!==undefined&&r[1]!==null&&r[1]!=='');
    if(!rows.length) return '';
    return `<div class="admin-setting-grid">${rows.map(r=>`<div><label>${r[0]}</label><b>${esc(r[1])}</b></div>`).join('')}</div>`;
  }
  function deviceLine(d){
    d=d||{}; const n=d.native_scan||d.native||{};
    const pairs=[
      ['Phone',[d.brand||n.brand||n.manufacturer,d.model||d.phone||d.phone_model||n.model].filter(Boolean).join(' ')],
      ['RAM',d.ram||d.ram_gb||n.totalRamGB],['Refresh',d.refresh_rate||d.refresh||n.refreshRate],
      ['DPI',d.dpi||n.densityDpi],['Screen',d.screen_size||d.screen||n.screenInch],
      ['Style',d.play_style||d.style],['Grip',d.grip],['Speed',d.speed||d.performance],
      ['Problem',d.symptom||d.problem]
    ].filter(p=>p[1]!==undefined&&p[1]!==null&&String(p[1]).trim()!=='');
    return pairs.length?`<p class="muted small">${pairs.map(p=>`<b style="color:#fff">${p[0]}:</b> ${esc(p[1])}`).join(' · ')}</p>`:'';
  }
  async function openUser(id){
    wrap.innerHTML=`<button class="btn btn-outline small" id="adminBack">‹ BACK TO USERS</button><div class="skeleton-card" style="margin-top:16px"><div class="skeleton tall"></div><p class="muted small">Loading user profile...</p></div>`;
    document.getElementById('adminBack').onclick=renderDashboard;
    const {data}=await apiAdmin('/api/admin/users/'+encodeURIComponent(id));
    if(!data.ok){ wrap.innerHTML=`<button class="btn btn-outline small" id="adminBack">‹ BACK TO USERS</button><div class="notice" style="margin-top:16px"><b>Could not open profile</b><p class="muted">${esc(data.error||'Unknown error')}</p></div>`; document.getElementById('adminBack').onclick=renderDashboard; return; }
    const u=data.user, sum=data.summary||{}, orders=data.orders||[], results=data.results||[];
    const resultByOrder={}; results.forEach(r=>resultByOrder[r.order_id]=r);
    wrap.innerHTML=`
    <button class="btn btn-outline small" id="adminBack">‹ BACK TO USERS</button>
    <section class="admin-profile-head">
      <span class="admin-avatar big">${esc(String(u.display_name||u.email||'?').slice(0,1).toUpperCase())}</span>
      <div><div class="kicker">User Profile // Support</div><h1>${esc(u.display_name||'No name')}</h1><p>${esc(u.email)}</p><p class="muted small">Last seen <b style="color:#fff">${esc(fmtDate(u.last_seen_at))}</b> · Joined ${esc(fmtDay(u.created_at))}</p></div>
    </section>
    <div class="admin-actions">
      <button type="button" class="btn btn-outline small" id="copyEmail">COPY EMAIL</button>
      <a class="btn btn-outline small" href="mailto:${esc(u.email)}">EMAIL USER</a>
    </div>
    <div class="admin-profile-grid">
      <div class="admin-info"><label>PAID ORDERS</label><b>${sum.paid_count||0}</b></div>
      <div class="admin-info"><label>ALL ORDERS</label><b>${sum.orders_count||0}</b></div>
      <div class="admin-info"><label>PENDING</label><b>${sum.pending_count||0}</b></div>
      <div class="admin-info"><label>CANCELLED</label><b>${sum.cancelled_count||0}</b></div>
      <div class="admin-info"><label>TOTAL SPENT</label><b>${moneyN(sum.total_spent_kobo)}</b></div>
      <div class="admin-info"><label>PAYPAL SPENT</label><b>${moneyUsd(sum.paypal_spent_cents)}</b></div>
      <div class="admin-info"><label>SENSITIVITY RESULTS</label><b>${sum.results_count||0}</b></div>
      <div class="admin-info"><label>LAST ORDER</label><b>${esc(fmtDay(sum.last_order_at))}</b></div>
      <div class="admin-info wide"><label>USER ID</label><b class="admin-mono">${esc(u.id)}</b></div>
      <div class="admin-info wide"><label>PASSWORD LAST RESET</label><b>${esc(u.password_changed_at?fmtDate(u.password_changed_at):'Never')}</b></div>
    </div>
    <section class="panel admin-reset-panel">
      <div class="kicker">Forgotten Password</div>
      <h2>RESET USER PASSWORD</h2>
      <p class="muted small">Verify the person first: confirm this email and ask for their payment/order proof. After reset, their old sign-in sessions stop working. Send them the temporary password privately.</p>
      <label>New temporary password (min 8)</label>
      <input id="resetPassword" autocomplete="off" placeholder="Tap GENERATE or type a password">
      <div class="admin-actions">
        <button type="button" class="btn btn-outline small" id="genPassword">GENERATE</button>
        <button type="button" class="btn btn-outline small" id="copyPassword">COPY PASSWORD</button>
      </div>
      <button type="button" class="btn full" id="doResetPassword" style="margin-top:12px">RESET PASSWORD FOR THIS USER</button>
      <p id="resetMsg" class="muted small"></p>
      <button type="button" class="btn btn-outline full" id="copyResetMessage" style="display:none">COPY MESSAGE TO SEND USER</button>
    </section>
    <section class="section"><h2>Orders // History</h2>
      ${orders.map(x=>{ const r=resultByOrder[x.id]; return `<div class="admin-order-detail">
        <div class="admin-order-top"><div><b>${esc(x.product_name_snapshot||x.product_id||'Order')}</b><p class="muted small">${esc(fmtDate(x.created_at))}${x.paid_at?' · Paid '+esc(fmtDate(x.paid_at)):''}</p></div><div class="admin-user-side"><b>${orderMoney(x)}</b><span class="status ${statusClass(x.status)}">${esc(x.status)}</span></div></div>
        <p class="muted small">Provider: <b style="color:#fff">${esc(x.payment_provider||'paystack')}</b>${x.payment_reference?' · Ref: '+esc(x.payment_reference):''}${x.paypal_order_id?' · PayPal: '+esc(x.paypal_order_id):''}</p>
        <p class="muted small admin-mono">Order ID: ${esc(x.id)}</p>
        ${deviceLine(x.device_input)}
        ${r?`<h3 style="margin:14px 0 8px">Sensitivity result</h3>${settingGrid(r.settings)}<p class="muted small">${esc(r.profile_name||'')} · Engine ${esc(r.engine_version||'')} · ${esc(fmtDate(r.created_at))}</p>`:(x.status==='paid'?(String(x.product_id||'').startsWith('prod_hud_')?'<p class="muted small">Paid HUD order. Customer copies the code on the HUD page.</p>':'<p class="muted small">Paid, but no saved result found for this order.</p>'):'')}
        ${x.device_input&&Object.keys(x.device_input).length?`<details class="admin-details"><summary>View raw device/support data</summary><pre>${esc(JSON.stringify(x.device_input,null,2))}</pre></details>`:''}
      </div>`; }).join('')||'<div class="empty"><p class="muted">This user has no orders yet.</p></div>'}
    </section>`;
    document.getElementById('adminBack').onclick=renderDashboard;
    document.getElementById('copyEmail').onclick=e=>copyText(u.email,e.currentTarget);
    const passInput=document.getElementById('resetPassword');
    const gen=()=>{ const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; let code=''; const arr=new Uint32Array(6); crypto.getRandomValues(arr); arr.forEach(n=>code+=chars[n%chars.length]); passInput.value='Hefge-'+code+'-'+Math.floor(10+Math.random()*90); };
    gen();
    document.getElementById('genPassword').onclick=gen;
    document.getElementById('copyPassword').onclick=e=>copyText(passInput.value,e.currentTarget);
    document.getElementById('doResetPassword').onclick=async e=>{
      const np=passInput.value.trim(); const msg=document.getElementById('resetMsg');
      if(np.length<8){ msg.textContent='Password must be at least 8 characters.'; return; }
      if(!confirm('Reset password for '+u.email+'? Their old password and old sessions will stop working.')) return;
      const btn=e.currentTarget; btn.disabled=true; btn.textContent='RESETTING...'; msg.textContent='';
      const r=await apiAdmin('/api/admin/users/'+encodeURIComponent(u.id)+'/reset-password',{method:'POST',body:JSON.stringify({new_password:np})});
      btn.disabled=false; btn.textContent='RESET PASSWORD FOR THIS USER';
      if(!r.data.ok){ msg.textContent=r.data.error||'Reset failed.'; return; }
      msg.innerHTML='<b style="color:var(--green)">Password reset successfully.</b> Send this temporary password to the user privately: <b style="color:#fff">'+esc(np)+'</b>';
      const copyBtn=document.getElementById('copyResetMessage'); copyBtn.style.display='block';
      copyBtn.onclick=ev=>copyText('Hello, your HEFGE password has been reset. Sign in with email: '+u.email+' Temporary password: '+np+' Website: https://freefiresensitivity.hefge.cloud/login.html Keep it private.',ev.currentTarget);
    };
    window.scrollTo({top:0,behavior:'smooth'});
  }
  wrap.innerHTML=`<section class="admin-head"><div><div class="kicker">Admin // Owner Only</div><h1>ADMIN DASHBOARD</h1></div><button class="btn btn-outline small" id="asignout">SIGN OUT</button></section><div class="skeleton-card"><div class="skeleton tall"></div><p class="muted small">Loading users and orders...</p></div>`;
  document.getElementById('asignout').onclick=()=>{ localStorage.removeItem('hefge_admin_token'); location.reload(); };
  apiAdmin('/api/admin/overview').then(({data})=>{
    if(!data.ok){ wrap.innerHTML=`<div class="notice"><b>Admin could not load</b><p class="muted">${esc(data.error||'Unknown error')}</p><button class="btn btn-outline small" id="asignout">SIGN OUT AND SIGN IN AGAIN</button></div>`; document.getElementById('asignout').onclick=()=>{localStorage.removeItem('hefge_admin_token');location.reload();}; return; }
    overview=data.overview; renderDashboard();
  });
}

// ===== v34 PAID HUD PER FINGER =====
const HEFGE_HUD_LAYOUTS={
  '2':{
    name:'HEFGE 2-Finger Clean Drag', tag:'BEST FOR BEGINNERS + SMALL PHONES',
    desc:'Two thumbs only. Fire sits where your right thumb rests, with clear space above it for drag headshots. Gloo is beside your left thumb for fast wall.',
    fingers:[['Left thumb','Move + Gloo Wall'],['Right thumb','Aim drag + Fire + Jump + Scope']],
    specs:[['FIRE','54%'],['SCOPE','42%'],['JUMP','46%'],['CROUCH','42%'],['GLOO','50%'],['JOYSTICK','58%'],['RELOAD','38%'],['ABILITY','42%']],
    buttons:[['MOVE',12,24,15,'move'],['GLOO',27,35,10,''],['CROUCH',27,59,9,''],['ABILITY',59,43,9,''],['SCOPE',71,49,10,''],['JUMP',89,59,10,''],['RELOAD',69,23,9,''],['FIRE',87,28,15,'fire'],['WEAPON',52,15,13,'pill']],
    tips:['Leave the area above FIRE empty. That is your drag lane.','If you miss FIRE, increase it by 3%. If you tap it by mistake, reduce it by 3%.','Keep bag/map opacity low so they do not block your view.']
  },
  '3':{
    name:'HEFGE 3-Finger Drag Control', tag:'RECOMMENDED // BEST BALANCE',
    desc:'Left index finger fires from the top-left. Your right thumb is free to aim and drag, while your left thumb moves and builds gloo wall.',
    fingers:[['Left thumb','Move + Gloo Wall'],['Left index','Fire + Crouch'],['Right thumb','Aim drag + Scope + Jump']],
    specs:[['LEFT FIRE','50%'],['RIGHT FIRE','46%'],['SCOPE','42%'],['JUMP','46%'],['CROUCH','42%'],['GLOO','50%'],['JOYSTICK','56%'],['ABILITY','40%']],
    buttons:[['FIRE',10,79,13,'fire'],['ABILITY',23,72,9,''],['CROUCH',10,55,10,''],['MOVE',12,24,15,'move'],['GLOO',27,35,10,''],['AIM / DRAG',59,45,18,'aim'],['SCOPE',73,48,10,''],['JUMP',89,59,10,''],['RELOAD',69,22,9,''],['FIRE',88,25,12,'fire'],['WEAPON',52,15,13,'pill']],
    tips:['Shoot mainly with the top-left FIRE. The right FIRE is backup.','Crouch is under left FIRE, so you can crouch-fire without stopping your aim.','Give it 3 days in Training + Clash Squad before ranked.']
  },
  '4':{
    name:'HEFGE 4-Finger Claw Control', tag:'PRO CLAW // FASTEST ACTIONS',
    desc:'Both index fingers work the top corners. You can move, aim, fire, scope, jump and crouch at the same time.',
    fingers:[['Left thumb','Move + Gloo Wall'],['Left index','Fire + Ability'],['Right thumb','Aim drag + backup Fire'],['Right index','Scope + Jump + Crouch']],
    specs:[['LEFT FIRE','47%'],['RIGHT FIRE','44%'],['SCOPE','42%'],['JUMP','44%'],['CROUCH','40%'],['GLOO','48%'],['JOYSTICK','54%'],['ABILITY','40%']],
    buttons:[['FIRE',10,79,13,'fire'],['ABILITY',23,70,9,''],['MOVE',12,24,15,'move'],['GLOO',27,35,10,''],['AIM / DRAG',56,42,17,'aim'],['CROUCH',77,68,9,''],['SCOPE',90,79,11,''],['JUMP',90,55,10,''],['RELOAD',69,22,9,''],['FIRE',88,25,11,'fire'],['WEAPON',52,15,13,'pill']],
    tips:['Do not stretch. If your hand shakes, go back to 3-finger.','Jump and crouch are close for right index, but leave a small gap to avoid mistaps.','Start with these sizes. After 3 days, reduce top buttons by 2-3% only if they feel too big.']
  }
};
function hefgeHudDiagram(layout){
  return `<div class="hud-phone" aria-label="HUD layout diagram"><span class="hud-cross">+</span>${layout.buttons.map(b=>`<span class="hud-btn ${b[4]}" style="left:${b[1]}%;bottom:${b[2]}%;width:${b[3]}%">${b[0]}</span>`).join('')}</div>`;
}
async function initHud(){
  const wrap=document.getElementById('hudCards'); if(!wrap) return;
  const params=new URLSearchParams(location.search);
  let selected=['2','3','4'].includes(params.get('finger'))?params.get('finger'):'all';
  let codes={};
  try{ const {data}=await api('/api/hud'); if(data.ok) (data.huds||[]).forEach(h=>codes[String(h.finger)]=h); }catch(e){}
  const statusEl=document.getElementById('hudStatus');
  if(statusEl && params.get('payment')==='success') statusEl.innerHTML='<div class="callout"><b>PAYMENT SUCCESS.</b> If your code is unlocked below, tap COPY. If it still shows locked, refresh once. Do not pay again.</div>';
  if(statusEl && params.get('payment')==='failed') statusEl.innerHTML='<div class="callout"><b>PAYMENT NOT VERIFIED.</b> Nothing unlocked. If money left your account, do not pay again. Contact HEFGE with your receipt.</div>';
  function codeBox(f,h){
    const code=String(h.code||'').trim();
    if(h.unlocked && code) return `<div class="hud-code-box"><label>${f}-FINGER HUD CODE // PAID + UNLOCKED</label><div class="hud-code">${esc(code)}</div><button type="button" class="btn full" data-copy-hud="${esc(code)}">COPY ${f}-FINGER HUD CODE</button><p class="muted small">Paste it in Free Fire Custom HUD / Use Share Code. If it asks to sync sensitivity, choose keep your current sensitivity.</p></div>`;
    if(h.unlocked && !code) return `<div class="hud-code-box"><label>${f}-FINGER HUD CODE // PAID</label><div class="hud-code muted">Code is being updated by HEFGE</div><p class="muted small">You already paid for ${f}-finger. Do not pay again. Check back here for the code.</p></div>`;
    if(h.available){
      const signedIn=!!getToken();
      return `<div class="hud-code-box hud-locked"><label>${f}-FINGER HUD CODE // LOCKED</label><div class="hud-price">₦500 <span>/ $1.00</span></div><div class="hud-code muted">LOCKED #FFHUD••••••••</div><p class="muted small">Separate payment for ${f}-finger only. Paying for ${f}-finger does not unlock the other fingers. Nigeria: Paystack ₦500. International: PayPal $1.00.</p><button type="button" class="btn full" data-buy-hud="${f}">${signedIn?'UNLOCK':'SIGN IN TO UNLOCK'} ${f}-FINGER HUD - ₦500 / $1.00</button><p class="muted small" id="hudBuyStatus-${f}"></p><div id="hudPay-${f}"></div></div>`;
    }
    return `<div class="hud-code-box"><label>${f}-FINGER HUD CODE</label><div class="hud-code muted">Code is being set by HEFGE</div><button type="button" class="btn full" disabled style="opacity:.45">CODE COMING SOON - DO NOT PAY YET</button><p class="muted small">Payment opens after HEFGE saves the real ${f}-finger code. Use the layout diagram and button sizes above for now.</p></div>`;
  }
  function render(){
    document.querySelectorAll('[data-hud-filter]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-hud-filter')===selected));
    const fingers=selected==='all'?['2','3','4']:[selected];
    wrap.innerHTML=fingers.map(f=>{
      const l=HEFGE_HUD_LAYOUTS[f], h=codes[f]||{};
      return `<article class="panel hud-card" id="hud-${f}"><div class="hud-card-head"><div><span class="badge green">${f} FINGER // ₦500 / $1.00</span><h2>${esc(l.name)}</h2><p class="kicker">${esc(l.tag)}</p></div><div class="hud-finger-num">${f}</div></div><p class="muted">${esc(l.desc)}</p>${hefgeHudDiagram(l)}<div class="hud-fingers">${l.fingers.map(x=>`<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div><h3>Button sizes to set</h3><div class="hud-specs">${l.specs.map(x=>`<div><label>${x[0]}</label><b>${x[1]}</b></div>`).join('')}</div><ul class="features">${l.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${codeBox(f,h)}</article>`;
    }).join('');
    wrap.querySelectorAll('[data-copy-hud]').forEach(btn=>btn.onclick=async()=>{ const code=btn.getAttribute('data-copy-hud'); try{ await navigator.clipboard.writeText(code); const old=btn.textContent; btn.textContent='COPIED ✓ NOW PASTE IN FREE FIRE'; setTimeout(()=>btn.textContent=old,1800); }catch(e){ prompt('Copy this HUD code:',code); } });
    wrap.querySelectorAll('[data-buy-hud]').forEach(btn=>btn.onclick=async()=>{
      const f=btn.getAttribute('data-buy-hud'); const ret='/hud.html?finger='+f;
      if(!getToken()){ localStorage.setItem('hefge_return_to',ret); location.href='/login.html?return='+encodeURIComponent(ret); return; }
      const st=document.getElementById('hudBuyStatus-'+f); btn.disabled=true; const old=btn.textContent; btn.textContent='CREATING ORDER...'; if(st) st.textContent='';
      const r=await api('/api/orders',{method:'POST', body:JSON.stringify({product_id:'prod_hud_'+f, device_input:{type:'hud', finger:f}})});
      if(r.status===401){ localStorage.removeItem('hefge_token'); localStorage.setItem('hefge_return_to',ret); location.href='/login.html?return='+encodeURIComponent(ret); return; }
      if(r.data && r.data.already_unlocked){ location.href=ret+'&payment=success'; return; }
      if(!r.data || !r.data.ok || !r.data.order){ btn.disabled=false; btn.textContent=old; if(st) st.textContent=(r.data&&r.data.error)||'Could not start HUD payment. Try again.'; return; }
      btn.textContent='CHOOSE PAYMENT BELOW'; window.hefgeShowPaymentChoice(r.data.order, 'hudPay-'+f);
    });
  }
  document.querySelectorAll('[data-hud-filter]').forEach(b=>b.onclick=()=>{ selected=b.getAttribute('data-hud-filter'); render(); });
  render();
  if(selected!=='all') setTimeout(()=>document.getElementById('hud-'+selected)?.scrollIntoView({behavior:'smooth',block:'start'}),250);
}

function boot(){
  hefgeHandlePayPalReturn();
  updateAuthBtn();
  const page=document.body.dataset.page;
  if(page==='home'||page==='packages') loadPacks();
  if(page==='customize') initCustomize();
  if(page==='login') initLogin();
  if(page==='register') initRegister();
  if(page==='account') initAccount();
  if(page==='admin') initAdmin();
  if(page==='hud') initHud();
  document.querySelectorAll('.bottomnav a').forEach(a=>{ if(a.getAttribute('href')===location.pathname) a.classList.add('active'); });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();

// Account page: add Download button to paid results (called from account.html inline if present, else no-op)
function hefgeRenderResultDownload(btn, settings, label){
  if(!btn) return; btn.onclick=()=>{ if(window.hefgeDownload) window.hefgeDownload(settings, label||'PAID'); else { const txt=JSON.stringify(settings,null,2); const blob=new Blob([txt],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='HEFGE-settings.txt'; a.click(); } };
}

// --- HEFGE PWA: Install App (Android + iPhone) ---
let hefgeDeferredPrompt=null;
window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); hefgeDeferredPrompt=e; const b=document.getElementById('installBanner'); if(b) b.style.display='block'; });
window.addEventListener('appinstalled', ()=>{ const b=document.getElementById('installBanner'); if(b) b.style.display='none'; });
function hefgeInstallSteps(){
  const p=hefgePlatform();
  if(p.isIOS) return 'On iPhone Safari: tap <b>Share</b> button → <b>Add to Home Screen</b> → turn on <b>Open as Web App</b> → tap <b>Add</b>. HEFGE icon will open like an app.';
  if(p.isAndroid) return 'On Android Chrome: tap <b>⋮ menu</b> → <b>Add to Home screen</b> → <b>Install</b>. Or download the APK for real native scan.';
  return 'Open HEFGE on your Android or iPhone browser, then use <b>Add to Home Screen / Install</b> from the browser menu.';
}
document.addEventListener('DOMContentLoaded', ()=>{
  const p=hefgePlatform();
  const banner=document.getElementById('installBanner');
  const ib=document.getElementById('installBtn');
  const hint=document.getElementById('installHint');
  const title=document.getElementById('installTitle');
  const text=document.getElementById('installText');
  if(banner && !p.isStandalone && !p.isNative && (p.isIOS || p.isAndroid)){
    banner.style.display='block';
    if(title) title.textContent=p.isIOS?'📱 INSTALL HEFGE ON IPHONE':'📱 INSTALL HEFGE AS AN APP';
    if(text) text.textContent=p.isIOS?'Add HEFGE to Home Screen. Opens like an app, same account and settings.':'Add to home screen — opens like an app.';
    if(ib) ib.textContent=p.isIOS?'HOW TO INSTALL':'INSTALL APP';
  }
  if(ib) ib.onclick=async()=>{
    if(hefgeDeferredPrompt){ hefgeDeferredPrompt.prompt(); const ch=await hefgeDeferredPrompt.userChoice; hefgeDeferredPrompt=null; if(ch.outcome==='accepted' && banner){ banner.style.display='none'; } }
    else if(hint){ hint.innerHTML=hefgeInstallSteps(); hint.style.display='block'; ib.textContent='SEE STEPS BELOW ↓'; }
  };
  // Manual phone list toggle
  const mt=document.getElementById('manualToggleBtn');
  if(mt) mt.onclick=()=>{ const w=document.getElementById('manualPhoneWrap'); if(w){ const show=w.style.display==='none'; w.style.display=show?'block':'none'; mt.textContent=show?'HIDE PHONE LIST':'SHOW PHONE LIST'; } };
  // Grip/Style change -> auto regenerate free if already generated
  ['grip','style'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.onchange=()=>{
      const prev=document.getElementById('preview');
      if(prev && prev.innerHTML.trim() && window.hefgeScan){
        const btn=document.getElementById('previewBtn');
        if(btn) btn.click();
      }
    };
  });
});

// --- Scan correction: user can fix screen size if estimate looks wrong ---
document.addEventListener('click', (e)=>{
  const b=e.target.closest('[data-fix-screen]');
  if(!b) return;
  const size=parseFloat(b.getAttribute('data-fix-screen'));
  const label=b.getAttribute('data-fix-label')||('~'+size+'"');
  if(window.hefgeScan){ window.hefgeScan.screen_estimated=size; window.hefgeScan.screen_inch=size; }
  const si=document.getElementById('screenInch'); if(si) si.value=size;
  const scr=document.querySelector('[data-scan-screen-val]');
  if(scr) scr.textContent=label+' — CORRECTED';
  const btn=document.getElementById('previewBtn'); if(btn) btn.click();
});

// --- Real Scan handlers ---
document.addEventListener('click', (e)=>{
  const sb=e.target.closest('.screen-confirm-btn');
  if(sb){
    const v=parseFloat(sb.getAttribute('data-screen')); const lbl=sb.getAttribute('data-label');
    window.hefgeConfirmedScreen=v; window.hefgeConfirmedScreenLabel=lbl;
    const si=document.getElementById('screenInch'); if(si) si.value=v;
    const msg=document.getElementById('screenConfirmMsg'); if(msg) msg.innerHTML='Current: <b style="color:#fff">'+esc(lbl)+' — you confirmed</b> — change it if your phone is smaller / bigger.';
    document.querySelectorAll('.screen-confirm-btn').forEach(b=>b.classList.add('btn-outline'));
    sb.classList.remove('btn-outline');
  }
  const pb=e.target.closest('#showPhoneListBtn');
  if(pb){ const w=document.getElementById('phoneListWrap'); if(w) w.style.display=w.style.display==='none'?'block':'none'; }
});
document.addEventListener('DOMContentLoaded', ()=>{
  const st=document.getElementById('startDragTestBtn'); if(st) st.onclick=()=>window.hefgeStartDragTest();
  const sk=document.getElementById('skipDragTestBtn'); if(sk) sk.onclick=()=>{ window.hefgeDragTest=null; const r=document.getElementById('dragTestResult'); if(r){ r.style.display='block'; r.innerHTML='<p class="muted">Skipped drag test — using Balanced. For a real calibration, do the drag test.</p>'; } const s=document.getElementById('dragTestStatus'); if(s) s.textContent='Skipped — using Balanced.'; };
  // Manual phone list wiring for new IDs
  const bs2=document.getElementById('brandSelect2'); const ms2=document.getElementById('modelSelect2');
  if(bs2 && typeof fillModels!=='undefined'){ /* fillModels uses old IDs, so copy options */ }
});

// --- Wire new phone list (brandSelect2/modelSelect2) ---
document.addEventListener('DOMContentLoaded', ()=>{
  const bs2=document.getElementById('brandSelect2'); const ms2=document.getElementById('modelSelect2'); const search2=document.getElementById('phoneSearch2');
  const map=window.HEFGE_PHONE_MAP||{};
  function brands(){ const s=new Set(); Object.values(map).forEach(p=>s.add(p.brand)); return [...s].sort(); }
  function fillBrands(){ if(!bs2) return; bs2.innerHTML='<option value="">Select brand…</option>'+brands().map(b=>`<option value="${b}">${b}</option>`).join(''); }
  function fillModels2(brand, q){
    if(!ms2) return; let list=Object.entries(map).filter(([k,p])=> (!brand||p.brand===brand) && (!q|| (p.brand+' '+p.model).toLowerCase().includes(q.toLowerCase())) );
    ms2.innerHTML='<option value="">Select model…</option>'+list.slice(0,100).map(([k,p])=>`<option value="${k}">${p.brand} ${p.model}</option>`).join('');
  }
  fillBrands();
  if(bs2) bs2.onchange=()=>fillModels2(bs2.value,'');
  if(search2) search2.oninput=()=>fillModels2('', search2.value);
  const useBtn=document.getElementById('useManualPhoneBtn');
  if(useBtn) useBtn.onclick=()=>{
    const k=ms2?.value; const p=map[k]; if(!p){ alert('Pick a model first'); return; }
    const manu=document.getElementById('manu'); if(manu) manu.value=p.brand+' '+p.model;
    const mdl=document.getElementById('model'); if(mdl) mdl.value=p.model;
    const ramEl=document.getElementById('ram'); if(ramEl) ramEl.value=p.ram;
    const rf=document.getElementById('refresh'); if(rf) rf.value=p.refresh;
    const sc=document.getElementById('screenInch'); if(sc) sc.value=p.screen;
    // Also set confirmed screen from DB
    window.hefgeConfirmedScreen=p.screen; window.hefgeConfirmedScreenLabel=(p.screen>=6.8?'Large (~'+p.screen+'")':p.screen<=6.4?'Small (~'+p.screen+'")':'Normal (~'+p.screen+'")');
    const msg=document.getElementById('screenConfirmMsg'); if(msg) msg.innerHTML='Current: <b style="color:#fff">'+window.hefgeConfirmedScreenLabel+' — from phone list</b>';
    alert('Using '+p.brand+' '+p.model+' — now do drag test + generate.');
  };
  // Manu typing -> keep model in sync
  const manuEl=document.getElementById('manu'); if(manuEl) manuEl.oninput=()=>{ const mdl=document.getElementById('model'); if(mdl) mdl.value=manuEl.value; };
});
