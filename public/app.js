
// HEFGE Frontend - DESIGN ONLY + AUTH FIX + STALE-TOKEN CHECKOUT FIX. Engine, Paystack, APIs unchanged.
const app=document.getElementById('app');
const token=()=>localStorage.getItem('hefge_token');
const adminToken=()=>localStorage.getItem('hefge_admin_token');
function updateAuthBtn(){
  const b=document.getElementById('authBtn'); if(!b) return;
  if(token()){ b.textContent='My Account \u2713'; b.classList.add('signed'); }
  else { b.textContent='Sign in'; b.classList.remove('signed'); }
}
function saveDraft(){
  try{
    const ids=['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire'];
    const d={}; let has=false;
    ids.forEach(id=>{ const el=document.getElementById(id); if(el && el.value){ d[id]=el.value; has=true; } });
    if(has) localStorage.setItem('hefge_draft', JSON.stringify(d));
  }catch{}
}
function restoreDraft(){
  try{
    const d=JSON.parse(localStorage.getItem('hefge_draft')||'{}');
    Object.keys(d).forEach(id=>{ const el=document.getElementById(id); if(el) el.value=d[id]; });
  }catch{}
}
function esc(s){return String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
async function api(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; if(token()) h.Authorization='Bearer '+token(); const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
async function apiAdmin(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; if(adminToken()) h.Authorization='Bearer '+adminToken(); const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
function setNav(active){ updateAuthBtn();
  document.querySelectorAll('.topnav a').forEach(a=>{ a.classList.toggle('active', a.getAttribute('href')==='#/'+active); });
  document.querySelectorAll('.bottomnav a').forEach(a=>{ a.classList.toggle('active', a.dataset.nav===active || (active==='' && a.dataset.nav==='home')); });
}
function skeletonCards(n=3){ return Array.from({length:n},()=>`<div class="skeleton-card"><div class="skeleton skeleton-line tall w60"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line w40"></div></div>`).join(''); }
function home(){
  setNav('');
  app.innerHTML=`<section class="hero">
  <div class="hero-copy"><span class="pill dot">Free Fire \u2022 0\u2013200 Scale \u2022 Formula-Based</span>
  <h1>Your aim,<br><em>tuned to your phone.</em></h1>
  <p>Not random numbers. HEFGE builds a sensitivity profile for <b>your phone, your DPI, your refresh rate and your play style</b> \u2014 with the formula shown, so you can trust it and tweak it.</p>
  <div class="hero-ctas"><a class="btn" href="#/customize">Start Customization \u2192</a><a class="btn ghost" href="#/packages">See Packages</a></div>
  <div class="hero-meta"><span>From <b>\u20a61,500</b></span><span>\u2022</span><span><b>Paystack</b> secure checkout</span><span>\u2022</span><span><b>Unlocks</b> after verified payment</span></div>
  <div class="trust-row"><span class="trust-item"><span>\u2713</span> Verified payment only</span><span class="trust-item"><span>\u2713</span> No card details stored</span><span class="trust-item"><span>\u2713</span> Works on any Android</span></div></div>
  <div class="visual-card"><div class="visual-top"><div><h3>What you get</h3><p>One profile, tuned to you \u2014 not a copy-paste list.</p></div><span class="badge green">Example</span></div>
  <div class="spec-grid"><div class="spec"><label>General</label><b>100</b><small>0\u2013200</small></div><div class="spec"><label>Red Dot</label><b>105</b><small>0\u2013200</small></div><div class="spec"><label>2X Scope</label><b>110</b><small>0\u2013200</small></div><div class="spec"><label>4X Scope</label><b>115</b><small>0\u2013200</small></div><div class="spec"><label>Sniper</label><b>95</b><small>0\u2013200</small></div><div class="spec"><label>Free Look</label><b>120</b><small>0\u2013200</small></div></div>
  <div class="visual-foot"><div><div class="muted small">Fire Button \u2022 DPI \u2022 HUD</div><div style="font-size:14px;font-weight:700">Included in every package</div></div><div style="text-align:right"><div class="price">\u20a61,500<small> from</small></div><a class="btn small" href="#/customize">Get mine \u2192</a></div></div></div>
  </section>
  <section class="section"><div class="section-head"><div class="eyebrow">Shop</div><h2>Packages</h2><p>Pick your profile. You pay once, the server verifies with Paystack, then your profile unlocks in My Account.</p></div><div id="packs" class="grid cols3">${skeletonCards(3)}</div></section>
  <section class="section"><div class="section-head"><div class="eyebrow">How it works</div><h2>From phone to profile in 4 steps</h2></div>
  <div class="steps"><div class="step"><div class="step-num">1</div><h3>Enter your device</h3><p>Phone, RAM, DPI, refresh rate, play style. Any Android works.</p></div><div class="step"><div class="step-num">2</div><h3>Choose a package</h3><p>Basic, Pro or Elite. Pro is most popular.</p></div><div class="step"><div class="step-num">3</div><h3>Pay securely</h3><p>Paystack checkout \u2014 card, bank, USSD or transfer. No card stored by HEFGE.</p></div><div class="step"><div class="step-num">4</div><h3>Get your profile</h3><p>After server verification, your profile appears in My Account.</p></div></div></section>
  <section class="section"><div class="section-head"><div class="eyebrow">Why HEFGE</div><h2>Not random. Calculated.</h2></div>
  <div class="grid cols3"><div class="card"><h3>\ud83d\udcd0 Formula, not guess</h3><p class="muted">Base + style + weapon + device calibration. Every number has a reason you can see.</p></div><div class="card"><h3>\ud83d\udcf1 Any phone</h3><p class="muted">Tecno, Infinix, Samsung, Xiaomi or Generic \u2014 the engine uses your real RAM, DPI and Hz.</p></div><div class="card"><h3>\ud83d\udd12 Verified unlock</h3><p class="muted">No unlock from a screenshot or success URL. Only Paystack-verified payments unlock.</p></div></div></section>
  <section class="section"><div class="section-head"><div class="eyebrow">FAQ</div><h2>Before you buy</h2></div><div class="card"><p><b>Will this guarantee headshots?</b><br><span class="muted">No. Sensitivity improves control. Practice matters.</span></p><p style="margin-top:12px"><b>What if my phone is not listed?</b><br><span class="muted">Use Generic Android \u2014 the engine still uses your RAM, DPI and refresh rate.</span></p><p style="margin-top:12px"><b>How do I pay?</b><br><span class="muted">Paystack checkout. Your order unlocks only after the backend verifies the payment with Paystack.</span></p></div></section>
  <div class="sticky-buy"><div><b>Start your profile \u2014 from \u20a61,500</b><small>Paystack \u2022 Verified unlock</small></div><a class="btn small" href="#/customize">Start \u2192</a></div>`;
  loadPacks();
}
async function loadPacks(){
  const {data}=await api('/api/products'); const el=document.getElementById('packs'); if(!el) return;
  if(!data.products?.length){ el.innerHTML='<div class="empty"><div class="empty-icon">\ud83d\udce6</div><h3>No products yet</h3><p>Admin must seed products.</p></div>'; return; }
  el.innerHTML=data.products.map(p=>{
    const isPro = p.id==='prod_pro' || p.slug==='pro';
    const isElite = p.id==='prod_elite' || p.slug==='elite';
    const badge = isPro ? '<span class="badge">Most Popular</span>' : isElite ? '<span class="badge green">Premium</span>' : '<span class="badge outline">Starter</span>';
    return `<div class="product-card ${isPro?'featured':''}"><div class="top"><h3>${esc(p.name)}</h3>${badge}</div><p class="desc">${esc(p.description)}</p><div class="price-row"><div class="price">\u20a6${(p.price_kobo/100).toLocaleString()}</div><small class="muted">one profile</small></div><ul class="features">${(p.features_json||[]).map(f=>`<li>${esc(f)}</li>`).join('')}</ul><a class="btn full" href="#/customize?product=${p.id}">Choose ${esc(p.name)} \u2192</a><p class="muted small" style="text-align:center">Paystack \u2022 Verified unlock</p></div>`;
  }).join('');
}
function customize(){
  setNav('customize');
  const params=new URLSearchParams(location.hash.split('?')[1]||''); const pid=params.get('product')||'prod_pro';
  app.innerHTML=`<section class="page-head"><div class="eyebrow">Step 1 of 2 \u2022 Device &amp; Preferences</div><h1>Customize your profile</h1><p>Tell us your phone and how you play. Preview is free \u2014 you only pay when you are ready.</p></section>
  <div class="stepper"><span class="stepper-item active"><span class="dot">1</span> Device</span><span class="stepper-arrow">\u2192</span><span class="stepper-item"><span class="dot">2</span> Review &amp; Pay</span></div>
  <div id="prodSummary" class="card" style="margin-bottom:14px"><p class="muted">Loading package\u2026</p></div>
  <div class="form-card"><div class="form-section"><h3>\ud83d\udcf1 Your device</h3><p>Any phone name works. If you don't know DPI, leave 400.</p>
  <div class="row"><div><label>Phone manufacturer</label><input id="manu" placeholder="e.g. Tecno, Infinix, Samsung"></div><div><label>Phone model</label><input id="model" placeholder="e.g. Spark 10, Hot 40"></div></div>
  <div class="row"><div><label>RAM (GB)</label><input id="ram" type="number" value="4"></div><div><label>Refresh rate (Hz)</label><input id="refresh" type="number" value="60"></div></div>
  <div class="row"><div><label>Current DPI (if known)</label><input id="dpi" type="number" value="400"></div><div><label>Fingers</label><select id="fingers"><option>2</option><option>3</option><option>4</option><option>5</option></select></div></div></div>
  <div class="form-section"><h3>\ud83c\udfaf How you play</h3><p>This changes the formula \u2014 not just a label.</p>
  <div class="row"><div><label>Play style</label><select id="style"><option value="balanced">Balanced</option><option value="fast">Fast drag</option><option value="controlled">Controlled drag</option></select></div><div><label>Weapon category</label><select id="weapon"><option value="all">All-round</option><option value="smg">SMG</option><option value="rifle">Rifle</option><option value="shotgun">Shotgun</option><option value="sniper_rifle">Sniper</option></select></div></div>
  <div class="row"><div><label>Drag preference</label><select id="drag"><option value="balanced">Balanced</option><option value="fast">Fast</option><option value="controlled">Controlled</option></select></div><div><label>Fire button size</label><input id="fire" type="number" value="52"></div></div></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><button class="btn dark" id="previewBtn">Preview calculation (free)</button><button class="btn" id="buyBtn">Continue to checkout \u2192</button></div>
  <div id="preview" style="margin-top:14px"></div></div>
  <div id="checkoutBox" style="margin-top:14px"></div><p id="authMsg" class="muted small" style="margin-top:10px"></p>`;
  restoreDraft();
  api('/api/me/orders').then(({status, data})=>{
    if(status===401 || (data && /sign in|unauthorized|expired/i.test(data.error||''))){
      localStorage.removeItem('hefge_token'); updateAuthBtn();
      const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#FDE68A">Session expired - please sign in again. Your form is saved.</b>';
      saveDraft();
    }
  }).catch(()=>{});
  const _am=document.getElementById('authMsg'); if(_am){ _am.innerHTML = token() ? '\u2705 Signed in \u2014 your details are saved. Tap Continue to checkout.' : 'Not signed in yet \u2014 fill the form, tap Continue, sign in, and your details will be kept.'; }
  ['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire'].forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('input', saveDraft); });
  api('/api/products').then(({data})=>{
    const el=document.getElementById('prodSummary'); if(!el) return;
    const prod=(data.products||[]).find(x=>x.id===pid) || (data.products||[])[0];
    if(!prod){ el.innerHTML='<p class="muted">Package not found.</p>'; return; }
    el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><span class="pill">Selected package</span><h3 style="margin:8px 0 4px">${esc(prod.name)}</h3><p class="muted" style="margin:0">${esc(prod.description)}</p></div><div style="text-align:right"><div class="price">\u20a6${(prod.price_kobo/100).toLocaleString()}</div><p class="muted small" style="margin:0">Paystack \u2022 Verified unlock</p></div></div>`;
  });
  document.getElementById('previewBtn').onclick=async()=>{
    const input=collect(); const {data}=await api('/api/engine/calculate',{method:'POST', body:JSON.stringify(input)});
    if(!data.ok){ document.getElementById('preview').innerHTML='<p>'+esc(data.error||'Error')+'</p>'; return; }
    const r=data.result; document.getElementById('preview').innerHTML=`<div class="resultBox"><b>PREVIEW \u2014 not your paid profile</b><div class="spec-grid" style="margin-top:12px">${[['General',r.general],['Red Dot',r.red_dot],['2X',r.scope_2x],['4X',r.scope_4x],['Sniper',r.sniper],['Free Look',r.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted">Fire Button ${r.fire_button_size} \u2022 DPI ${r.dpi_recommended} \u2022 ${esc(r.hud_recommendation)}</p><p class="muted">${r.explanations.map(esc).join('<br>')}</p><p class="muted">${esc(r.disclaimer)}</p></div>`;
  };
  document.getElementById('buyBtn').onclick=()=>{
    saveDraft();
    if(!token()){
      const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#FDE68A">Please sign in \u2014 your form is saved, you will come back here automatically.</b>';
      localStorage.setItem('hefge_return_to', '#/customize?product='+pid);
      setTimeout(()=>{ location.hash='#/account'; }, 600);
      return;
    }
    checkout(pid);
  };
  function collect(){ return {manufacturer:document.getElementById('manu').value, model:document.getElementById('model').value, ram_gb:document.getElementById('ram').value, refresh_rate:document.getElementById('refresh').value, dpi:document.getElementById('dpi').value, fingers:document.getElementById('fingers').value, play_style:document.getElementById('style').value, weapon_category:document.getElementById('weapon').value, drag_preference:document.getElementById('drag').value, fire_button_size:document.getElementById('fire').value}; }
  async function checkout(productId){
    const input=collect();
    const o=await api('/api/orders',{method:'POST', body:JSON.stringify({product_id:productId, device_input:input})});
    if(!o.data.ok){
      const msg=(o.data.error||'Order failed');
      const isAuth = /sign in|unauthorized|expired|invalid token|no token/i.test(msg) || o.status===401;
      const box=document.getElementById('checkoutBox');
      if(isAuth){
        localStorage.removeItem('hefge_token'); updateAuthBtn();
        saveDraft(); localStorage.setItem('hefge_return_to', '#/customize?product='+productId);
        if(box) box.innerHTML='<div class="card" style="border-color:#FDE68A"><b>Session expired</b><p class="muted">Your saved sign-in was rejected by the server (expired or old). Your form is saved. Please sign in again - you will come back here automatically.</p></div>';
        const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#FDE68A">Session expired - please sign in again. Your form is saved.</b>';
        setTimeout(()=>{ location.hash='#/account'; }, 900);
        return;
      }
      if(box) box.innerHTML='<div class="card"><b>Checkout failed</b><p class="muted">'+esc(msg)+'</p></div>';
      return;
    }
    const order=o.data.order; document.getElementById('checkoutBox').innerHTML=`<div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="pill">Step 2 \u2022 Review &amp; Pay</span><h3 style="margin:8px 0 4px">Review your order</h3><p>${esc(order.product_name)} \u2014 <b>\u20a6${order.price_naira.toLocaleString()}</b></p><p class="muted small">Order ${esc(order.id)} \u2022 Status ${esc(order.status)}</p></div><div style="text-align:right"><div class="price">\u20a6${order.price_naira.toLocaleString()}</div></div></div><button class="btn full" id="payBtn" style="margin-top:14px">Pay with Paystack \u2192</button><p id="payMsg" class="muted small" style="text-align:center;margin-top:8px">Secure checkout on Paystack \u2022 Card, bank, USSD or transfer</p></div>`;
    document.getElementById('payBtn').onclick=async()=>{
      const p=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
      document.getElementById('payMsg').textContent = p.data.error ? 'Paystack not yet connected: '+p.data.error+' (Ref: '+p.data.reference+') \u2014 Admin must finish Paystack setup. Your order is saved as pending, nothing is charged.' : 'Redirecting to Paystack\u2026';
      if(p.data.ok && p.data.checkout_url) location.href=p.data.checkout_url;
    };
  }
}
function account(){
  setNav('account');
  if(!token()){
    app.innerHTML=`<section class="page-head"><div class="eyebrow">Account</div><h1>Sign in / Create account</h1><p>Your paid profiles live here. Sign in to see orders and results.</p></section><div class="form-card" style="max-width:520px"><label>Email</label><input id="em" placeholder="you@example.com"><label>Password (min 8)</label><input id="pw" type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"><label>Display name (register only)</label><input id="nm" placeholder="Your name"><div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn" id="login">Sign in</button><button class="btn ghost" id="reg">Create account</button></div><p id="msg" class="muted"></p></div>`;
    document.getElementById('login').onclick=async()=>{ const r=await api('/api/auth/login',{method:'POST', body:JSON.stringify({email:document.getElementById('em').value, password:document.getElementById('pw').value})}); if(r.data.ok){ localStorage.setItem('hefge_token', r.data.token); updateAuthBtn(); const ret=localStorage.getItem('hefge_return_to'); if(ret){ localStorage.removeItem('hefge_return_to'); location.hash=ret; } else { location.hash='#/account'; } location.reload(); } else document.getElementById('msg').textContent=r.data.error; };
    document.getElementById('reg').onclick=async()=>{ const r=await api('/api/auth/register',{method:'POST', body:JSON.stringify({email:document.getElementById('em').value, password:document.getElementById('pw').value, display_name:document.getElementById('nm').value})}); if(r.data.ok){ localStorage.setItem('hefge_token', r.data.token); updateAuthBtn(); const ret=localStorage.getItem('hefge_return_to'); if(ret){ localStorage.removeItem('hefge_return_to'); location.hash=ret; } else { location.hash='#/account'; } location.reload(); } else document.getElementById('msg').textContent=r.data.error; };
    return; }
  const payParams = new URLSearchParams(location.hash.split('?')[1]||'');
  const payStatus = payParams.get('payment'); const payRef = payParams.get('reference')||'';
  app.innerHTML=`${payStatus==='success' ? `<div class="notice success">\u2705 <b>Payment successful!</b> Your profile is below in My Results. ${payRef ? 'Ref: '+esc(payRef) : ''}</div>` : payStatus==='failed' ? `<div class="notice">Payment did not complete. Your order is still pending \u2014 try again from Customize.</div>` : ''}
  <section class="page-head"><div class="eyebrow">My Account</div><h1>My Account</h1><p>Orders and paid profiles. Paid results appear here after verified payment.</p></section>
  <button class="btn ghost small" onclick="localStorage.removeItem('hefge_token');location.reload()">Sign out</button>
  <div class="stat-row"><div class="stat"><label>Orders</label><b id="statOrders">\u2014</b></div><div class="stat"><label>Paid Results</label><b id="statResults">\u2014</b></div><div class="stat"><label>Account</label><b style="font-size:16px">Active \u2713</b></div></div>
  <section class="section"><div class="section-head"><h2>Orders</h2></div><div id="orders">${skeletonCards(2)}</div></section>
  <section class="section"><div class="section-head"><h2>My Results</h2><p>Copy your settings into Free Fire. Keep this page private.</p></div><div id="results">${skeletonCards(2)}</div></section>`;
  api('/api/me/orders').then(({data})=>{
    const orders=data.orders||[]; const so=document.getElementById('statOrders'); if(so) so.textContent=orders.length;
    document.getElementById('orders').innerHTML=orders.map(o=>`<div class="order-row"><div><b>${esc(o.product_name_snapshot)}</b><p class="muted small" style="margin:2px 0 0">${esc(o.created_at)} \u2022 Ref ${esc(o.paystack_reference||o.payshark_reference||'-')}</p></div><div style="text-align:right"><div class="price" style="font-size:18px">\u20a6${(o.price_kobo/100).toLocaleString()}</div><span class="status ${o.status==='paid'?'paid':o.status==='pending'?'pending':'failed'}">${esc(o.status)}</span></div></div>`).join('')||'<div class="empty"><div class="empty-icon">\ud83d\uded2</div><h3>No orders yet</h3><p>Start with a profile \u2014 it takes 2 minutes.</p><a class="btn" href="#/customize">Start Customization \u2192</a></div>';
  });
  api('/api/me/results').then(({data})=>{
    const results=data.results||[]; const sr=document.getElementById('statResults'); if(sr) sr.textContent=results.length;
    document.getElementById('results').innerHTML=results.map(r=>{ const s=r.settings_json; return `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(r.profile_name)}</b><p class="muted small" style="margin:2px 0 0">${esc(r.created_at)} \u2022 ${esc(r.engine_version)}</p></div><button class="btn small ghost" onclick="navigator.clipboard.writeText(JSON.stringify(${JSON.stringify(JSON.stringify(s)).replace(/"/g,'&quot;')}))">Copy settings</button></div><div class="spec-grid" style="margin-top:12px">${[['General',s.general],['Red Dot',s.red_dot],['2X',s.scope_2x],['4X',s.scope_4x],['Sniper',s.sniper],['Free Look',s.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted small">Fire ${s.fire_button_size} \u2022 DPI ${s.dpi_recommended} \u2022 ${esc(s.hud_recommendation||'')}</p></div>` }).join('')||'<div class="empty"><div class="empty-icon">\ud83c\udfaf</div><h3>No paid results yet</h3><p>Paid results appear here after verified payment.</p><a class="btn" href="#/customize">Get my profile \u2192</a></div>';
  });
}
function admin(){
  setNav('admin');
  if(!adminToken()){
    app.innerHTML=`<section class="page-head"><div class="eyebrow">Admin</div><h1>Admin Login</h1><p>Owner and staff only. Customers use My Account.</p></section><div class="grid cols2"><div class="form-card"><h3>Sign in as admin</h3><label>Admin email</label><input id="aem"><label>Password</label><input id="apw" type="password"><button class="btn full" id="alogin" style="margin-top:14px">Sign in as admin</button><p id="amsg" class="muted"></p></div><div class="form-card"><h3>First time? Create owner</h3><p class="muted small">Use Admin Setup with your ADMIN_SETUP_TOKEN. No hardcoded admin exists.</p><label>Setup token (first owner only)</label><input id="setupTok"><label>Owner email</label><input id="oem"><label>Owner password (min 12)</label><input id="opw" type="password"><button class="btn ghost full" id="setupBtn" style="margin-top:12px">Create owner account</button></div></div>`;
    document.getElementById('alogin').onclick=async()=>{ const r=await apiAdmin('/api/admin/login',{method:'POST', body:JSON.stringify({email:document.getElementById('aem').value, password:document.getElementById('apw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    document.getElementById('setupBtn').onclick=async()=>{ const r=await apiAdmin('/api/admin/setup',{method:'POST', body:JSON.stringify({setup_token:document.getElementById('setupTok').value, email:document.getElementById('oem').value, password:document.getElementById('opw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    return; }
  app.innerHTML=`<section class="page-head"><div class="eyebrow">Admin \u2022 Owner only</div><h1>Admin Dashboard</h1><p>Revenue, orders and Paystack status. Secrets are never shown.</p></section><button class="btn ghost small" onclick="localStorage.removeItem('hefge_admin_token');location.reload()">Sign out</button><div id="ov" style="margin-top:16px">${skeletonCards(3)}</div><section class="section"><div class="section-head"><h2>Recent Orders</h2></div><div id="ao">${skeletonCards(2)}</div></section><section class="section"><div class="section-head"><h2>Payment Config</h2><p class="muted">Secrets never shown \u2014 only status.</p></div><div id="cfg">${skeletonCards(1)}</div></section>`;
  apiAdmin('/api/admin/overview').then(({data})=>{ if(!data.ok){ document.getElementById('ov').textContent=data.error; return; } const o=data.overview; document.getElementById('ov').innerHTML=`<div class="stat-row"><div class="stat"><label>Total revenue</label><b>\u20a6${(o.total_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>Today</label><b>\u20a6${(o.today_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>Customers</label><b>${o.total_customers}</b></div></div><p class="muted small">Paystack mode: ${esc(o.paystack_mode||o.payshark_mode||'live')} \u2022 Configured: ${o.paystack_configured||o.payshark_configured?'Yes \u2713':'No \u2014 see PAYSTACK_SETUP.txt'}</p>`; document.getElementById('ao').innerHTML=(o.recent_orders||[]).map(x=>`<div class="order-row"><div><b>${esc(x.product_name_snapshot)}</b><p class="muted small" style="margin:2px 0 0">${esc(x.customer_email)}</p></div><div style="text-align:right"><div style="font-weight:800">\u20a6${(x.price_kobo/100).toLocaleString()}</div><span class="status ${x.status==='paid'?'paid':x.status==='pending'?'pending':'failed'}">${esc(x.status)}</span></div></div>`).join('')||'<div class="empty"><p class="muted">No orders yet.</p></div>'; });
  apiAdmin('/api/admin/config/payment').then(({data})=>{ document.getElementById('cfg').innerHTML=data.ok?`<div class="card"><p><b>Mode:</b> ${esc(data.config.mode)}</p><p><b>Configured:</b> ${data.config.configured?'Yes \u2713':'No'}</p><p><b>Public key:</b> ${esc(data.config.public_key_masked||'not set')}</p>${data.config.callback_url?`<p class="muted small"><b>Callback URL:</b><br><code>${esc(data.config.callback_url)}</code></p>`:''}${data.config.webhook_url?`<p class="muted small"><b>Webhook URL:</b><br><code>${esc(data.config.webhook_url)}</code></p>`:''}<p class="muted small">${esc(data.config.note||'')}</p></div>`:'<p>'+esc(data.error)+'</p>'; });
}
function simple(title, body){ setNav(''); app.innerHTML=`<section class="page-head"><h1>${title}</h1></section><div class="card">${body}</div>`; }
function router(){ updateAuthBtn(); const h=location.hash||'#/'; if(h.startsWith('#/customize')) return customize(); if(h.startsWith('#/packages')){ home(); setTimeout(()=>document.getElementById('packs')?.scrollIntoView(),100); return; } if(h.startsWith('#/account')) return account(); if(h.startsWith('#/admin')) return admin(); if(h.startsWith('#/faq')) return simple('FAQ','<p>See homepage FAQ. Contact support via Support page.</p>'); if(h.startsWith('#/support')) return simple('Support','<p>Email support via the form in docs or your admin.</p>'); if(h.startsWith('#/privacy')) return simple('Privacy','<p>We store only what is needed for orders. No card numbers, CVV or banking credentials are stored.</p>'); if(h.startsWith('#/terms')) return simple('Terms','<p>Sensitivity profiles are digital products. Refunds follow the policy in your admin docs.</p>'); return home(); }
window.addEventListener('hashchange', router); router();
document.getElementById('authBtn').onclick=()=>{ location.hash='#/account'; };
