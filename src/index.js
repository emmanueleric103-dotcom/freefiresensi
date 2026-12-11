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
    // Static assets (Cloudflare Assets binding)
    try {
      if (env.ASSETS) {
        let res = await env.ASSETS.fetch(request);
        // SPA fallback for clean URLs like /login (without .html)
        if (res.status === 404) {
          const map = {'/':'/index.html','/login':'/login.html','/register':'/register.html','/customize':'/customize.html','/packages':'/packages.html','/account':'/account.html','/admin':'/admin.html'};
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
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const key=await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2', salt, iterations:60000, hash:'SHA-256'}, key, 256);
  const saltB64=b64urlEncode(salt); const hashB64=b64urlEncode(bits);
  return `pbkdf2$60000$${saltB64}$${hashB64}`;
}
async function verifyPassword(password, stored){
  try{
    if(!stored) return false;
    if(stored.startsWith('pbkdf2$')){
      const [, iterStr, saltB64, hashB64]=stored.split('$');
      const iterations=parseInt(iterStr)||60000;
      const salt=b64urlDecode(saltB64);
      const key=await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits=await crypto.subtle.deriveBits({name:'PBKDF2', salt, iterations, hash:'SHA-256'}, key, 256);
      return b64urlEncode(bits)===hashB64;
    }
    // legacy plain fallback (should not happen)
    return false;
  }catch{ return false; }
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
function calcEngine(input){
  const dpi=parseInt(input.dpi||400); const fingers=parseInt(input.fingers||2);
  let base={general:100, red_dot:105, scope_2x:110, scope_4x:115, sniper:95, free_look:120};
  // DPI adjust: higher DPI -> slightly lower sens, clamped +-30
  const dpiAdj = dpi>500 ? -8 : dpi<300 ? 8 : 0;
  const style = input.play_style||input.style||'balanced';
  const styleAdj = style==='fast' ? 8 : style==='controlled' ? -8 : 0;
  const out={};
  for(const k of Object.keys(base)){
    let v=base[k]+dpiAdj+styleAdj;
    v=Math.max(base[k]-30, Math.min(base[k]+30, v));
    out[k]=Math.round(v);
  }
  const fire = parseInt(input.fire_button_size||52);
  return {general:out.general, red_dot:out.red_dot, scope_2x:out.scope_2x, scope_4x:out.scope_4x, sniper:out.sniper, free_look:out.free_look, fire_button_size:fire, dpi_recommended: dpi||400, hud_recommendation:'3-finger HUD, fire button '+fire+', drag '+ (input.drag_preference||'balanced'), explanations:[`Base ${base.general} adjusted by DPI ${dpi} (${dpiAdj}) and style ${style} (${styleAdj})`, 'Max change +-30 applied'], disclaimer:'Sensitivity improves control. It does not guarantee headshots.'};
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
    const result=calcEngine(body);
    return json({ok:true, result});
  }
  // --- AUTH REGISTER ---
  if(path==='/api/auth/register' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim(); const password=body.password||''; const display_name=body.display_name||'';
    if(!email || password.length<8) return json({ok:false, error:'Email and password (min 8) required'}, 400);
    const ex=await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
    if(ex) return json({ok:false, error:'Account already exists. Please sign in.'}, 400);
    const id=genId('usr'); const hash=await hashPassword(password);
    await env.DB.prepare('INSERT INTO users (id, email, password_hash, display_name, created_at) VALUES (?,?,?,?,?)').bind(id, email, hash, display_name, new Date().toISOString()).run();
    const token=await signJWT({user_id:id, id:id, sub:id, email, role:'customer'}, env.JWT_SECRET);
    return json({ok:true, token, user:{id, email, display_name}});
  }
  // --- AUTH LOGIN ---
  if(path==='/api/auth/login' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim(); const password=body.password||'';
    const user=await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
    if(!user) return json({ok:false, error:'No account with that email. Please create one.'}, 401);
    const okPass=await verifyPassword(password, user.password_hash);
    if(!okPass) return json({ok:false, error:'Wrong password.'}, 401);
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
    const {results}=await env.DB.prepare('SELECT * FROM results WHERE user_id=? ORDER BY created_at DESC').bind(user.id).all();
    return json({ok:true, results: results.map(r=>({...r, settings_json: r.settings_json?JSON.parse(r.settings_json):{}}))});
  }
  // --- CREATE ORDER (THE FIX) ---
  if(path==='/api/orders' && method==='POST'){
    const {user, reason}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to checkout', debug_reason: reason}, 401);
    const product_id=body.product_id||'prod_basic';
    const product=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(product_id).first();
    if(!product) return json({ok:false, error:'Package not found'}, 400);
    const orderId=genId('ord');
    await env.DB.prepare('INSERT INTO orders (id, user_id, product_id, product_name_snapshot, price_kobo, status, device_input_json, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(orderId, user.id, product.id, product.name, product.price_kobo, 'pending', JSON.stringify(body.device_input||{}), new Date().toISOString()).run();
    return json({ok:true, order:{id:orderId, product_name:product.name, product_id:product.id, price_kobo:product.price_kobo, price_naira: product.price_kobo/100, status:'pending'}});
  }
  // --- PAYMENTS INITIATE ---
  if(path==='/api/payments/initiate' && method==='POST'){
    const {user}=await getCustomer(request, env, body.token);
    if(!user) return json({ok:false, error:'Sign in to pay'}, 401);
    const order=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(body.order_id, user.id).first();
    if(!order) return json({ok:false, error:'Order not found'}, 404);
    const secret=env.PAYSTACK_LIVE_SECRET_KEY || env.PAYSTACK_SECRET_KEY || '';
    if(!secret) return json({ok:false, error:'Paystack not configured on Worker', reference: order.id});
    const reference='HEFGE-'+order.id+'-'+Date.now();
    const res=await fetch('https://api.paystack.co/transaction/initialize', {method:'POST', headers:{Authorization:'Bearer '+secret, 'Content-Type':'application/json'}, body: JSON.stringify({email:user.email, amount: order.price_kobo, reference, callback_url: (env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud')+'/api/payments/callback', metadata:{order_id:order.id, user_id:user.id}})});
    const data=await res.json();
    if(!data.status) return json({ok:false, error:data.message||'Paystack init failed', reference}, 400);
    await env.DB.prepare('UPDATE orders SET paystack_reference=? WHERE id=?').bind(reference, order.id).run();
    return json({ok:true, checkout_url: data.data.authorization_url, reference});
  }
  // --- PAYMENTS CALLBACK (Paystack redirects here) ---
  if(path==='/api/payments/callback' && method==='GET'){
    const reference=url.searchParams.get('reference')||url.searchParams.get('trxref')||'';
    const secret=env.PAYSTACK_LIVE_SECRET_KEY || env.PAYSTACK_SECRET_KEY || '';
    let verified=false;
    if(secret && reference){
      const r=await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(reference), {headers:{Authorization:'Bearer '+secret}});
      const d=await r.json(); verified = d.status && d.data && d.data.status==='success';
      if(verified){
        const order=await env.DB.prepare('SELECT * FROM orders WHERE paystack_reference=?').bind(reference).first();
        if(order && order.status!=='paid'){
          await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind('paid', order.id).run();
          const input=order.device_input_json?JSON.parse(order.device_input_json):{};
          const settings=calcEngine(input);
          const rid=genId('res');
          await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v2080', new Date().toISOString()).run();
        }
      }
    }
    const base=env.PUBLIC_URL||'https://freefiresensitivity.hefge.cloud';
    return Response.redirect(base+'/account.html?payment='+(verified?'success':'failed')+'&reference='+encodeURIComponent(reference), 302);
  }
  // --- PAYSTACK WEBHOOK ---
  if(path==='/api/payments/webhook/paystack' && method==='POST'){
    const secret=env.PAYSTACK_LIVE_SECRET_KEY || env.PAYSTACK_SECRET_KEY || '';
    // Verify signature if secret exists (HMAC SHA512 of raw body)
    // For simplicity, verify by fetching transaction if event is charge.success
    const event=body;
    if(event.event==='charge.success'){
      const ref=event.data?.reference;
      if(ref){
        const r=await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(ref), {headers:{Authorization:'Bearer '+secret}});
        const d=await r.json();
        if(d.status && d.data.status==='success'){
          const order=await env.DB.prepare('SELECT * FROM orders WHERE paystack_reference=?').bind(ref).first();
          if(order && order.status!=='paid'){
            await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind('paid', order.id).run();
            const input=order.device_input_json?JSON.parse(order.device_input_json):{};
            const settings=calcEngine(input);
            const rid=genId('res');
            await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v2080', new Date().toISOString()).run();
          }
        }
      }
    }
    return json({ok:true});
  }
  // --- ADMIN SETUP ---
  if(path==='/api/admin/setup' && method==='POST'){
    if(body.setup_token !== env.ADMIN_SETUP_TOKEN) return json({ok:false, error:'Invalid setup token'}, 401);
    const email=String(body.email||'').toLowerCase().trim();
    const ex=await env.DB.prepare('SELECT id FROM admin_users WHERE email=?').bind(email).first();
    if(ex) return json({ok:false, error:'Admin already exists'}, 400);
    const id=genId('adm'); const hash=await hashPassword(body.password||'');
    await env.DB.prepare('INSERT INTO admin_users (id, email, password_hash, role, created_at) VALUES (?,?,?,?,?)').bind(id, email, hash, 'owner', new Date().toISOString()).run();
    const token=await signJWT({user_id:id, id:id, sub:id, email, role:'admin'}, env.JWT_SECRET);
    return json({ok:true, token});
  }
  if(path==='/api/admin/login' && method==='POST'){
    const email=String(body.email||'').toLowerCase().trim();
    const admin=await env.DB.prepare('SELECT * FROM admin_users WHERE email=?').bind(email).first();
    if(!admin) return json({ok:false, error:'No admin with that email'}, 401);
    if(!(await verifyPassword(body.password||'', admin.password_hash))) return json({ok:false, error:'Wrong password'}, 401);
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
    return json({ok:true, overview:{total_revenue_kobo: rev.total||0, today_revenue_kobo: today.total||0, total_customers: cust.c||0, recent_orders: recent.results, paystack_mode: env.PAYSTACK_MODE||'live', paystack_configured: !!(env.PAYSTACK_LIVE_SECRET_KEY||env.PAYSTACK_SECRET_KEY)}});
  }
  if(path==='/api/admin/config/payment' && method==='GET'){
    const admin=await getAdmin(request, env);
    if(!admin) return json({ok:false, error:'Admin sign in required'}, 401);
    const pub=env.PAYSTACK_LIVE_PUBLIC_KEY||env.PAYSTACK_PUBLIC_KEY||'';
    const masked=pub? pub.slice(0,7)+'...'+pub.slice(-4) : 'not set';
    return json({ok:true, config:{mode: env.PAYSTACK_MODE||'live', configured: !!(env.PAYSTACK_LIVE_SECRET_KEY||env.PAYSTACK_SECRET_KEY), public_key_masked: masked, callback_url:'https://freefiresensitivity.hefge.cloud/api/payments/callback', webhook_url:'https://freefiresensitivity.hefge.cloud/api/payments/webhook/paystack', note:'Secrets never shown.'}});
  }
  return json({ok:false, error:'Route not found: '+path}, 404);
}
