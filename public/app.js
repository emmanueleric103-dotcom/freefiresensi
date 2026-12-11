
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
  // NO background /api/me/orders check here - that was deleting the token and causing the loop.
  const am=document.getElementById('authMsg');
  if(am){
    const email=localStorage.getItem('hefge_email')||'';
    am.innerHTML = getToken() ? `Signed in${email?' as <b>'+esc(email)+'</b>':''}. Tap <b>Payment</b> to continue. If Payment says sign in again, use the button below to re-check.` : 'Not signed in yet. Fill the form, tap Payment, sign in on the next page, and your details will be kept.';
  }
  ['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire'].forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('input', saveDraft); });
  api('/api/products').then(({data})=>{
    const el=document.getElementById('prodSummary'); if(!el) return;
    const prod=(data.products||[]).find(x=>x.id===pid) || (data.products||[])[0];
    if(!prod){ el.innerHTML='<p class="muted">Package not found.</p>'; return; }
    const price=Math.round(((prod && prod.price_kobo) || (isPro?100000:50000))/100); const name=isPro?'PRO':'STANDARD';
    const desc = isPro ? 'Full profile + DPI and HUD guide. Everything in Standard + Sniper, Free Look.' : 'Basic sensitivity profile. General, Red Dot, 2X and 4X settings based on your phone.';
    el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><span class="badge">SELECTED PACKAGE</span><h3 style="margin:8px 0 4px">${name}</h3><p class="muted" style="margin:0">${esc(desc)}</p></div><div style="text-align:right"><div class="price">N${price.toLocaleString()}</div><p class="muted small" style="margin:0">PAYSTACK &middot; VERIFIED UNLOCK</p></div></div>`;
  });
  function collect(){ return {manufacturer:document.getElementById('manu').value, model:document.getElementById('model').value, ram_gb:document.getElementById('ram').value, refresh_rate:document.getElementById('refresh').value, dpi:document.getElementById('dpi').value, fingers:document.getElementById('fingers').value, play_style:document.getElementById('style').value, weapon_category:document.getElementById('weapon').value, drag_preference:document.getElementById('drag').value, fire_button_size:document.getElementById('fire').value}; }
  const prev=document.getElementById('previewBtn'); if(prev) prev.onclick=async()=>{
    const {data}=await api('/api/engine/calculate',{method:'POST', body:JSON.stringify(collect())});
    if(!data.ok){ document.getElementById('preview').innerHTML='<p>'+esc(data.error||'Error')+'</p>'; return; }
    const r=data.result; document.getElementById('preview').innerHTML=`<div class="panel"><b>FREE PREVIEW &mdash; GENERIC, NOT CALIBRATED - PAID IS HIGHER + DEVICE-TUNED</b><div class="spec-grid" style="margin-top:12px">${[['GENERAL',r.general],['RED DOT',r.red_dot],['2X',r.scope_2x],['4X',r.scope_4x],['SNIPER',r.sniper],['FREE LOOK',r.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted">Fire Button ${r.fire_button_size} &middot; DPI ${r.dpi_recommended} &middot; ${esc(r.hud_recommendation)}</p><p class="muted">${r.explanations.map(esc).join('<br>')}</p></div>`;
  };
  const buy=document.getElementById('buyBtn'); if(buy) buy.onclick=()=>{
    saveDraft();
    if(!getToken()){
      const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#FFD166">Please sign in on the next page. Your form is saved, you will come back here.</b>';
      localStorage.setItem('hefge_return_to', '/customize.html?product='+pid);
      setTimeout(()=>{ location.href='/login.html?return='+encodeURIComponent('/customize.html?product='+pid); }, 600);
      return;
    }
    checkout(pid);
  };
  async function checkout(productId){
    const o=await api('/api/orders',{method:'POST', body:JSON.stringify({product_id:productId, device_input:collect()})});
    if(!o.data.ok){
      const msg=(o.data.error||'Order failed'); const isAuth=/sign in|unauthorized|expired|invalid token|no token/i.test(msg)||o.status===401; const box=document.getElementById('checkoutBox');
      if(isAuth){
        // Only here do we clear - user actually tried to pay and server rejected token
        localStorage.removeItem('hefge_token'); updateAuthBtn(); saveDraft(); localStorage.setItem('hefge_return_to','/customize.html?product='+productId);
        if(box) box.innerHTML=`<div class="panel"><b>SERVER SAID SESSION INVALID</b><p class="muted">Login worked but the server rejected the token when creating the order (status ${o.status}: ${esc(msg)}). This means JWT_SECRET on the Worker does not match the one used at login, or the token expired. Please sign in again. Your form is saved.</p><a class="btn" href="/login.html?return=${encodeURIComponent('/customize.html?product='+productId)}">SIGN IN AGAIN &rarr;</a></div>`;
        return;
      }
      if(box) box.innerHTML='<div class="panel"><b>PAYMENT FAILED TO START</b><p class="muted">'+esc(msg)+'</p></div>'; return;
    }
    const order=o.data.order; const showPrice=Math.round((order.price_kobo|| (isPro?100000:50000))/100);
    document.getElementById('checkoutBox').innerHTML=`<div class="panel"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="badge">STEP 2 &middot; PAYMENT</span><h3 style="margin:8px 0 4px">REVIEW YOUR ORDER</h3><p>${esc(order.product_name)} &mdash; <b>N${showPrice.toLocaleString()}</b></p><p class="muted small">Order ${esc(order.id)} &middot; Status ${esc(order.status)}</p></div><div style="text-align:right"><div class="price">N${showPrice.toLocaleString()}</div></div></div><button class="btn full" id="payBtn" style="margin-top:14px">PAY WITH PAYSTACK &rarr;</button><p id="payMsg" class="muted small" style="text-align:center;margin-top:8px">SECURE CHECKOUT ON PAYSTACK &middot; CARD, BANK, USSD OR TRANSFER</p></div>`;
    document.getElementById('payBtn').onclick=async()=>{
      const p=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
      document.getElementById('payMsg').textContent = p.data.error ? 'Paystack not yet connected: '+p.data.error+' &mdash; Order saved as pending, nothing charged.' : 'Redirecting to Paystack...';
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

// HEFGE BOOT LOADER - show once per session, then never again until tab closed
function initLoader(){
  var loader=document.getElementById('hefgeLoader'); if(!loader) return;
  try{ if(sessionStorage.getItem('hefge_loader_seen')){ loader.classList.add('done'); return; } }catch(e){}
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches){ loader.classList.add('done'); try{sessionStorage.setItem('hefge_loader_seen','1')}catch(e){} return; }
  var fill=document.getElementById('loaderFill'), pct=document.getElementById('loaderPct'), msg=document.getElementById('loaderMsg');
  var p=0; var msgs=['CONNECTING TO LAGOS NODE…','READING DEVICE PROFILE…','CALIBRATING GENERAL • RED DOT…','TUNING SCOPES • SNIPER…','VERIFYING PAYSTACK LINK…','READY • WELCOME TO 2080'];
  var timer=setInterval(function(){
    p+=Math.floor(Math.random()*5)+2; if(p>100) p=100;
    if(fill) fill.style.width=p+'%'; if(pct) pct.textContent=p+'%';
    if(msg) msg.textContent=msgs[Math.min(msgs.length-1, Math.floor(p/18))];
    if(p>=100){
      clearInterval(timer);
      try{sessionStorage.setItem('hefge_loader_seen','1')}catch(e){}
      setTimeout(function(){ loader.classList.add('hide'); setTimeout(function(){ loader.classList.add('done'); }, 480); }, 220);
    }
  }, 28);
  setTimeout(function(){ clearInterval(timer); loader.classList.add('hide'); setTimeout(function(){ loader.classList.add('done'); }, 480); }, 3200);
}
try{ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', initLoader); else initLoader(); }catch(e){}
