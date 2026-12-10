
const app=document.getElementById('app');
const token=()=>localStorage.getItem('hefge_token');
const adminToken=()=>localStorage.getItem('hefge_admin_token');
function updateAuthBtn(){ const b=document.getElementById('authBtn'); if(!b) return; if(token()){ b.textContent='My Account'; b.classList.remove('btn-outline'); } else { b.textContent='Sign in'; b.classList.add('btn-outline'); } }
function saveDraft(){ try{ const ids=['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire']; const d={}; let has=false; ids.forEach(id=>{ const el=document.getElementById(id); if(el && el.value){ d[id]=el.value; has=true; } }); if(has) localStorage.setItem('hefge_draft', JSON.stringify(d)); }catch{} }
function restoreDraft(){ try{ const d=JSON.parse(localStorage.getItem('hefge_draft')||'{}'); Object.keys(d).forEach(id=>{ const el=document.getElementById(id); if(el) el.value=d[id]; }); }catch{} }
function esc(s){return String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
async function api(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; if(token()) h.Authorization='Bearer '+token(); const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
async function apiAdmin(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; if(adminToken()) h.Authorization='Bearer '+adminToken(); const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
function setNav(active){ updateAuthBtn(); document.querySelectorAll('.topnav a').forEach(a=>{ a.classList.toggle('active', a.getAttribute('href')==='#/'+active); }); document.querySelectorAll('.bottomnav a').forEach(a=>{ a.classList.toggle('active', a.dataset.nav===active || (active==='' && a.dataset.nav==='home')); }); }
function skeletonCards(n=3){ return Array.from({length:n},()=>`<div class="skeleton-card"><div class="skeleton tall"></div><div class="skeleton"></div><div class="skeleton"></div></div>`).join(''); }
function home(){
  setNav('');
  app.innerHTML=`<section class="hero"><div><div class="kicker">Free Fire &middot; Nigeria</div><h1>Free Fire sensitivity settings, made for your phone.</h1><p class="lead">Enter your phone model, DPI and play style. Get General, Red Dot, Scope and Sniper settings you can copy straight into Free Fire.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><a class="btn" href="#/customize?product=prod_basic">Standard &mdash; N500</a><a class="btn btn-outline" href="#/customize?product=prod_pro">Pro &mdash; N1,000</a></div><p class="muted small" style="margin-top:14px">Pay once with Paystack. Settings unlock after payment is verified. No card details are stored by HEFGE.</p><p class="muted small">Accepted: Card &middot; Bank Transfer &middot; USSD &middot; Verve &middot; Mastercard &middot; Visa</p></div>
  <div class="hero-card"><div style="display:flex;justify-content:space-between;align-items:start;gap:10px"><div><h3 style="margin:0">Pro &mdash; Most popular</h3><p class="muted" style="margin:6px 0">Full profile + DPI and HUD guide.</p></div><span class="badge">Pro</span></div><div class="spec-grid" style="margin-top:12px">${[['General','100'],['Red Dot','105'],['2X Scope','110'],['4X Scope','115'],['Sniper','95'],['Free Look','120']].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted small">Example values. Your settings depend on your phone and play style.</p><div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><div class="price">N1,000 <small>one profile</small></div><a class="btn" href="#/customize?product=prod_pro">Get Pro</a></div></div></section>
  <section class="section"><div class="section-head"><div class="kicker">Packages</div><h2>Choose a package</h2><p>Two packages. No subscription. Pay once.</p></div><div id="packs" class="grid cols2">${skeletonCards(2)}</div></section>
  <section class="section"><div class="section-head"><div class="kicker">How it works</div><h2>Four steps</h2></div><div class="steps"><div class="step"><b>01</b><h3 style="margin:6px 0">Enter your phone</h3><p class="muted">Model, RAM, DPI, refresh rate, play style.</p></div><div class="step"><b>02</b><h3 style="margin:6px 0">Choose Standard or Pro</h3><p class="muted">Standard N500. Pro N1,000.</p></div><div class="step"><b>03</b><h3 style="margin:6px 0">Pay with Paystack</h3><p class="muted">Card, bank transfer or USSD.</p></div><div class="step"><b>04</b><h3 style="margin:6px 0">Copy your settings</h3><p class="muted">After verification, settings appear in My Account.</p></div></div></section>
  <section class="section"><div class="section-head"><div class="kicker">What you get</div><h2>What's included</h2></div><div class="grid cols2"><div class="card"><h3 style="margin-top:0">Standard &mdash; N500</h3><ul class="features"><li>General, Red Dot, 2X and 4X settings</li><li>Based on your phone and play style</li><li>Copy-paste values for Free Fire</li></ul><a class="btn btn-outline full" href="#/customize?product=prod_basic">Choose Standard</a></div><div class="card featured"><h3 style="margin-top:0">Pro &mdash; N1,000 <span class="badge" style="margin-left:6px">Most popular</span></h3><ul class="features"><li>Everything in Standard</li><li>Sniper and Free Look settings</li><li>DPI recommendation and HUD guide</li><li>Fire button size recommendation</li></ul><a class="btn full" href="#/customize?product=prod_pro">Choose Pro</a></div></div></section>
  <section class="section"><div class="section-head"><div class="kicker">FAQ</div><h2>Common questions</h2></div><div class="card"><p><b>Will this work on my phone?</b><br><span class="muted">Yes. Tecno, Infinix, Samsung, Xiaomi and others. If your model is not listed, use Generic Android.</span></p><p style="margin-top:12px"><b>When do I get my settings?</b><br><span class="muted">After Paystack verifies your payment. Your settings appear in My Account.</span></p><p style="margin-top:12px"><b>Do you store my card?</b><br><span class="muted">No. Payment is handled by Paystack. HEFGE does not see or store card numbers.</span></p></div></section>`;
  loadPacks();
}
async function loadPacks(){
  const {data}=await api('/api/products'); const el=document.getElementById('packs'); if(!el) return;
  let prods=(data.products||[]).filter(p=>p.id==='prod_basic'||p.id==='prod_pro'||p.slug==='basic'||p.slug==='pro');
  if(!prods.length) prods=(data.products||[]).slice(0,2);
  if(!prods.length){ el.innerHTML='<div class="empty"><h3>No packages yet</h3><p class="muted">Admin must update packages to Standard N500 and Pro N1,000. See products-500-1000.sql</p></div>'; return; }
  el.innerHTML=prods.map(p=>{
    const isPro = p.id==='prod_pro' || p.slug==='pro';
    const price = isPro ? 1000 : 500;
    const name = isPro ? 'Pro' : 'Standard';
    return `<div class="card ${isPro?'featured':''}"><div style="display:flex;justify-content:space-between;align-items:start"><h3 style="margin:0">${name}</h3>${isPro?'<span class="badge">Most popular</span>':'<span class="badge grey">Starter</span>'}</div><p class="muted">${esc(p.description|| (isPro?'Full profile + DPI and HUD guide.':'Basic sensitivity profile.'))}</p><div class="price">N${price.toLocaleString()} <small>one profile</small></div><ul class="features">${isPro?'<li>Everything in Standard</li><li>Sniper and Free Look</li><li>DPI + HUD guide</li>':'<li>General, Red Dot, 2X, 4X</li><li>Based on your phone</li><li>Copy-paste values</li>'}</ul><a class="btn ${isPro?'':'btn-outline'} full" href="#/customize?product=${p.id}">Choose ${name} &rarr;</a><p class="muted small" style="text-align:center">Paystack &middot; Verified unlock</p></div>`;
  }).join('');
}
function customize(){
  setNav('customize');
  const params=new URLSearchParams(location.hash.split('?')[1]||''); const pid=params.get('product')||'prod_basic';
  const isPro = pid==='prod_pro';
  app.innerHTML=`<section class="page-head" style="padding:20px 0 0"><div class="kicker">Step 1 of 2 &middot; Device</div><h1 style="font-size:30px;margin:8px 0">Customize your settings</h1><p class="muted">Fill in your phone details. Preview is free. You pay only when you are ready.</p></section>
  <div class="stepper"><span class="stepper-item active"><span class="dot">1</span> Device</span><span>&rarr;</span><span class="stepper-item"><span class="dot">2</span> Payment</span></div>
  <div id="prodSummary" class="card" style="margin-bottom:14px"><p class="muted">Loading package&hellip;</p></div>
  <div class="form-card"><div class="form-section"><h3 style="margin:0">Your device</h3><p class="muted">Any phone name works. If you do not know DPI, leave 400.</p>
  <div class="row"><div><label>Phone manufacturer</label><input id="manu" placeholder="e.g. Tecno, Infinix, Samsung"></div><div><label>Phone model</label><input id="model" placeholder="e.g. Spark 10, Hot 40"></div></div>
  <div class="row"><div><label>RAM (GB)</label><input id="ram" type="number" value="4"></div><div><label>Refresh rate (Hz)</label><input id="refresh" type="number" value="60"></div></div>
  <div class="row"><div><label>Current DPI (if known)</label><input id="dpi" type="number" value="400"></div><div><label>Fingers</label><select id="fingers"><option>2</option><option>3</option><option>4</option><option>5</option></select></div></div></div>
  <div class="form-section"><h3 style="margin:0">How you play</h3><p class="muted">This changes the calculation.</p>
  <div class="row"><div><label>Play style</label><select id="style"><option value="balanced">Balanced</option><option value="fast">Fast drag</option><option value="controlled">Controlled drag</option></select></div><div><label>Weapon category</label><select id="weapon"><option value="all">All-round</option><option value="smg">SMG</option><option value="rifle">Rifle</option><option value="shotgun">Shotgun</option><option value="sniper_rifle">Sniper</option></select></div></div>
  <div class="row"><div><label>Drag preference</label><select id="drag"><option value="balanced">Balanced</option><option value="fast">Fast</option><option value="controlled">Controlled</option></select></div><div><label>Fire button size</label><input id="fire" type="number" value="52"></div></div></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><button class="btn btn-outline" id="previewBtn">Preview calculation (free)</button><button class="btn" id="buyBtn">Payment &rarr;</button></div>
  <div id="preview" style="margin-top:14px"></div></div>
  <div id="checkoutBox" style="margin-top:14px"></div><p id="authMsg" class="muted small" style="margin-top:10px"></p>`;
  restoreDraft();
  // FIX: only check session if a token actually exists. Logged-out visitors are NOT "expired".
  if(token()){
    api('/api/me/orders').then(({status, data})=>{
      if(status===401 || (data && /unauthorized|expired|invalid token/i.test(data.error||''))){
        localStorage.removeItem('hefge_token'); updateAuthBtn();
        const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#92400E">Your session expired. Please sign in again. Your form is saved.</b>';
        saveDraft();
      }
    }).catch(()=>{});
  }
  const _am=document.getElementById('authMsg'); if(_am){ _am.innerHTML = token() ? 'Signed in. Your details are saved. Tap Payment to continue.' : 'Not signed in yet. Fill the form, tap Payment, sign in, and your details will be kept.'; }
  ['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire'].forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('input', saveDraft); });
  api('/api/products').then(({data})=>{
    const el=document.getElementById('prodSummary'); if(!el) return;
    const prod=(data.products||[]).find(x=>x.id===pid) || (data.products||[])[0];
    if(!prod){ el.innerHTML='<p class="muted">Package not found.</p>'; return; }
    const price = isPro ? 1000 : 500; const name = isPro ? 'Pro' : 'Standard';
    el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><span class="badge">Selected package</span><h3 style="margin:8px 0 4px">${name}</h3><p class="muted" style="margin:0">${esc(prod.description||'')}</p></div><div style="text-align:right"><div class="price">N${price.toLocaleString()}</div><p class="muted small" style="margin:0">Paystack &middot; Verified unlock</p></div></div>`;
  });
  document.getElementById('previewBtn').onclick=async()=>{
    const input=collect(); const {data}=await api('/api/engine/calculate',{method:'POST', body:JSON.stringify(input)});
    if(!data.ok){ document.getElementById('preview').innerHTML='<p>'+esc(data.error||'Error')+'</p>'; return; }
    const r=data.result; document.getElementById('preview').innerHTML=`<div class="card"><b>PREVIEW &mdash; not your paid profile</b><div class="spec-grid" style="margin-top:12px">${[['General',r.general],['Red Dot',r.red_dot],['2X',r.scope_2x],['4X',r.scope_4x],['Sniper',r.sniper],['Free Look',r.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted">Fire Button ${r.fire_button_size} &middot; DPI ${r.dpi_recommended} &middot; ${esc(r.hud_recommendation)}</p><p class="muted">${r.explanations.map(esc).join('<br>')}</p><p class="muted">${esc(r.disclaimer)}</p></div>`;
  };
  document.getElementById('buyBtn').onclick=()=>{
    saveDraft();
    if(!token()){
      const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#92400E">Please sign in. Your form is saved, you will come back here automatically.</b>';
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
        if(box) box.innerHTML='<div class="card"><b>Session expired</b><p class="muted">Please sign in again. Your form is saved. You will come back here automatically.</p></div>';
        const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#92400E">Session expired. Please sign in again. Your form is saved.</b>';
        setTimeout(()=>{ location.hash='#/account'; }, 900);
        return;
      }
      if(box) box.innerHTML='<div class="card"><b>Payment failed to start</b><p class="muted">'+esc(msg)+'</p></div>';
      return;
    }
    const order=o.data.order; const showPrice = isPro ? 1000 : 500;
    document.getElementById('checkoutBox').innerHTML=`<div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="badge">Step 2 &middot; Payment</span><h3 style="margin:8px 0 4px">Review your order</h3><p>${esc(order.product_name)} &mdash; <b>N${showPrice.toLocaleString()}</b></p><p class="muted small">Order ${esc(order.id)} &middot; Status ${esc(order.status)}</p></div><div style="text-align:right"><div class="price">N${showPrice.toLocaleString()}</div></div></div><button class="btn full" id="payBtn" style="margin-top:14px">Pay with Paystack &rarr;</button><p id="payMsg" class="muted small" style="text-align:center;margin-top:8px">Secure checkout on Paystack &middot; Card, bank, USSD or transfer</p></div>`;
    document.getElementById('payBtn').onclick=async()=>{
      const p=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
      document.getElementById('payMsg').textContent = p.data.error ? 'Paystack not yet connected: '+p.data.error+' (Ref: '+p.data.reference+') &mdash; Admin must finish Paystack setup. Your order is saved as pending, nothing is charged.' : 'Redirecting to Paystack&hellip;';
      if(p.data.ok && p.data.checkout_url) location.href=p.data.checkout_url;
    };
  }
}
function account(){
  setNav('account');
  if(!token()){
    app.innerHTML=`<section style="padding:20px 0 0"><div class="kicker">Account</div><h1 style="font-size:30px;margin:8px 0">Sign in / Create account</h1><p class="muted">Your paid settings live here.</p></section><div class="form-card" style="max-width:520px"><label>Email</label><input id="em" placeholder="you@example.com"><label>Password (min 8)</label><input id="pw" type="password" placeholder="********"><label>Display name (register only)</label><input id="nm" placeholder="Your name"><div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn" id="login">Sign in</button><button class="btn btn-outline" id="reg">Create account</button></div><p id="msg" class="muted"></p></div>`;
    document.getElementById('login').onclick=async()=>{ const r=await api('/api/auth/login',{method:'POST', body:JSON.stringify({email:document.getElementById('em').value, password:document.getElementById('pw').value})}); if(r.data.ok){ localStorage.setItem('hefge_token', r.data.token); updateAuthBtn(); const ret=localStorage.getItem('hefge_return_to'); if(ret){ localStorage.removeItem('hefge_return_to'); location.hash=ret; } else { location.hash='#/account'; } location.reload(); } else document.getElementById('msg').textContent=r.data.error; };
    document.getElementById('reg').onclick=async()=>{ const r=await api('/api/auth/register',{method:'POST', body:JSON.stringify({email:document.getElementById('em').value, password:document.getElementById('pw').value, display_name:document.getElementById('nm').value})}); if(r.data.ok){ localStorage.setItem('hefge_token', r.data.token); updateAuthBtn(); const ret=localStorage.getItem('hefge_return_to'); if(ret){ localStorage.removeItem('hefge_return_to'); location.hash=ret; } else { location.hash='#/account'; } location.reload(); } else document.getElementById('msg').textContent=r.data.error; };
    return; }
  const payParams = new URLSearchParams(location.hash.split('?')[1]||'');
  const payStatus = payParams.get('payment'); const payRef = payParams.get('reference')||'';
  app.innerHTML=`${payStatus==='success' ? `<div class="notice success"><b>Payment successful.</b> Your settings are below in My Results. ${payRef ? 'Ref: '+esc(payRef) : ''}</div>` : payStatus==='failed' ? `<div class="notice">Payment did not complete. Your order is still pending. Try again from Customize.</div>` : ''}
  <section style="padding:20px 0 0"><div class="kicker">My Account</div><h1 style="font-size:30px;margin:8px 0">My Account</h1><p class="muted">Orders and paid settings. Paid settings appear here after verified payment.</p></section>
  <button class="btn btn-outline small" onclick="localStorage.removeItem('hefge_token');location.reload()">Sign out</button>
  <div class="stat-row" style="margin-top:14px"><div class="stat"><label>Orders</label><b id="statOrders">&mdash;</b></div><div class="stat"><label>Paid Results</label><b id="statResults">&mdash;</b></div><div class="stat"><label>Account</label><b style="font-size:16px">Active</b></div></div>
  <section class="section"><div class="section-head"><h2>Orders</h2></div><div id="orders">${skeletonCards(2)}</div></section>
  <section class="section"><div class="section-head"><h2>My Results</h2><p class="muted">Copy your settings into Free Fire. Keep this page private.</p></div><div id="results">${skeletonCards(2)}</div></section>`;
  api('/api/me/orders').then(({data})=>{
    const orders=data.orders||[]; const so=document.getElementById('statOrders'); if(so) so.textContent=orders.length;
    document.getElementById('orders').innerHTML=orders.map(o=>`<div class="order-row"><div><b>${esc(o.product_name_snapshot)}</b><p class="muted small" style="margin:2px 0 0">${esc(o.created_at)} &middot; Ref ${esc(o.paystack_reference||o.payshark_reference||'-')}</p></div><div style="text-align:right"><div style="font-weight:800">N${(o.price_kobo/100).toLocaleString()}</div><span class="status ${o.status==='paid'?'paid':o.status==='pending'?'pending':'failed'}">${esc(o.status)}</span></div></div>`).join('')||'<div class="empty"><h3>No orders yet</h3><p class="muted">Start with a package. It takes 2 minutes.</p><a class="btn" href="#/customize">Start Customization &rarr;</a></div>';
  });
  api('/api/me/results').then(({data})=>{
    const results=data.results||[]; const sr=document.getElementById('statResults'); if(sr) sr.textContent=results.length;
    document.getElementById('results').innerHTML=results.map(r=>{ const s=r.settings_json; return `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(r.profile_name)}</b><p class="muted small" style="margin:2px 0 0">${esc(r.created_at)} &middot; ${esc(r.engine_version)}</p></div><button class="btn small btn-outline" onclick="navigator.clipboard.writeText(JSON.stringify(${JSON.stringify(JSON.stringify(s)).replace(/"/g,'&quot;')}))">Copy settings</button></div><div class="spec-grid" style="margin-top:12px">${[['General',s.general],['Red Dot',s.red_dot],['2X',s.scope_2x],['4X',s.scope_4x],['Sniper',s.sniper],['Free Look',s.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted small">Fire ${s.fire_button_size} &middot; DPI ${s.dpi_recommended} &middot; ${esc(s.hud_recommendation||'')}</p></div>` }).join('')||'<div class="empty"><h3>No paid results yet</h3><p class="muted">Paid settings appear here after verified payment.</p><a class="btn" href="#/customize">Get my settings &rarr;</a></div>';
  });
}
function admin(){
  setNav('admin');
  if(!adminToken()){
    app.innerHTML=`<section style="padding:20px 0 0"><div class="kicker">Admin</div><h1 style="font-size:30px;margin:8px 0">Admin Login</h1><p class="muted">Owner and staff only. Customers use My Account.</p></section><div class="grid cols2"><div class="form-card"><h3>Sign in as admin</h3><label>Admin email</label><input id="aem"><label>Password</label><input id="apw" type="password"><button class="btn full" id="alogin" style="margin-top:14px">Sign in as admin</button><p id="amsg" class="muted"></p></div><div class="form-card"><h3>First time? Create owner</h3><p class="muted small">Use Admin Setup with your ADMIN_SETUP_TOKEN. No hardcoded admin exists.</p><label>Setup token (first owner only)</label><input id="setupTok"><label>Owner email</label><input id="oem"><label>Owner password (min 12)</label><input id="opw" type="password"><button class="btn btn-outline full" id="setupBtn" style="margin-top:12px">Create owner account</button></div></div>`;
    document.getElementById('alogin').onclick=async()=>{ const r=await apiAdmin('/api/admin/login',{method:'POST', body:JSON.stringify({email:document.getElementById('aem').value, password:document.getElementById('apw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    document.getElementById('setupBtn').onclick=async()=>{ const r=await apiAdmin('/api/admin/setup',{method:'POST', body:JSON.stringify({setup_token:document.getElementById('setupTok').value, email:document.getElementById('oem').value, password:document.getElementById('opw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    return; }
  app.innerHTML=`<section style="padding:20px 0 0"><div class="kicker">Admin &middot; Owner only</div><h1 style="font-size:30px;margin:8px 0">Admin Dashboard</h1><p class="muted">Revenue, orders and Paystack status. Secrets are never shown.</p></section><button class="btn btn-outline small" onclick="localStorage.removeItem('hefge_admin_token');location.reload()">Sign out</button><div id="ov" style="margin-top:16px">${skeletonCards(3)}</div><section class="section"><div class="section-head"><h2>Recent Orders</h2></div><div id="ao">${skeletonCards(2)}</div></section><section class="section"><div class="section-head"><h2>Payment Config</h2><p class="muted">Secrets never shown &mdash; only status.</p></div><div id="cfg">${skeletonCards(1)}</div></section>`;
  apiAdmin('/api/admin/overview').then(({data})=>{ if(!data.ok){ document.getElementById('ov').textContent=data.error; return; } const o=data.overview; document.getElementById('ov').innerHTML=`<div class="stat-row"><div class="stat"><label>Total revenue</label><b>N${(o.total_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>Today</label><b>N${(o.today_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>Customers</label><b>${o.total_customers}</b></div></div><p class="muted small">Paystack mode: ${esc(o.paystack_mode||o.payshark_mode||'live')} &middot; Configured: ${o.paystack_configured||o.payshark_configured?'Yes':'No'}</p>`; document.getElementById('ao').innerHTML=(o.recent_orders||[]).map(x=>`<div class="order-row"><div><b>${esc(x.product_name_snapshot)}</b><p class="muted small" style="margin:2px 0 0">${esc(x.customer_email)}</p></div><div style="text-align:right"><div style="font-weight:800">N${(x.price_kobo/100).toLocaleString()}</div><span class="status ${x.status==='paid'?'paid':x.status==='pending'?'pending':'failed'}">${esc(x.status)}</span></div></div>`).join('')||'<div class="empty"><p class="muted">No orders yet.</p></div>'; });
  apiAdmin('/api/admin/config/payment').then(({data})=>{ document.getElementById('cfg').innerHTML=data.ok?`<div class="card"><p><b>Mode:</b> ${esc(data.config.mode)}</p><p><b>Configured:</b> ${data.config.configured?'Yes':'No'}</p><p><b>Public key:</b> ${esc(data.config.public_key_masked||'not set')}</p>${data.config.callback_url?`<p class="muted small"><b>Callback URL:</b><br><code>${esc(data.config.callback_url)}</code></p>`:''}${data.config.webhook_url?`<p class="muted small"><b>Webhook URL:</b><br><code>${esc(data.config.webhook_url)}</code></p>`:''}<p class="muted small">${esc(data.config.note||'')}</p></div>`:'<p>'+esc(data.error)+'</p>'; });
}
function simple(title, body){ setNav(''); app.innerHTML=`<section style="padding:20px 0 0"><h1>${title}</h1></section><div class="card">${body}</div>`; }
function router(){ updateAuthBtn(); const h=location.hash||'#/'; if(h.startsWith('#/customize')) return customize(); if(h.startsWith('#/packages')){ home(); setTimeout(()=>document.getElementById('packs')?.scrollIntoView(),100); return; } if(h.startsWith('#/account')) return account(); if(h.startsWith('#/admin')) return admin(); if(h.startsWith('#/faq')) return simple('FAQ','<p>See homepage FAQ.</p>'); if(h.startsWith('#/support')) return simple('Support','<p>Email support via your admin.</p>'); if(h.startsWith('#/privacy')) return simple('Privacy','<p>We store only what is needed for orders. No card numbers, CVV or banking credentials are stored.</p>'); if(h.startsWith('#/terms')) return simple('Terms','<p>Sensitivity settings are digital products. Refunds follow the policy in your admin docs.</p>'); return home(); }
window.addEventListener('hashchange', router); router();
document.getElementById('authBtn').onclick=()=>{ location.hash='#/account'; };
