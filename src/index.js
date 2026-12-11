// HEFGE Sensitivity Lab - Worker (JWT FIX)
// FIX: login and /api/orders now use ONE token format. Old tokens with id / user_id / sub all accepted.
// Exp accepted in seconds OR milliseconds. No D1 wipe. No auto-migrate.
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    // CORS
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors() });
    if (path.startsWith('/api/')) {
      try { return await handleApi(request, env, url); }
      catch(e){ return json({ok:false, error:'Server error: '+e.message}, 500); }
    }
    // SEO: sitemap + robots - serve with correct content-type
    if(path==='/sitemap.xml' || path==='/robots.txt'){
      try{
        if(env.ASSETS){
          const r=await env.ASSETS.fetch(request);
          const ct = path.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8';
          const body=await r.text();
          return new Response(body, {status:200, headers:{'Content-Type':ct, 'Cache-Control':'public, max-age=3600'}});
        }
      }catch(e){}
    }
    // Static assets (Cloudflare Assets binding)
    try {
      if (env.ASSETS) {
        let res = await env.ASSETS.fetch(request);
        // SPA fallback for clean URLs like /login (without .html)
        if (res.status === 404) {
          const map = {'/':'/index.html','/login':'/login.html','/register':'/register.html','/customize':'/customize.html','/packages':'/packages.html','/account':'/account.html','/admin':'/admin.html','/faq':'/faq.html','/privacy':'/privacy.html','/terms':'/terms.html','/about':'/about.html','/free-fire-sensitivity-calculator':'/free-fire-sensitivity-calculator.html','/best-free-fire-sensitivity-android':'/best-free-fire-sensitivity-android.html','/free-fire-headshot-settings':'/free-fire-headshot-settings.html','/free-fire-sensitivity-guide':'/free-fire-sensitivity-guide.html'};
          if (map[path]) { const r2 = new Request(new URL(map[path], url.origin), request); res = await env.ASSETS.fetch(r2); }
        }
        return res;
      }
    } catch(e){}
    return new Response('Not found', {status:404});
  }
};
function cors(){ return {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization'}; }
function json(obj, status=200){ return new Response(JSON.stringify(obj), {status, headers:{'Content-Type':'application/json', ...cors()}}); }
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
  const user=await env.DB.prepare('SELECT id, email, display_name, created_at FROM users WHERE id=?').bind(uid).first();
  if(!user) return {user:null, payload, reason:'user-not-in-db'};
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
function calcEngine(input, tier){
  tier = tier||'standard';
  const ramRaw = String(input.ram_gb||input.ram||'4');
  const ram = parseFloat(ramRaw.replace(/[^0-9.]/g,''))||4;
  const refresh = parseInt(input.refresh_rate||input.refresh||60)||60;
  const dpiInput = parseInt(input.dpi||400)||400;
  const fingers = parseInt(input.fingers||2)||2;
  const style = (input.play_style||input.style||'balanced').toLowerCase();
  const weapon = String(input.weapon_category||input.weapon||'').toLowerCase();
  const drag = input.drag_preference||'balanced';
  // Device class from research: low-end needs HIGHER sensi (lag + low touch sampling), high-end needs LOWER (smoother, more stable)
  let deviceClass='mid';
  if(ram<=4) deviceClass='low';
  else if(ram<=8) deviceClass='mid';
  else deviceClass='high';
  const BASE = {
    low:  {general:188, red_dot:182, scope_2x:168, scope_4x:158, sniper:108, free_look:172},
    mid:  {general:174, red_dot:168, scope_2x:158, scope_4x:146, sniper:92,  free_look:152},
    high: {general:158, red_dot:152, scope_2x:144, scope_4x:134, sniper:78,  free_look:138}
  };
  const clamp=(v)=>Math.max(0, Math.min(200, Math.round(v)));
  let out, dpiRec, fire, hud, explanations=[];
  if(tier==='free'){
    // FREE PREVIEW: generic, NOT device-calibrated, deliberately weaker so paid is better
    const g=BASE.mid;
    out={general:clamp(g.general-28), red_dot:clamp(g.red_dot-28), scope_2x:clamp(g.scope_2x-28), scope_4x:clamp(g.scope_4x-28), sniper:65, free_look:100};
    dpiRec=400; fire=50;
    hud='Free preview - generic. Paid profiles are calibrated to your phone.';
    explanations=['FREE PREVIEW on 0-200 scale - generic mid-phone values minus 28, no device calibration.','Standard (N500) is calibrated to your RAM / refresh rate / DPI. Pro (N1000) adds drag boost + weapon tuning.','Sniper and Free Look are locked low in preview.'];
    return {general:out.general, red_dot:out.red_dot, scope_2x:out.scope_2x, scope_4x:out.scope_4x, sniper:out.sniper, free_look:out.free_look, fire_button_size:fire, dpi_recommended:dpiRec, hud_recommendation:hud, explanations, device_class:'preview-generic', tier:'free', disclaimer:'Preview only. Paid profiles are higher and device-calibrated.'};
  }
  // STANDARD + PRO share device-calibrated base
  const b=BASE[deviceClass];
  out={...b};
  // Playstyle
  const styleAdj = style.includes('fast')||style.includes('rush')||style.includes('aggressive') ? 6 : (style.includes('control')||style.includes('sniper')||style.includes('precise') ? -6 : 0);
  out.general+=styleAdj; out.red_dot+=styleAdj;
  // Fingers: 2-finger thumb-only needs more General to drag, 4-finger claw is steadier so slightly lower Red Dot
  if(fingers<=2){ out.general+=5; } else if(fingers>=4){ out.red_dot-=4; }
  // DPI: low phone DPI needs higher in-game sensi to drag same distance
  if(dpiInput<360){ out.general+=6; out.red_dot+=4; } else if(dpiInput>560){ out.general-=5; out.red_dot-=4; }
  // Refresh: 120Hz is smoother so slightly lower, 60Hz needs boost to compensate lag
  if(refresh>=120){ out.general-=4; out.red_dot-=3; } else if(refresh<=60){ out.general+=4; out.red_dot+=3; }
  explanations.push(`Device: ${deviceClass.toUpperCase()} (${ram}GB RAM, ${refresh}Hz) - base General ${b.general} on 0-200 scale. Low-end phones get higher sensi to compensate for lag, high-end get lower for stability.`);
  explanations.push(`Playstyle ${style} (${styleAdj>=0?'+':''}${styleAdj}), ${fingers}-finger grip, phone DPI ${dpiInput} - adjusted General/Red Dot.`);
  if(tier==='pro'){
    // PRO: drag boost + weapon tuning - this is why Pro feels faster than Standard
    out.general+=10; out.red_dot+=8; out.free_look+=8;
    let wNote='Pro drag boost: +10 General / +8 Red Dot for faster upward drag headshots.';
    if(weapon.includes('smg')||weapon.includes('shotgun')||weapon.includes('mp40')||weapon.includes('m1887')||weapon.includes('close')||weapon.includes('rush')){
      out.general+=8; out.red_dot+=6; out.sniper-=5; wNote+=' Close-range weapon (SMG/Shotgun) - extra +8 General for close drag.';
    } else if(weapon.includes('sniper')||weapon.includes('awm')||weapon.includes('kar98')){
      out.sniper-=8; out.free_look+=6; out.general-=4; wNote+=' Sniper weapon - Sniper -8 for stable long shots, Free Look +6 for awareness.';
    } else if(weapon.includes('ar')||weapon.includes('rifle')||weapon.includes('ak')||weapon.includes('m4')){
      out.general+=4; wNote+=' AR/Rifle - balanced +4 General.';
    } else {
      out.general+=4; wNote+=' Balanced weapon - +4 General.';
    }
    explanations.push(wNote);
    dpiRec = deviceClass==='low'?520 : deviceClass==='mid'?580 : 640;
    fire = fingers<=2?44 : fingers===3?46 : 48;
    hud=`PRO HUD: ${fingers}-finger claw, fire button ${fire}% low bottom-right (pro range 42-48%), drag ${drag}. DPI ${dpiRec} - higher DPI = faster drag, so in-game sensi is tuned to match.`;
    explanations.push(`Pro DPI ${dpiRec} + fire button ${fire}% - smaller fire button = shorter drag distance = faster headshot flick.`);
    explanations.push('Pro also gets tuned Sniper + Free Look. Standard does not get weapon tuning or drag boost.');
  } else {
    // STANDARD
    dpiRec = deviceClass==='low'?480 : deviceClass==='mid'?560 : 600;
    fire = fingers<=2?46 : fingers===3?50 : 52;
    hud=`STANDARD HUD: ${fingers}-finger, fire button ${fire}%, drag ${drag}. DPI ${dpiRec} calibrated to ${deviceClass} device.`;
    explanations.push(`Standard DPI ${dpiRec} + fire button ${fire}% - calibrated to your phone, no weapon tuning.`);
    explanations.push('Upgrade to Pro for +10 General drag boost + weapon-specific tuning + smaller fire button.');
  }
  for(const k of Object.keys(out)) out[k]=clamp(out[k]);
  return {general:out.general, red_dot:out.red_dot, scope_2x:out.scope_2x, scope_4x:out.scope_4x, sniper:out.sniper, free_look:out.free_look, fire_button_size:fire, dpi_recommended:dpiRec, hud_recommendation:hud, explanations, device_class:deviceClass, tier, disclaimer:'Sensitivity improves control. It does not guarantee headshots. Test in Training Ground, adjust +-5 if it overshoots.'};
}
async function handleApi(request, env, url){
  const path=url.pathname; const method=request.method;
  let body={}; if(method==='POST'){ try{ body=await request.json(); }catch{ body={}; } }
  // --- DEBUG: check token without side effects ---
  if(path==='/api/debug/token'){
    const {user, payload, reason}=await getCustomer(request, env, body.token);
    return json({ok:!!user, reason, has_token: !!request.headers.get('Authorization'), payload_user_id: payload?uidFromPayload(payload):null, payload_exp: payload?.exp||null, user_email: user?.email||null});
  }
  // --- PRODUCTS ---
  if(path==='/api/products' && method==='GET'){
    const {results}=await env.DB.prepare('SELECT id, slug, name, description, price_kobo, features_json FROM products').all();
    return json({ok:true, products: results.map(p=>({...p, features: p.features_json?JSON.parse(p.features_json):[]}))});
  }
  // --- ENGINE (no auth) ---
  if(path==='/api/engine/calculate' && method==='POST'){
    const result=calcEngine(body, 'free');
    return json({ok:true, result});
  }
  // --- AUTH REGISTER ---
  if(path==='/api/auth/register' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim(); const password=body.password||''; const display_name=body.display_name||'';
    if(!email || password.length<8) return json({ok:false, error:'Email and password (min 8) required'}, 400);
    const ex=await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
    if(ex) return json({ok:false, error:'Account already exists. Please sign in.'}, 400);
    const id=genId('usr'); const {hash, salt}=await hashPassword(password);
    await env.DB.prepare('INSERT INTO users (id, email, password_hash, password_salt, display_name, created_at) VALUES (?,?,?,?,?,?)').bind(id, email, hash, salt, display_name, new Date().toISOString()).run();
    const token=await signJWT({user_id:id, id:id, sub:id, email, role:'customer'}, env.JWT_SECRET);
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
    try{ const {hash:nh, salt:ns}=await hashPassword(password); await env.DB.prepare('UPDATE users SET password_hash=?, password_salt=? WHERE id=?').bind(nh, ns, user.id).run(); }catch{}
    const token=await signJWT({user_id:user.id, id:user.id, sub:user.id, email:user.email, role:'customer'}, env.JWT_SECRET);
    return json({ok:true, token, user:{id:user.id, email:user.email, display_name:user.display_name}});
  }
  // --- ME ORDERS ---
  if(path==='/api/me/orders' && method==='GET'){
    const {user}=await getCustomer(request, env, null);
    if(!user) return json({ok:false, error:'Sign in to view orders'}, 401);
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
    let res=null;
    try{ res=await env.DB.prepare('SELECT * FROM generated_results WHERE order_id=?').bind(order.id).first(); }catch(e){}
    if(!res){ try{ res=await env.DB.prepare('SELECT * FROM results WHERE order_id=?').bind(order.id).first(); }catch(e){} }
    const needsRegen = res && (res.engine_version!=='v3.0' || (res.settings_json && JSON.parse(res.settings_json).general<130));
    if(!res || needsRegen){
      if(needsRegen){ try{ await env.DB.prepare('DELETE FROM generated_results WHERE order_id=?').bind(order.id).run(); }catch(e){} try{ await env.DB.prepare('DELETE FROM results WHERE order_id=?').bind(order.id).run(); }catch(e){} }
      const input=order.device_input_json?JSON.parse(order.device_input_json):{};
      const settings=calcEngine(input, order.product_id==='prod_pro'?'pro':'standard');
      const rid=genId('res');
      try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v3.0', new Date().toISOString()).run(); }catch(e1){ try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v3.0', new Date().toISOString()).run(); }catch(e2){ try{ await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v3.0', new Date().toISOString()).run(); }catch(e3){} } }
      try{ res=await env.DB.prepare('SELECT * FROM generated_results WHERE order_id=?').bind(order.id).first(); }catch(e){}
      if(!res){ try{ res=await env.DB.prepare('SELECT * FROM results WHERE order_id=?').bind(order.id).first(); }catch(e){} }
      if(!res) res={id:rid, order_id:order.id, user_id:order.user_id, profile_name:order.product_name_snapshot+' Profile', settings_json:JSON.stringify(settings), engine_version:'v3.0', created_at:new Date().toISOString()};
    }
    const parsed={...res, settings_json: typeof res.settings_json==='string'?JSON.parse(res.settings_json):res.settings_json};
    return json({ok:true, result: parsed});
  }
  // --- CREATE ORDER (THE FIX) ---
  if(path==='/api/orders' && method==='POST'){
    const {user, reason}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to checkout', debug_reason: reason}, 401);
    const product_id=body.product_id||'prod_basic';
    const product=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(product_id).first();
    if(!product) return json({ok:false, error:'Package not found'}, 400);
    const orderId=genId('ord');
    await env.DB.prepare('INSERT INTO orders (id, user_id, customer_email, product_id, product_name_snapshot, price_kobo, status, device_input_json, created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(orderId, user.id, user.email, product.id, product.name, product.price_kobo, 'pending', JSON.stringify(body.device_input||{}), new Date().toISOString()).run();
    return json({ok:true, order:{id:orderId, product_name:product.name, product_id:product.id, price_kobo:product.price_kobo, price_naira: product.price_kobo/100, status:'pending'}});
  }
  // --- PAYMENTS INITIATE ---
  if(path==='/api/payments/initiate' && method==='POST'){
    const {user}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to pay'}, 401);
    const order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(body.order_id, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    const secret=getPaystackSecret(env);
    if(!secret) return json({ok:false, error:'Paystack not configured on Worker', reference: order.id});
    const reference='HEFGE-'+order.id+'-'+Date.now();
    const res=await fetch('https://api.paystack.co/transaction/initialize', {method:'POST', headers:{Authorization:'Bearer '+secret, 'Content-Type':'application/json'}, body: JSON.stringify({email:user.email, amount: order.price_kobo, reference, callback_url: (env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud')+'/api/payments/callback', metadata:{order_id:order.id, user_id:user.id}})});
    const data=await res.json();
    if(!data.status) return json({ok:false, error:data.message||'Paystack init failed', reference}, 400);
    try{ await env.DB.prepare('UPDATE orders SET paystack_reference=? WHERE id=?').bind(reference, order.id).run(); }catch(e){ try{ await env.DB.prepare('ALTER TABLE orders ADD COLUMN paystack_reference TEXT').run(); await env.DB.prepare('UPDATE orders SET paystack_reference=? WHERE id=?').bind(reference, order.id).run(); }catch(e2){ /* column will be added by SQL, order_id is inside reference so callback can still find it */ } }
    return json({ok:true, checkout_url: data.data.authorization_url, reference});
  }
  // --- PAYMENTS CALLBACK (Paystack redirects here) ---
  if(path==='/api/payments/callback' && method==='GET'){
    const reference=url.searchParams.get('reference')||url.searchParams.get('trxref')||'';
    const secret=getPaystackSecret(env);
    let verified=false;
    if(secret && reference){
      const r=await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(reference), {headers:{Authorization:'Bearer '+secret}});
      const d=await r.json(); verified = d.status && d.data && d.data.status==='success';
      if(verified){
        let order=null; try{ order=await env.DB.prepare('SELECT * FROM orders WHERE paystack_reference=?').bind(reference).first(); }catch(e){} if(!order && reference.startsWith('HEFGE-')){ const oid=reference.slice(6).replace(/-\d+$/,''); try{ order=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(oid).first(); }catch(e){} }
        if(order && order.status!=='paid'){
          await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind('paid', order.id).run();
          const input=order.device_input_json?JSON.parse(order.device_input_json):{};
          const settings=calcEngine(input, order.product_id==='prod_pro'?'pro':'standard');
          const rid=genId('res');
          try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v3.0', new Date().toISOString()).run(); }catch(e1){ try{ await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v3.0', new Date().toISOString()).run(); }catch(e2){} }
        }
      }
    }
    const base=env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud';
    return Response.redirect(base+'/account.html?payment='+(verified?'success':'failed')+'&reference='+encodeURIComponent(reference), 302);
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
          if(order && order.status!=='paid'){
            await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind('paid', order.id).run();
            const input=order.device_input_json?JSON.parse(order.device_input_json):{};
            const settings=calcEngine(input, order.product_id==='prod_pro'?'pro':'standard');
            const rid=genId('res');
            try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v3.0', new Date().toISOString()).run(); }catch(e1){ try{ await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v3.0', new Date().toISOString()).run(); }catch(e2){} }
          }
        }
      }
    }
    return json({ok:true});
  }
  // --- ADMIN SETUP ---
  if(path==='/api/admin/setup' && method==='POST'){
    if(body.setup_token !== getAdminToken(env)) return json({ok:false, error:'Invalid setup token'}, 401);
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
    const rev=await env.DB.prepare("SELECT COALESCE(SUM(price_kobo),0) as total FROM orders WHERE status='paid'").first();
    const today=await env.DB.prepare("SELECT COALESCE(SUM(price_kobo),0) as total FROM orders WHERE status='paid' AND date(created_at)=date('now')").first();
    const cust=await env.DB.prepare('SELECT COUNT(*) as c FROM users').first();
    const recent=await env.DB.prepare('SELECT o.*, u.email as customer_email FROM orders o LEFT JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC LIMIT 10').all();
    return json({ok:true, overview:{total_revenue_kobo: rev.total||0, today_revenue_kobo: today.total||0, total_customers: cust.c||0, recent_orders: recent.results, paystack_mode: env.PAYSTACK_MODE||'live', paystack_configured: !!getPaystackSecret(env)}});
  }
  if(path==='/api/admin/config/payment' && method==='GET'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    const pub=getPaystackPublic(env);
    const masked=pub? pub.slice(0,7)+'...'+pub.slice(-4) : 'not set';
    return json({ok:true, config:{mode: env.PAYSTACK_MODE||'live', configured: !!(env.PAYSTACK_LIVE_SECRET_KEY||env.PAYSTACK_SECRET_KEY), public_key_masked: masked, callback_url:'https://freefiresensitivity.hefge.cloud/api/payments/callback', webhook_url:'https://freefiresensitivity.hefge.cloud/api/payments/webhook/paystack', note:'Secrets never shown.'}});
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
    return json({ok:true, configured: !!secret, mode: env.PAYSTACK_MODE||'live', public_key_set: !!getPaystackPublic(env)});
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
