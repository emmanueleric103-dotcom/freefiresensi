// HEFGE Sensitivity Lab - Cloudflare Worker API + Static Assets
// D1 is permanent. Never DROP tables in migrations. All prices server-side. Never trust frontend for payment.
import { calculateSensitivity } from './lib/engine.js';
import { hashPassword, verifyPassword, randomId, signJWT, verifyJWT, getBearer } from './lib/auth.js';
import { json, err, isEmail, cleanStr, num, rateLimit, audit, SEC_HEADERS } from './lib/security.js';
import { createCheckout, verifyTransaction, verifyWebhookSignature, getPaystackConfig, isConfigured } from './lib/payments/paystack.js';

async function getParams(env){
  const rows = await env.DB.prepare('SELECT key, value_json FROM engine_params').all();
  const out={}; for(const r of rows.results||[]) { try{ out[r.key]=JSON.parse(r.value_json);}catch{} } return out;
}
// Fulfil order ONLY after Paystack verify says success AND amount matches order. Never trust ?status=success or webhook alone.
async function fulfillOrder(env, order, payment, v){
  if(order.status==='paid'){
    const existing = await env.DB.prepare('SELECT * FROM generated_results WHERE order_id=?').bind(order.id).first();
    return {alreadyPaid:true, result: existing};
  }
  if(!v.ok) return {ok:false, error:v.message||'Verify failed'};
  if(v.amountKobo !== order.price_kobo){
    await audit(env,'system',null,'payment_amount_mismatch','payments',payment.id,{expected:order.price_kobo, got:v.amountKobo, reference:payment.reference});
    return {ok:false, error:'Amount mismatch: expected '+order.price_kobo+' kobo, Paystack says '+v.amountKobo+'. NOT marked paid.'};
  }
  if(v.currency && order.currency && v.currency!==order.currency) return {ok:false, error:'Currency mismatch'};
  await env.DB.prepare("UPDATE payments SET status='success', verified_at=datetime('now'), raw_response_json=? WHERE id=?").bind(JSON.stringify(v.raw||v), payment.id).run();
  await env.DB.prepare("UPDATE orders SET status='paid', updated_at=datetime('now') WHERE id=?").bind(order.id).run();
  // Generate sensitivity result from device_input_json saved at order time
  let result = await env.DB.prepare('SELECT * FROM generated_results WHERE order_id=?').bind(order.id).first();
  if(!result){
    try{
      const deviceInput = JSON.parse(order.device_input_json||'{}');
      const params = await getParams(env);
      // Find device profile - any name works, fallback to Generic (no exact model needed)
      let device = null;
      try{ device = await env.DB.prepare('SELECT * FROM device_profiles WHERE LOWER(manufacturer)=LOWER(?) OR LOWER(model)=LOWER(?) LIMIT 1').bind(deviceInput.manufacturer||'', deviceInput.model||'').first(); }catch{}
      const calc = calculateSensitivity(deviceInput, device, params);
      const rid = randomId('res_');
      await env.DB.prepare('INSERT INTO generated_results (id,order_id,user_id,profile_name,settings_json,explanation_json,engine_version) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot||'HEFGE Profile', JSON.stringify({general:calc.general, red_dot:calc.red_dot, scope_2x:calc.scope_2x, scope_4x:calc.scope_4x, sniper:calc.sniper, free_look:calc.free_look, fire_button_size:calc.fire_button_size, dpi_recommended:calc.dpi_recommended, dpi_used:calc.dpi_used, hud_recommendation:calc.hud_recommendation, test_plan:calc.test_plan, breakdown:calc.breakdown}), JSON.stringify(calc.explanations||[]), 'v1.1').run();
      result = await env.DB.prepare('SELECT * FROM generated_results WHERE id=?').bind(rid).first();
    }catch(e){
      await audit(env,'system',null,'result_generate_failed','orders',order.id,{error:String(e.message||e)});
    }
  }
  await audit(env,'system',null,'order_paid','orders',order.id,{reference:payment.reference, amount:order.price_kobo});
  return {ok:true, result};
}
function tokenIsExpired(tok){ try{ const parts=tok.split('.'); if(parts.length!==3) return false; let b64=parts[1].replace(/-/g,'+').replace(/_/g,'/'); while(b64.length%4) b64+='='; const payload=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)))); return payload.exp && payload.exp < Math.floor(Date.now()/1000); }catch{ return false; } }
async function requireUser(env, req){
  const t=getBearer(req); if(!t) return null;
  const p=await verifyJWT(t, env.JWT_SECRET||'dev-secret-change-me'); if(!p||p.type!=='user') return null;
  return await env.DB.prepare('SELECT id,email,display_name,status FROM users WHERE id=?').bind(p.sub).first();
}
async function requireAdmin(env, req){
  const t=getBearer(req); if(!t) return null;
  const p=await verifyJWT(t, env.JWT_SECRET||'dev-secret-change-me'); if(!p||p.type!=='admin') return null;
  return await env.DB.prepare('SELECT id,email,role,is_active FROM admin_users WHERE id=?').bind(p.sub).first();
}

export default {
  async fetch(req, env, ctx){
    const url = new URL(req.url);
    const path = url.pathname;
    try{
      // API routes
      if(path.startsWith('/api/')) return await handleApi(req, env, url, path);
      // With run_worker_first = ["/api/*"], Cloudflare serves /public/* automatically
      // and only calls this Worker for /api/*. If you reach here for a non-API path,
      // it means assets config is missing - return a clear hint, not a crash.
      if(env.ASSETS){
        try{
          const res = await env.ASSETS.fetch(req);
          if(res.status===404 && !path.includes('.')){
            return await env.ASSETS.fetch(new Request(new URL('/', req.url), req));
          }
          return res;
        }catch(e){ /* fall through */ }
      }
      return new Response('HEFGE OK - API is running. Frontend is served from /public via assets config. If you see this on /, check wrangler.toml assets = { directory = "./public" } and that public/ is at repo root.', {status:200, headers:{'Content-Type':'text/plain'}});
    }catch(e){
      console.error('Worker error', e);
      const msg = String(e && e.message || e);
      if(msg.includes('no such table') || msg.includes('no such column')){
        return err('Database tables not created yet. Run: npx wrangler d1 migrations apply hefge-sensitivity-lab-db --remote', 500, 'DB_NOT_MIGRATED');
      }
      return err('Server error: ' + msg, 500, 'SERVER_ERROR');
    }
  }
};

async function handleApi(req, env, url, path){
  const method = req.method;
  // Health
  if(path==='/api/health' && method==='GET') return json({ok:true, app:'HEFGE Sensitivity Lab', time:new Date().toISOString(), paystack_mode: (env.PAYSTACK_MODE||env.PAYSHARK_MODE||'test')});
  if(path==='/api/health/db' && method==='GET'){
    try{
      const tables = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
      const names = (tables.results||[]).map(r=>r.name);
      const users = names.includes('users') ? await env.DB.prepare('SELECT COUNT(*) as c FROM users').first() : null;
      const admins = names.includes('admin_users') ? await env.DB.prepare('SELECT COUNT(*) as c FROM admin_users').first() : null;
      const prods = names.includes('products') ? await env.DB.prepare('SELECT COUNT(*) as c FROM products').first() : null;
      return json({ok:true, tables:names, users:users?.c ?? null, admin_users:admins?.c ?? null, products:prods?.c ?? null, migrated: names.includes('admin_users') && names.includes('users')});
    }catch(e){ return json({ok:false, error:String(e.message||e), migrated:false}, 500); }
  }

  // Products - public, prices from DB only
  if(path==='/api/products' && method==='GET'){
    const r = await env.DB.prepare('SELECT id,slug,name,description,price_kobo,currency,category,features_json,sort_order FROM products WHERE is_active=1 ORDER BY sort_order').all();
    return json({ok:true, products:(r.results||[]).map(p=>({...p, features_json: JSON.parse(p.features_json||'[]'), price_naira: p.price_kobo/100}))});
  }

  // Devices - public presets from DB
  if(path==='/api/devices' && method==='GET'){
    const r = await env.DB.prepare('SELECT manufacturer, model, ram_gb, refresh_rate, base_dpi FROM device_profiles WHERE is_active=1 ORDER BY manufacturer, model').all();
    return json({ok:true, devices: r.results||[]});
  }

  // Engine preview - deterministic, rate-limited, does NOT unlock paid result
  if(path==='/api/engine/calculate' && method==='POST'){
    const ip = req.headers.get('CF-Connecting-IP')||'local';
    if(!(await rateLimit(env, 'engine:'+ip, 30, 60))) return err('Too many requests. Try again in a minute.', 429, 'RATE_LIMITED');
    const body = await req.json().catch(()=>({}));
    const cs = body.current_sensitivity||{};
    const cleanCur = (v)=>{ const n=Number(v); if(v===''||v==null||isNaN(n)) return null; return Math.max(0, Math.min(200, Math.round(n))); };
    const input = {
      manufacturer: cleanStr(body.manufacturer,80), model: cleanStr(body.model,80),
      ram_gb: num(body.ram_gb,4,1,32), refresh_rate: num(body.refresh_rate,60,30,240),
      dpi: num(body.dpi,400,120,1200), fingers: cleanStr(body.fingers||'2',2),
      fire_button_size: num(body.fire_button_size,52,30,80),
      play_style: cleanStr(body.play_style||'balanced',20), weapon_category: cleanStr(body.weapon_category||'all',20),
      drag_preference: cleanStr(body.drag_preference||'balanced',20),
      feel: cleanStr(body.feel||'just_right',20),
      phone_tier: cleanStr(body.phone_tier||'unknown',20),
      screen_size_inches: body.screen_size_inches ? Number(body.screen_size_inches) : null,
      resolution_width: body.resolution_width ? Number(body.resolution_width) : null,
      resolution_height: body.resolution_height ? Number(body.resolution_height) : null,
      current_sensitivity: { general: cleanCur(cs.general), red_dot: cleanCur(cs.red_dot), scope_2x: cleanCur(cs.scope_2x), scope_4x: cleanCur(cs.scope_4x), sniper: cleanCur(cs.sniper), free_look: cleanCur(cs.free_look), fire_button_size: cs.fire_button_size===''||cs.fire_button_size==null?null:Number(cs.fire_button_size) }
    };
    let device=null;
    if(input.manufacturer && input.model){
      device = await env.DB.prepare('SELECT * FROM device_profiles WHERE manufacturer=? AND model=? AND is_active=1').bind(input.manufacturer, input.model).first();
    }
    if(!device) device = await env.DB.prepare("SELECT * FROM device_profiles WHERE manufacturer='Generic'").first();
    const params = await getParams(env);
    const result = calculateSensitivity(input, device, params);
    return json({ok:true, preview:true, input, device: device?{manufacturer:device.manufacturer, model:device.model}:null, result});
  }

  // Auth - Customer
  if(path==='/api/auth/register' && method==='POST'){
    const b = await req.json().catch(()=>({}));
    const email = cleanStr(b.email||'',150).toLowerCase();
    if(!isEmail(email)) return err('Enter a valid email',400);
    if(!b.password || b.password.length<8) return err('Password must be at least 8 characters',400);
    const existing = await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
    if(existing) return err('Account already exists. Please sign in.',409);
    let hash, salt; try{ const h=await hashPassword(b.password); hash=h.hash; salt=h.salt; }catch(e){ return err('REGISTER_HASH_FAILED: ' + String(e.message||e), 500); }
    const id = randomId('user_');
    try{ await env.DB.prepare('INSERT INTO users (id,email,password_hash,password_salt,display_name) VALUES (?,?,?,?,?)').bind(id,email,hash,salt,cleanStr(b.display_name||'',80)).run(); }catch(e){ return err('REGISTER_INSERT_FAILED: ' + String(e.message||e), 500); }
    await audit(env,'user',id,'register','users',id,{});
    const token = await signJWT({sub:id,type:'user',email}, env.JWT_SECRET||'dev-secret-change-me');
    return json({ok:true, token, user:{id,email,display_name:b.display_name||''}});
  }
  if(path==='/api/auth/login' && method==='POST'){
    const ip = req.headers.get('CF-Connecting-IP')||'local';
    if(!(await rateLimit(env,'login:'+ip,10,300))) return err('Too many login attempts. Wait 5 minutes.',429,'RATE_LIMITED');
    const b = await req.json().catch(()=>({}));
    const email = cleanStr(b.email||'',150).toLowerCase();
    const u = await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
    if(!u) return err('Invalid email or password',401);
    if(u.status==='suspended') return err('Account suspended. Contact support.',403);
    const ok = await verifyPassword(b.password||'', u.password_hash, u.password_salt);
    if(!ok) return err('Invalid email or password',401);
    await env.DB.prepare('UPDATE users SET updated_at=datetime(\'now\') WHERE id=?').bind(u.id).run();
    const token = await signJWT({sub:u.id,type:'user',email:u.email}, env.JWT_SECRET||'dev-secret-change-me');
    return json({ok:true, token, user:{id:u.id,email:u.email,display_name:u.display_name}});
  }
  if(path==='/api/auth/me' && method==='GET'){
    const tok = getBearer(req);
    const u = await requireUser(env, req);
    if(!u){
      if(tok && tokenIsExpired(tok)) return err('Session expired. Please sign in again. Your customization is saved.',401,'SESSION_EXPIRED');
      return err('Not signed in',401,'UNAUTHENTICATED');
    }
    return json({ok:true, user:u});
  }

  // Orders - create pending, price ALWAYS from DB
  if(path==='/api/orders' && method==='POST'){
    const tok = getBearer(req);
    const u = await requireUser(env, req);
    if(!u){
      if(tok && tokenIsExpired(tok)) return err('Session expired. Please sign in again. Your customization is saved.',401,'SESSION_EXPIRED');
      return err('Sign in to checkout',401,'UNAUTHENTICATED');
    }
    const b = await req.json().catch(()=>({}));
    const product = await env.DB.prepare('SELECT * FROM products WHERE id=? AND is_active=1').bind(cleanStr(b.product_id||'',80)).first();
    if(!product) return err('Product not found',404);
    const orderId = randomId('hefge_');
    const deviceInput = JSON.stringify(b.device_input||{});
    await env.DB.prepare('INSERT INTO orders (id,user_id,product_id,product_name_snapshot,price_kobo,currency,status,customer_email,device_input_json) VALUES (?,?,?,?,?,?,?,?,?)').bind(orderId,u.id,product.id,product.name,product.price_kobo,product.currency,'pending',u.email,deviceInput).run();
    await audit(env,'user',u.id,'order_created','orders',orderId,{product:product.id, amount:product.price_kobo});
    return json({ok:true, order:{id:orderId, product_id:product.id, product_name:product.name, price_kobo:product.price_kobo, price_naira:product.price_kobo/100, currency:product.currency, status:'pending'}});
  }
  if(path==='/api/me/orders' && method==='GET'){
    const u = await requireUser(env, req); if(!u) return err('Not signed in',401);
    const r = await env.DB.prepare('SELECT o.*, p.name as product_name FROM orders o LEFT JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 50').bind(u.id).all();
    return json({ok:true, orders:r.results||[]});
  }
  if(path==='/api/me/results' && method==='GET'){
    const u = await requireUser(env, req); if(!u) return err('Not signed in',401);
    const r = await env.DB.prepare('SELECT gr.*, o.product_name_snapshot FROM generated_results gr LEFT JOIN orders o ON o.id=gr.order_id WHERE gr.user_id=? ORDER BY gr.created_at DESC LIMIT 50').bind(u.id).all();
    return json({ok:true, results:(r.results||[]).map(x=>({...x, settings_json: JSON.parse(x.settings_json||'{}'), explanation_json: JSON.parse(x.explanation_json||'[]')}))});
  }
  // Single result - ownership enforced server-side (IDOR protection)
  if(path.startsWith('/api/me/results/') && method==='GET'){
    const u = await requireUser(env, req); if(!u) return err('Not signed in',401);
    const id = path.split('/').pop();
    const row = await env.DB.prepare('SELECT * FROM generated_results WHERE id=? AND user_id=?').bind(id,u.id).first();
    if(!row) return err('Result not found',404);
    return json({ok:true, result:{...row, settings_json: JSON.parse(row.settings_json||'{}'), explanation_json: JSON.parse(row.explanation_json||'[]')}});
  }

  // Payments
  if(path==='/api/payments/initiate' && method==='POST'){
    const tok = getBearer(req);
    const u = await requireUser(env, req);
    if(!u){
      if(tok && tokenIsExpired(tok)) return err('Session expired. Please sign in again.',401,'SESSION_EXPIRED');
      return err('Sign in to pay',401,'UNAUTHENTICATED');
    }
    const b = await req.json().catch(()=>({}));
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(cleanStr(b.order_id||'',80), u.id).first();
    if(!order) return err('Order not found',404);
    if(order.status==='paid') return err('Order already paid',409);
    // Create payment row idempotently: if pending payment exists, reuse it
    let pay = await env.DB.prepare('SELECT * FROM payments WHERE order_id=? AND status=?').bind(order.id,'pending').first();
    if(!pay){
      const ref = 'HEFGE-'+Date.now().toString(36).toUpperCase()+'-'+crypto.getRandomValues(new Uint8Array(4)).reduce((a,c)=>a+c.toString(16).padStart(2,'0'),'').toUpperCase();
      const pid = randomId('pay_');
      const cfg = getPaystackConfig(env);
      await env.DB.prepare('INSERT INTO payments (id,order_id,provider,mode,reference,amount_kobo,currency,status) VALUES (?,?,?,?,?,?,?,?)').bind(pid,order.id,'paystack',cfg.mode,ref,order.price_kobo,order.currency,'pending').run();
      await env.DB.prepare('UPDATE orders SET payshark_reference=?, updated_at=datetime(\'now\') WHERE id=?').bind(ref,order.id).run();
      pay = {id:pid, reference:ref, mode:cfg.mode};
    }
    const baseUrl = (env.APP_URL||'https://freefiresensitivity.hefge.cloud').replace(/\/$/,'');
    const checkout = await createCheckout(env, {order: {...order, paystack_reference: pay.reference, reference: pay.reference}, amountKobo:order.price_kobo, currency:order.currency, customerEmail:u.email, callbackUrl: baseUrl+'/api/payments/callback?reference='+encodeURIComponent(pay.reference)});
    if(!checkout.ok){
      // Do NOT mark paid. Return clear 501 so frontend shows "Paystack not yet connected - contact admin"
      return json({ok:false, error:checkout.message, code:checkout.code, paystack_mode: pay.mode, reference: pay.reference, order_id: order.id, amount_kobo: order.price_kobo}, 501);
    }
    return json({ok:true, checkout_url: checkout.checkout_url, reference: pay.reference});
  }
  if(path==='/api/payments/verify' && method==='GET'){
    const u = await requireUser(env, req); if(!u) return err('Sign in',401);
    const ref = url.searchParams.get('reference')||url.searchParams.get('trxref')||'';
    const pay = await env.DB.prepare('SELECT * FROM payments WHERE reference=?').bind(ref).first();
    if(!pay) return err('Payment not found',404);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').bind(pay.order_id, u.id).first();
    if(!order) return err('Order not found for this user',403);
    // Always re-verify with Paystack, never trust ?status=success
    const v = await verifyTransaction(env, ref);
    if(!v.ok) return json({ok:false, error:v.message, code:v.code, status:v.status||null, payment:{reference:pay.reference, status:pay.status, mode:pay.mode}, order_status:order.status}, 200);
    const f = await fulfillOrder(env, order, pay, v);
    if(!f.ok && !f.alreadyPaid) return json({ok:false, error:f.error, payment:{reference:pay.reference, status:pay.status}, order_status:order.status}, 200);
    const freshOrder = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(order.id).first();
    const freshPay = await env.DB.prepare('SELECT * FROM payments WHERE id=?').bind(pay.id).first();
    return json({ok:true, payment:freshPay, order:freshOrder, result: f.result||null});
  }
  // Paystack callback from checkout.paystack.com - verifies server-side, then redirects to frontend History
  if(path==='/api/payments/callback' && method==='GET'){
    const ref = url.searchParams.get('reference')||url.searchParams.get('trxref')||'';
    const pay = await env.DB.prepare('SELECT * FROM payments WHERE reference=?').bind(ref).first();
    if(!pay){
      const base = (env.APP_URL||'https://freefiresensitivity.hefge.cloud').replace(/\/$/,'');
      return Response.redirect(base+'/#/account?payment=not_found', 302);
    }
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(pay.order_id).first();
    const v = await verifyTransaction(env, ref);
    if(v.ok && order) await fulfillOrder(env, order, pay, v);
    const base = (env.APP_URL||'https://freefiresensitivity.hefge.cloud').replace(/\/$/,'');
    const ok = v.ok ? 'success' : 'failed';
    return Response.redirect(base+'/#/account?payment='+ok+'&reference='+encodeURIComponent(ref), 302);
  }
  // Paystack webhook - POST https://freefiresensitivity.hefge.cloud/api/payments/webhook/paystack
  // Also accept /api/payments/webhook and legacy /api/payments/webhook/payshark
  if((path==='/api/payments/webhook/paystack' || path==='/api/payments/webhook' || path==='/api/payments/webhook/payshark') && method==='POST'){
    const raw = await req.text();
    const sig = await verifyWebhookSignature(env, raw, req.headers);
    if(!sig.valid){
      await audit(env,'webhook',null,'webhook_rejected','payment_events',null,{reason:sig.reason});
      return err('Invalid webhook signature',401,'INVALID_SIGNATURE');
    }
    let evt; try{ evt = JSON.parse(raw); }catch{ return err('Invalid JSON',400); }
    const eventType = evt.event||'';
    const data = evt.data||{};
    const ref = data.reference||'';
    // Idempotency: Paystack may retry webhook - use event id + reference
    const idem = (evt.id ? String(evt.id) : '') + ':' + eventType + ':' + ref;
    try{ await env.DB.prepare('INSERT INTO payment_events (id,payment_id,reference,event_type,provider,mode,signature_valid,payload_json,idempotency_key) VALUES (?,?,?,?,?,?,?,?,?)').bind(randomId('evt_'), null, ref, eventType, 'paystack', (env.PAYSTACK_MODE||'test'), 1, raw, idem).run(); }catch(e){
      if(String(e.message||e).includes('UNIQUE') || String(e.message||e).includes('unique')) return json({ok:true, received:true, duplicate:true});
    }
    if(eventType!=='charge.success') return json({ok:true, received:true, ignored:eventType});
    if(!ref) return json({ok:true, received:true, ignored:'no_reference'});
    const pay = await env.DB.prepare('SELECT * FROM payments WHERE reference=?').bind(ref).first();
    if(!pay) return json({ok:true, received:true, ignored:'payment_not_found'});
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(pay.order_id).first();
    if(!order) return json({ok:true, received:true, ignored:'order_not_found'});
    // Re-verify with Paystack before fulfilling - never trust webhook payload alone
    const v = await verifyTransaction(env, ref);
    if(!v.ok) return json({ok:true, received:true, verify_failed:v.message});
    await fulfillOrder(env, order, pay, v);
    return json({ok:true, received:true, fulfilled:true});
  }

  // Support
  if(path==='/api/support' && method==='POST'){
    const b = await req.json().catch(()=>({}));
    if(!isEmail(b.email||'')) return err('Valid email required',400);
    await env.DB.prepare('INSERT INTO support_requests (id,email,subject,message,user_id) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), cleanStr(b.email,150), cleanStr(b.subject||'Support',150), cleanStr(b.message||'',2000), null).run();
    return json({ok:true, message:'Support request received. We reply within 24 hours.'});
  }

  // Admin - Setup (first owner only, via ADMIN_SETUP_TOKEN, never hardcoded)
  // FIX: step-by-step errors so UI shows REAL reason instead of generic Server error
  if(path==='/api/admin/setup' && method==='POST'){
    try{
      const b = await req.json().catch(()=>({}));
      if((b.setup_token||'') !== (env.ADMIN_SETUP_TOKEN||'')) return err('Invalid setup token',403);
      if(!isEmail(b.email||'')) return err('Valid owner email required',400);
      if(!b.password || b.password.length<12) return err('Owner password must be at least 12 characters',400);
      let count; try{ count = await env.DB.prepare('SELECT COUNT(*) as c FROM admin_users').first(); }catch(e){ return err('ADMIN_STEP_COUNT_FAILED: ' + String(e.message||e), 500); }
      if(count && count.c>0) return err('Owner already exists. Use admin login.',409);
      let hash, salt; try{ const h = await hashPassword(b.password); hash=h.hash; salt=h.salt; }catch(e){ return err('ADMIN_STEP_HASH_FAILED: ' + String(e.message||e), 500); }
      const id = randomId('admin_');
      try{ await env.DB.prepare('INSERT INTO admin_users (id,email,password_hash,password_salt,role) VALUES (?,?,?,?,?)').bind(id, cleanStr(b.email,150).toLowerCase(), hash, salt, 'owner').run(); }catch(e){ return err('ADMIN_STEP_INSERT_FAILED: ' + String(e.message||e), 500); }
      let token; try{ token = await signJWT({sub:id,type:'admin',email:b.email,role:'owner'}, env.JWT_SECRET||'dev-secret-change-me'); }catch(e){ return err('ADMIN_STEP_JWT_FAILED: ' + String(e.message||e), 500); }
      return json({ok:true, token, admin:{id,email:b.email,role:'owner'}});
    }catch(e){ return err('ADMIN_SETUP_FAILED: ' + String(e.message||e), 500); }
  }
  if(path==='/api/admin/login' && method==='POST'){
    const ip = req.headers.get('CF-Connecting-IP')||'local';
    if(!(await rateLimit(env,'admin_login:'+ip,5,300))) return err('Too many admin login attempts. Wait 5 minutes.',429);
    const b = await req.json().catch(()=>({}));
    const a = await env.DB.prepare('SELECT * FROM admin_users WHERE email=?').bind(cleanStr(b.email||'',150).toLowerCase()).first();
    if(!a || !a.is_active) return err('Invalid credentials',401);
    const ok = await verifyPassword(b.password||'', a.password_hash, a.password_salt);
    if(!ok) return err('Invalid credentials',401);
    await env.DB.prepare('UPDATE admin_users SET last_login_at=datetime(\'now\') WHERE id=?').bind(a.id).run();
    const token = await signJWT({sub:a.id,type:'admin',email:a.email,role:a.role}, env.JWT_SECRET||'dev-secret-change-me');
    return json({ok:true, token, admin:{id:a.id,email:a.email,role:a.role}});
  }
  if(path==='/api/admin/overview' && method==='GET'){
    const a = await requireAdmin(env, req); if(!a) return err('Admin only',403);
    const rev = await env.DB.prepare("SELECT COALESCE(SUM(price_kobo),0) as total, COUNT(*) as orders FROM orders WHERE status='paid'").first();
    const today = await env.DB.prepare("SELECT COALESCE(SUM(price_kobo),0) as today FROM orders WHERE status='paid' AND date(created_at)=date('now')").first();
    const counts = await env.DB.prepare("SELECT status, COUNT(*) as c FROM orders GROUP BY status").all();
    const cust = await env.DB.prepare("SELECT COUNT(*) as c FROM users").first();
    const recent = await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 10").all();
    return json({ok:true, overview:{total_revenue_kobo:rev?.total||0, today_revenue_kobo:today?.today||0, total_orders:rev?.orders||0, by_status:counts.results||[], total_customers:cust?.c||0, recent_orders:recent.results||[], paystack_mode: env.PAYSTACK_MODE||'test', paystack_configured: isConfigured(getPaystackConfig(env))}});
  }
  if(path==='/api/admin/orders' && method==='GET'){
    const a = await requireAdmin(env, req); if(!a) return err('Admin only',403);
    const r = await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100').all();
    return json({ok:true, orders:r.results||[]});
  }
  if(path==='/api/admin/payments' && method==='GET'){
    const a = await requireAdmin(env, req); if(!a) return err('Admin only',403);
    const r = await env.DB.prepare('SELECT * FROM payments ORDER BY created_at DESC LIMIT 100').all();
    return json({ok:true, payments:r.results||[]});
  }
  if(path==='/api/admin/products' && method==='GET'){
    const a = await requireAdmin(env, req); if(!a) return err('Admin only',403);
    const r = await env.DB.prepare('SELECT * FROM products ORDER BY sort_order').all();
    return json({ok:true, products:r.results||[]});
  }
  if(path==='/api/admin/export' && method==='GET'){
    const a = await requireAdmin(env, req); if(!a) return err('Admin only',403);
    const type = url.searchParams.get('type')||'orders';
    let rows=[];
    if(type==='orders') rows=(await env.DB.prepare('SELECT id,customer_email,product_name_snapshot,price_kobo,currency,status,payshark_reference,created_at FROM orders ORDER BY created_at DESC LIMIT 1000').all()).results||[];
    if(type==='users') rows=(await env.DB.prepare('SELECT id,email,display_name,status,created_at FROM users ORDER BY created_at DESC LIMIT 1000').all()).results||[];
    await audit(env,'admin',a.id,'export','export',type,{});
    return json({ok:true, type, count:rows.length, rows});
  }
  if(path==='/api/admin/config/payment' && method==='GET'){
    const a = await requireAdmin(env, req); if(!a) return err('Admin only',403);
    const cfg = getPaystackConfig(env);
    // NEVER return secrets - only masked status. Paystack webhook uses SAME secret key, no separate webhook secret.
    const missing=[]; if(!cfg.publicKey) missing.push(cfg.mode==='live'?'PAYSTACK_LIVE_PUBLIC_KEY':'PAYSTACK_TEST_PUBLIC_KEY'); if(!cfg.secret) missing.push(cfg.mode==='live'?'PAYSTACK_LIVE_SECRET_KEY':'PAYSTACK_TEST_SECRET_KEY');
    const base = (env.APP_URL||'https://freefiresensitivity.hefge.cloud').replace(/\/$/,'');
    return json({ok:true, config:{mode:cfg.mode, configured:isConfigured(cfg), missing, public_key_masked: cfg.publicKey ? '****'+cfg.publicKey.slice(-4) : null, base_url: cfg.baseUrl, callback_url: base+'/api/payments/callback', webhook_url: base+'/api/payments/webhook/paystack', note:'Paystack keys go in Cloudflare Dashboard > Workers > freefiresensi > Settings > Variables > Secrets. Paste Callback URL + Webhook URL above into Paystack Dashboard > Settings > API Keys & Webhooks. NEVER paste live secret keys in chat.'}});
  }

  return err('Route not found',404,'NOT_FOUND');
}
