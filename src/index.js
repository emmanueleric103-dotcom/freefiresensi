// HEFGE Sensitivity Lab - Worker v34 PAID HUD PER FINGER + PAYSTACK
// FIX: login and /api/orders now use ONE token format. Old tokens with id / user_id / sub all accepted.
// Exp accepted in seconds OR milliseconds. No D1 wipe. No auto-migrate.
const HEFGE_APP_VERSION='1.2.0'; const HEFGE_APP_BUILD=12; const HEFGE_MIN_VERSION='1.0.0'; const HEFGE_APK_URL='https://github.com/emmanueleric103-dotcom/freefiresensi/releases/latest/download/hefge-debug.apk'; const HEFGE_CHANGELOG=['Real native scan - now reads your real phone model, screen inches, RAM, refresh rate','Permission sheet before scan - you approve before we read your phone','Compound engine v5 - per-user, per-phone sensitivity, never the same','Pro > Standard > Free - Pro gets full hardware + drag + fine tuning','Download page + outdated warning in app','REGENERATE ₦200 - fix old sensitivity that stopped working','PRO is ₦500 only - Standard removed','PayPal international checkout - PRO $1.00 / REGENERATE $0.59'];
const HEFGE_ROBOTS_TXT = "User-agent: *\nAllow: /\nAllow: /api/app/version\nDisallow: /api/\n\nSitemap: https://freefiresensitivity.hefge.cloud/sitemap.xml\n";
const HEFGE_SITEMAP_XML = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://freefiresensitivity.hefge.cloud/</loc><lastmod>2026-12-26</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/customize</loc><lastmod>2026-12-26</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/hud</loc><lastmod>2026-12-30</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/packages</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/regenerate</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/free-fire-sensitivity-calculator</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/best-free-fire-sensitivity-android</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/free-fire-headshot-settings</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/free-fire-sensitivity-4gb-ram-headshot</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/free-fire-sensitivity-infinix-hot</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/free-fire-sensitivity-guide</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/download</loc><lastmod>2026-12-26</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/faq</loc><lastmod>2026-12-26</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/about</loc><lastmod>2026-12-26</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/privacy</loc><lastmod>2026-12-26</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/terms</loc><lastmod>2026-12-26</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>\n  <url><loc>https://freefiresensitivity.hefge.cloud/contact</loc><lastmod>2026-12-26</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>\n</urlset>\n";
const HEFGE_ADS_TXT = "google.com, pub-6373216794790278, DIRECT, f08c47fec0942fa0\n";
function contentTypeFor(p){ if(p.endsWith('.html')) return 'text/html; charset=utf-8'; if(p.endsWith('.js')) return 'application/javascript; charset=utf-8'; if(p.endsWith('.css')) return 'text/css; charset=utf-8'; if(p.endsWith('.xml')) return 'application/xml; charset=utf-8'; if(p.endsWith('.txt')) return 'text/plain; charset=utf-8'; if(p.endsWith('.json')) return 'application/json; charset=utf-8'; if(p.endsWith('.svg')) return 'image/svg+xml'; return 'application/octet-stream'; }
function cleanToFile(path){ const map={'/':'index.html','/login':'login.html','/register':'register.html','/customize':'customize.html','/hud':'hud.html','/free-fire-hud-code':'hud.html','/packages':'packages.html','/account':'account.html','/admin':'admin.html','/faq':'faq.html','/privacy':'privacy.html','/terms':'terms.html','/about':'about.html','/contact':'contact.html','/free-fire-sensitivity-calculator':'free-fire-sensitivity-calculator.html','/best-free-fire-sensitivity-android':'best-free-fire-sensitivity-android.html','/free-fire-headshot-settings':'free-fire-headshot-settings.html','/free-fire-sensitivity-guide':'free-fire-sensitivity-guide.html','/adjust':'adjust.html','/regenerate':'regenerate.html','/download':'download.html','/app':'download.html'}; if(map[path]) return map[path]; if(path.startsWith('/')) return path.slice(1); return path; }

const HEFGE_NOINDEX_FILES=new Set(['login.html','register.html','account.html','admin.html','adjust.html']);
function withSearchHeaders(res,path,file){
  try{
    if(!HEFGE_NOINDEX_FILES.has(file)) return res;
    const headers=new Headers(res.headers);
    headers.set('X-Robots-Tag','noindex, nofollow');
    return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
  }catch(e){ return res; }
}
async function serveStatic(request, env, url, path){
  const file = cleanToFile(path);
  try{ if(env.ASSETS){ let res = await env.ASSETS.fetch(request); if(res.status!==404) return withSearchHeaders(res,path,file); if(!path.endsWith('.html') && file.endsWith('.html')){ const r2 = new Request(new URL('/'+file, url.origin), request); const res2 = await env.ASSETS.fetch(r2); if(res2.status!==404) return withSearchHeaders(res2,path,file); } } }catch(e){}
  try{ if(env.__STATIC_CONTENT){ let manifest={}; try{ manifest = JSON.parse(env.__STATIC_CONTENT_MANIFEST||'{}'); }catch(e){} const key = manifest[file] || file; let data = await env.__STATIC_CONTENT.get(key, 'arrayBuffer'); if(!data && key!==file) data = await env.__STATIC_CONTENT.get(file, 'arrayBuffer'); if(data){ const headers={'Content-Type': contentTypeFor(file), 'Cache-Control':'public, max-age=3600'}; if(HEFGE_NOINDEX_FILES.has(file)) headers['X-Robots-Tag']='noindex, nofollow'; return new Response(data, {status:200, headers}); } } }catch(e){}
  return null;
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url); const path = url.pathname;
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors() });
    if (path==='/robots.txt') return new Response(HEFGE_ROBOTS_TXT, {status:200, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=3600'}});
    if (path==='/ads.txt') return new Response(HEFGE_ADS_TXT, {status:200, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=3600'}});
    if (path==='/sitemap.xml') return new Response(HEFGE_SITEMAP_XML, {status:200, headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'}});
    if (path.startsWith('/api/')) { try { return await handleApi(request, env, url); } catch(e){ return json({ok:false, error:'Server error: '+e.message}, 500); } }
    if(path==='/api/health' || path==='/health'){ return json({ok:true, worker:'freefiresensi', has_assets: !!env.ASSETS, has_kv: !!env.__STATIC_CONTENT, has_db: !!env.DB, time: new Date().toISOString()}); }
    if((request.method==='GET' || request.method==='HEAD') && path.endsWith('.html')){
      const cleanPath = path==='/index.html' ? '/' : path.slice(0,-5);
      return Response.redirect(url.origin+cleanPath+url.search,301);
    }
    try{ const s = await serveStatic(request, env, url, path); if(s) return s; }catch(e){}
    const safePath = String(path).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>404 — Page Not Found | HEFGE Sensitivity Lab</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/styles.css?v=35"></head><body><main class="wrap" style="padding:64px 18px;max-width:600px"><div class="panel"><div class="kicker">ERROR // 404</div><h1 style="font-size:36px;margin:10px 0">Page not found</h1><p class="muted">We could not find <code>'+safePath+'</code> on HEFGE Sensitivity Lab.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><a class="btn" href="/">Go to Home</a><a class="btn btn-outline" href="/customize">Customize Sensitivity</a><a class="btn btn-outline" href="/packages">Packages</a></div></div></main></body></html>', {status:404, headers:{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex, nofollow'}});
  }
};
function cors(){ return {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization'}; }
function json(obj, status=200){ return new Response(JSON.stringify(obj), {status, headers:{'Content-Type':'application/json', 'X-Robots-Tag':'noindex, nofollow', ...cors()}}); }
function b64urlEncode(buf){ let s=''; const b=new Uint8Array(buf); for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function b64urlDecode(str){ str=str.replace(/-/g,'+').replace(/_/g,'/'); while(str.length%4) str+='='; const bin=atob(str); const out=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i); return out; }
async function hmacKey(secret){ return crypto.subtle.importKey('raw', new TextEncoder().encode(secret||'hefge-dev-secret'), {name:'HMAC', hash:'SHA-256'}, false, ['sign','verify']); }
// ONE sign function for customer + admin
async function signJWT(payload, secret){
  const header={alg:'HS256',typ:'JWT'};
  const now=Math.floor(Date.now()/1000);
  const full={...payload, iat:now, exp: payload.exp || (now + 7*24*3600)};
  const enc = (o)=> b64urlEncode(new TextEncoder().encode(JSON.stringify(o)));
  const data = enc(header)+'.'+enc(full);
  const key=await hmacKey(secret);
  const sig=await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return data+'.'+b64urlEncode(sig);
}
// ONE verify function - accepts id / user_id / sub, exp in sec OR ms
async function verifyJWT(token, secret){
  try{
    if(!token) return null;
    token=String(token).trim().replace(/^Bearer\s+/i,'');
    const parts=token.split('.'); if(parts.length!==3) return null;
    const key=await hmacKey(secret);
    const data=parts[0]+'.'+parts[1];
    const sig=b64urlDecode(parts[2]);
    const ok=await crypto.subtle.verify('HMAC', key, sig, new TextEncoder().encode(data));
    if(!ok) return null;
    const payload=JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
    let exp=payload.exp; if(!exp) return payload; // no exp = accept
    if(exp>1e12) exp=Math.floor(exp/1000); // ms -> sec
    if(exp < Math.floor(Date.now()/1000)) return null; // expired
    return payload;
  }catch{ return null; }
}
function uidFromPayload(p){ if(!p) return null; return p.user_id || p.id || p.sub || p.userId || p.customer_id || null; }
async function hashPassword(password){
  // Returns {hash, salt} for 2-column schema: password_hash + password_salt
  // Salt stored as base64url, hash as base64url (PBKDF2 60000, SHA-256)
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const key=await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2', salt, iterations:60000, hash:'SHA-256'}, key, 256);
  return {hash: b64urlEncode(bits), salt: b64urlEncode(salt)};
}
async function hashPasswordLegacyString(password){
  // For code paths that still expect a single string (not used for DB now)
  const {hash, salt} = await hashPassword(password);
  return `pbkdf2$60000$${salt}$${hash}`;
}
// --- PASSWORD: backward-compatible verify ---
// Old accounts: salt:hash, salt.hash, salt$hash (hex or base64, 60k / 100k / 120k iterations)
// New accounts: pbkdf2$60000$salt$hash (base64url)
// This tries ALL of them. If any matches, login succeeds and we migrate to new format.
function hexToBytes(hex){ hex=hex.trim(); const out=new Uint8Array(hex.length/2); for(let i=0;i<out.length;i++) out[i]=parseInt(hex.substr(i*2,2),16); return out; }
function bytesToHex(b){ return Array.from(b).map(x=>x.toString(16).padStart(2,'0')).join(''); }
function tryB64(s){ try{ // base64url or base64 -> bytes
  s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='='; const bin=atob(s); const out=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i); return out;
}catch{ return null; } }
function isHex(s){ return /^[0-9a-fA-F]+$/.test(s) && s.length%2===0; }
async function pbkdf2Bytes(password, saltBytes, iterations){
  const key=await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2', salt: saltBytes, iterations, hash:'SHA-256'}, key, 256);
  return new Uint8Array(bits);
}
async function sha256Hex(password){
  const h=await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return bytesToHex(new Uint8Array(h));
}

function getPaystackSecret(env){ return env.PAYSTACK_LIVE_SECRET_KEY || env.PAYSTACK_SECRET_KEY || env.PAYSTACK_LIVE_SECRET || env.PAYSTACK_SECRET || env.PAYSTACK_LIVE || env.PAYSTACK_KEY || ''; }
function getPaystackPublic(env){ return env.PAYSTACK_LIVE_PUBLIC_KEY || env.PAYSTACK_PUBLIC_KEY || env.PAYSTACK_LIVE_PUBLIC || env.PAYSTACK_PUBLIC || env.PAYSTACK_LIVE || ''; }

// ===== v21 PAYPAL (server-side Orders v2) =====
// Browser only receives Client ID + PayPal order ID. Secret stays in Cloudflare.
// Server sets USD price, captures on server, verifies amount/currency/custom_id before unlock.
function paypalEnvName(env){ return String(env.PAYPAL_ENV||'live').toLowerCase()==='sandbox' ? 'sandbox' : 'live'; }
function paypalBase(env){ return paypalEnvName(env)==='sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com'; }
function paypalConfigured(env){ return !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_SECRET); }
async function paypalAccessToken(env){
  if(!paypalConfigured(env)) throw new Error('PayPal not configured on Worker');
  const res=await fetch(paypalBase(env)+'/v1/oauth2/token', {method:'POST', headers:{Authorization:'Basic '+btoa(env.PAYPAL_CLIENT_ID+':'+env.PAYPAL_SECRET), 'Content-Type':'application/x-www-form-urlencoded'}, body:'grant_type=client_credentials'});
  const data=await res.json().catch(()=>({}));
  if(!res.ok || !data.access_token) throw new Error(data.error_description || data.error || 'PayPal authentication failed');
  return data.access_token;
}
async function paypalApi(env, path, options){
  options=options||{};
  const token=await paypalAccessToken(env);
  const headers={Authorization:'Bearer '+token, 'Content-Type':'application/json', Prefer:'return=representation'};
  if(options.requestId) headers['PayPal-Request-Id']=options.requestId;
  const res=await fetch(paypalBase(env)+path, {method:options.method||'GET', headers, body:options.data?JSON.stringify(options.data):undefined});
  const data=await res.json().catch(()=>({}));
  return {status:res.status, ok:res.ok, data};
}
function paypalError(data, fallback){
  try{
    const issue=data && data.details && data.details[0];
    return (issue && (issue.description || issue.issue)) || (data && (data.message || data.error_description || data.error)) || fallback;
  }catch(e){ return fallback; }
}
let hefgePaymentColumnsReady=false;
async function ensurePaymentColumns(env){
  if(hefgePaymentColumnsReady || !env.DB) return;
  const cols=[
    'ALTER TABLE orders ADD COLUMN paystack_reference TEXT',
    'ALTER TABLE orders ADD COLUMN payment_provider TEXT',
    'ALTER TABLE orders ADD COLUMN payment_currency TEXT',
    'ALTER TABLE orders ADD COLUMN payment_amount_cents INTEGER',
    'ALTER TABLE orders ADD COLUMN paypal_order_id TEXT',
    'ALTER TABLE orders ADD COLUMN paypal_capture_id TEXT',
    'ALTER TABLE orders ADD COLUMN paid_at TEXT'
  ];
  for(const sql of cols){ try{ await env.DB.prepare(sql).run(); }catch(e){} }
  hefgePaymentColumnsReady=true;
}
async function ensurePaidResult(env, order){
  if(hudFingerForProduct(order.product_id)) return; // HUD unlock is the code on /hud, not a sensitivity result
  let existing=null;
  try{ existing=await env.DB.prepare('SELECT id FROM generated_results WHERE order_id=?').bind(order.id).first(); }catch(e){}
  if(!existing){ try{ existing=await env.DB.prepare('SELECT id FROM results WHERE order_id=?').bind(order.id).first(); }catch(e){} }
  if(existing) return;
  const input=order.device_input_json?JSON.parse(order.device_input_json):{};
  const settings=order.product_id==='prod_regenerate'?calcRegenerate(input):calcEngine(input, order.product_id==='prod_pro'?'pro':'standard');
  const rid=genId('res');
  try{
    await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v4.0', new Date().toISOString()).run();
  }catch(e1){
    try{
      await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)')
        .bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v4.0', new Date().toISOString()).run();
    }catch(e2){}
  }
}
async function markOrderPaid(env, order, details){
  details=details||{};
  await ensurePaymentColumns(env);
  if(order.status!=='paid'){
    await env.DB.prepare('UPDATE orders SET status=?, payment_provider=?, payment_currency=?, payment_amount_cents=?, paypal_order_id=?, paypal_capture_id=?, paid_at=? WHERE id=?')
      .bind('paid', details.provider||order.payment_provider||null, details.currency||order.payment_currency||null,
        details.amount_cents!=null?details.amount_cents:(order.payment_amount_cents!=null?order.payment_amount_cents:null),
        details.paypal_order_id||order.paypal_order_id||null, details.paypal_capture_id||order.paypal_capture_id||null,
        new Date().toISOString(), order.id).run();
    order={...order, status:'paid', payment_provider:details.provider||order.payment_provider, payment_currency:details.currency||order.payment_currency,
      payment_amount_cents:details.amount_cents!=null?details.amount_cents:order.payment_amount_cents,
      paypal_order_id:details.paypal_order_id||order.paypal_order_id, paypal_capture_id:details.paypal_capture_id||order.paypal_capture_id};
  }
  await ensurePaidResult(env, order);
  return order;
}
function verifyPayPalCapture(data, order, expectedUsd){
  const unit=data && data.purchase_units && data.purchase_units[0];
  const capture=unit && unit.payments && unit.payments.captures && unit.payments.captures[0];
  if(!unit || !capture) return {ok:false, error:'PayPal capture not found. Payment not unlocked.'};
  if(unit.custom_id!==order.id && unit.reference_id!==order.id) return {ok:false, error:'PayPal order does not match this HEFGE order.'};
  if(capture.status!=='COMPLETED') return {ok:false, pending:capture.status==='PENDING', error:'PayPal payment is '+String(capture.status||'not completed')+'. Not unlocked yet.'};
  const amt=capture.amount||{};
  if(amt.currency_code!=='USD' || Number(amt.value)!==Number(expectedUsd)) return {ok:false, error:'PayPal amount/currency mismatch. Not unlocked.'};
  return {ok:true, capture};
}
function getAdminToken(env){ return env.ADMIN_SETUP_TOKEN || env.ADMIN_SETUP || ''; }
async function verifyPassword(password, stored, storedSalt){
  try{
    if(!stored) return false;
    stored=String(stored).trim();
    // CASE A - CURRENT DB: 2 columns. stored = hash (base64url), storedSalt = salt (base64url)
    // Old code ignored storedSalt, so it compared hash alone and ALWAYS returned false.
    // That is why Register worked (no verify) but Login after Sign Out always said Wrong Password.
    if(storedSalt){
      const saltStr=String(storedSalt).trim();
      let saltBytes=null;
      if(/^[0-9a-fA-F]{32}$/.test(saltStr)) saltBytes=hexToBytes(saltStr);
      else saltBytes=tryB64(saltStr);
      if(!saltBytes) saltBytes=new TextEncoder().encode(saltStr);
      for(const it of [60000, 100000, 120000, 10000]){
        const derived=await pbkdf2Bytes(password, saltBytes, it);
        if(b64urlEncode(derived)===stored) return true;
        try{ const std=btoa(String.fromCharCode(...derived)); if(std===stored) return true; }catch{}
        if(bytesToHex(derived)===stored.toLowerCase()) return true;
      }
      // Fallback: salt was stored as raw string, not base64
      for(const it of [60000, 120000]){
        const derived=await pbkdf2Bytes(password, new TextEncoder().encode(saltStr), it);
        if(b64urlEncode(derived)===stored) return true;
        if(bytesToHex(derived)===stored.toLowerCase()) return true;
      }
      return false;
    }
    // CASE B - OLD: single combined string in password_hash, salt column empty
    if(stored.startsWith('pbkdf2$')){
      const parts=stored.split('$');
      if(parts.length===4){
        const iterations=parseInt(parts[1])||60000;
        const saltBytes=tryB64(parts[2]);
        if(saltBytes){
          const derived=await pbkdf2Bytes(password, saltBytes, iterations);
          return b64urlEncode(derived)===parts[3];
        }
      }
    }
    let sep=null;
    if(stored.includes(':')) sep=':';
    else if(stored.includes('.') && !stored.startsWith('pbkdf2')) sep='.';
    else if(stored.split('$').length===2 && !stored.startsWith('pbkdf2')) sep='$';
    if(sep){
      const [saltStr, hashStr]=stored.split(sep);
      if(saltStr && hashStr){
        let saltBytes=null;
        if(isHex(saltStr)) saltBytes=hexToBytes(saltStr);
        else saltBytes=tryB64(saltStr);
        if(saltBytes){
          for(const it of [60000, 100000, 120000, 10000]){
            const derived=await pbkdf2Bytes(password, saltBytes, it);
            const derivedHex=bytesToHex(derived);
            const derivedB64=b64urlEncode(derived);
            try{ const derivedB64Std=btoa(String.fromCharCode(...derived)); if(hashStr===derivedHex || hashStr===derivedB64 || hashStr===derivedB64Std || hashStr===derivedHex.toUpperCase()) return true; }catch{}
            if(hashStr===derivedHex || hashStr===derivedB64) return true;
          }
          for(const it of [60000, 120000]){
            const derived=await pbkdf2Bytes(password, new TextEncoder().encode(saltStr), it);
            if(bytesToHex(derived)===hashStr || b64urlEncode(derived)===hashStr) return true;
          }
          const h1=await sha256Hex(password+saltStr);
          const h2=await sha256Hex(saltStr+password);
          if(h1===hashStr.toLowerCase() || h2===hashStr.toLowerCase()) return true;
        }
      }
    }
    if(/^[0-9a-fA-F]{64}$/.test(stored)){
      const h=await sha256Hex(password);
      if(h===stored.toLowerCase()) return true;
    }
    if(stored.length>50 && !stored.includes('$') && !stored.includes(':')){
      const all=tryB64(stored);
      if(all && all.length>=48){
        const saltBytes=all.slice(0,16); const hashBytes=all.slice(16,48);
        for(const it of [60000, 120000]){
          const derived=await pbkdf2Bytes(password, saltBytes, it);
          if(bytesToHex(derived)===bytesToHex(hashBytes)) return true;
        }
      }
    }
    return false;
  }catch(e){ return false; }
}
function genId(prefix){ return prefix+'_'+Math.random().toString(36).slice(2,10)+Date.now().toString(36); }
async function getCustomer(request, env, bodyToken){
  // Accept token from header OR body.token (Cloudflare / proxies sometimes strip headers)
  let tok = request.headers.get('Authorization') || '';
  if(tok.startsWith('Bearer ')) tok=tok.slice(7);
  if(!tok && bodyToken) tok=bodyToken;
  if(!tok){
    const auth = request.headers.get('authorization') || '';
    if(auth.startsWith('Bearer ')) tok=auth.slice(7);
  }
  if(!tok) return {user:null, payload:null, reason:'no-token'};
  const payload=await verifyJWT(tok, env.JWT_SECRET);
  if(!payload) return {user:null, payload:null, reason:'invalid-or-expired'};
  const uid=uidFromPayload(payload);
  if(!uid) return {user:null, payload, reason:'no-user-id-in-token'};
  await ensureUserSeen(env);
  const user=await env.DB.prepare('SELECT id, email, display_name, created_at, last_seen_at, password_changed_at FROM users WHERE id=?').bind(uid).first();
  if(!user) return {user:null, payload, reason:'user-not-in-db'};
  if(user.password_changed_at && payload.iat && Number(payload.iat) < Math.floor(Date.parse(user.password_changed_at)/1000)) return {user:null, payload, reason:'password-changed'};
  return {user, payload, reason:'ok'};
}
async function getAdmin(request, env){
  let tok=request.headers.get('Authorization')||''; if(tok.startsWith('Bearer ')) tok=tok.slice(7);
  if(!tok) return null;
  const payload=await verifyJWT(tok, env.JWT_SECRET);
  if(!payload) return null;
  const uid=uidFromPayload(payload);
  if(!uid) return null;
  const admin=await env.DB.prepare('SELECT id, email, role FROM admin_users WHERE id=?').bind(uid).first();
  return admin;
}
// ===== HEFGE ENGINE v4.0 =====
// TRUTH: Higher FPS = stronger grip = faster effective swipe. So raw must go DOWN when FPS goes UP, or Pro overshoots.
// Better != higher. Pro = faster flick + STEADIER scope. Pro scope is 2-3% LOWER than Standard for less recoil, Free Look higher for awareness.
// DPI never 600+. Real Free Fire DPI sweet spot is 400-480. Above 500, small shake = big miss.
function calcEngine(input, tier){
  tier = (tier||input.tier||'standard').toLowerCase();
  if(tier==='basic') tier='standard';
  const clamp=(v,lo,hi)=>Math.max(lo, Math.min(hi, Math.round(v)));
  const clamp200=(v)=>clamp(v,0,200);
  const native = input.native_scan||input.native||null;
  const nativeBrand = native ? String(native.brand||native.manufacturer||'') : '';
  const nativeModel = native ? String(native.model||'') : '';
  const nativeScreen = native ? parseFloat(native.screenInch||native.screen_inch||0)||0 : 0;
  const nativeRam = native ? parseFloat(native.totalRamGB||native.ram_gb||native.ram||0)||0 : 0;
  const nativeRefresh = native ? parseInt(native.refreshRate||native.refresh||0)||0 : 0;
  const nativeCores = native ? parseInt(native.cpuCores||native.cpu_cores||0)||0 : 0;
  const nativeDpi = native ? parseInt(native.densityDpi||native.density_dpi||0)||0 : 0;
  const nativeW = native ? parseInt(native.widthPixels||0)||0 : 0;
  const nativeH = native ? parseInt(native.heightPixels||0)||0 : 0;
  const brand0 = String(input.manufacturer||input.brand||'').trim();
  const model0 = String(input.model||'').trim();
  const brand = brand0 || nativeBrand;
  const model = model0 || nativeModel;
  const screenRaw = parseFloat(input.screen_inch||input.screen||input.screen_size||0)||0;
  let speedRaw = String(input.phone_speed||input.phoneSpeed||'').toLowerCase();
  if(!speedRaw){
    const fpsN = parseInt(input.frame_rate||input.fps||60)||60;
    const cond = String(input.phone_condition||input.condition||'').toLowerCase();
    const pt = parseInt(input.phone_tier||input.chipset_tier||3)||3;
    if(cond.includes('lag')||cond.includes('overheat')||fpsN<=30||pt<=1) speedRaw='laggy';
    else if(fpsN>=120||pt>=5) speedRaw='smooth';
    else speedRaw='normal';
  }
  if(speedRaw.includes('lag')||speedRaw.includes('slow')||speedRaw.includes('low')) speedRaw='laggy';
  else if(speedRaw.includes('smooth')||speedRaw.includes('fast')||speedRaw.includes('high')) speedRaw='smooth';
  else speedRaw='normal';
  let screenLabel = String(input.screen_size_label||input.screenSize||'').toLowerCase();
  let screen = screenRaw||6.6;
  if(input.screen_size_label==='small'||input.screenSize==='small') screen=6.2;
  else if(input.screen_size_label==='large'||input.screenSize==='large') screen=6.9;
  else if(input.screen_size_label==='normal'||input.screenSize==='normal') screen=6.6;
  if(nativeScreen && Math.abs(nativeScreen-(screenRaw||6.6))>0.01) screen=nativeScreen;
  if(screen<=6.3) screenLabel='small'; else if(screen>=6.8) screenLabel='large'; else screenLabel='normal';
  // --- AUTO-SCAN v7: measured phone data overrides guess when present ---
  const autoScan = input.auto_scan||null;
  const scanRefresh = parseInt(input.scan_refresh_measured|| (autoScan&&autoScan.refresh_measured) || 0)||0;
  const scanRam = parseFloat((autoScan&&autoScan.ram_gb)|| input.scan_ram || 0)||0;
  const scanCores = parseInt((autoScan&&autoScan.cpu_cores)|| input.scan_cpu_cores || 0)||0;
  const scanGpu = String((autoScan&&autoScan.gpu)|| input.scan_gpu || '').toLowerCase();
  const scanScreen = parseFloat((autoScan&&autoScan.screen_estimated)|| input.scan_screen_estimated || 0)||0;
  let scanAdj = 0; const scanNotes=[];
  if(scanScreen && (!screenRaw || screenRaw===6.6 || Math.abs(scanScreen-screenRaw)>0.6)){
    screen = scanScreen; if(screen<=6.3) screenLabel='small'; else if(screen>=6.8) screenLabel='large'; else screenLabel='normal';
    scanNotes.push('Auto-Scan: screen estimated '+scanScreen+'\" from pixels — used for calculation.');
  }
  if(scanRefresh>=120){ scanAdj+=-2; scanNotes.push('Auto-Scan: measured 120Hz — smoother screen, -2 General to keep control.'); }
  else if(scanRefresh===90){ scanAdj+=-1; scanNotes.push('Auto-Scan: measured 90Hz — -1 General.'); }
  if(scanRam && scanRam<=3){ scanAdj+=-3; scanNotes.push('Auto-Scan: low RAM ('+scanRam+'GB) — phone can lag, -3 General for stability.'); if(speedRaw==='normal') speedRaw='laggy'; }
  else if(scanRam>=8){ scanAdj+=1; scanNotes.push('Auto-Scan: '+scanRam+'GB RAM — strong phone, +1 General.'); }
  if(scanCores && scanCores<=4){ scanAdj+=-2; scanNotes.push('Auto-Scan: '+scanCores+' CPU cores — weaker chip, -2 General.'); }
  if(scanGpu.includes('mali-g52')||scanGpu.includes('adreno 610')||scanGpu.includes('powervr ge8320')){ scanAdj+=-2; scanNotes.push('Auto-Scan: low-end GPU — -2 General for stability.'); }


  // --- COMPOUND ENGINE v5: per-user per-phone, never same ---
  const scanRamV = scanRam || nativeRam || 0;
  const scanRefreshV = scanRefresh || nativeRefresh || 0;
  const scanCoresV = scanCores || nativeCores || 0;
  const dragObj = input.drag_test||input.drag||null;
  const dragMsV = dragObj ? (parseFloat(dragObj.avg_ms||dragObj.avgTime||dragObj.avg||0)||0) : (parseFloat(input.drag_ms||0)||0);
  let hwAdjC={general:0, red_dot:0, scope_2x:0, scope_4x:0, sniper:0, free_look:0}; const hwNotesC=[];
  if(scanRamV){ if(scanRamV<=3){ hwAdjC.general+=-4; hwNotesC.push('RAM '+scanRamV+'GB (real) - low RAM, -4 General.'); } else if(scanRamV>=12){ hwAdjC.general+=3; hwNotesC.push('RAM '+scanRamV+'GB (real) - +3 General.'); } else if(scanRamV>=8){ hwAdjC.general+=2; hwNotesC.push('RAM '+scanRamV+'GB (real) - +2 General.'); } }
  if(scanRefreshV){ if(scanRefreshV>=120){ hwAdjC.general+=-4; hwNotesC.push('Refresh '+scanRefreshV+'Hz (real) - -4 General.'); } else if(scanRefreshV>=90){ hwAdjC.general+=-2; hwNotesC.push('Refresh 90Hz (real) - -2 General.'); } }
  if(nativeDpi && nativeDpi>=480) hwAdjC.general+=-2;
  if(scanCoresV && scanCoresV<=4) hwAdjC.general+=-3;
  let dragAdjV=0; if(dragMsV){ if(dragMsV<300) dragAdjV=-3; else if(dragMsV<500) dragAdjV=-1; else if(dragMsV>900) dragAdjV=3; else if(dragMsV>700) dragAdjV=2; }
  const fingerprintV = String(input.device_fingerprint||input.device_id||input.user_id||input.user_email||'anon').trim();
  const seedStrV = fingerprintV+'|'+String(brand).toLowerCase()+'|'+String(model).toLowerCase()+'|'+screen.toFixed(1)+'|'+scanRamV+'|'+scanRefreshV+'|'+String(input.grip||'')+'|'+String(input.play_style||input.style||'')+'|'+dragMsV+'|'+nativeW+'x'+nativeH;
  let hV=2166136261; for(let i=0;i<seedStrV.length;i++){ hV^=seedStrV.charCodeAt(i); hV=Math.imul(hV,16777619); } hV>>>=0;
  const KEYS_V=['general','red_dot','scope_2x','scope_4x','sniper','free_look']; const compoundV={}; KEYS_V.forEach((k,idx)=>{ compoundV[k]=((hV + idx*37 + idx*idx*11) % 11)-5; });

  const gripRaw = String(input.grip||'').toLowerCase();
  const fingers = parseInt(input.fingers|| (gripRaw.includes('5')?5: gripRaw.includes('4')?4: gripRaw.includes('3')?3: 2))||2;
  const gyroOn = (String(input.gyro||'').toLowerCase()==='on' || input.gyro_enabled===true || gripRaw.includes('gyro'));
  let grip='thumb2';
  if(gripRaw.includes('gyro') && gripRaw.includes('claw')) grip='gyroClaw';
  else if(gripRaw.includes('gyro')) grip='gyroThumb';
  else if(gripRaw.includes('5')||fingers>=5) grip='claw5';
  else if(gripRaw.includes('4')||fingers>=4) grip='claw4';
  else if(gripRaw.includes('3')||fingers===3) grip='claw3';
  else grip='thumb2';
  const playStyle = String(input.play_style||input.style||'balanced').toLowerCase();
  const ANCHOR = {general:182, red_dot:176, scope_2x:162, scope_4x:144, sniper:88, free_look:135};
  const SPEED = {
    laggy:  {general:8, red_dot:7, scope_2x:5, scope_4x:4, sniper:2, free_look:4},
    normal: {general:0, red_dot:0, scope_2x:0, scope_4x:0, sniper:0, free_look:0},
    smooth: {general:-6, red_dot:-5, scope_2x:-4, scope_4x:-3, sniper:-2, free_look:-3}
  };
  const SCREEN = {
    small: {general:4, red_dot:4, scope_2x:3, scope_4x:3, sniper:2, free_look:3},
    normal:{general:0, red_dot:0, scope_2x:0, scope_4x:0, sniper:0, free_look:0},
    large: {general:-4, red_dot:-4, scope_2x:-3, scope_4x:-3, sniper:-2, free_look:-3}
  };
  const GRIP = {
    thumb2:   {general:6, red_dot:4, scope_2x:3, scope_4x:2, sniper:0, free_look:2},
    claw3:    {general:2, red_dot:1, scope_2x:1, scope_4x:0, sniper:0, free_look:1},
    claw4:    {general:0, red_dot:0, scope_2x:0, scope_4x:0, sniper:0, free_look:0},
    claw5:    {general:-2, red_dot:-2, scope_2x:-1, scope_4x:-1, sniper:0, free_look:0},
    gyroThumb:{general:-6, red_dot:-5, scope_2x:-4, scope_4x:-3, sniper:-4, free_look:-2},
    gyroClaw: {general:-8, red_dot:-7, scope_2x:-5, scope_4x:-4, sniper:-5, free_look:-2}
  };
  const STYLE = {
    rusher:  {general:6, red_dot:4, scope_2x:2, scope_4x:0, sniper:-6, free_look:4},
    balanced:{general:0, red_dot:0, scope_2x:0, scope_4x:0, sniper:0, free_look:0},
    sniper:  {general:-5, red_dot:-4, scope_2x:-2, scope_4x:-2, sniper:-6, free_look:8},
    support: {general:-2, red_dot:-1, scope_2x:2, scope_4x:4, sniper:2, free_look:4}
  };
  const pickStyle = playStyle.includes('rush')?'rusher': playStyle.includes('sniper')?'sniper': playStyle.includes('support')?'support':'balanced';
  const sA = SPEED[speedRaw], scA = SCREEN[screenLabel], gA = GRIP[grip], stA = STYLE[pickStyle];
  const total = (k)=> sA[k]+scA[k]+gA[k]+stA[k];
  const CAPS = {general:196, red_dot:190, scope_2x:180, scope_4x:168, sniper:112, free_look:155};
  const FLOORS = {general:160, red_dot:155, scope_2x:145, scope_4x:130, sniper:65, free_look:115};
  if(tier==='free'){
    let out={};
    for(const k of Object.keys(ANCHOR)) out[k]=clamp(ANCHOR[k] + total(k)*0.5 - 10 + compoundV[k]*0.5, FLOORS[k]-8, CAPS[k]);
    return {general:out.general, red_dot:out.red_dot, scope_2x:out.scope_2x, scope_4x:out.scope_4x, sniper:out.sniper, free_look:out.free_look,
      fire_button_size:50, dpi_recommended:430, gyro_sensitivity: gyroOn?80:0, gyro_enabled: gyroOn,
      hud_recommendation:'FREE PREVIEW - Anchor 182 minus 10. Paid is fully tuned.',
      explanations:['FREE PREVIEW - Anchor 182 -10 = slower than paid, but still in the good range.','Paid adds your full speed + screen + grip + style.'],
      device_class:'preview', tier:'free', phone_label:(brand&&model?brand+' '+model:'Not selected'),
      frame_rate: speedRaw==='laggy'?30: speedRaw==='smooth'?120:60, fps_correction_pct:0, deviceAdj:Math.round(total('general')), deviceLabel: speedRaw+' / '+screenLabel,
      disclaimer:'Preview only. Test in Training Ground.'};
  }
  let out={};
  for(const k of Object.keys(ANCHOR)){
    let v = ANCHOR[k] + total(k) + (k==='general'? scanAdj : k==='red_dot'? Math.round(scanAdj*0.8) : Math.round(scanAdj*0.5)) + hwAdjC[k] + compoundV[k] + dragAdjV*(k==='general'?1:0.5);
    if(tier==='pro'){
      if(k==='general') v+=3; if(k==='red_dot') v+=3; if(k==='scope_2x') v-=4; if(k==='scope_4x') v-=4; if(k==='sniper') v-=4; if(k==='free_look') v+=6; v+=compoundV[k]*0.3;
    }
    out[k]=clamp(v, FLOORS[k], CAPS[k]);
  }
  let dpiAdj = (speedRaw==='laggy'?10: speedRaw==='smooth'?-10:0) + (screenLabel==='large'?10: screenLabel==='small'?-10:0);
  let dpi = clamp(390 + (tier==='pro'?70:50) + dpiAdj + compoundV.general*0.5, 410, 500);
  let fire = grip==='thumb2'?54 : grip==='claw3'?50 : grip==='claw4'?47 : grip==='claw5'?46 : grip.startsWith('gyro')?48 : 50;
  if(screenLabel==='large') fire-=2; if(screenLabel==='small') fire+=2; if(tier==='pro') fire-=2; fire=clamp(fire,44,56);
  const gyroSens = gyroOn ? (tier==='pro'?108:96) : 0;
  const generalMath = 'General '+out.general+' = Anchor 182 '+(scanAdj!==0?' + Scan '+(scanAdj>=0?'+':'')+scanAdj+' ':'')+(total('general')>=0?'+':'')+total('general')+' (Speed '+(sA.general>=0?'+':'')+sA.general+' + Screen '+(scA.general>=0?'+':'')+scA.general+' + Grip '+(gA.general>=0?'+':'')+gA.general+' + Style '+(stA.general>=0?'+':'')+stA.general+')'+(tier==='pro'?' + Pro +2':'');
  const explanations=[
    (brand&&model?brand+' '+model:'Phone not selected - using Speed + Screen')+' | Speed: '+speedRaw+' | Screen: '+screenLabel+' ('+screen+'") | Grip: '+grip+' | Style: '+pickStyle+'.',
    generalMath,
    'Why this works: we start from what works for most players (182), then make only small human corrections. Phone specs alone cannot decide sensitivity.',
    'Compound seed '+String(hV).slice(0,6)+' - your phone + grip + style + drag. No two users get the same set unless every input matches.',
    tier==='pro' ? 'PRO > STANDARD: Pro flick +3, scope -4 / sniper -4 = steadier, free look +6, DPI +20, gyro +12. Fully tuned for your exact phone + drag.' : 'STANDARD > FREE: Standard uses full hardware + compound + drag. Free uses half corrections, no drag.',
    'Test in Training Ground: drag up slowly. If past head, -5 General. If below head, +5 General. Do not change DPI and in-game at same time.'
  ];
  if(scanNotes.length) explanations.push(...scanNotes);
  if(scanAdj!==0) explanations.push('Auto-Scan total adjustment: '+(scanAdj>=0?'+':'')+scanAdj+' General (applied to all scopes, scaled).');
  return {general:clamp200(out.general), red_dot:clamp200(out.red_dot), scope_2x:clamp200(out.scope_2x), scope_4x:clamp200(out.scope_4x), sniper:clamp200(out.sniper), free_look:clamp200(out.free_look),
    fire_button_size:fire, dpi_recommended:dpi, gyro_sensitivity:gyroSens, gyro_enabled:gyroOn,
    hud_recommendation:(tier==='pro'?'PRO':'STANDARD')+' HUD: '+grip+' grip, fire '+fire+'%, DPI '+dpi+'.',
    explanations, device_class: speedRaw, tier, phone_label:(brand&&model?brand+' '+model:'No model - Speed + Screen'),
    frame_rate: speedRaw==='laggy'?30: speedRaw==='smooth'?120:60, fps_correction_pct:0, deviceAdj:Math.round(total('general')), deviceLabel: speedRaw+' / '+screenLabel,
    phone_info:{brand, model, screen, refresh:0, touch:0, tier:0, ram:0, fps:0, graphics:'smooth', grip, gyro:gyroOn, condition:speedRaw},
    disclaimer:'Sensitivity improves control. It does not guarantee headshots. Test in Training Ground, adjust +-5 if it overshoots.'};
}

// ===== v17: ONE PRICE LIST. Server decides price, never D1, never browser. =====
// FREE = watch ad. PRO = ₦500. REGENERATE = ₦200. Standard/Basic removed.
const HEFGE_PRODUCTS={
  prod_free:{id:'prod_free',slug:'free',name:'FREE',description:'Instant free unlock for your calibrated profile. No payment, no timer.',price_kobo:0,features:['All 6 settings','Instant free unlock','Adjust Tool included free']},
  prod_pro:{id:'prod_pro',slug:'pro',name:'PRO',description:'Full sensitivity profile + DPI + HUD guide + 5 free adjusts. No ads. HUD code sold separately.',price_kobo:50000,price_usd:'1.00',price_usd_cents:100,features:['All 6 settings + DPI + HUD guide','5 free adjusts','No ads']},
  prod_regenerate:{id:'prod_regenerate',slug:'regenerate',name:'REGENERATE',description:'Fix old sensitivity that stopped working. Corrected from your current numbers.',price_kobo:20000,price_usd:'0.59',price_usd_cents:59,features:['Uses your old numbers','Fixes flying / body / shaking / slow','Saved in My Account']}, prod_hud_2:{id:'prod_hud_2',slug:'hud-2-finger',name:'2 FINGER HUD CODE',description:'HEFGE 2-finger Free Fire HUD share code. Unlocks 2-finger only.',price_kobo:50000,price_usd:'1.00',price_usd_cents:100,category:'hud',finger:'2',features:['2-finger HUD code only','Copy after payment','Saved to your account']}, prod_hud_3:{id:'prod_hud_3',slug:'hud-3-finger',name:'3 FINGER HUD CODE',description:'HEFGE 3-finger Free Fire HUD share code. Unlocks 3-finger only.',price_kobo:50000,price_usd:'1.00',price_usd_cents:100,category:'hud',finger:'3',features:['3-finger HUD code only','Copy after payment','Saved to your account']}, prod_hud_4:{id:'prod_hud_4',slug:'hud-4-finger',name:'4 FINGER HUD CODE',description:'HEFGE 4-finger claw Free Fire HUD share code. Unlocks 4-finger only.',price_kobo:50000,price_usd:'1.00',price_usd_cents:100,category:'hud',finger:'4',features:['4-finger HUD code only','Copy after payment','Saved to your account']}
};
function productFor(id){ return HEFGE_PRODUCTS[String(id||'')]||null; }
function hudFingerForProduct(id){ const p=productFor(id); return (p && p.category==='hud') ? String(p.finger) : ''; }
function productReturnPath(productId){ const f=hudFingerForProduct(productId); if(f) return '/hud.html?finger='+f; if(productId==='prod_regenerate') return '/regenerate.html'; return '/account.html'; }
function addQuery(path, qs){ return path+(path.includes('?')?'&':'?')+qs; }
async function ensureProducts(env){
  // v19 FIX: orders.product_id REFERENCES products(id). Live D1 only had old
  // prod_basic/prod_pro/prod_elite, so REGENERATE order failed FOREIGN KEY.
  // Auto-create/update FREE, PRO, REGENERATE rows before any order. No manual D1.
  const rows=Object.values(HEFGE_PRODUCTS);
  for(let i=0;i<rows.length;i++){
    const pr=rows[i];
    try{
      await env.DB.prepare("INSERT INTO products (id, slug, name, description, price_kobo, currency, category, features_json, is_active, sort_order) VALUES (?,?,?,?,?,'NGN',?,?,1,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug, name=excluded.name, description=excluded.description, price_kobo=excluded.price_kobo, category=excluded.category, features_json=excluded.features_json, is_active=1, sort_order=excluded.sort_order")
        .bind(pr.id, pr.slug, pr.name, pr.description, pr.price_kobo, pr.category||'sensitivity', JSON.stringify(pr.features||[]), i+1).run();
    }catch(e1){
      try{
        await env.DB.prepare("INSERT INTO products (id, slug, name, description, price_kobo) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug, name=excluded.name, description=excluded.description, price_kobo=excluded.price_kobo")
          .bind(pr.id, pr.slug, pr.name, pr.description, pr.price_kobo).run();
      }catch(e2){}
    }
  }
}

let hefgeUserColumnsReady=false;
async function ensureUserSeen(env){ if(hefgeUserColumnsReady) return; try{ await env.DB.prepare('ALTER TABLE users ADD COLUMN last_seen_at TEXT').run(); }catch(e){} try{ await env.DB.prepare('ALTER TABLE users ADD COLUMN password_changed_at TEXT').run(); }catch(e){} hefgeUserColumnsReady=true; }
async function touchUser(env,userId){ if(!userId) return; await ensureUserSeen(env); try{ await env.DB.prepare('UPDATE users SET last_seen_at=? WHERE id=?').bind(new Date().toISOString(),userId).run(); }catch(e){} }
// REGENERATE ENGINE: correct the user's OWN old numbers. Same deltas as Adjust Tool, scaled by severity.
function calcRegenerate(input){
  input=input||{};
  const clamp=(v)=>Math.max(0,Math.min(200,Math.round(Number(v)||0)));
  const old=input.old_settings||input.current||input.settings||{};
  const cur={general:clamp(old.general),red_dot:clamp(old.red_dot??old.red),scope_2x:clamp(old.scope_2x??old.x2),scope_4x:clamp(old.scope_4x??old.x4),sniper:clamp(old.sniper),free_look:clamp(old.free_look??old.free)};
  const symptom=String(input.symptom||'body').toLowerCase();
  const severity=String(input.severity||'normal').toLowerCase();
  const f=severity==='small'?0.6:severity==='strong'?1.5:1;
  const DELTAS={flying:{general:-8,red_dot:-6,scope_2x:-5,scope_4x:-4,sniper:-3,free_look:-4},body:{general:8,red_dot:6,scope_2x:5,scope_4x:4,sniper:3,free_look:4},shaking:{general:-4,red_dot:-4,scope_2x:-6,scope_4x:-8,sniper:-8,free_look:-2},slow:{general:10,red_dot:6,scope_2x:4,scope_4x:3,sniper:2,free_look:10}};
  const LABELS={flying:'Flying over enemy',body:'Locking into body',shaking:'Shaking on scope',slow:'Too slow to turn'};
  const d=DELTAS[symptom]||DELTAS.body;
  const out={}; for(const k of Object.keys(cur)) out[k]=clamp(cur[k]+d[k]*f);
  let dpi=parseInt(input.dpi||input.dpi_recommended||0)||0;
  if(dpi){ if(symptom==='flying'||symptom==='shaking') dpi-=Math.round(20*f); if(symptom==='body'||symptom==='slow') dpi+=Math.round(20*f); dpi=Math.max(380,Math.min(520,dpi)); }
  let fire=parseInt(input.fire||input.fire_button_size||0)||0;
  if(fire){ if(symptom==='body') fire+=Math.round(2*f); if(symptom==='flying') fire-=Math.round(2*f); fire=Math.max(40,Math.min(58,fire)); }
  return {...out,fire_button_size:fire||50,dpi_recommended:dpi||430,gyro_sensitivity:0,gyro_enabled:false,tier:'regenerate',symptom,severity,old_settings:cur,
    phone_label:String(input.phone_label||input.model||'Your old profile'),
    hud_recommendation:'REGENERATED for: '+(LABELS[symptom]||symptom)+' ('+severity+'). Test 3 games before changing anything else.',
    explanations:['Regenerated from YOUR old numbers, not a fresh guess.','Problem: '+(LABELS[symptom]||symptom)+' - correction size: '+severity+'.','General '+cur.general+' -> '+out.general+', Red Dot '+cur.red_dot+' -> '+out.red_dot+', 2x '+cur.scope_2x+' -> '+out.scope_2x+', 4x '+cur.scope_4x+' -> '+out.scope_4x+', Sniper '+cur.sniper+' -> '+out.sniper+', Free Look '+cur.free_look+' -> '+out.free_look+'.','Test in Training Ground for 3 games. Do not change DPI and in-game at the same time.'],
    disclaimer:'Sensitivity improves control. It does not guarantee headshots.'};
}


const HEFGE_HUD_DEFAULTS=[
  {finger:'2', title:'HEFGE 2-Finger Clean Drag', note:'Two thumbs. Clean screen, fast gloo, drag space above fire.'},
  {finger:'3', title:'HEFGE 3-Finger Drag Control', note:'Left index fires, right thumb aims and drags.'},
  {finger:'4', title:'HEFGE 4-Finger Claw Control', note:'Both index fingers on top corners, thumbs move and aim.'}
];
async function ensureHudTable(env){
  if(!env.DB) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS hud_codes (finger TEXT PRIMARY KEY, code TEXT, title TEXT, note TEXT, updated_at TEXT)').run();
}
async function getHudCodes(env, user, includeAllCodes){
  const map={};
  try{
    await ensureHudTable(env);
    const r=await env.DB.prepare('SELECT finger, code, title, note, updated_at FROM hud_codes').all();
    for(const row of (r.results||[])) map[String(row.finger)]=row;
  }catch(e){}
  const paid=new Set();
  if(user && env.DB){
    try{
      const r=await env.DB.prepare("SELECT product_id FROM orders WHERE user_id=? AND status='paid' AND product_id IN ('prod_hud_2','prod_hud_3','prod_hud_4')").bind(user.id).all();
      for(const row of (r.results||[])){ const f=hudFingerForProduct(row.product_id); if(f) paid.add(f); }
    }catch(e){}
  }
  return HEFGE_HUD_DEFAULTS.map(d=>{
    const product=HEFGE_PRODUCTS['prod_hud_'+d.finger];
    const rawCode=(map[d.finger]&&map[d.finger].code)||'';
    const unlocked=paid.has(d.finger);
    return {finger:d.finger, product_id:product.id, title:(map[d.finger]&&map[d.finger].title)||d.title, note:(map[d.finger]&&map[d.finger].note)||d.note,
      price_kobo:product.price_kobo, price_naira:product.price_kobo/100, price_usd:product.price_usd,
      available:!!rawCode, unlocked:unlocked, code:(includeAllCodes||unlocked)?rawCode:'',
      updated_at:(map[d.finger]&&map[d.finger].updated_at)||null};
  });
}
async function handleApi(request, env, url){
  const path=url.pathname; const method=request.method;
  let body={}; if(method==='POST'){ try{ body=await request.json(); }catch{ body={}; } }

  // --- APP VERSION / UPDATE CHECK ---
  if(path==='/api/app/version'){
    const clientV = (url.searchParams.get('v')||'').trim();
    const cmp=(a,b)=>{ const pa=String(a||'0').split('.').map(x=>parseInt(x)||0); const pb=String(b||'0').split('.').map(x=>parseInt(x)||0); for(let i=0;i<3;i++){ if((pa[i]||0)<(pb[i]||0)) return -1; if((pa[i]||0)>(pb[i]||0)) return 1; } return 0; };
    const outdated = clientV ? (cmp(clientV, HEFGE_APP_VERSION)<0) : false;
    const mustUpdate = clientV ? (cmp(clientV, HEFGE_MIN_VERSION)<0) : false;
    return json({ok:true, version:HEFGE_APP_VERSION, build:HEFGE_APP_BUILD, min_version:HEFGE_MIN_VERSION, apk_url:HEFGE_APK_URL, download_url:'/download.html', changelog:HEFGE_CHANGELOG, client_version:clientV||null, outdated, force_update:mustUpdate, message: outdated ? 'New version '+HEFGE_APP_VERSION+' is out. Download it from the Download page.' : 'You are on the latest version.'});
  }
  // --- DEBUG: check token without side effects ---
  if(path==='/api/debug/token'){
    const {user, payload, reason}=await getCustomer(request, env, body.token);
    return json({ok:!!user, reason, has_token: !!request.headers.get('Authorization'), payload_user_id: payload?uidFromPayload(payload):null, payload_exp: payload?.exp||null, user_email: user?.email||null});
  }

  // --- ADJUST TOOL v14: Pro gets 5 free adjusts per paid PRO order. Free gets adjust by watching an AdSense ad (client-side).
  // Server counts Pro adjusts in D1 so clearing browser storage does NOT reset it.
  if(path==='/api/adjust' && method==='GET'){
    const orderId = url.searchParams.get('order_id')||'';
    if(!orderId) return json({ok:false, error:'order_id required'}, 400);
    try{ await env.DB.prepare('CREATE TABLE IF NOT EXISTS hefge_adjusts (id TEXT PRIMARY KEY, order_id TEXT, user_id TEXT, symptom TEXT, settings_json TEXT, created_at TEXT)').run(); }catch(e){}
    let order=null; try{ order=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first(); }catch(e){}
    const {user:adjUser}=await getCustomer(request, env, null);
    if(order && adjUser && order.user_id && order.user_id!==adjUser.id) return json({ok:false, error:'That PRO order belongs to another account.'}, 403);
    if(!order) return json({ok:false, error:'Order not found. Paste the Order ID from My Account.'}, 404);
    if(order.status!=='paid') return json({ok:false, error:'Order not paid yet.'}, 403);
    if(order.product_id!=='prod_pro') return json({ok:false, error:'Adjusts with Pro counter are for PRO orders. Free adjusts by watching an ad.'}, 403);
    let cnt={c:0}; try{ cnt=await env.DB.prepare('SELECT COUNT(*) as c FROM hefge_adjusts WHERE order_id=?').bind(orderId).first(); }catch(e){}
    const used = cnt?Number(cnt.c||0):0;
    return json({ok:true, order_id:orderId, product_id:order.product_id, adjusts_used:used, adjusts_left:Math.max(0,5-used), adjusts_total:5});
  }
  if(path==='/api/adjust' && method==='POST'){
    // body already parsed above. Re-reading request.json() here emptied it and broke Pro adjusts.
    const orderId=body.order_id||body.orderId||'';
    const symptom=body.symptom||'';
    const newSettings=body.new_settings||body.settings||null;
    if(!orderId) return json({ok:false, error:'order_id required'}, 400);
    try{ await env.DB.prepare('CREATE TABLE IF NOT EXISTS hefge_adjusts (id TEXT PRIMARY KEY, order_id TEXT, user_id TEXT, symptom TEXT, settings_json TEXT, created_at TEXT)').run(); }catch(e){}
    let order=null; try{ order=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first(); }catch(e){}
    if(!order) return json({ok:false, error:'Order not found.'}, 404);
    const {user:adjUser2}=await getCustomer(request, env, body.token);
    if(adjUser2 && order.user_id && order.user_id!==adjUser2.id) return json({ok:false, error:'That PRO order belongs to another account.'}, 403);
    if(order.status!=='paid') return json({ok:false, error:'Order not paid yet.'}, 403);
    if(order.product_id!=='prod_pro') return json({ok:false, error:'Only PRO orders get 5 free adjusts. Free adjusts by watching an ad.'}, 403);
    let cnt={c:0}; try{ cnt=await env.DB.prepare('SELECT COUNT(*) as c FROM hefge_adjusts WHERE order_id=?').bind(orderId).first(); }catch(e){}
    const used=Number(cnt?cnt.c||0:0);
    if(used>=5) return json({ok:false, error:'No Pro adjusts left (5/5 used). Watch an ad for more adjusts, or buy a new Pro profile.', adjusts_used:used, adjusts_left:0}, 403);
    const aid='adj_'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    try{ await env.DB.prepare('INSERT INTO hefge_adjusts (id, order_id, user_id, symptom, settings_json, created_at) VALUES (?,?,?,?,?,?)').bind(aid, orderId, order.user_id||'', symptom, JSON.stringify(newSettings||{}), new Date().toISOString()).run(); }catch(e){ return json({ok:false, error:'Could not save adjust: '+e.message}, 500); }
    return json({ok:true, adjust_id:aid, adjusts_used:used+1, adjusts_left:Math.max(0,5-(used+1)), adjusts_total:5, new_settings:newSettings});
  }

  // --- PRODUCTS (v17: FREE / PRO ₦500 / REGENERATE ₦200 only) ---
  if(path==='/api/products' && method==='GET'){
    await ensureProducts(env);
    return json({ok:true, products:Object.values(HEFGE_PRODUCTS)});
  }
  // --- ENGINE (no auth) ---
  if(path==='/api/engine/calculate' && method==='POST'){
    if((body.tier||'free')!=='free') return json({ok:false, error:'PRO is locked. Pay ₦500 to unlock - preview shows FREE only.'}, 403);
    try{
      const result=calcEngine(body||{}, 'free');
      return json({ok:true, result});
    }catch(e){
      return json({ok:false, error:'Engine could not calculate with those inputs. Try changing phone/speed and tap again. ('+ (e.message||'unknown') +')'}, 400);
    }
  }
  // --- AUTH REGISTER ---
  if(path==='/api/auth/register' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim(); const password=body.password||''; const display_name=body.display_name||'';
    if(!email || password.length<8) return json({ok:false, error:'Email and password (min 8) required'}, 400);
    const ex=await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
    if(ex) return json({ok:false, error:'Account already exists. Please sign in.'}, 400);
    const id=genId('usr'); const {hash, salt}=await hashPassword(password);
    await env.DB.prepare('INSERT INTO users (id, email, password_hash, password_salt, display_name, created_at) VALUES (?,?,?,?,?,?)').bind(id, email, hash, salt, display_name, new Date().toISOString()).run();
    await touchUser(env,id); const token=await signJWT({user_id:id, id:id, sub:id, email, role:'customer'}, env.JWT_SECRET);
    return json({ok:true, token, user:{id, email, display_name}});
  }
  // --- AUTH LOGIN ---
  if(path==='/api/auth/login' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim(); const password=body.password||'';
    const user=await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
    if(!user) return json({ok:false, error:'No account with that email. Please create one.'}, 401);
    const okPass=await verifyPassword(password, user.password_hash, user.password_salt);
    if(!okPass) return json({ok:false, error:'Wrong password.'}, 401);
    // Migrate old hash to new format so next login is fast and consistent
    try{ const {hash:nh, salt:ns}=await hashPassword(password); await ensureUserSeen(env); await env.DB.prepare('UPDATE users SET password_hash=?, password_salt=?, password_changed_at=? WHERE id=?').bind(nh, ns, new Date().toISOString(), user.id).run(); }catch{}
    await touchUser(env,user.id); const token=await signJWT({user_id:user.id, id:user.id, sub:user.id, email:user.email, role:'customer'}, env.JWT_SECRET);
    return json({ok:true, token, user:{id:user.id, email:user.email, display_name:user.display_name}});
  }
  // --- ME ORDERS ---
  if(path==='/api/me/orders' && method==='GET'){
    const {user}=await getCustomer(request, env, null);
    if(!user) return json({ok:false, error:'Sign in to view orders'}, 401);
    await touchUser(env,user.id);
    const {results}=await env.DB.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC').bind(user.id).all();
    return json({ok:true, orders: results});
  }
  if(path==='/api/me/results' && method==='GET'){
    const {user}=await getCustomer(request, env, null);
    if(!user) return json({ok:false, error:'Sign in to view results'}, 401);
    let all=[];
    try{ const r1=await env.DB.prepare('SELECT * FROM generated_results WHERE user_id=? ORDER BY created_at DESC').bind(user.id).all(); all=all.concat(r1.results||[]); }catch(e){}
    try{ const r2=await env.DB.prepare('SELECT * FROM results WHERE user_id=? ORDER BY created_at DESC').bind(user.id).all(); all=all.concat(r2.results||[]); }catch(e){}
    const seen=new Set(); const uniq=[];
    for(const r of all){ if(seen.has(r.order_id)) continue; seen.add(r.order_id); uniq.push(r); }
    return json({ok:true, results: uniq.map(r=>({...r, settings_json: r.settings_json?JSON.parse(r.settings_json):{}}))});
  }
  // --- GET ONE PAID RESULT BY ORDER - clicking PAID now opens sensitivity ---
  // GET /api/orders/:id/result - if order is paid but no result exists, generate it now from saved device_input
  if(path.startsWith('/api/orders/') && path.endsWith('/result') && method==='GET'){
    const {user}=await getCustomer(request, env, null);
    if(!user) return json({ok:false, error:'Sign in to view result'}, 401);
    const orderId=path.split('/')[3];
    const order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(orderId, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    if(order.status!=='paid') return json({ok:false, error:'Order not paid yet - pay first to unlock'}, 400);
    if(hudFingerForProduct(order.product_id)) return json({ok:false, error:'This is a HUD order. Copy your code on the HUD page.', redirect_url:productReturnPath(order.product_id)}, 400);
    let res=null;
    try{ res=await env.DB.prepare('SELECT * FROM generated_results WHERE order_id=?').bind(order.id).first(); }catch(e){}
    if(!res){ try{ res=await env.DB.prepare('SELECT * FROM results WHERE order_id=?').bind(order.id).first(); }catch(e){} }
    const needsRegen = res && order.product_id!=='prod_regenerate' && res.engine_version!=='v4.0';
    if(!res || needsRegen){
      if(needsRegen){ try{ await env.DB.prepare('DELETE FROM generated_results WHERE order_id=?').bind(order.id).run(); }catch(e){} try{ await env.DB.prepare('DELETE FROM results WHERE order_id=?').bind(order.id).run(); }catch(e){} }
      const input=order.device_input_json?JSON.parse(order.device_input_json):{};
      const settings=order.product_id==='prod_regenerate'?calcRegenerate(input):calcEngine(input, order.product_id==='prod_pro'?'pro':'standard');
      const rid=genId('res');
      try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v4.0', new Date().toISOString()).run(); }catch(e1){ try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v4.0', new Date().toISOString()).run(); }catch(e2){ try{ await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v4.0', new Date().toISOString()).run(); }catch(e3){} } }
      try{ res=await env.DB.prepare('SELECT * FROM generated_results WHERE order_id=?').bind(order.id).first(); }catch(e){}
      if(!res){ try{ res=await env.DB.prepare('SELECT * FROM results WHERE order_id=?').bind(order.id).first(); }catch(e){} }
      if(!res) res={id:rid, order_id:order.id, user_id:order.user_id, profile_name:order.product_name_snapshot+' Profile', settings_json:JSON.stringify(settings), engine_version:'v4.0', created_at:new Date().toISOString()};
    }
    const parsed={...res, settings_json: typeof res.settings_json==='string'?JSON.parse(res.settings_json):res.settings_json};
    return json({ok:true, result: parsed});
  }
  // --- CREATE ORDER (THE FIX) ---
  if(path==='/api/orders' && method==='POST'){
    const {user, reason}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to checkout', debug_reason: reason}, 401);
    const product_id=body.product_id||'prod_pro';
    const product=productFor(product_id);
    if(!product) return json({ok:false, error:'That package was removed. Choose FREE, PRO ₦500, REGENERATE ₦200, or HUD ₦500.'}, 400);
    if(product.id==='prod_free') return json({ok:false, error:'FREE needs no payment. Unlock your settings instantly on the Customize page.'}, 400);
    await ensureProducts(env); await ensurePaymentColumns(env);
    if(product.category==='hud'){
      const hud=(await getHudCodes(env, user, true)).find(h=>h.finger===String(product.finger));
      if(!hud || !hud.available) return json({ok:false, error:product.name+' is not ready yet. HEFGE is setting the code. Do not pay yet.'}, 400);
      if(hud.unlocked) return json({ok:true, already_unlocked:true, message:'You already paid for '+product.name+'. Copy it on the HUD page.', order:{id:null, product_name:product.name, product_id:product.id, price_kobo:product.price_kobo, price_naira:product.price_kobo/100, price_usd:product.price_usd, status:'paid'}});
      try{
        const pending=await env.DB.prepare("SELECT * FROM orders WHERE user_id=? AND product_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1").bind(user.id, product.id).first();
        if(pending) return json({ok:true, reused:true, order:{id:pending.id, product_name:product.name, product_id:product.id, price_kobo:product.price_kobo, price_naira:product.price_kobo/100, price_usd:product.price_usd, status:'pending'}});
      }catch(e){}
    }
    const orderId=genId('ord');
    await env.DB.prepare('INSERT INTO orders (id, user_id, customer_email, product_id, product_name_snapshot, price_kobo, status, device_input_json, created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(orderId, user.id, user.email, product.id, product.name, product.price_kobo, 'pending', JSON.stringify(body.device_input||{}), new Date().toISOString()).run();
    return json({ok:true, order:{id:orderId, product_name:product.name, product_id:product.id, price_kobo:product.price_kobo, price_naira: product.price_kobo/100, price_usd:product.price_usd||null, status:'pending'}});
  }
  // --- PAYMENTS INITIATE ---
  if(path==='/api/payments/initiate' && method==='POST'){
    const {user}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to pay'}, 401);
    await ensurePaymentColumns(env);
    let order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(body.order_id, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    if(order.status==='paid') return json({ok:false, error:'This order is already paid. Open My Account.'}, 400);
    if(order.status==='cancelled') return json({ok:false, error:'This order was cancelled. Create a new order.'}, 400);
    // v17 price guard: old pending PRO orders saved at ₦1,000 / Standard must charge ₦500 now.
    const expected=productFor(order.product_id)||HEFGE_PRODUCTS.prod_pro;
    if(order.product_id!==expected.id || order.price_kobo!==expected.price_kobo){
      try{ await env.DB.prepare('UPDATE orders SET product_id=?, product_name_snapshot=?, price_kobo=? WHERE id=?').bind(expected.id, expected.name, expected.price_kobo, order.id).run(); }catch(e){}
      order={...order, product_id:expected.id, product_name_snapshot:expected.name, price_kobo:expected.price_kobo};
    }
    const secret=getPaystackSecret(env);
    if(!secret) return json({ok:false, error:'Paystack not configured on Worker', reference: order.id});
    try{ await env.DB.prepare('UPDATE orders SET payment_provider=?, payment_currency=?, payment_amount_cents=? WHERE id=?').bind('paystack','NGN',order.price_kobo,order.id).run(); }catch(e){}
    const reference='HEFGE-'+order.id+'-'+Date.now();
    const res=await fetch('https://api.paystack.co/transaction/initialize', {method:'POST', headers:{Authorization:'Bearer '+secret, 'Content-Type':'application/json'}, body: JSON.stringify({email:user.email, amount: order.price_kobo, reference, callback_url: (env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud')+'/api/payments/callback', metadata:{order_id:order.id, user_id:user.id}})});
    const data=await res.json();
    if(!data.status) return json({ok:false, error:data.message||'Paystack init failed', reference}, 400);
    try{ await env.DB.prepare('UPDATE orders SET paystack_reference=? WHERE id=?').bind(reference, order.id).run(); }catch(e){ try{ await env.DB.prepare('ALTER TABLE orders ADD COLUMN paystack_reference TEXT').run(); await env.DB.prepare('UPDATE orders SET paystack_reference=? WHERE id=?').bind(reference, order.id).run(); }catch(e2){ /* column will be added by SQL, order_id is inside reference so callback can still find it */ } }
    return json({ok:true, checkout_url: data.data.authorization_url, reference});
  }
  // --- PAYPAL CONFIG (signed-in only; Client ID is public, Secret never leaves Worker) ---
  if(path==='/api/payments/paypal/config' && method==='GET'){
    const {user}=await getCustomer(request, env, null);
    if(!user) return json({ok:false, error:'Sign in to pay'}, 401);
    if(!paypalConfigured(env)) return json({ok:false, error:'PayPal not configured on Worker. Add PAYPAL_CLIENT_ID + PAYPAL_SECRET, then redeploy.'}, 503);
    return json({ok:true, client_id:env.PAYPAL_CLIENT_ID, env:paypalEnvName(env), currency:'USD', prices:{prod_pro:HEFGE_PRODUCTS.prod_pro.price_usd, prod_regenerate:HEFGE_PRODUCTS.prod_regenerate.price_usd, prod_hud_2:HEFGE_PRODUCTS.prod_hud_2.price_usd, prod_hud_3:HEFGE_PRODUCTS.prod_hud_3.price_usd, prod_hud_4:HEFGE_PRODUCTS.prod_hud_4.price_usd}});
  }
  // --- PAYPAL CREATE ORDER (server sets price from product, browser cannot change it) ---
  if(path==='/api/payments/paypal/create' && method==='POST'){
    const {user}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to pay'}, 401);
    if(!paypalConfigured(env)) return json({ok:false, error:'PayPal not configured on Worker'}, 503);
    await ensurePaymentColumns(env);
    let order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(body.order_id, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    if(order.status==='paid') return json({ok:false, error:'This order is already paid. Open My Account.'}, 400);
    if(order.status==='cancelled') return json({ok:false, error:'This order was cancelled. Create a new order.'}, 400);
    const product=productFor(order.product_id);
    if(!product || !product.price_usd) return json({ok:false, error:'PayPal is not available for this product.'}, 400);
    // Price guard: old pending orders must use today's server price.
    if(order.price_kobo!==product.price_kobo){
      try{ await env.DB.prepare('UPDATE orders SET product_name_snapshot=?, price_kobo=? WHERE id=?').bind(product.name, product.price_kobo, order.id).run(); }catch(e){}
      order={...order, product_name_snapshot:product.name, price_kobo:product.price_kobo};
    }
    const base=env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud';
    const ppMode=String(body.paypal_mode||body.landing_page||'').toLowerCase();
    const landingPage=(ppMode==='card'||ppMode==='guest'||ppMode==='guest_checkout') ? 'GUEST_CHECKOUT' : 'LOGIN';
    const checkoutType=(body.checkout_type==='sdk') ? 'sdk' : 'redirect';
    const expCtx={brand_name:'HEFGE Sensitivity Lab', shipping_preference:'NO_SHIPPING', user_action:'PAY_NOW',
      return_url:base+addQuery(productReturnPath(product.id),'paypal_return=1&order_id='+encodeURIComponent(order.id)),
      cancel_url:base+addQuery(productReturnPath(product.id),'paypal_cancel=1&order_id='+encodeURIComponent(order.id))};
    // SDK Buttons: buyer already chose PayPal (yellow) or Card (black) on HEFGE page.
    // Do NOT force landing_page there. Redirect fallback only: force LOGIN or GUEST_CHECKOUT.
    if(checkoutType!=='sdk') expCtx.landing_page=landingPage;
    let created;
    try{
      created=await paypalApi(env, '/v2/checkout/orders', {method:'POST', requestId:'hefge-create-'+order.id+'-'+Date.now(), data:{
        intent:'CAPTURE',
        purchase_units:[{
          reference_id:order.id,
          custom_id:order.id,
          invoice_id:order.id+'-'+Date.now(),
          description:'HEFGE '+product.name+(product.category==='hud'?' Free Fire HUD code':' Free Fire sensitivity profile'),
          amount:{currency_code:'USD', value:product.price_usd}
        }],
        payment_source:{paypal:{experience_context:expCtx}}
      }});
    }catch(e){ return json({ok:false, error:'PayPal connection failed: '+e.message}, 502); }
    if(!created.ok || !created.data.id) return json({ok:false, error:paypalError(created.data,'PayPal could not create checkout')}, 400);
    try{ await env.DB.prepare('UPDATE orders SET payment_provider=?, payment_currency=?, payment_amount_cents=?, paypal_order_id=? WHERE id=?')
      .bind('paypal','USD',product.price_usd_cents,created.data.id,order.id).run(); }catch(e){}
    const ppLinks=Array.isArray(created.data.links)?created.data.links:[];
    const ppApprove=ppLinks.find(l=>l && (l.rel==='approve' || l.rel==='payer-action'));
    const approveUrl=(ppApprove && ppApprove.href) ? ppApprove.href : '';
    if(!approveUrl) return json({ok:false, error:'PayPal created the order but gave no approval link ('+ppLinks.map(l=>l.rel).join(', ')+'). Tap TRY PAYPAL AGAIN or use Paystack.', paypal_order_id:created.data.id}, 502);
    return json({ok:true, paypal_order_id:created.data.id, approve_url:approveUrl, landing_page:landingPage, env:paypalEnvName(env), currency:'USD', amount:product.price_usd, order_id:order.id});
  }
  // --- PAYPAL CAPTURE (server captures + verifies before unlock; idempotent) ---
  if(path==='/api/payments/paypal/capture' && method==='POST'){
    const {user}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to pay'}, 401);
    if(!paypalConfigured(env)) return json({ok:false, error:'PayPal not configured on Worker'}, 503);
    await ensurePaymentColumns(env);
    let order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(body.order_id, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    const product=productFor(order.product_id);
    if(!product || !product.price_usd) return json({ok:false, error:'Invalid PayPal product'}, 400);
    const paypalOrderId=String(body.paypal_order_id||order.paypal_order_id||'');
    if(!paypalOrderId) return json({ok:false, error:'Missing PayPal order ID'}, 400);
    if(order.paypal_order_id && order.paypal_order_id!==paypalOrderId) return json({ok:false, error:'PayPal order does not match this HEFGE order.'}, 400);
    if(order.status==='paid'){
      await ensurePaidResult(env, order);
      return json({ok:true, already_paid:true, order_id:order.id, product_id:order.product_id, redirect_url:addQuery(productReturnPath(order.product_id),'payment=success&provider=paypal&order_id='+encodeURIComponent(order.id))});
    }
    let captured;
    try{
      captured=await paypalApi(env, '/v2/checkout/orders/'+encodeURIComponent(paypalOrderId)+'/capture', {method:'POST', requestId:'hefge-capture-'+paypalOrderId, data:{}});
      // If buyer already captured / browser retried, fetch the order and verify the existing capture.
      if(!captured.ok){
        const already=JSON.stringify(captured.data||{}).includes('ORDER_ALREADY_CAPTURED');
        if(already){
          const fetched=await paypalApi(env, '/v2/checkout/orders/'+encodeURIComponent(paypalOrderId), {method:'GET'});
          if(fetched.ok) captured=fetched;
        }
      }
    }catch(e){ return json({ok:false, error:'PayPal capture connection failed: '+e.message}, 502); }
    if(!captured.ok) return json({ok:false, error:paypalError(captured.data,'PayPal capture failed. Nothing unlocked.')}, 400);
    const check=verifyPayPalCapture(captured.data, order, product.price_usd);
    if(!check.ok) return json({ok:false, pending:!!check.pending, error:check.error}, check.pending?202:400);
    order=await markOrderPaid(env, order, {provider:'paypal', currency:'USD', amount_cents:product.price_usd_cents, paypal_order_id:paypalOrderId, paypal_capture_id:check.capture.id});
    return json({ok:true, order_id:order.id, product_id:order.product_id, capture_id:check.capture.id,
      redirect_url:addQuery(productReturnPath(order.product_id),'payment=success&provider=paypal&order_id='+encodeURIComponent(order.id))});
  }
  // --- PAYMENTS CALLBACK (Paystack redirects here) ---
  if(path==='/api/payments/callback' && method==='GET'){
    const reference=url.searchParams.get('reference')||url.searchParams.get('trxref')||'';
    const secret=getPaystackSecret(env);
    let verified=false; let paidProduct=''; let paidOrderId='';
    if(secret && reference){
      const r=await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(reference), {headers:{Authorization:'Bearer '+secret}});
      const d=await r.json(); verified = d.status && d.data && d.data.status==='success';
      if(verified){
        let order=null; try{ order=await env.DB.prepare('SELECT * FROM orders WHERE paystack_reference=?').bind(reference).first(); }catch(e){} if(!order && reference.startsWith('HEFGE-')){ const oid=reference.slice(6).replace(/-\d+$/,''); try{ order=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(oid).first(); }catch(e){} }
        if(order){ paidProduct=order.product_id||''; paidOrderId=order.id||''; }
        if(order && (Number(d.data.amount)!==Number(order.price_kobo) || d.data.currency!=='NGN')) verified=false;
        if(order && verified) await markOrderPaid(env, order, {provider:'paystack', currency:'NGN', amount_cents:order.price_kobo});
      }
    }
    const base=env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud';
    return Response.redirect(base+addQuery(productReturnPath(paidProduct),'payment='+(verified?'success':'failed')+'&reference='+encodeURIComponent(reference)+(paidOrderId?'&order_id='+encodeURIComponent(paidOrderId):'')), 302);
  }
  // --- PAYSTACK WEBHOOK ---
  if(path==='/api/payments/webhook/paystack' && method==='POST'){
    const secret=getPaystackSecret(env);
    // Verify signature if secret exists (HMAC SHA512 of raw body)
    // For simplicity, verify by fetching transaction if event is charge.success
    const event=body;
    if(event.event==='charge.success'){
      const ref=event.data?.reference;
      if(ref){
        const r=await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(ref), {headers:{Authorization:'Bearer '+secret}});
        const d=await r.json();
        if(d.status && d.data.status==='success'){
          let order=null; try{ order=await env.DB.prepare('SELECT * FROM orders WHERE paystack_reference=?').bind(ref).first(); }catch(e){} if(!order && ref.startsWith('HEFGE-')){ const oid=ref.slice(6).replace(/-\d+$/,''); try{ order=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(oid).first(); }catch(e){} }
          if(order && Number(d.data.amount)===Number(order.price_kobo) && d.data.currency==='NGN'){
            await markOrderPaid(env, order, {provider:'paystack', currency:'NGN', amount_cents:order.price_kobo});
          }
        }
      }
    }
    return json({ok:true});
  }
  // --- ADMIN SETUP ---
  if(path==='/api/admin/setup' && method==='POST'){
    const adminTok=getAdminToken(env);
    if(!adminTok || body.setup_token !== adminTok) return json({ok:false, error:'Invalid setup token'}, 401);
    const email=String(body.email||'').toLowerCase().trim();
    const ex=await env.DB.prepare('SELECT id FROM admin_users WHERE email=?').bind(email).first();
    if(ex) return json({ok:false, error:'Admin already exists'}, 400);
    const id=genId('adm'); const {hash, salt}=await hashPassword(body.password||'');
    await env.DB.prepare('INSERT INTO admin_users (id, email, password_hash, password_salt, role, created_at) VALUES (?,?,?,?,?,?)').bind(id, email, hash, salt, 'owner', new Date().toISOString()).run();
    const token=await signJWT({user_id:id, id:id, sub:id, email, role:'admin'}, env.JWT_SECRET);
    return json({ok:true, token});
  }
  if(path==='/api/admin/login' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim();
    const admin=await env.DB.prepare('SELECT * FROM admin_users WHERE email=?').bind(email).first();
    if(!admin) return json({ok:false, error:'No admin with that email'}, 401);
    if(!(await verifyPassword(body.password||'', admin.password_hash, admin.password_salt))) return json({ok:false, error:'Wrong password'}, 401);
    try{ const {hash:nh, salt:ns}=await hashPassword(body.password||''); await env.DB.prepare('UPDATE admin_users SET password_hash=?, password_salt=? WHERE id=?').bind(nh, ns, admin.id).run(); }catch{}
    const token=await signJWT({user_id:admin.id, id:admin.id, sub:admin.id, email:admin.email, role:'admin'}, env.JWT_SECRET);
    return json({ok:true, token});
  }
  if(path==='/api/admin/overview' && method==='GET'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    await ensurePaymentColumns(env);
    const rev=await env.DB.prepare("SELECT COALESCE(SUM(price_kobo),0) as total FROM orders WHERE status='paid' AND COALESCE(payment_provider,'paystack')<>'paypal'").first();
    const revUsd=await env.DB.prepare("SELECT COALESCE(SUM(payment_amount_cents),0) as total FROM orders WHERE status='paid' AND payment_provider='paypal'").first();
    const today=await env.DB.prepare("SELECT COALESCE(SUM(price_kobo),0) as total FROM orders WHERE status='paid' AND date(created_at)=date('now')").first();
    const cust=await env.DB.prepare('SELECT COUNT(*) as c FROM users').first();
    const recent=await env.DB.prepare('SELECT o.*, u.email as customer_email FROM orders o LEFT JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC LIMIT 10').all();
    await ensureUserSeen(env);
    let usersList=[];
    try{ const ur=await env.DB.prepare("SELECT u.id,u.email,u.display_name,u.created_at,u.last_seen_at,COUNT(o.id) AS orders_count,SUM(CASE WHEN o.status='paid' THEN 1 ELSE 0 END) AS paid_count,SUM(CASE WHEN o.status='pending' THEN 1 ELSE 0 END) AS pending_count,SUM(CASE WHEN o.status='paid' AND COALESCE(o.payment_provider,'paystack')<>'paypal' THEN o.price_kobo ELSE 0 END) AS total_spent_kobo,SUM(CASE WHEN o.status='paid' AND o.payment_provider='paypal' THEN COALESCE(o.payment_amount_cents,0) ELSE 0 END) AS paypal_spent_cents,MAX(o.created_at) AS last_order_at FROM users u LEFT JOIN orders o ON o.user_id=u.id GROUP BY u.id ORDER BY COALESCE(u.last_seen_at,u.created_at) DESC LIMIT 100").all(); usersList=ur.results||[]; }catch(e){}
    return json({ok:true, overview:{total_revenue_kobo: rev.total||0, today_revenue_kobo: today.total||0, total_customers: cust.c||0, recent_orders: recent.results, users: usersList, paystack_mode: env.PAYSTACK_MODE||'live', paystack_configured: !!getPaystackSecret(env), paypal_revenue_cents: revUsd.total||0, paypal_env: paypalEnvName(env), paypal_configured: paypalConfigured(env)}});
  }

  // --- ADMIN: ONE USER PROFILE (click a user in admin) ---
  if(path.startsWith('/api/admin/users/') && method==='GET'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    await ensurePaymentColumns(env); await ensureUserSeen(env);
    const userId=decodeURIComponent(path.split('/')[4]||'');
    const user=await env.DB.prepare('SELECT id, email, display_name, created_at, last_seen_at, password_changed_at FROM users WHERE id=?').bind(userId).first();
    if(!user) return json({ok:false, error:'User not found'}, 404);
    const ord=await env.DB.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(userId).all();
    const orders=(ord.results||[]).map(o=>{ let device={}; try{ device=o.device_input_json?JSON.parse(o.device_input_json):{}; }catch(e){} const clean={...o, device_input:device}; delete clean.device_input_json; return clean; });
    let allResults=[];
    try{ const r1=await env.DB.prepare('SELECT * FROM generated_results WHERE user_id=? ORDER BY created_at DESC').bind(userId).all(); allResults=allResults.concat(r1.results||[]); }catch(e){}
    try{ const r2=await env.DB.prepare('SELECT * FROM results WHERE user_id=? ORDER BY created_at DESC').bind(userId).all(); allResults=allResults.concat(r2.results||[]); }catch(e){}
    const seen=new Set(); const results=[];
    for(const r of allResults){ if(seen.has(r.order_id)) continue; seen.add(r.order_id); let settings={}; try{ settings=typeof r.settings_json==='string'?JSON.parse(r.settings_json):(r.settings_json||{}); }catch(e){} results.push({id:r.id, order_id:r.order_id, profile_name:r.profile_name, settings, engine_version:r.engine_version, created_at:r.created_at}); }
    const summary={
      orders_count: orders.length,
      paid_count: orders.filter(o=>o.status==='paid').length,
      pending_count: orders.filter(o=>o.status==='pending').length,
      cancelled_count: orders.filter(o=>o.status==='cancelled').length,
      total_spent_kobo: orders.filter(o=>o.status==='paid' && o.payment_provider!=='paypal').reduce((a,o)=>a+(Number(o.price_kobo)||0),0),
      paypal_spent_cents: orders.filter(o=>o.status==='paid' && o.payment_provider==='paypal').reduce((a,o)=>a+(Number(o.payment_amount_cents)||0),0),
      last_order_at: orders.length?orders[0].created_at:null,
      results_count: results.length
    };
    return json({ok:true, user, summary, orders, results});
  }
  // --- ADMIN: RESET A CUSTOMER PASSWORD (forgotten password support) ---
  if(path.startsWith('/api/admin/users/') && path.endsWith('/reset-password') && method==='POST'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    await ensureUserSeen(env);
    const userId=decodeURIComponent(path.split('/')[4]||'');
    const np=String(body.new_password||'');
    if(np.length<8) return json({ok:false, error:'New password must be at least 8 characters'}, 400);
    const user=await env.DB.prepare('SELECT id, email FROM users WHERE id=?').bind(userId).first();
    if(!user) return json({ok:false, error:'User not found'}, 404);
    const {hash:nh, salt:ns}=await hashPassword(np);
    const changedAt=new Date().toISOString();
    await env.DB.prepare('UPDATE users SET password_hash=?, password_salt=?, password_changed_at=? WHERE id=?').bind(nh, ns, changedAt, user.id).run();
    return json({ok:true, message:'Password reset for '+user.email+'. Old sessions are signed out.', email:user.email, password_changed_at:changedAt});
  }

  // --- HUD CODES: paid per finger. Public API never sends a locked code. ---
  if(path==='/api/hud' && method==='GET'){
    const {user}=await getCustomer(request, env, null);
    return json({ok:true, signed_in:!!user, huds:await getHudCodes(env, user, false)});
  }
  if(path==='/api/admin/hud' && method==='GET'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    return json({ok:true, huds:await getHudCodes(env, null, true)});
  }
  if(path==='/api/admin/hud' && method==='POST'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    if(!env.DB) return json({ok:false, error:'Database not connected'}, 500);
    await ensureHudTable(env);
    const list=Array.isArray(body.huds)?body.huds:[];
    const now=new Date().toISOString();
    for(const item of list){
      const finger=String(item.finger||'');
      const def=HEFGE_HUD_DEFAULTS.find(d=>d.finger===finger);
      if(!def) return json({ok:false, error:'Invalid finger type: '+finger}, 400);
      const code=String(item.code||'').trim();
      if(code && !/^#FFHUD[A-Za-z0-9_-]{6,70}$/.test(code)) return json({ok:false, error:finger+'-finger code must start with #FFHUD and contain no spaces. Copy it directly from Free Fire.'}, 400);
      const note=String(item.note||def.note).trim().slice(0,160);
      await env.DB.prepare('INSERT INTO hud_codes (finger, code, title, note, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(finger) DO UPDATE SET code=excluded.code, title=excluded.title, note=excluded.note, updated_at=excluded.updated_at')
        .bind(finger, code, def.title, note, now).run();
    }
    return json({ok:true, message:'HUD codes saved. Customers who pay for that finger can copy now.', huds:await getHudCodes(env, null, true)});
  }
  if(path==='/api/admin/config/payment' && method==='GET'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    const pub=getPaystackPublic(env);
    const masked=pub? pub.slice(0,7)+'...'+pub.slice(-4) : 'not set';
    return json({ok:true, config:{mode: env.PAYSTACK_MODE||'live', configured: !!(env.PAYSTACK_LIVE_SECRET_KEY||env.PAYSTACK_SECRET_KEY), public_key_masked: masked, callback_url:'https://freefiresensitivity.hefge.cloud/api/payments/callback', webhook_url:'https://freefiresensitivity.hefge.cloud/api/payments/webhook/paystack', note:'Secrets never shown.', paypal:{configured:paypalConfigured(env), env:paypalEnvName(env), client_id_set:!!env.PAYPAL_CLIENT_ID, secret_set:!!env.PAYPAL_SECRET, prices:{prod_pro:HEFGE_PRODUCTS.prod_pro.price_usd, prod_regenerate:HEFGE_PRODUCTS.prod_regenerate.price_usd, prod_hud_2:HEFGE_PRODUCTS.prod_hud_2.price_usd, prod_hud_3:HEFGE_PRODUCTS.prod_hud_3.price_usd, prod_hud_4:HEFGE_PRODUCTS.prod_hud_4.price_usd}}}});
  }


  // --- CANCEL PENDING ORDER (customer) ---
  if(path==='/api/orders/cancel' && method==='POST'){
    const {user}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to cancel'}, 401);
    const order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(body.order_id, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    if(order.status==='paid') return json({ok:false, error:'Paid order cannot be cancelled'}, 400);
    if(order.status==='cancelled') return json({ok:true, message:'Already cancelled'});
    await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind('cancelled', order.id).run();
    return json({ok:true, message:'Order cancelled'});
  }
  // --- PAYSTACK STATUS (public, no secret revealed) ---
  if(path==='/api/payments/status' && method==='GET'){
    const secret=getPaystackSecret(env);
    return json({ok:true, configured: !!secret, paystack_configured: !!secret, mode: env.PAYSTACK_MODE||'live', public_key_set: !!getPaystackPublic(env), paypal_configured: paypalConfigured(env), paypal_env: paypalEnvName(env), paypal_prices:{prod_pro:HEFGE_PRODUCTS.prod_pro.price_usd, prod_regenerate:HEFGE_PRODUCTS.prod_regenerate.price_usd, prod_hud_2:HEFGE_PRODUCTS.prod_hud_2.price_usd, prod_hud_3:HEFGE_PRODUCTS.prod_hud_3.price_usd, prod_hud_4:HEFGE_PRODUCTS.prod_hud_4.price_usd}});
  }
  // --- OWNER RESET (no old password needed, uses ADMIN_SETUP_TOKEN) ---
  // POST /api/auth/reset-password  {setup_token, email, new_password}
  // Use only if login still says wrong password after this fix.
  if(path==='/api/auth/reset-password' && method==='POST'){
    if(body.setup_token !== getAdminToken(env)) return json({ok:false, error:'Invalid setup token'}, 401);
    const email=String(body.email||'').toLowerCase().trim(); const np=body.new_password||'';
    if(!email || np.length<8) return json({ok:false, error:'Email and new password (min 8) required'}, 400);
    const user=await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
    if(!user) return json({ok:false, error:'No customer with that email'}, 404);
    const {hash:nh, salt:ns}=await hashPassword(np);
    await env.DB.prepare('UPDATE users SET password_hash=?, password_salt=? WHERE id=?').bind(nh, ns, user.id).run();
    return json({ok:true, message:'Password reset. Please sign in with new password.'});
  }
  if(path==='/api/admin/reset-password' && method==='POST'){
    if(body.setup_token !== getAdminToken(env)) return json({ok:false, error:'Invalid setup token'}, 401);
    const email=String(body.email||'').toLowerCase().trim(); const np=body.new_password||'';
    if(!email || np.length<8) return json({ok:false, error:'Email and new password (min 8) required'}, 400);
    const admin=await env.DB.prepare('SELECT id FROM admin_users WHERE email=?').bind(email).first();
    if(!admin) return json({ok:false, error:'No admin with that email'}, 404);
    const {hash:nh, salt:ns}=await hashPassword(np);
    await env.DB.prepare('UPDATE admin_users SET password_hash=?, password_salt=? WHERE id=?').bind(nh, ns, admin.id).run();
    return json({ok:true, message:'Admin password reset.'});
  }
  return json({ok:false, error:'Route not found: '+path}, 404);
}
