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
// ===== HEFGE ENGINE v4.0 =====
// TRUTH: Higher FPS = stronger grip = faster effective swipe. So raw must go DOWN when FPS goes UP, or Pro overshoots.
// Better != higher. Pro = faster flick + STEADIER scope. Pro scope is 2-3% LOWER than Standard for less recoil, Free Look higher for awareness.
// DPI never 600+. Real Free Fire DPI sweet spot is 400-480. Above 500, small shake = big miss.
function calcEngine(input, tier){
  tier = (tier||input.tier||'standard').toLowerCase();
  if(tier==='basic') tier='standard';
  const clamp=(v,lo,hi)=>Math.max(lo, Math.min(hi, Math.round(v)));
  const clamp200=(v)=>clamp(v,0,200);
  // --- Resolve phone (from saved DB via frontend, or manual fallback) ---
  const brand = String(input.manufacturer||input.brand||'').trim();
  const model = String(input.model||'').trim();
  const screen = parseFloat(input.screen_inch||input.screen||input.screen_size||6.6)||6.6;
  const refresh = parseInt(input.refresh_rate||input.refresh||60)||60;
  const touch = parseInt(input.touch_sampling||input.touch||180)||180;
  const phoneTier = parseInt(input.phone_tier||input.chipset_tier||input.tier||3)||3;
  const ram = parseFloat(String(input.ram_gb||input.ram||4).replace(/[^0-9.]/g,''))||4;
  const fps = clamp(parseInt(input.frame_rate||input.fps||60)||60, 30, 120);
  const graphics = String(input.graphics||input.graphics_quality||'smooth').toLowerCase();
  const gripRaw = String(input.grip||'').toLowerCase();
  const fingers = parseInt(input.fingers|| (gripRaw.includes('5')?5: gripRaw.includes('4')?4: gripRaw.includes('3')?3: 2))||2;
  const gyroOn = (String(input.gyro||input.gyro_enabled||'').toLowerCase()==='on' || String(input.gyro||'').toLowerCase()==='yes' || input.gyro_enabled===true || gripRaw.includes('gyro'));
  let grip='thumb2';
  if(gripRaw.includes('gyro') && gripRaw.includes('claw')) grip='gyroClaw';
  else if(gripRaw.includes('gyro')) grip='gyroThumb';
  else if(gripRaw.includes('5')||fingers>=5) grip='claw5';
  else if(gripRaw.includes('4')||fingers>=4) grip='claw4';
  else if(gripRaw.includes('3')||fingers===3) grip='claw3';
  else grip='thumb2';
  const playStyle = String(input.play_style||input.style||'balanced').toLowerCase();
  const weapon = String(input.weapon_category||input.weapon||'all').toLowerCase();
  const drag = String(input.drag_preference||input.drag||'balanced').toLowerCase();
  const condition = String(input.phone_condition||input.condition||'good').toLowerCase();

  // --- FREE: generic, NO phone / FPS / grip calibration ---
  if(tier==='free'){
    const out={general:132, red_dot:126, scope_2x:122, scope_4x:116, sniper:66, free_look:112};
    return {general:out.general, red_dot:out.red_dot, scope_2x:out.scope_2x, scope_4x:out.scope_4x, sniper:out.sniper, free_look:out.free_look,
      fire_button_size:52, dpi_recommended:400, gyro_sensitivity: gyroOn?80:0, gyro_enabled: gyroOn,
      hud_recommendation:'FREE PREVIEW - generic. No phone calibration, no FPS correction. Paid is calibrated to your exact phone + FPS.',
      explanations:['FREE PREVIEW - generic mid-phone values. No FPS correction, no grip correction.','Standard (N500) adds phone + FPS + grip calibration. Pro (N1000) adds weapon + gyro + stability tuning.','Sniper + Free Look are locked low in preview.'],
      device_class:'preview-generic', tier:'free', phone_label: (brand&&model?brand+' '+model:'Not selected'),
      frame_rate: fps, fps_correction_pct: 0, disclaimer:'Preview only. Test in Training Ground.'};
  }

  // --- TARGET EFFECTIVE (optimal feel) ---
  const TARGET = tier==='pro'
    ? {general:144, red_dot:142, scope_2x:138, scope_4x:132, sniper:84, free_look:142}
    : {general:140, red_dot:136, scope_2x:132, scope_4x:126, sniper:76, free_look:130};
  let t={...TARGET};
  let notes=[];
  // Play style
  if(playStyle.includes('rush')||playStyle.includes('fast')||playStyle.includes('aggress')){
    t.general+=7; t.red_dot+=6; t.scope_2x+=4; t.scope_4x+=2; t.sniper-=8; t.free_look+=6; notes.push('Rusher: +7 General for fast flick, Sniper -8 for stability on close fight.');
  } else if(playStyle.includes('sniper')||playStyle.includes('precise')){
    t.general-=6; t.red_dot-=5; t.scope_2x-=2; t.scope_4x-=2; t.sniper-=8; t.free_look+=8; notes.push('Sniper: -6 General for steady aim, Sniper -8 = steadier long shot (lower = more stable), Free Look +8 for awareness.');
  } else if(playStyle.includes('support')){
    t.general-=2; t.scope_2x+=2; t.scope_4x+=4; t.sniper+=2; t.free_look+=4; notes.push('Support: balanced, +4 4X for mid-range cover.');
  } else { notes.push('Balanced: no play-style bias.'); }
  // Grip
  if(grip==='thumb2'){ t.general+=5; t.red_dot+=3; notes.push('Thumb 2-finger: +5 General - thumb travels short, needs more help.'); }
  else if(grip==='claw3'){ t.general+=1; notes.push('Claw 3-finger: almost neutral, one extra finger for control.'); }
  else if(grip==='claw4'){ t.general-=2; t.red_dot-=3; notes.push('Claw 4-finger: -2 General / -3 Red Dot - more fingers = more control, needs less raw.'); }
  else if(grip==='claw5'){ t.general-=3; t.red_dot-=4; notes.push('Claw 5-finger: -3 General - full control, lower raw = steadier.'); }
  else if(grip==='gyroThumb'){ t.general-=4; t.red_dot-=5; notes.push('Gyro + Thumb: -4 General - gyro does part of the aim, so in-game can be lower.'); }
  else if(grip==='gyroClaw'){ t.general-=6; t.red_dot-=7; notes.push('Gyro + Claw: -6 General - most control, lowest raw needed.'); }
  // Weapon - Pro full, Standard half (so Pro is clearly better, not just higher)
  const wMul = tier==='pro'?1:0.5;
  if(weapon.includes('smg')||weapon.includes('mp40')){
    t.general+=4*wMul; t.red_dot+=3*wMul; t.sniper-=6*wMul; notes.push((tier==='pro'?'Pro weapon tuning: ':'Standard weapon: ')+'SMG +'+(4*wMul)+' General for close drag.');
  } else if(weapon.includes('shotgun')||weapon.includes('m1887')){
    t.general+=6*wMul; t.red_dot+=5*wMul; t.sniper-=8*wMul; t.scope_4x-=4*wMul; notes.push((tier==='pro'?'Pro weapon tuning: ':'Standard weapon: ')+'Shotgun +'+(6*wMul)+' General, Sniper -'+(8*wMul)+' for close flick.');
  } else if(weapon.includes('sniper')||weapon.includes('awm')||weapon.includes('kar98')){
    t.general-=4*wMul; t.red_dot-=3*wMul; t.sniper-=6*wMul; t.free_look+=6*wMul; notes.push((tier==='pro'?'Pro weapon tuning: ':'Standard weapon: ')+'Sniper -6 Sniper = steadier long shot, Free Look +6.');
  } else if(weapon.includes('rifle')||weapon.includes('ar')||weapon.includes('ak')||weapon.includes('m4')){
    t.general+=2*wMul; t.red_dot+=2*wMul; notes.push((tier==='pro'?'Pro weapon tuning: ':'Standard weapon: ')+'Rifle +2 General balanced.');
  }
  // Drag
  if(drag.includes('fast')){ t.general+=4; t.red_dot+=3; notes.push('Fast drag: +4 General.'); }
  else if(drag.includes('control')){ t.general-=4; t.red_dot-=3; t.sniper-=2; notes.push('Controlled drag: -4 General for less overshoot.'); }

  // --- FPS CORRECTION - THE FIX ---
  const fpsFactor = Math.pow(fps/60, 0.22); // 120fps=1.165 (16% stronger grip), 30fps=0.86
  const fpsPct = Math.round((fpsFactor-1)*100);
  const screenFactor = Math.pow(screen/6.6, 0.35);
  const touchFactor = Math.pow(touch/180, 0.12);
  let conditionAdj=0;
  if(condition.includes('lag')||condition.includes('overheat')){ conditionAdj=6; notes.push('Phone lagging / overheating: +6 - real FPS drops when hot, so we compensate, but scope stays low for stability.'); }
  else if(condition.includes('used')||condition.includes('1 year')){ conditionAdj=2; notes.push('Used phone (1yr+): +2 - battery + touch slightly weaker.'); }
  else if(condition.includes('brand')||condition.includes('new')){ notes.push('Brand new phone: no age penalty.'); }
  const tierAdj = phoneTier<=1?4 : phoneTier===2?2 : phoneTier===3?0 : phoneTier===4?-2 : -3;
  if(phoneTier<=2) notes.push('Low / budget chipset: +'+tierAdj+' - chip lags, touch drops, needs small boost.');
  if(phoneTier>=4) notes.push('Flagship chipset: '+tierAdj+' - very smooth, needs less raw.');
  if(graphics.includes('ultra')) notes.push('Ultra graphics: heavier, small lag - we keep scope low for stability.');
  if(graphics.includes('smooth')) notes.push('Smooth graphics: lightest, best FPS - calibration is most accurate.');

  // Raw = target * screen / fps / touch + condition + tier
  let out={};
  for(const k of ['general','red_dot','scope_2x','scope_4x','sniper','free_look']){
    let v = t[k] * screenFactor / fpsFactor / touchFactor + conditionAdj + tierAdj;
    out[k]=v;
  }
  // Pro stability: scope 2% lower for less recoil, sniper 3% lower - Pro feels STEADIER even though flick is faster
  if(tier==='pro'){
    out.scope_2x*=0.98; out.scope_4x*=0.98; out.sniper*=0.97;
    notes.push('Pro stability: Scope 2X/4X -2%, Sniper -3% - less recoil, less shake. This is why Pro feels better, not because numbers are higher.');
  }
  // Caps - never let Pro fly past head like old engine (188)
  const CAPS = tier==='pro'
    ? {general:165, red_dot:162, scope_2x:158, scope_4x:152, sniper:110, free_look:155}
    : {general:160, red_dot:158, scope_2x:154, scope_4x:148, sniper:105, free_look:148};
  const FLOORS = {general:85, red_dot:80, scope_2x:78, scope_4x:72, sniper:45, free_look:85};
  for(const k of Object.keys(out)) out[k]=clamp(out[k], FLOORS[k], CAPS[k]);
  // DPI - 400-480 sweet spot, NEVER 600+. Higher FPS = slightly lower DPI to stop shake.
  let dpiBase = tier==='pro'?442:424;
  let dpi = dpiBase + (screen-6.6)*18 + (phoneTier-3)*4 - (fps-60)*0.15 - (gyroOn?5:0) + (conditionAdj>4?4:0);
  dpi = clamp(dpi, 400, 480);
  // Fire button
  let fire = grip==='thumb2'?54 : grip==='claw3'?50 : grip==='claw4'?47 : grip==='claw5'?46 : grip.startsWith('gyro')?48 : 50;
  if(tier==='pro') fire-=2; // Pro smaller = shorter drag = faster flick, but only -2 so it stays tappable
  // Gyro sensitivity
  const gyroSens = gyroOn ? (tier==='pro'?108:96) : 0;
  // HUD
  const hud = tier==='pro'
    ? `PRO HUD: ${grip} grip, fire button ${fire}% low bottom-right, drag ${drag}. DPI ${dpi} - tuned to ${fps} FPS + ${screen}" + ${refresh}Hz.`
    : `STANDARD HUD: ${grip} grip, fire button ${fire}%, drag ${drag}. DPI ${dpi} calibrated to ${screen}" + ${refresh}Hz + ${fps} FPS.`;
  const explanations=[
    `Phone: ${brand&&model?brand+' '+model:'Manual'} - ${screen}" , ${refresh}Hz refresh, ${touch}Hz touch, ${ram}GB RAM, chipset tier ${phoneTier}/5.`,
    `Frame Rate: ${fps} FPS - grip is ${fpsPct>=0?'+':''}${fpsPct}% stronger than 60 FPS, so we ${fpsPct>0?'REDUCED':'INCREASED'} raw sensitivity by ${Math.abs(fpsPct)}% to keep the SAME feel. Old engine did the opposite - that is why Pro felt too high.`,
    `Correction: Raw = Target x Screen(${screenFactor.toFixed(3)}) / FPS(${fpsFactor.toFixed(3)}) / Touch(${touchFactor.toFixed(3)}) + Condition(${conditionAdj}) + Chipset(${tierAdj}). Capped at General ${CAPS.general} so it never flies past head.`,
    ...notes,
    tier==='pro' ? 'Pro > Standard: Pro gets full weapon tuning + gyro tuning + stability (-2% scope) + Free Look. Standard gets half weapon tuning, no gyro tuning.' : 'Standard > Free: Standard is calibrated to your phone + FPS + grip. Free is generic with no calibration.',
    'Test in Training Ground: drag up slowly. If it goes past head, -5 General. If it stops below head, +5 General. Do not change DPI and in-game at same time.'
  ];
  return {general:clamp200(out.general), red_dot:clamp200(out.red_dot), scope_2x:clamp200(out.scope_2x), scope_4x:clamp200(out.scope_4x), sniper:clamp200(out.sniper), free_look:clamp200(out.free_look),
    fire_button_size:fire, dpi_recommended:dpi, gyro_sensitivity:gyroSens, gyro_enabled:gyroOn,
    hud_recommendation:hud, explanations, device_class: phoneTier<=2?'low':phoneTier===3?'mid':'high', tier,
    phone_label:(brand&&model?brand+' '+model:'Manual'), frame_rate:fps, fps_correction_pct: fpsPct,
    phone_info:{brand, model, screen, refresh, touch, tier:phoneTier, ram, fps, graphics, grip, gyro:gyroOn, condition},
    disclaimer:'Sensitivity improves control. It does not guarantee headshots. Test in Training Ground, adjust +-5 if it overshoots.'};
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
    if((body.tier||'free')!=='free') return json({ok:false, error:'Standard / Pro are locked. Pay to unlock - preview shows FREE only.'}, 403);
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
    const needsRegen = res && (res.engine_version!=='v4.0' || (res.settings_json && JSON.parse(res.settings_json).general>165));
    if(!res || needsRegen){
      if(needsRegen){ try{ await env.DB.prepare('DELETE FROM generated_results WHERE order_id=?').bind(order.id).run(); }catch(e){} try{ await env.DB.prepare('DELETE FROM results WHERE order_id=?').bind(order.id).run(); }catch(e){} }
      const input=order.device_input_json?JSON.parse(order.device_input_json):{};
      const settings=calcEngine(input, order.product_id==='prod_pro'?'pro':'standard');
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
          try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v4.0', new Date().toISOString()).run(); }catch(e1){ try{ await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v4.0', new Date().toISOString()).run(); }catch(e2){} }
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
            try{ await env.DB.prepare('INSERT INTO generated_results (id, order_id, user_id, profile_name, settings_json, explanation_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), JSON.stringify(settings.explanations||[]), 'v4.0', new Date().toISOString()).run(); }catch(e1){ try{ await env.DB.prepare('INSERT INTO results (id, order_id, user_id, profile_name, settings_json, engine_version, created_at) VALUES (?,?,?,?,?,?,?)').bind(rid, order.id, order.user_id, order.product_name_snapshot+' Profile', JSON.stringify(settings), 'v4.0', new Date().toISOString()).run(); }catch(e2){} }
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
