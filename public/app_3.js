
// HEFGE Standard - Marketplace-style frontend
// Prices from /api/products only. Payment verified server-side. Preview is teaser only.
const app=document.getElementById('app');
const token=()=>localStorage.getItem('hefge_token');
const adminToken=()=>localStorage.getItem('hefge_admin_token');
function parseJwtExp(tok){try{const p=tok.split('.')[1]; const j=JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/'))); return j.exp||0;}catch{return 0;}}
function isTokenExpired(tok){if(!tok) return true; const exp=parseJwtExp(tok); if(!exp) return false; return exp < Math.floor(Date.now()/1000);}
function saveDraft(){try{const d={}; ['manu','model','ram','refresh','screen','resW','resH','dpi','prodSel','cur_general','cur_red','cur_2x','cur_4x','cur_sniper','cur_free','fingers','drag','style','weapon','fire'].forEach(id=>{const el=document.getElementById(id); if(el) d[id]=el.value;}); sessionStorage.setItem('hefge_draft',JSON.stringify(d));}catch{}}
function loadDraft(){try{const d=JSON.parse(sessionStorage.getItem('hefge_draft')||'{}'); Object.keys(d).forEach(id=>{const el=document.getElementById(id); if(el&&d[id]!=='') el.value=d[id];});}catch{}}
function esc(s){return String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function money(k){return '₦'+(k/100).toLocaleString()}
async function api(path,opts={}){const h={'Content-Type':'application/json',...(opts.headers||{})}; if(token()) h.Authorization='Bearer '+token(); const r=await fetch(path,{...opts,headers:h}); return {status:r.status,data:await r.json().catch(()=>({}))}}
async function apiAdmin(path,opts={}){const h={'Content-Type':'application/json',...(opts.headers||{})}; if(adminToken()) h.Authorization='Bearer '+adminToken(); const r=await fetch(path,{...opts,headers:h}); return {status:r.status,data:await r.json().catch(()=>({}))}}
function setAuthBtn(){const b=document.getElementById('authBtn'); if(!b) return; if(token()){b.textContent='My Account'; b.onclick=()=>location.hash='#/account'} else {b.textContent='Sign in'; b.onclick=()=>location.hash='#/account'}}
const PRESETS=[
 {label:'Tecno Spark 10',manu:'Tecno',model:'Spark 10',ram:4,refresh:60,dpi:360,screen:6.6},
 {label:'Tecno Camon 20',manu:'Tecno',model:'Camon 20',ram:8,refresh:60,dpi:390,screen:6.67},
 {label:'Infinix Hot 40',manu:'Infinix',model:'Hot 40',ram:8,refresh:90,dpi:360,screen:6.78},
 {label:'Infinix Note 30',manu:'Infinix',model:'Note 30',ram:8,refresh:120,dpi:400,screen:6.78},
 {label:'Samsung Galaxy A14',manu:'Samsung',model:'Galaxy A14',ram:4,refresh:60,dpi:400,screen:6.6},
 {label:'Samsung Galaxy A15',manu:'Samsung',model:'Galaxy A15',ram:6,refresh:90,dpi:400,screen:6.5},
 {label:'Xiaomi Redmi Note 13',manu:'Xiaomi',model:'Redmi Note 13',ram:8,refresh:120,dpi:400,screen:6.67},
 {label:'Itel P40',manu:'Itel',model:'P40',ram:4,refresh:60,dpi:320,screen:6.6},
 {label:'Generic Android',manu:'Generic',model:'Generic Android',ram:4,refresh:60,dpi:400,screen:6.5},
];
function headerNav(active){document.querySelectorAll('#topNav a').forEach(a=>{a.classList.toggle('active',a.getAttribute('href')==='#'+active)})}
function route(){setAuthBtn(); const h=location.hash||'#/'; const [pathQ]=h.split('?'); const path=pathQ.replace('#','')||'/'; headerNav(path); if(path==='/'||path==='/home') return home(); if(path==='/packages') return packagesPage(); if(path==='/customize') return customize(); if(path==='/account') return accountPage(); if(path==='/history') return historyPage(); if(path==='/admin') return adminPage(); if(path==='/faq') return staticPage('faq'); if(path==='/support') return staticPage('support'); if(path==='/privacy') return staticPage('privacy'); if(path==='/terms') return staticPage('terms'); if(path==='/checkout/verify') return verifyPage(); return home();}
window.addEventListener('hashchange',route);

// ---------- HOME ----------
function home(){
 app.innerHTML=`<section class="hero"><div><span class="pill">FREE FIRE • 0-200 SCALE • ENGINE v1.1 • MAX CHANGE +/-30</span><h1>Precision.<br>Performance.<br><em>Control.</em></h1><p class="lead">We don't guess your sensitivity. We start from <b>your current Free Fire numbers</b>, your phone, your DPI and your play style — then adjust by max <b>+/-30</b> with a shown formula. So it feels like <b>your</b> aim, only steadier.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn" href="#/customize">Start Customization →</a><a class="btn ghost" href="#/packages">See Packages</a><a class="btn outline" href="#/history">My History</a></div><div class="stats"><div class="stat"><b>3 Packages</b><span>Basic • Pro • Elite</span></div><div class="stat"><b>+/-30 Max</b><span>Change limit — protects muscle memory</span></div><div class="stat"><b>15 mins</b><span>Training Ground test plan</span></div></div></div><div class="trustbox"><h3>Why players trust HEFGE</h3><ul><li>✅ <b>Before → After shown.</b> You see your current, the change, and the new value.</li><li>✅ <b>Formula shown.</b> DPI, refresh, RAM, device, style — every point explained.</li><li>✅ <b>Payment verified server-side.</b> No unlock from screenshot or success URL.</li><li>✅ <b>No card details stored.</b> PayShark handles payment.</li><li>✅ <b>History saved.</b> Re-open, copy or download any past profile.</li></ul><div class="notice">If it feels too fast after 15 mins, lower General by 5 only. If too slow, raise by 5 only. Never change more than 5 at once.</div></div></section>
 <section class="section"><h2>Packages — like a shop, not a mystery</h2><p class="sub">Prices come from the server. Choose, pay, get your profile after verification.</p><div id="packs" class="grid cols3">Loading packages…</div></section>
 <section class="section"><h2>How it works — 4 steps</h2><div class="steps"><div class="step"><b class="num">1</b><h3>Your phone + current sensitivity</h3><p class="muted">Pick your phone. Enter your current Free Fire sensitivity from Settings > Sensitivity. We calculate your true DPI from screen + resolution if you know it.</p></div><div class="step"><b class="num">2</b><h3>Preview (free)</h3><p class="muted">See full values + formula. Full profile stays locked until payment — so you know it's real, not a copy-paste.</p></div><div class="step"><b class="num">3</b><h3>Pay securely</h3><p class="muted">PayShark checkout. Order stays pending until the server verifies payment. Nothing is unlocked from a screenshot.</p></div><div class="step"><b class="num">4</b><h3>Apply + test</h3><p class="muted">Follow the Apply Guide. Test 15 mins in Training Ground. Your profile is saved in History — copy, download, re-apply anytime.</p></div></div></section>
 <section class="section"><h2>What you get</h2><div class="grid cols3"><div class="card"><h3>Full profile</h3><p class="muted">General, Red Dot, 2X, 4X, Sniper, Free Look, Fire Button, DPI + HUD / finger layout.</p></div><div class="card"><h3>Before → After</h3><p class="muted">Every value shows: Your current, Change (+/-), New value. No hidden jump.</p></div><div class="card"><h3>Apply Guide</h3><p class="muted">Step-by-step: where to tap in Free Fire, what to set, how to test, how to fix if too fast/slow.</p></div></div></section>
 <section class="section faq"><h2>FAQ</h2><details><summary>Will this guarantee headshots?</summary><p class="muted">No. Sensitivity improves control. Practice matters. We limit change to +/-30 so your aim doesn't break.</p></details><details><summary>What if my phone is not listed?</summary><p class="muted">Use Generic Android. The engine still uses your RAM, DPI and refresh rate. Enter your current sensitivity for best accuracy.</p></details><details><summary>Why do I pay if preview shows everything?</summary><p class="muted">Preview shows full values so you can check before paying. Paying saves it to History with Copy / Download / Apply Guide.</p></details><details><summary>What if it feels wrong?</summary><p class="muted">Adjust General by +/-5 only. Play 2 more matches. If still wrong after 2 days, try the Balanced variant in History or contact Support.</p></details></section>`;
 loadPacks();
}
async function loadPacks(){
 const {data}=await api('/api/products'); const el=document.getElementById('packs'); if(!el) return;
 if(!data.products?.length){el.innerHTML='<p class="muted">No products yet.</p>'; return;}
 const badges={prod_basic:'',prod_pro:'MOST POPULAR',prod_elite:'BEST VALUE'};
 el.innerHTML=data.products.map(p=>`<div class="card">${badges[p.id]?`<span class="badge ${p.id==='prod_pro'?'pop':''}">${badges[p.id]}</span>`:''}<h3>${esc(p.name)}</h3><p class="muted">${esc(p.description)}</p><div class="price">${money(p.price_kobo)} <small>/ profile</small></div><ul class="muted">${(p.features_json||[]).map(f=>`<li>${esc(f)}</li>`).join('')}</ul><a class="btn block" href="#/customize?product=${p.id}">Choose ${esc(p.name)} →</a></div>`).join('');
}
function packagesPage(){app.innerHTML=`<h1>Packages</h1><p class="muted">Choose a package, then customize. Payment is verified server-side.</p><div id="packs" class="grid cols3">Loading…</div>`; loadPacks();}

// ---------- CUSTOMIZE ----------
function customize(){
 const params=new URLSearchParams(location.hash.split('?')[1]||''); const pid=params.get('product')||'prod_pro';
 const opts=PRESETS.map((p,i)=>`<option value="${i}">${esc(p.label)} — ${p.ram}GB • ${p.refresh}Hz</option>`).join('');
 app.innerHTML=`<h1>Customize Your Profile</h1><p class="muted">Step 1 — Your phone & current sensitivity. Step 2 — Preview (free, full values). Step 3 — Pay & unlock full.</p>
 <div class="notice">⚠️ <b>Enter your CURRENT Free Fire sensitivity.</b> Open Free Fire > Settings > Sensitivity and copy your numbers. If you leave them blank, we use HEFGE base — less accurate. Max change is +/-30.</div>
 <div class="card" style="margin-top:14px"><h3>1. Your phone</h3>
 <label>Choose your phone (auto-fills RAM, refresh, DPI)</label><select id="preset"><option value="">— Pick phone —</option>${opts}</select>
 <div class="row"><div><label>Manufacturer</label><input id="manu" placeholder="Tecno"></div><div><label>Model</label><input id="model" placeholder="Spark 10"></div></div>
 <div class="row"><div><label>RAM (GB)</label><input id="ram" type="number" value="4"></div><div><label>Refresh rate (Hz)</label><input id="refresh" type="number" value="60"></div></div>
 <div class="row"><div><label>Screen size (inches) — optional, for true DPI</label><input id="screen" type="number" step="0.1" placeholder="e.g. 6.6"></div><div><label>Resolution — optional</label><div class="row"><input id="resW" type="number" placeholder="Width e.g. 1080"><input id="resH" type="number" placeholder="Height e.g. 2400"></div></div></div>
 <div class="row"><div><label>Current DPI (if known, else leave)</label><input id="dpi" type="number" value="400"></div><div><label>Package</label><select id="prodSel"><option value="prod_basic">Basic — ₦1,500</option><option value="prod_pro" selected>Pro — ₦2,500</option><option value="prod_elite">Elite — ₦4,500</option></select></div></div></div>
 <div class="card"><h3>2. Your CURRENT Free Fire sensitivity (from Settings > Sensitivity)</h3><p class="muted">Leave blank if you don't know. We will use HEFGE base then.</p>
 <div class="row"><div><label>General (current)</label><input id="cur_general" type="number" placeholder="e.g. 150"></div><div><label>Red Dot (current)</label><input id="cur_red" type="number" placeholder="e.g. 140"></div></div>
 <div class="row"><div><label>2X Scope (current)</label><input id="cur_2x" type="number" placeholder="e.g. 130"></div><div><label>4X Scope (current)</label><input id="cur_4x" type="number" placeholder="e.g. 120"></div></div>
 <div class="row"><div><label>Sniper (current)</label><input id="cur_sniper" type="number" placeholder="e.g. 100"></div><div><label>Free Look (current)</label><input id="cur_free" type="number" placeholder="e.g. 120"></div></div></div>
 <div class="card"><h3>3. Your style</h3>
 <div class="row"><div><label>Fingers</label><select id="fingers"><option>2</option><option>3</option><option>4</option><option>5</option></select></div><div><label>Drag preference</label><select id="drag"><option value="balanced">Balanced</option><option value="fast">Fast</option><option value="controlled">Controlled</option></select></div></div>
 <div class="row"><div><label>Play style</label><select id="style"><option value="balanced">Balanced</option><option value="fast">Fast drag</option><option value="controlled">Controlled drag</option></select></div><div><label>Weapon category</label><select id="weapon"><option value="all">All-round</option><option value="smg">SMG</option><option value="rifle">Rifle</option><option value="shotgun">Shotgun</option><option value="sniper_rifle">Sniper</option></select></div></div>
 <div><label>Fire button size (current)</label><input id="fire" type="number" value="52"></div>
 <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><button class="btn" id="previewBtn">Preview calculation (free — full values)</button><button class="btn ghost" id="buyBtn">Continue to checkout</button></div><div id="preview" style="margin-top:14px"></div></div><div id="checkoutBox"></div>`;
 document.getElementById('prodSel').value=pid;
 document.getElementById('preset').onchange=(e)=>{const p=PRESETS[Number(e.target.value)]; if(!p) return; document.getElementById('manu').value=p.manu; document.getElementById('model').value=p.model; document.getElementById('ram').value=p.ram; document.getElementById('refresh').value=p.refresh; document.getElementById('dpi').value=p.dpi; document.getElementById('screen').value=p.screen;};
 document.getElementById('previewBtn').onclick=async()=>{
   const input=collect(); const {data}=await api('/api/engine/calculate',{method:'POST',body:JSON.stringify(input)});
   if(!data.ok){document.getElementById('preview').innerHTML='<p>'+esc(data.error||'Error')+'</p>'; return;}
   const r=data.result; const br=r.breakdown||[];
   const row=(b)=>`<div class="ba"><div class="lbl">${esc(b.label)}</div><div class="after">${b.after}</div><div class="delta">${b.before!=null?`Was ${b.before} • ${b.delta>=0?'+':''}${b.delta}`:'Base '+b.after}</div></div>`;
   document.getElementById('preview').innerHTML=`<div class="resultBox"><b>PREVIEW — FULL VALUES SHOWN. Nothing is locked.</b><p class="muted">We show everything so you can check it before you pay. Paying saves it to History, gives you Copy / Download / Apply Guide, and makes it your official profile.</p><div class="before-after">${br.map(row).join('')}</div><p class="muted"><b>True DPI:</b> ${r.dpi_used} (${esc(r.dpi_source)}) • <b>Recommended DPI:</b> ${r.dpi_recommended} • <b>Fire Button:</b> ${r.fire_button_size} • <b>HUD:</b> ${esc(r.hud_recommendation||'')}</p><p class="muted">${r.explanations.map(esc).join('<br>')}</p><p class="muted">${esc(r.disclaimer)}</p><div class="hint"><b>How to test:</b> ${esc(r.test_plan)}</div><div class="hint"><b>After you pay:</b> This same profile is saved in History with full Apply Guide — copy, download and re-apply anytime.</div></div>`;
 };
 document.querySelectorAll('input,select').forEach(el=>el.addEventListener('change',saveDraft)); loadDraft();
 document.getElementById('buyBtn').onclick=async()=>{
   saveDraft();
   if(!token() || isTokenExpired(token())){
     if(token() && isTokenExpired(token())){ localStorage.removeItem('hefge_token'); }
     showInlineLogin('Your session expired (tokens last 24h) or you are not signed in as a customer yet. Sign in below — your customization above is saved and will NOT be lost.');
     return;
   }
   const me=await api('/api/auth/me');
   if(!me.data.ok){ localStorage.removeItem('hefge_token'); showInlineLogin('Server says session expired. Sign in again below — your customization is saved.'); return; }
   checkout(document.getElementById('prodSel').value);
 };
 function showInlineLogin(msg){
   const box=document.getElementById('checkoutBox');
   const adminOnly = adminToken() && !token();
   box.innerHTML=`<div class="card"><h3>Sign in to buy</h3><p class="muted">${esc(msg)}</p>${adminOnly?`<p class="notice">You are signed in as <b>Admin</b>. Admin cannot buy. Sign in below with a <b>customer</b> account (use a different email).</p>`:''}<label>Email (customer account)</label><input id="inline_email" placeholder="you@gmail.com"><label>Password</label><input id="inline_pass" type="password"><button class="btn block" id="inlineLoginBtn" style="margin-top:12px">Sign in & Continue to checkout</button><p class="muted" style="margin-top:8px">No account? <a href="#/account">Create customer account</a> — then come back here, your inputs are still saved.</p><p id="inlineMsg" class="muted"></p></div>`;
   document.getElementById('inlineLoginBtn').onclick=async()=>{
     const r=await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:document.getElementById('inline_email').value,password:document.getElementById('inline_pass').value})});
     if(!r.data.ok){document.getElementById('inlineMsg').textContent=r.data.error+' — If you signed in as Admin, use a customer email, not admin email.'; return;}
     localStorage.setItem('hefge_token',r.data.token); localStorage.setItem('hefge_email',r.data.user?.email||'');
     document.getElementById('inlineMsg').textContent='Signed in as '+r.data.user.email+' — continuing to checkout…';
     setTimeout(()=>checkout(document.getElementById('prodSel').value),600);
   };
 }

 function collect(){return {manufacturer:document.getElementById('manu').value,model:document.getElementById('model').value,ram_gb:document.getElementById('ram').value,refresh_rate:document.getElementById('refresh').value,dpi:document.getElementById('dpi').value,screen_size_inches:document.getElementById('screen').value,resolution_width:document.getElementById('resW').value,resolution_height:document.getElementById('resH').value,fingers:document.getElementById('fingers').value,play_style:document.getElementById('style').value,weapon_category:document.getElementById('weapon').value,drag_preference:document.getElementById('drag').value,fire_button_size:document.getElementById('fire').value,current_sensitivity:{general:document.getElementById('cur_general').value,red_dot:document.getElementById('cur_red').value,scope_2x:document.getElementById('cur_2x').value,scope_4x:document.getElementById('cur_4x').value,sniper:document.getElementById('cur_sniper').value,free_look:document.getElementById('cur_free').value,fire_button_size:document.getElementById('fire').value}};}
 async function checkout(productId){
   const input=collect(); const o=await api('/api/orders',{method:'POST',body:JSON.stringify({product_id:productId,device_input:input})});
   if(!o.data.ok){
     if(o.status===401 || o.data.code==='SESSION_EXPIRED' || (o.data.error||'').toLowerCase().includes('sign in')){
       localStorage.removeItem('hefge_token'); saveDraft(); showInlineLogin('Server says session expired. Sign in again below — your customization is saved, you will NOT lose it.'); return;
     }
     alert(o.data.error||'Order failed'); return;
   }
   const order=o.data.order; document.getElementById('checkoutBox').innerHTML=`<div class="card"><h3>Review order</h3><p>${esc(order.product_name)} — <b>${money(order.price_kobo)}</b></p><p class="muted">Order ${esc(order.id)} • Status ${esc(order.status)}</p><button class="btn" id="payBtn">Pay with PayShark</button><p id="payMsg" class="muted"></p></div>`;
   document.getElementById('payBtn').onclick=async()=>{const p=await api('/api/payments/initiate',{method:'POST',body:JSON.stringify({order_id:order.id})}); document.getElementById('payMsg').textContent=p.data.error?'PayShark not yet connected: '+p.data.error+' (Ref: '+p.data.reference+') — Order saved as pending, nothing charged.': 'Redirecting…'; if(p.data.ok&&p.data.checkout_url) location.href=p.data.checkout_url;};
 }
}

// ---------- ACCOUNT / HISTORY ----------
function accountPage(){
 if(!token()){
  app.innerHTML=`<h1>My Account</h1><p class="muted">Sign in to buy, see history, and re-open your profiles.</p><div class="grid cols2"><div class="card"><h3>Sign in</h3><label>Email</label><input id="li_email"><label>Password</label><input id="li_pass" type="password"><button class="btn block" id="liBtn" style="margin-top:12px">Sign in</button><p id="liMsg" class="muted"></p></div><div class="card"><h3>Create account</h3><label>Email</label><input id="rg_email"><label>Display name</label><input id="rg_name"><label>Password (min 8)</label><input id="rg_pass" type="password"><button class="btn block" id="rgBtn" style="margin-top:12px">Create account</button><p id="rgMsg" class="muted"></p></div></div>`;
  document.getElementById('liBtn').onclick=async()=>{const r=await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:document.getElementById('li_email').value,password:document.getElementById('li_pass').value})}); if(!r.data.ok){document.getElementById('liMsg').textContent=r.data.error; return;} localStorage.setItem('hefge_token',r.data.token); location.hash='#/account'; location.reload();};
  document.getElementById('rgBtn').onclick=async()=>{const r=await api('/api/auth/register',{method:'POST',body:JSON.stringify({email:document.getElementById('rg_email').value,display_name:document.getElementById('rg_name').value,password:document.getElementById('rg_pass').value})}); if(!r.data.ok){document.getElementById('rgMsg').textContent=r.data.error; return;} localStorage.setItem('hefge_token',r.data.token); location.hash='#/account'; location.reload();};
  return;
 }
 app.innerHTML=`<h1>My Account</h1><button class="btn ghost small" id="outBtn">Sign out</button>
 <div class="tabs"><button class="tab active" data-tab="buy">Buy New Profile</button><button class="tab" data-tab="history">My History</button><button class="tab" data-tab="profile">Profile</button></div>
 <div id="tabBody">Loading…</div>`;
 document.getElementById('outBtn').onclick=()=>{localStorage.removeItem('hefge_token'); location.hash='#/account'; location.reload();};
 const tabs=document.querySelectorAll('.tab'); tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.classList.remove('active')); t.classList.add('active'); showTab(t.dataset.tab);});
 showTab('buy');
 async function showTab(tab){
  const body=document.getElementById('tabBody');
  if(tab==='buy'){body.innerHTML=`<div class="section"><h2>Buy New Profile</h2><p class="sub">You are signed in — choose a package, customize, pay, and it will appear in History.</p><div id="packs2" class="grid cols3">Loading…</div></div>`; const {data}=await api('/api/products'); const el=document.getElementById('packs2'); el.innerHTML=data.products.map(p=>`<div class="card"><h3>${esc(p.name)}</h3><p class="muted">${esc(p.description)}</p><div class="price">${money(p.price_kobo)}</div><a class="btn block" href="#/customize?product=${p.id}">Buy ${esc(p.name)} →</a></div>`).join(''); return;}
  if(tab==='profile'){const {data}=await api('/api/auth/me'); body.innerHTML=`<div class="card"><h3>Profile</h3><p><b>Email:</b> ${esc(data.user?.email||'')}</p><p><b>Name:</b> ${esc(data.user?.display_name||'—')}</p><p class="muted">Your orders and results are saved to this account. Use History to re-open them.</p><a class="btn" href="#/history">Go to History →</a></div>`; return;}
  // history
  const [o,r]=await Promise.all([api('/api/me/orders'),api('/api/me/results')]);
  const orders=o.data.orders||[]; const results=r.data.results||[];
  body.innerHTML=`<div class="section"><h2>My History — Orders</h2>${orders.length?`<div class="tablewrap"><table class="table"><tr><th>Date</th><th>Product</th><th>Amount</th><th>Status</th><th>Ref</th></tr>${orders.map(x=>`<tr><td>${esc((x.created_at||'').slice(0,10))}</td><td>${esc(x.product_name_snapshot||x.product_name||'')}</td><td>${money(x.price_kobo)}</td><td><span class="status ${x.status}">${esc(x.status)}</span></td><td>${esc(x.payshark_reference||'—')}</td></tr>`).join('')}</table></div>`:'<p class="muted">No orders yet. Buy your first profile above.</p>'}</div><div class="section"><h2>My Results — Paid Profiles</h2>${results.length?results.map((res,i)=>`<div class="card"><h3>${esc(res.profile_name||'Profile')} • ${esc((res.created_at||'').slice(0,10))}</h3><p class="muted">Order ${esc(res.order_id)}</p><div id="res${i}"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" onclick="window.__viewResult('${res.id}',${i})">View full</button><button class="btn ghost small" onclick="window.__copyResult('${res.id}')">Copy</button><button class="btn ghost small" onclick="window.__dlResult('${res.id}')">Download .txt</button></div></div>`).join(''):'<p class="muted">No paid results yet. Paid results appear here after verified payment.</p>'}</div>`;
 }
}
async function historyPage(){
 if(!token()){location.hash='#/account'; return;}
 app.innerHTML=`<h1>History</h1><p class="muted">All your orders and paid profiles. Tap View to see Before → After + Apply Guide.</p><div id="histBody">Loading…</div>`;
 const [o,r]=await Promise.all([api('/api/me/orders'),api('/api/me/results')]);
 const orders=o.data.orders||[]; const results=r.data.results||[];
 const body=document.getElementById('histBody');
 body.innerHTML=`<div class="section"><h2>Orders (${orders.length})</h2>${orders.length?`<div class="tablewrap"><table class="table"><tr><th>Date</th><th>Product</th><th>Amount</th><th>Status</th></tr>${orders.map(x=>`<tr><td>${esc((x.created_at||'').slice(0,10))}</td><td>${esc(x.product_name_snapshot||'')}</td><td>${money(x.price_kobo)}</td><td><span class="status ${x.status}">${esc(x.status)}</span></td></tr>`).join('')}</table></div>`:'<p class="muted">No orders yet.</p>'}</div><div class="section"><h2>Results (${results.length})</h2>${results.length?results.map((res,i)=>`<div class="card"><h3>${esc(res.profile_name||'Profile')} • ${esc((res.created_at||'').slice(0,10))}</h3><div id="hres${i}"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" onclick="window.__viewResult('${res.id}',${i},'hres')">View full</button><button class="btn ghost small" onclick="window.__copyResult('${res.id}')">Copy</button><button class="btn ghost small" onclick="window.__dlResult('${res.id}')">Download .txt</button></div></div>`).join(''):'<p class="muted">No paid results yet.</p>'}</div>`;
}
window.__viewResult=async(id,idx,prefix='res')=>{
 const {data}=await api('/api/me/results/'+id); if(!data.ok){alert(data.error); return;}
 const s=data.result.settings_json||{}; const ex=data.result.explanation_json||[];
 const br=s.breakdown||[]; const el=document.getElementById(prefix+idx); if(!el) return;
 el.innerHTML=`<div class="before-after">${br.map(b=>`<div class="ba"><div class="lbl">${esc(b.label)}</div><div class="after">${b.after}</div><div class="delta">${b.before!=null?`Was ${b.before} • ${b.delta>=0?'+':''}${b.delta}`:'New'}</div></div>`).join('')||`<div>General ${s.general} • Red Dot ${s.red_dot} • 2X ${s.scope_2x} • 4X ${s.scope_4x} • Sniper ${s.sniper} • Free Look ${s.free_look}</div>`}</div><p class="muted"><b>Fire Button:</b> ${s.fire_button_size} • <b>DPI:</b> ${s.dpi_recommended}</p><p class="muted"><b>HUD:</b> ${esc(s.hud_recommendation||'')}</p><div class="hint"><b>Apply Guide:</b><br>${(s.apply_guide||[]).map(esc).join('<br>')}</div><p class="muted">${ex.map(esc).join('<br>')}</p>`;
};
window.__copyResult=async(id)=>{const {data}=await api('/api/me/results/'+id); if(!data.ok){alert(data.error); return;} const s=data.result.settings_json||{}; const txt=`HEFGE Sensitivity Lab\nGeneral: ${s.general}\nRed Dot: ${s.red_dot}\n2X: ${s.scope_2x}\n4X: ${s.scope_4x}\nSniper: ${s.sniper}\nFree Look: ${s.free_look}\nFire Button: ${s.fire_button_size}\nDPI: ${s.dpi_recommended}\nHUD: ${s.hud_recommendation}\n`; try{await navigator.clipboard.writeText(txt); alert('Copied! Paste in Free Fire > Settings > Sensitivity.');}catch{prompt('Copy your profile:',txt);}};
window.__dlResult=async(id)=>{const {data}=await api('/api/me/results/'+id); if(!data.ok){alert(data.error); return;} const s=data.result.settings_json||{}; const txt=`HEFGE Sensitivity Lab - ${data.result.profile_name}\nDate: ${data.result.created_at}\nGeneral: ${s.general}\nRed Dot: ${s.red_dot}\n2X: ${s.scope_2x}\n4X: ${s.scope_4x}\nSniper: ${s.sniper}\nFree Look: ${s.free_look}\nFire Button: ${s.fire_button_size}\nDPI: ${s.dpi_recommended}\nHUD: ${s.hud_recommendation}\n\nApply Guide:\n${(s.apply_guide||[]).join('\n')}\n`; const blob=new Blob([txt],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='hefge-sensitivity.txt'; a.click();};

// ---------- ADMIN ----------
function adminPage(){
 if(!adminToken()){
  app.innerHTML=`<h1>Admin</h1><p class="muted">Owner only. Setup token is in Cloudflare Secrets, never hardcoded.</p><div class="grid cols2"><div class="card"><h3>Create owner account (first time only)</h3><label>Setup token</label><input id="su_token" type="password"><label>Owner email</label><input id="su_email"><label>Owner password (min 12)</label><input id="su_pass" type="password"><button class="btn block" id="suBtn" style="margin-top:12px">Create owner account</button><p id="suMsg" class="muted"></p></div><div class="card"><h3>Sign in as admin</h3><label>Email</label><input id="ad_email"><label>Password</label><input id="ad_pass" type="password"><button class="btn block" id="adBtn" style="margin-top:12px">Sign in</button><p id="adMsg" class="muted"></p></div></div>`;
  document.getElementById('suBtn').onclick=async()=>{const r=await apiAdmin('/api/admin/setup',{method:'POST',body:JSON.stringify({setup_token:document.getElementById('su_token').value,email:document.getElementById('su_email').value,password:document.getElementById('su_pass').value})}); document.getElementById('suMsg').textContent=r.data.ok?'Created! Signed in as owner.':r.data.error; if(r.data.ok){localStorage.setItem('hefge_admin_token',r.data.token); location.reload();}};
  document.getElementById('adBtn').onclick=async()=>{const r=await apiAdmin('/api/admin/login',{method:'POST',body:JSON.stringify({email:document.getElementById('ad_email').value,password:document.getElementById('ad_pass').value})}); document.getElementById('adMsg').textContent=r.data.ok?'Signed in.':r.data.error; if(r.data.ok){localStorage.setItem('hefge_admin_token',r.data.token); location.reload();}};
  return;
 }
 app.innerHTML=`<h1>Admin Dashboard</h1><button class="btn ghost small" id="adOut">Sign out</button><div class="tabs"><button class="tab active" data-tab="overview">Overview</button><button class="tab" data-tab="orders">Orders</button><button class="tab" data-tab="payments">Payments</button><button class="tab" data-tab="products">Products</button><button class="tab" data-tab="customers">Customers</button></div><div id="adminBody">Loading dashboard…</div>`;
 document.getElementById('adOut').onclick=()=>{localStorage.removeItem('hefge_admin_token'); location.reload();};
 const tabs=document.querySelectorAll('.tab'); tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.classList.remove('active')); t.classList.add('active'); showAdmin(t.dataset.tab);});
 showAdmin('overview');
 async function showAdmin(tab){
  const body=document.getElementById('adminBody');
  if(tab==='overview'){
   const {data}=await apiAdmin('/api/admin/overview'); if(!data.ok){body.innerHTML='<p>'+esc(data.error||'Admin only — sign in again.')+'</p>'; return;}
   const o=data.overview; body.innerHTML=`<div class="kpi-grid"><div class="kpi"><b>${money(o.total_revenue_kobo)}</b><span>Total Revenue (paid)</span></div><div class="kpi"><b>${money(o.today_revenue_kobo)}</b><span>Today</span></div><div class="kpi"><b>${o.total_orders}</b><span>Total Paid Orders</span></div><div class="kpi"><b>${o.total_customers}</b><span>Customers</span></div></div><div class="card"><h3>Orders by status</h3><p class="muted">${(o.by_status||[]).map(s=>`${esc(s.status)}: ${s.c}`).join(' • ')||'No orders yet'}</p><p class="muted">PayShark mode: ${esc(o.payshark_mode)} • Configured: ${o.payshark_configured?'Yes':'No — add secrets in Cloudflare'}</p></div><div class="card"><h3>Recent Orders</h3>${o.recent_orders?.length?`<div class="tablewrap"><table class="table"><tr><th>Date</th><th>Email</th><th>Product</th><th>Amount</th><th>Status</th></tr>${o.recent_orders.map(x=>`<tr><td>${esc((x.created_at||'').slice(0,10))}</td><td>${esc(x.customer_email)}</td><td>${esc(x.product_name_snapshot)}</td><td>${money(x.price_kobo)}</td><td><span class="status ${x.status}">${esc(x.status)}</span></td></tr>`).join('')}</table></div>`:'<p class="muted">No orders yet.</p>'}</div>`;
   return;
  }
  if(tab==='orders'){const {data}=await apiAdmin('/api/admin/orders'); const rows=data.orders||[]; body.innerHTML=`<div class="card"><h3>Orders (${rows.length})</h3>${rows.length?`<div class="tablewrap"><table class="table"><tr><th>Date</th><th>Email</th><th>Product</th><th>Amount</th><th>Status</th><th>Ref</th></tr>${rows.map(x=>`<tr><td>${esc((x.created_at||'').slice(0,10))}</td><td>${esc(x.customer_email)}</td><td>${esc(x.product_name_snapshot)}</td><td>${money(x.price_kobo)}</td><td><span class="status ${x.status}">${esc(x.status)}</span></td><td>${esc(x.payshark_reference||'—')}</td></tr>`).join('')}</table></div>`:'<p class="muted">No orders yet.</p>'}</div>`; return;}
  if(tab==='payments'){const {data}=await apiAdmin('/api/admin/payments'); const rows=data.payments||[]; body.innerHTML=`<div class="card"><h3>Payments (${rows.length})</h3>${rows.length?`<div class="tablewrap"><table class="table"><tr><th>Date</th><th>Reference</th><th>Amount</th><th>Status</th><th>Mode</th></tr>${rows.map(x=>`<tr><td>${esc((x.created_at||'').slice(0,10))}</td><td>${esc(x.reference)}</td><td>${money(x.amount_kobo)}</td><td><span class="status ${x.status}">${esc(x.status)}</span></td><td>${esc(x.mode)}</td></tr>`).join('')}</table></div>`:'<p class="muted">No payments yet.</p>'}</div>`; return;}
  if(tab==='products'){const {data}=await apiAdmin('/api/admin/products'); const rows=data.products||[]; body.innerHTML=`<div class="card"><h3>Products — prices are in D1, edit via D1 Console or ask for product editor</h3>${rows.length?`<div class="tablewrap"><table class="table"><tr><th>Name</th><th>Price</th><th>Active</th><th>Sort</th></tr>${rows.map(x=>`<tr><td>${esc(x.name)}</td><td>${money(x.price_kobo)}</td><td>${x.is_active?'Yes':'No'}</td><td>${x.sort_order}</td></tr>`).join('')}</table></div>`:'<p class="muted">No products.</p>'}</div>`; return;}
  if(tab==='customers'){const {data}=await apiAdmin('/api/admin/export?type=users'); const rows=data.rows||[]; body.innerHTML=`<div class="card"><h3>Customers (${rows.length})</h3>${rows.length?`<div class="tablewrap"><table class="table"><tr><th>Email</th><th>Name</th><th>Status</th><th>Joined</th></tr>${rows.map(x=>`<tr><td>${esc(x.email)}</td><td>${esc(x.display_name||'—')}</td><td>${esc(x.status)}</td><td>${esc((x.created_at||'').slice(0,10))}</td></tr>`).join('')}</table></div>`:'<p class="muted">No customers yet.</p>'}</div>`; return;}
 }
}
function staticPage(kind){
 const map={faq:`<h1>FAQ</h1><div class="faq"><details open><summary>Will this guarantee headshots?</summary><p class="muted">No. It improves control. Practice matters.</p></details><details><summary>How do I apply my profile?</summary><p class="muted">Open History > View > Apply Guide. Follow each step, then test 15 mins in Training Ground.</p></details><details><summary>Can I get a refund if it doesn't work?</summary><p class="muted">Contact Support with your order reference and what you tried. We review each case — we do not want anyone to feel scammed.</p></details></div>`,support:`<h1>Support</h1><div class="card"><label>Email</label><input id="s_email"><label>Subject</label><input id="s_sub"><label>Message</label><textarea id="s_msg" rows="4"></textarea><button class="btn" id="sBtn" style="margin-top:12px">Send</button><p id="sMsg" class="muted"></p></div>`,privacy:`<h1>Privacy</h1><div class="card"><p class="muted">We store your email, orders and sensitivity results to give you History. We never store card details. Payment is handled by PayShark.</p></div>`,terms:`<h1>Terms</h1><div class="card"><p class="muted">Sensitivity improves control, it does not guarantee headshots or rank. Profiles are for personal use. Max change is +/-30 from your current values.</p></div>`};
 app.innerHTML=map[kind]||map.faq;
 if(kind==='support'){document.getElementById('sBtn').onclick=async()=>{const r=await api('/api/support',{method:'POST',body:JSON.stringify({email:document.getElementById('s_email').value,subject:document.getElementById('s_sub').value,message:document.getElementById('s_msg').value})}); document.getElementById('sMsg').textContent=r.data.ok?r.data.message:r.data.error;}}
}
async function verifyPage(){app.innerHTML=`<h1>Verifying payment…</h1><p class="muted">Please wait, we verify with the gateway — never trust the URL alone.</p>`; const ref=new URLSearchParams(location.hash.split('?')[1]||'').get('reference')||new URLSearchParams(location.search).get('reference')||''; const {data}=await api('/api/payments/verify?reference='+encodeURIComponent(ref)); app.innerHTML=data.ok?`<div class="card"><h3>Payment verified ✅</h3><p>Order is paid. Go to History to see your full profile.</p><a class="btn" href="#/history">Go to History →</a></div>`:`<div class="card"><h3>Not verified yet</h3><p class="muted">${esc(data.error||'Payment not found')}</p><p class="muted">If you just paid, wait 1 minute and refresh. If still not verified, contact Support with reference ${esc(ref)}.</p><a class="btn ghost" href="#/history">Check History</a></div>`;}
route();
