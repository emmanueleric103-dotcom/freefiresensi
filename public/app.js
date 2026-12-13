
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
async function api(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; const t=getToken(); if(t) h.Authorization='Bearer '+t; const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
async function apiAdmin(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; const t=adminToken(); if(t) h.Authorization='Bearer '+t; const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }

async function hefgeCompleteOrder(orderId, btn){ if(btn) btn.textContent='STARTING...'; try{ const {data}=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:orderId})}); if(data && data.ok && data.checkout_url){ location.href=data.checkout_url; return; } alert((data&&data.error)||'Paystack not connected yet. Check Cloudflare secrets then Redeploy.'); }catch(e){ alert('Paystack not connected yet.'); } if(btn) btn.textContent='COMPLETE PAYMENT'; }
async function hefgeCancelOrder(orderId){ if(!confirm('Cancel this pending order? You can create a new one after.')) return; try{ const {data}=await api('/api/orders/cancel',{method:'POST', body:JSON.stringify({order_id:orderId})}); if(data && data.ok){ location.reload(); return; } alert((data&&data.error)||'Cancel failed'); }catch(e){ alert('Cancel failed'); } }
function skeleton(n=2){ return Array.from({length:n},()=>`<div class="skeleton-card"><div class="skeleton tall"></div><div class="skeleton"></div></div>`).join(''); }
async function loadPacks(){
  const el=document.getElementById('packs'); if(!el) return;
  const {data}=await api('/api/products');
  let prods=(data.products||[]).filter(p=>p.id==='prod_basic'||p.id==='prod_pro'||p.slug==='basic'||p.slug==='pro');
  if(!prods.length) prods=(data.products||[]).slice(0,2);
  if(!prods.length){ el.innerHTML='<div class="empty"><h3>No packages yet</h3><p class="muted">Run products-500-1000.sql in D1 Console.</p></div>'; return; }
  el.innerHTML=prods.map(p=>{
    const isPro = p.id==='prod_pro' || p.slug==='pro'; const price=Math.round((p.price_kobo|| (isPro?100000:50000))/100); const name=isPro?'PRO':'STANDARD';
    const desc = isPro ? 'Full profile + DPI and HUD guide. Everything in Standard + Sniper, Free Look.' : 'Basic sensitivity profile. General, Red Dot, 2X and 4X settings based on your phone.';
    return `<div class="panel ${isPro?'featured':''}"><div style="display:flex;justify-content:space-between;align-items:start"><h3 style="margin:0">${name}</h3>${isPro?'<span class="badge green">MOST POPULAR</span>':'<span class="badge">STARTER</span>'}</div><p class="muted">${esc(desc)}</p><div class="price">N${price.toLocaleString()} <small>/ PROFILE</small></div><ul class="features">${isPro?'<li>Everything in Standard</li><li>Sniper and Free Look</li><li>DPI + HUD guide</li>':'<li>General, Red Dot, 2X, 4X</li><li>Based on your phone</li><li>Copy-paste values</li>'}</ul><a class="btn ${isPro?'':'btn-outline'} full" href="/customize.html?product=${p.id}">CHOOSE ${name} &rarr;</a><p class="muted small" style="text-align:center">PAYSTACK &middot; VERIFIED UNLOCK</p></div>`;
  }).join('');
}

function initCustomize(){
  const params=new URLSearchParams(location.search); const pid=params.get('product')||'prod_basic'; const isPro=pid==='prod_pro';
  restoreDraft();
  const am=document.getElementById('authMsg');
  if(am){ const email=localStorage.getItem('hefge_email')||''; am.innerHTML = getToken() ? `Signed in${email?' as <b>'+esc(email)+'</b>':''}. Tap <b>Payment</b> to continue.` : 'Not signed in yet. Fill the form, tap Payment, sign in on the next page, and your details will be kept.'; }
  // --- PHONE DB ---
  const brandSel=document.getElementById('brandSelect'), modelSel=document.getElementById('modelSelect'), searchEl=document.getElementById('phoneSearch'), card=document.getElementById('phoneCard');
  let selectedPhone=null;
  let scannedPhone=null; window.hefgeScan=null;
  async function measureRefresh(){ return new Promise((res)=>{ let frames=0; const start=performance.now(); function tick(){ frames++; const el=performance.now()-start; if(el<1200){ requestAnimationFrame(tick); } else { res(Math.round(frames/(el/1000))); } } requestAnimationFrame(tick); }); }
  function getGPU(){ try{ const c=document.createElement('canvas'); const gl=c.getContext('webgl')||c.getContext('experimental-webgl'); if(!gl) return 'Unknown'; const ext=gl.getExtension('WEBGL_debug_renderer_info'); if(ext){ return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||'Unknown'; } return 'Unknown'; }catch(e){ return 'Unknown'; } }
  function guessModelFromUA(ua){ try{ const pats=[/(SM-[A-Z0-9]+)/i, /(TECNO [A-Z0-9\- ]+)/i, /(Infinix [A-Z0-9\- ]+)/i, /(Redmi [A-Za-z0-9 ]+)/i, /(POCO [A-Z0-9 ]+)/i, /(itel [A-Z0-9 ]+)/i, /(Galaxy [A-Za-z0-9 ]+)/i, /(Pixel [0-9a-zA-Z ]+)/i]; for(const p of pats){ const f=ua.match(p); if(f) return f[1].trim(); } if(/Android/i.test(ua)) return 'Android Phone (model hidden by browser)'; return 'Phone (model hidden by browser)'; }catch(e){ return 'Android Phone'; } }
  
  async function runAutoScan(){
    const overlay=document.getElementById('scanOverlay');
    const term=document.getElementById('scanTerminal');
    const bar=document.getElementById('scanProgressBar');
    const pct=document.getElementById('scanProgressPct');
    const msg=document.getElementById('scanProgressMsg');
    const btn=document.getElementById('scanBtn');
    const resBox=document.getElementById('scanResult');
    const again=document.getElementById('scanAgainBtn');
    if(btn){ btn.textContent='SCANNING…'; btn.disabled=true; }
    if(overlay) overlay.style.display='flex';
    if(term) term.innerHTML='';
    function logLine(t, cls){
      if(!term) return;
      const d=document.createElement('div');
      d.className='scan-line '+(cls||'');
      d.textContent='▸ '+t;
      term.appendChild(d);
      term.scrollTop=term.scrollHeight;
    }
    function setProg(p, m){
      if(bar) bar.style.width=p+'%';
      if(pct) pct.textContent=p+'%';
      if(msg) msg.textContent=m||'';
    }
    const steps=[
      [8,'CONNECTING TO DEVICE…'],
      [22,'READING SCREEN SIZE + PIXEL RATIO…'],
      [38,'MEASURING REFRESH RATE LIVE…'],
      [54,'READING RAM + CPU CORES…'],
      [70,'READING GPU RENDERER…'],
      [84,'CHECKING TOUCH POINTS…'],
      [96,'CALCULATING PHONE TIER…'],
      [100,'SCAN COMPLETE — GENERATING FREE SENSITIVITY…']
    ];
    let si=0;
    const progTimer=setInterval(()=>{
      if(si<steps.length){ setProg(steps[si][0], steps[si][1]); logLine(steps[si][1]); si++; }
    }, 420);
    try{
      const w=window.innerWidth, h=window.innerHeight; const dpr=window.devicePixelRatio||1;
      const measuredFps=await measureRefresh();
      const refreshMeasured = measuredFps>=105?120: measuredFps>=75?90:60;
      const physW=w*dpr, physH=h*dpr; const diagPx=Math.sqrt(physW*physW+physH*physH); const estInch=Math.max(5.5, Math.min(7.5, Math.round((diagPx/420)*10)/10));
      const ram=navigator.deviceMemory||null; const cores=navigator.hardwareConcurrency||null; const gpu=getGPU(); const touchPts=navigator.maxTouchPoints||0; const conn=navigator.connection?(navigator.connection.effectiveType||''):''; const ua=navigator.userAgent||''; const modelGuess=guessModelFromUA(ua);
      // live values in overlay
      const setLive=(id,v)=>{ const el=document.getElementById(id); if(el) el.textContent=v; };
      setLive('scanLiveScreen', estInch+'\"'); setLive('scanLiveRefresh', refreshMeasured+' Hz'); setLive('scanLiveRam', ram?ram+' GB':'HIDDEN'); setLive('scanLiveCpu', cores?cores+' cores':'?'); setLive('scanLiveGpu', (gpu||'Unknown').slice(0,18)); setLive('scanLiveTouch', touchPts+' pts');
      let tier=3, speedLabel='Medium'; if((ram||0)>=8 && (cores||0)>=8 && refreshMeasured>=90){ tier=5; speedLabel='Fast — High-end'; } else if((ram||0)>=6 && (cores||0)>=8){ tier=4; speedLabel='Fast — Mid-high'; } else if((ram||0)>=4){ tier=3; speedLabel='Medium'; } else { tier=2; speedLabel='Slow — Low RAM'; }
      scannedPhone={ model_guess:modelGuess, screen_estimated:estInch, screen_inch:estInch, refresh_measured:refreshMeasured, refresh:refreshMeasured, ram_gb:ram, ram:ram, cpu_cores:cores, gpu:gpu, touch_points:touchPts, dpr:dpr, css_w:w, css_h:h, connection:conn, tier:tier, phone_tier:tier, speed_label:speedLabel, scanned_at:new Date().toISOString() };
      window.hefgeScan=scannedPhone;
      const set=(id,v)=>{ const el=document.getElementById(id); if(el) el.value=v; };
      set('screenInch', estInch); if(ram) set('ram', ram); set('refresh', refreshMeasured); set('manu','Scanned'); set('model', modelGuess);
      // wait for animation to finish
      await new Promise(r=>setTimeout(r, 3600));
      clearInterval(progTimer); setProg(100,'SCAN COMPLETE');
      if(overlay) overlay.style.display='none';
      if(resBox){ resBox.style.display='block'; resBox.innerHTML=`<div style="border:1px solid #1E7A4A;border-radius:10px;padding:12px;background:#04120B"><span class="badge green">✓ SCAN DONE • REAL MEASURED VALUES</span><h3 style="margin:8px 0 4px">${esc(modelGuess)}</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:10px">${[['SCREEN (EST.)', estInch+'\\"'],['REFRESH (MEASURED)', refreshMeasured+' Hz'],['RAM', ram? ram+' GB':'Not shared by browser'],['CPU CORES', cores||'Unknown'],['GPU', esc(gpu)],['TOUCH POINTS', touchPts],['PIXEL RATIO', dpr],['SPEED', speedLabel]].map(([k,v])=>`<div style="background:#071A12;padding:8px;border-radius:8px"><div class="muted small" style="font-size:11px">${k}</div><b>${v}</b></div>`).join('')}</div><p class="muted small" style="margin:10px 0 0">Screen is estimated from pixels + pixel ratio. Refresh is measured live. Model is guessed — browser hides exact model. Now your FREE sensitivity is below.</p></div>`; }
      if(again) again.style.display='inline-block';
      if(btn){ btn.textContent='SCAN DONE ✓ — SCAN AGAIN IF YOU WANT'; btn.disabled=false; }
      if(card){ card.style.display='block'; card.innerHTML=`<div><span class="badge green">AUTO-SCAN • REAL PHONE DATA</span><h3 style="margin:8px 0 4px">${esc(modelGuess)}</h3><p class="muted" style="margin:0">${estInch}\\" estimated • ${refreshMeasured}Hz measured • ${ram? ram+'GB RAM':'RAM hidden'} • ${cores||'?'} cores • ${esc(gpu)}</p></div>`; }
      // AUTO-GENERATE FREE - no extra tap needed
      const prev=document.getElementById('previewBtn');
      if(prev){ prev.textContent='GENERATING YOUR FREE SENSITIVITY…'; }
      setTimeout(()=>{ if(prev) prev.click(); }, 300);
    }catch(e){
      clearInterval(progTimer);
      if(overlay) overlay.style.display='none';
      if(resBox){ resBox.style.display='block'; resBox.innerHTML=`<p class="muted">Scan failed (${esc(e.message)}). Use manual phone list below — it still works.</p>`; }
      if(btn){ btn.textContent='SCAN MY PHONE NOW'; btn.disabled=false; }
    }
  }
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
  api('/api/products').then(({data})=>{
    const el=document.getElementById('prodSummary'); if(!el) return;
    const prod=(data.products||[]).find(x=>x.id===pid) || (data.products||[])[0];
    if(!prod){ el.innerHTML='<p class="muted">Package not found.</p>'; return; }
    const price=Math.round(((prod && prod.price_kobo) || (isPro?100000:50000))/100); const name=isPro?'PRO':'STANDARD';
    const desc = isPro ? 'Full profile + DPI + gyro + weapon tuning + stability. Everything in Standard + Sniper, Free Look.' : 'Phone + FPS + grip calibrated. General, Red Dot, 2X and 4X + DPI + HUD.';
    el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><span class="badge">SELECTED PACKAGE</span><h3 style="margin:8px 0 4px">${name}</h3><p class="muted" style="margin:0">${esc(desc)}</p></div><div style="text-align:right"><div class="price">N${price.toLocaleString()}</div><p class="muted small" style="margin:0">PAYSTACK &middot; VERIFIED UNLOCK</p></div></div>`;
  });
  function collect(){
    const p=selectedPhone;
    const brand=document.getElementById('manu')?.value||p?.brand||brandSel?.value||'';
    const model=document.getElementById('model')?.value||p?.model||'';
    return {
      manufacturer:brand, brand, model,
      phone_id:p?.id||'', phone_label: p? p.brand+' '+p.model : (brand+' '+model),
      screen_inch: (document.getElementById('screenSize')?.value==='small'?6.2: document.getElementById('screenSize')?.value==='large'?6.9: document.getElementById('screenSize')?.value==='normal'?6.6: (p? p.screen : 6.6)),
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
      drag_preference: document.getElementById('drag')?.value||'balanced', drag: document.getElementById('drag')?.value||'balanced',
      dpi: document.getElementById('dpi')?.value||400, fire_button_size: document.getElementById('fire')?.value||50, fire: document.getElementById('fire')?.value||50
    };
  }
  function renderFreeOnly(freeR){
    const c=collect();
    const rows=[['GENERAL',freeR.general],['RED DOT',freeR.red_dot],['2X SCOPE',freeR.scope_2x],['4X SCOPE',freeR.scope_4x],['SNIPER',freeR.sniper],['FREE LOOK',freeR.free_look]];
    return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><span class="badge">FREE PREVIEW • GENERIC</span><h3 style="margin:8px 0 2px">YOUR FREE SENSITIVITY</h3><p class="muted small" style="margin:0">${esc(c.phone_label||'Phone not selected')} • ${esc(c.phone_speed||'normal')} • ${esc(c.screen_size_label||'auto')} • ${esc(c.grip)} • ${esc(c.play_style)}</p></div><span style="font-size:12px;color:var(--muted)">DPI ${freeR.dpi_recommended} • Fire ${freeR.fire_button_size}%</span></div><div style="margin-top:14px;display:grid;gap:0">${rows.map(r=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:11px 2px;border-bottom:1px solid var(--line)"><span><b>${r[0]}</b></span><span style="font-size:20px;font-weight:900">${r[1]}</span></div>`).join('')}</div><p class="muted small" style="margin-top:12px">Free preview. Test in Training Ground.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="btn btn-outline" id="dlFreeBtn">DOWNLOAD FREE PREVIEW (.txt)</button></div></div><div class="panel" style="margin-top:12px"><div><span class="badge">STANDARD (BASIC) • ₦500 • LOCKED 🔒</span><h3 style="margin:8px 0 2px">STANDARD — ₦500</h3><p class="muted small" style="margin:0">Full settings after payment.</p></div><div style="margin-top:12px;display:grid;gap:0;opacity:.45;filter:blur(3px);user-select:none">${rows.map(r=>`<div style="display:flex;justify-content:space-between;padding:10px 2px;border-bottom:1px solid var(--line)"><span><b>${r[0]}</b></span><span>•••</span></div>`).join('')}</div><button class="btn full" style="margin-top:12px" onclick="window.hefgeUnlock('prod_basic')">PAY — STANDARD ₦500 →</button></div><div class="panel" style="margin-top:12px"><div><span class="badge">PRO • ₦1,000 • LOCKED 🔒</span><h3 style="margin:8px 0 2px">PRO — ₦1,000</h3><p class="muted small" style="margin:0">Full settings after payment.</p></div><div style="margin-top:12px;display:grid;gap:0;opacity:.45;filter:blur(3px);user-select:none">${rows.map(r=>`<div style="display:flex;justify-content:space-between;padding:10px 2px;border-bottom:1px solid var(--line)"><span><b>${r[0]}</b></span><span>•••</span></div>`).join('')}</div><button class="btn full" style="margin-top:12px" onclick="window.hefgeUnlock('prod_pro')">PAY — PRO ₦1,000 →</button></div><p class="muted small" style="margin-top:10px">Pay once. Full settings in My Account after payment.</p>`;
  }
  window.hefgeDownload = function(settings, tierLabel){
    const c=collect();
    const txt = `HEFGE SENSITIVITY LAB - ${tierLabel} PROFILE - ENGINE v4.0\n${tierLabel.includes('FREE')?'*** FREE PREVIEW - GENERIC, NOT CALIBRATED - PAY TO UNLOCK STANDARD/PRO ***\n':''}==========================================\nPhone: ${c.phone_label||'Not selected'}\nScreen: ${c.screen_inch}" - Refresh ${c.refresh_rate}Hz - Touch ${c.touch_sampling}Hz - RAM ${c.ram_gb}GB\nFrame Rate: ${c.frame_rate} FPS - Graphics: ${c.graphics} - Condition: ${c.phone_condition}\nGrip: ${c.grip} - Play Style: ${c.play_style} - Weapon: ${c.weapon_category} - Drag: ${c.drag_preference} - Gyro: ${c.gyro}\n\nFULL SETTINGS (0-200)\nGeneral: ${settings.general}\nRed Dot: ${settings.red_dot}\n2X Scope: ${settings.scope_2x}\n4X Scope: ${settings.scope_4x}\nSniper Scope: ${settings.sniper}\nFree Look: ${settings.free_look}\n\nDPI: ${settings.dpi_recommended}\nGyro Sensitivity: ${settings.gyro_sensitivity||0} (${settings.gyro_enabled?'ON':'OFF'})\nFire Button Size: ${settings.fire_button_size}%\nHUD: ${settings.hud_recommendation}\n\nWHY THESE NUMBERS\n${(settings.explanations||[]).join('\n')}\n\nHOW TO APPLY IN FREE FIRE\n1. Open Free Fire > Settings (gear) > Sensitivity - type each number above.\n2. Settings > DPI / Display - set DPI to ${settings.dpi_recommended} (in phone Developer Options or game settings).\n3. Settings > Controls > Custom HUD - set Fire Button to ${settings.fire_button_size}%.\n4. Go to Training Ground - drag up slowly. If it goes past head, -5 General. If it stops below head, +5 General.\n5. Do NOT change DPI and in-game at same time.\n\nHEFGE SENSITIVITY LAB - Precision. Performance. Control.\nhttps://freefiresensitivity.hefge.cloud/\nSensitivity improves control. It does not guarantee headshots.\n`;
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
    if(box) box.innerHTML='<div class="panel"><b>OPENING PAYSTACK…</b><p class="muted small">Creating your order, then redirecting to secure Paystack checkout. Do not close this page.</p></div>';
    document.getElementById('checkoutBox')?.scrollIntoView({behavior:'smooth'});
    const o=await api('/api/orders',{method:'POST', body:JSON.stringify({product_id:productId, device_input:collect()})});
    if(!o.data.ok){
      if(o.status===401){ localStorage.removeItem('hefge_token'); localStorage.setItem('hefge_return_to','/customize.html?product='+productId); location.href='/login.html?return='+encodeURIComponent('/customize.html?product='+productId); return; }
      if(box) box.innerHTML='<div class="panel"><b>COULD NOT START PAYMENT</b><p class="muted">'+esc(o.data.error||'Order failed')+'</p></div>';
      return;
    }
    const order=o.data.order;
    const p=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
    if(p.data.ok && p.data.checkout_url){ location.href=p.data.checkout_url; return; }
    // Fallback: show one PAY button if Paystack did not return a link
    if(box) box.innerHTML=`<div class="panel"><b>ORDER ${esc(order.id)} — ₦${Math.round((order.price_kobo||0)/100).toLocaleString()}</b><p class="muted small">Order saved. Tap to open Paystack.</p><button class="btn full" id="payBtn2">PAY WITH PAYSTACK →</button></div>`;
    document.getElementById('payBtn2').onclick=async()=>{
      const p2=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
      if(p2.data.ok && p2.data.checkout_url) location.href=p2.data.checkout_url;
      else if(box) box.innerHTML='<div class="panel"><b>Paystack not connected yet.</b><p class="muted small">'+esc(p2.data.error||'Check Paystack secrets in Cloudflare, then try again.')+'</p></div>';
    };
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
    const order=o.data.order; const showPrice=Math.round((order.price_kobo|| (isPro?100000:50000))/100);
    document.getElementById('checkoutBox').innerHTML=`<div class="panel"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="badge">STEP 2 &middot; PAYMENT</span><h3 style="margin:8px 0 4px">REVIEW YOUR ORDER</h3><p>${esc(order.product_name)} &mdash; <b>N${showPrice.toLocaleString()}</b></p><p class="muted small">Order ${esc(order.id)} &middot; Status ${esc(order.status)}</p></div><div style="text-align:right"><div class="price">N${showPrice.toLocaleString()}</div></div></div><button class="btn full" id="payBtn" style="margin-top:14px">PAY WITH PAYSTACK &rarr;</button><p id="payMsg" class="muted small" style="text-align:center;margin-top:8px">SECURE CHECKOUT ON PAYSTACK &middot; CARD, BANK, USSD OR TRANSFER</p></div>`;
    document.getElementById('payBtn').onclick=async()=>{
      const p=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
      document.getElementById('payMsg').textContent = p.data.error ? 'Paystack not yet connected: '+p.data.error+' — Order saved as pending, nothing charged.' : 'Redirecting to Paystack...';
      if(p.data.ok && p.data.checkout_url) location.href=p.data.checkout_url;
    };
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
    if(r.data.ok && r.data.token){ localStorage.setItem('hefge_token', r.data.token); localStorage.setItem('hefge_email', email); location.href='/account.html'; }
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
  <button class="btn btn-outline small" id="signoutBtn">SIGN OUT</button>
  <div class="stat-row" style="margin-top:14px"><div class="stat"><label>ORDERS</label><b id="statOrders">&mdash;</b></div><div class="stat"><label>PAID RESULTS</label><b id="statResults">&mdash;</b></div><div class="stat"><label>ACCOUNT</label><b style="font-size:16px">ACTIVE</b></div></div>
  <section class="section"><h2>Orders</h2><div id="orders">${skeleton(2)}</div></section>
  <section class="section"><h2>My Results</h2><div id="results">${skeleton(2)}</div></section>`;
  document.getElementById('signoutBtn').onclick=()=>{ localStorage.removeItem('hefge_token'); localStorage.removeItem('hefge_email'); location.href='/login.html'; };
  api('/api/me/orders').then(({status,data})=>{
    if(status===401){ document.getElementById('orders').innerHTML=`<div class="panel"><b>SERVER REJECTED TOKEN (401)</b><p class="muted">Login saved, but server says token is invalid. This is a JWT_SECRET mismatch on the Worker, not D1. Sign out and sign in again on this page. If it still says 401, check Cloudflare Secrets: JWT_SECRET must exist and not have been changed after login.</p><button class="btn" onclick="localStorage.removeItem('hefge_token');location.href='/login.html'">SIGN IN AGAIN</button></div>`; return; }
    const orders=data.orders||[]; const so=document.getElementById('statOrders'); if(so) so.textContent=orders.length;
    document.getElementById('orders').innerHTML=orders.map(o=>{ const isPending=o.status==='pending'; const isPaid=o.status==='paid'; return `<div class="order-row" style="cursor:pointer"><div><b>${esc(o.product_name_snapshot)}</b><p class="muted small">${esc(o.created_at)} &middot; Ref ${esc(o.paystack_reference||'-')} &middot; ${esc(o.id)}</p>${isPending?`<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn small" onclick="event.stopPropagation();hefgeCompleteOrder('${esc(o.id)}',this)">COMPLETE PAYMENT &rarr;</button><button class="btn small btn-outline" onclick="event.stopPropagation();hefgeCancelOrder('${esc(o.id)}')">CANCEL</button></div><p class="muted small">Tap Complete to pay, or Cancel to remove this pending order.</p>`:isPaid?`<div style=\"margin-top:10px;display:flex;gap:8px;flex-wrap:wrap\"><button class=\"btn small\" onclick=\"event.stopPropagation();hefgeViewResult('${esc(o.id)}',this)\">VIEW MY SENSITIVITY &rarr;</button></div><div id=\"result-${esc(o.id)}\" style=\"margin-top:10px\"></div><p class=\"muted small\" style=\"margin-top:8px\">Tap View to open your paid settings. They also appear in My Results below.</p>`:`<p class="muted small" style="margin-top:8px">Cancelled</p>`}</div><div style="text-align:right"><div style="font-weight:800">N${(o.price_kobo/100).toLocaleString()}</div><span class="status ${isPaid?'paid':isPending?'pending':'failed'}">${esc(o.status)}</span></div></div>`; }).join('')||'<div class="empty"><h3>No orders yet</h3><p class="muted">Start with a package.</p><a class="btn" href="/customize.html">START &rarr;</a></div>';
  });
  api('/api/me/results').then(({data})=>{
    const results=data.results||[]; const sr=document.getElementById('statResults'); if(sr) sr.textContent=results.length;
    document.getElementById('results').innerHTML=results.map(r=>{ const s=r.settings_json; return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(r.profile_name)}</b><p class="muted small">${esc(r.created_at)} &middot; ${esc(r.engine_version)}</p></div><button class="btn small btn-outline" onclick="navigator.clipboard.writeText(JSON.stringify(${JSON.stringify(JSON.stringify(s)).replace(/"/g,'&quot;')}))">COPY SETTINGS</button></div><div class="spec-grid" style="margin-top:12px">${[['GENERAL',s.general],['RED DOT',s.red_dot],['2X',s.scope_2x],['4X',s.scope_4x],['SNIPER',s.sniper],['FREE LOOK',s.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted small">Fire ${s.fire_button_size} &middot; DPI ${s.dpi_recommended} &middot; ${esc(s.hud_recommendation||'')}</p></div>` }).join('')||'<div class="empty"><h3>No paid results yet</h3><p class="muted">Paid settings appear here after verified payment.</p><a class="btn" href="/customize.html">GET MY SETTINGS &rarr;</a></div>';
  });
}
function initAdmin(){
  const wrap=document.getElementById('adminContent'); if(!wrap) return;
  if(!adminToken()){
    wrap.innerHTML=`<section style="padding:10px 0"><div class="kicker">Admin</div><h1 style="font-size:32px">ADMIN LOGIN</h1><p class="muted">Owner and staff only. Customers use Sign In page.</p></section><div class="grid cols2"><div class="panel"><h3>SIGN IN AS ADMIN</h3><label>Admin Email</label><input id="aem"><label>Password</label><input id="apw" type="password"><button class="btn full" id="alogin" style="margin-top:14px">SIGN IN AS ADMIN</button><p id="amsg" class="muted small"></p></div><div class="panel"><h3>FIRST TIME? CREATE OWNER</h3><p class="muted small">Use ADMIN_SETUP_TOKEN.</p><label>Setup Token</label><input id="setupTok"><label>Owner Email</label><input id="oem"><label>Owner Password (min 12)</label><input id="opw" type="password"><button class="btn btn-outline full" id="setupBtn" style="margin-top:12px">CREATE OWNER ACCOUNT</button></div></div>`;
    document.getElementById('alogin').onclick=async()=>{ const r=await apiAdmin('/api/admin/login',{method:'POST', body:JSON.stringify({email:document.getElementById('aem').value, password:document.getElementById('apw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    document.getElementById('setupBtn').onclick=async()=>{ const r=await apiAdmin('/api/admin/setup',{method:'POST', body:JSON.stringify({setup_token:document.getElementById('setupTok').value, email:document.getElementById('oem').value, password:document.getElementById('opw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    return;
  }
  wrap.innerHTML=`<section style="padding:10px 0"><div class="kicker">Admin // Owner Only</div><h1 style="font-size:32px">ADMIN DASHBOARD</h1></section><button class="btn btn-outline small" id="asignout">SIGN OUT</button><div id="ov" style="margin-top:16px">${skeleton(3)}</div><section class="section"><h2>Recent Orders</h2><div id="ao">${skeleton(2)}</div></section>`;
  document.getElementById('asignout').onclick=()=>{ localStorage.removeItem('hefge_admin_token'); location.reload(); };
  apiAdmin('/api/admin/overview').then(({data})=>{ if(!data.ok){ document.getElementById('ov').textContent=data.error; return; } const o=data.overview; document.getElementById('ov').innerHTML=`<div class="stat-row"><div class="stat"><label>TOTAL REVENUE</label><b>N${(o.total_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>TODAY</label><b>N${(o.today_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>CUSTOMERS</label><b>${o.total_customers}</b></div></div>`; document.getElementById('ao').innerHTML=(o.recent_orders||[]).map(x=>`<div class="order-row"><div><b>${esc(x.product_name_snapshot)}</b><p class="muted small">${esc(x.customer_email)}</p></div><div style="text-align:right"><div style="font-weight:800">N${(x.price_kobo/100).toLocaleString()}</div><span class="status ${x.status==='paid'?'paid':x.status==='pending'?'pending':'failed'}">${esc(x.status)}</span></div></div>`).join('')||'<div class="empty"><p class="muted">No orders yet.</p></div>'; });
}
function boot(){
  updateAuthBtn();
  const page=document.body.dataset.page;
  if(page==='home'||page==='packages') loadPacks();
  if(page==='customize') initCustomize();
  if(page==='login') initLogin();
  if(page==='register') initRegister();
  if(page==='account') initAccount();
  if(page==='admin') initAdmin();
  document.querySelectorAll('.bottomnav a').forEach(a=>{ if(a.getAttribute('href')===location.pathname) a.classList.add('active'); });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();

// Account page: add Download button to paid results (called from account.html inline if present, else no-op)
function hefgeRenderResultDownload(btn, settings, label){
  if(!btn) return; btn.onclick=()=>{ if(window.hefgeDownload) window.hefgeDownload(settings, label||'PAID'); else { const txt=JSON.stringify(settings,null,2); const blob=new Blob([txt],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='HEFGE-settings.txt'; a.click(); } };
}

// --- HEFGE PWA: Install App ---
let hefgeDeferredPrompt=null;
window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); hefgeDeferredPrompt=e; const b=document.getElementById('installBanner'); if(b) b.style.display='block'; });
window.addEventListener('appinstalled', ()=>{ const b=document.getElementById('installBanner'); if(b) b.style.display='none'; });
document.addEventListener('DOMContentLoaded', ()=>{
  const ib=document.getElementById('installBtn');
  if(ib) ib.onclick=async()=>{
    if(hefgeDeferredPrompt){ hefgeDeferredPrompt.prompt(); const ch=await hefgeDeferredPrompt.userChoice; hefgeDeferredPrompt=null; if(ch.outcome==='accepted'){ const b=document.getElementById('installBanner'); if(b) b.style.display='none'; } }
    else { const h=document.getElementById('installHint'); if(h) h.style.display='block'; ib.textContent='SEE STEPS BELOW ↓'; }
  };
  // Show install banner on Android even without prompt, so user knows it is an app
  if(/Android/i.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches){
    const b=document.getElementById('installBanner'); if(b && !hefgeDeferredPrompt) b.style.display='block';
  }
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
