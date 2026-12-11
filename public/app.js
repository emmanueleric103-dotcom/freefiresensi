
const token=()=>localStorage.getItem('hefge_token');
const adminToken=()=>localStorage.getItem('hefge_admin_token');
function updateAuthBtn(){ const b=document.getElementById('authBtn'); if(!b) return; if(token()){ b.textContent='MY ACCOUNT'; b.href='/account.html'; } else { b.textContent='SIGN IN'; b.href='/login.html'; } }
function saveDraft(){ try{ const ids=['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire']; const d={}; let has=false; ids.forEach(id=>{ const el=document.getElementById(id); if(el && el.value){ d[id]=el.value; has=true; } }); if(has) localStorage.setItem('hefge_draft', JSON.stringify(d)); }catch{} }
function restoreDraft(){ try{ const d=JSON.parse(localStorage.getItem('hefge_draft')||'{}'); Object.keys(d).forEach(id=>{ const el=document.getElementById(id); if(el) el.value=d[id]; }); }catch{} }
function esc(s){return String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
async function api(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; if(token()) h.Authorization='Bearer '+token(); const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
async function apiAdmin(path, opts={}){ const h={ 'Content-Type':'application/json', ...(opts.headers||{}) }; if(adminToken()) h.Authorization='Bearer '+adminToken(); const r=await fetch(path,{...opts, headers:h}); return {status:r.status, data: await r.json().catch(()=>({}))}; }
function skeleton(n=2){ return Array.from({length:n},()=>`<div class="skeleton-card"><div class="skeleton tall"></div><div class="skeleton"></div></div>`).join(''); }
async function loadPacks(){
  const el=document.getElementById('packs'); if(!el) return;
  const {data}=await api('/api/products');
  let prods=(data.products||[]).filter(p=>p.id==='prod_basic'||p.id==='prod_pro'||p.slug==='basic'||p.slug==='pro');
  if(!prods.length) prods=(data.products||[]).slice(0,2);
  if(!prods.length){ el.innerHTML='<div class="empty"><h3>No packages yet</h3><p class="muted">Admin must update packages to Standard N500 and Pro N1,000.</p></div>'; return; }
  el.innerHTML=prods.map(p=>{
    const isPro = p.id==='prod_pro' || p.slug==='pro'; const price=isPro?1000:500; const name=isPro?'PRO':'STANDARD';
    return `<div class="panel ${isPro?'featured':''}"><div style="display:flex;justify-content:space-between;align-items:start"><h3 style="margin:0">${name}</h3>${isPro?'<span class="badge green">MOST POPULAR</span>':'<span class="badge">STARTER</span>'}</div><p class="muted">${esc(p.description|| (isPro?'Full profile + DPI and HUD guide.':'Basic sensitivity profile.'))}</p><div class="price">N${price.toLocaleString()} <small>/ PROFILE</small></div><ul class="features">${isPro?'<li>Everything in Standard</li><li>Sniper and Free Look</li><li>DPI + HUD guide</li>':'<li>General, Red Dot, 2X, 4X</li><li>Based on your phone</li><li>Copy-paste values</li>'}</ul><a class="btn ${isPro?'':'btn-outline'} full" href="/customize.html?product=${p.id}">CHOOSE ${name} &rarr;</a><p class="muted small" style="text-align:center">PAYSTACK &middot; VERIFIED UNLOCK</p></div>`;
  }).join('');
}
function initCustomize(){
  const params=new URLSearchParams(location.search); const pid=params.get('product')||'prod_basic'; const isPro=pid==='prod_pro';
  restoreDraft();
  // FIX: only validate session if token exists. Logged-out = not expired.
  if(token()){
    api('/api/me/orders').then(({status,data})=>{
      if(status===401 || (data && /unauthorized|expired|invalid token/i.test(data.error||''))){
        localStorage.removeItem('hefge_token'); updateAuthBtn();
        const m=document.getElementById('authMsg'); if(m) m.innerHTML='<b style="color:#FFD166">Your session expired. Please sign in again. Your form is saved.</b>';
        saveDraft();
      }
    }).catch(()=>{});
  }
  const am=document.getElementById('authMsg'); if(am) am.innerHTML = token() ? 'Signed in. Your details are saved. Tap Payment to continue.' : 'Not signed in yet. Fill the form, tap Payment, sign in on the next page, and your details will be kept.';
  ['manu','model','ram','refresh','dpi','fingers','style','weapon','drag','fire'].forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('input', saveDraft); });
  api('/api/products').then(({data})=>{
    const el=document.getElementById('prodSummary'); if(!el) return;
    const prod=(data.products||[]).find(x=>x.id===pid) || (data.products||[])[0];
    if(!prod){ el.innerHTML='<p class="muted">Package not found.</p>'; return; }
    const price=isPro?1000:500; const name=isPro?'PRO':'STANDARD';
    el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><span class="badge">SELECTED PACKAGE</span><h3 style="margin:8px 0 4px">${name}</h3><p class="muted" style="margin:0">${esc(prod.description||'')}</p></div><div style="text-align:right"><div class="price">N${price.toLocaleString()}</div><p class="muted small" style="margin:0">PAYSTACK &middot; VERIFIED UNLOCK</p></div></div>`;
  });
  function collect(){ return {manufacturer:document.getElementById('manu').value, model:document.getElementById('model').value, ram_gb:document.getElementById('ram').value, refresh_rate:document.getElementById('refresh').value, dpi:document.getElementById('dpi').value, fingers:document.getElementById('fingers').value, play_style:document.getElementById('style').value, weapon_category:document.getElementById('weapon').value, drag_preference:document.getElementById('drag').value, fire_button_size:document.getElementById('fire').value}; }
  const prev=document.getElementById('previewBtn'); if(prev) prev.onclick=async()=>{
    const {data}=await api('/api/engine/calculate',{method:'POST', body:JSON.stringify(collect())});
    if(!data.ok){ document.getElementById('preview').innerHTML='<p>'+esc(data.error||'Error')+'</p>'; return; }
    const r=data.result; document.getElementById('preview').innerHTML=`<div class="panel"><b>PREVIEW &mdash; NOT YOUR PAID PROFILE</b><div class="spec-grid" style="margin-top:12px">${[['GENERAL',r.general],['RED DOT',r.red_dot],['2X',r.scope_2x],['4X',r.scope_4x],['SNIPER',r.sniper],['FREE LOOK',r.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted">Fire Button ${r.fire_button_size} &middot; DPI ${r.dpi_recommended} &middot; ${esc(r.hud_recommendation)}</p><p class="muted">${r.explanations.map(esc).join('<br>')}</p><p class="muted">${esc(r.disclaimer)}</p></div>`;
  };
  const buy=document.getElementById('buyBtn'); if(buy) buy.onclick=()=>{
    saveDraft();
    if(!token()){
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
      if(isAuth){ localStorage.removeItem('hefge_token'); updateAuthBtn(); saveDraft(); localStorage.setItem('hefge_return_to','/customize.html?product='+productId); if(box) box.innerHTML='<div class="panel"><b>SESSION EXPIRED</b><p class="muted">Please sign in again on the next page. Your form is saved.</p></div>'; setTimeout(()=>{ location.href='/login.html?return='+encodeURIComponent('/customize.html?product='+productId); }, 900); return; }
      if(box) box.innerHTML='<div class="panel"><b>PAYMENT FAILED TO START</b><p class="muted">'+esc(msg)+'</p></div>'; return;
    }
    const order=o.data.order; const showPrice=isPro?1000:500;
    document.getElementById('checkoutBox').innerHTML=`<div class="panel"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="badge">STEP 2 &middot; PAYMENT</span><h3 style="margin:8px 0 4px">REVIEW YOUR ORDER</h3><p>${esc(order.product_name)} &mdash; <b>N${showPrice.toLocaleString()}</b></p><p class="muted small">Order ${esc(order.id)} &middot; Status ${esc(order.status)}</p></div><div style="text-align:right"><div class="price">N${showPrice.toLocaleString()}</div></div></div><button class="btn full" id="payBtn" style="margin-top:14px">PAY WITH PAYSTACK &rarr;</button><p id="payMsg" class="muted small" style="text-align:center;margin-top:8px">SECURE CHECKOUT ON PAYSTACK &middot; CARD, BANK, USSD OR TRANSFER</p></div>`;
    document.getElementById('payBtn').onclick=async()=>{
      const p=await api('/api/payments/initiate',{method:'POST', body:JSON.stringify({order_id:order.id})});
      document.getElementById('payMsg').textContent = p.data.error ? 'Paystack not yet connected: '+p.data.error+' (Ref: '+p.data.reference+') &mdash; Admin must finish Paystack setup. Order saved as pending, nothing charged.' : 'Redirecting to Paystack...';
      if(p.data.ok && p.data.checkout_url) location.href=p.data.checkout_url;
    };
  }
}
function initLogin(){
  const btn=document.getElementById('loginBtn'); if(!btn) return;
  btn.onclick=async()=>{
    const r=await api('/api/auth/login',{method:'POST', body:JSON.stringify({email:document.getElementById('em').value, password:document.getElementById('pw').value})});
    if(r.data.ok){ localStorage.setItem('hefge_token', r.data.token); const ret=new URLSearchParams(location.search).get('return') || localStorage.getItem('hefge_return_to') || '/account.html'; localStorage.removeItem('hefge_return_to'); location.href=ret; }
    else document.getElementById('msg').textContent=r.data.error;
  };
}
function initRegister(){
  const btn=document.getElementById('regBtn'); if(!btn) return;
  btn.onclick=async()=>{
    const r=await api('/api/auth/register',{method:'POST', body:JSON.stringify({email:document.getElementById('em').value, password:document.getElementById('pw').value, display_name:document.getElementById('nm').value})});
    if(r.data.ok){ localStorage.setItem('hefge_token', r.data.token); location.href='/account.html'; }
    else document.getElementById('msg').textContent=r.data.error;
  };
}
function initAccount(){
  const wrap=document.getElementById('accountContent'); if(!wrap) return;
  if(!token()){ location.href='/login.html?return='+encodeURIComponent('/account.html'); return; }
  const params=new URLSearchParams(location.search); const payStatus=params.get('payment'); const payRef=params.get('reference')||'';
  wrap.innerHTML=`${payStatus==='success'?`<div class="notice success"><b>PAYMENT SUCCESSFUL.</b> Your settings are below. ${payRef?'Ref: '+esc(payRef):''}</div>`:payStatus==='failed'?`<div class="notice">Payment did not complete. Order still pending. Try again from Customize.</div>`:''}
  <section style="padding:10px 0"><div class="kicker">My Account</div><h1 style="font-size:32px">MY ACCOUNT</h1><p class="muted">Orders and paid settings.</p></section>
  <button class="btn btn-outline small" id="signoutBtn">SIGN OUT</button>
  <div class="stat-row" style="margin-top:14px"><div class="stat"><label>ORDERS</label><b id="statOrders">&mdash;</b></div><div class="stat"><label>PAID RESULTS</label><b id="statResults">&mdash;</b></div><div class="stat"><label>ACCOUNT</label><b style="font-size:16px">ACTIVE</b></div></div>
  <section class="section"><h2>Orders</h2><div id="orders">${skeleton(2)}</div></section>
  <section class="section"><h2>My Results</h2><p class="muted">Copy your settings into Free Fire.</p><div id="results">${skeleton(2)}</div></section>`;
  document.getElementById('signoutBtn').onclick=()=>{ localStorage.removeItem('hefge_token'); location.href='/login.html'; };
  api('/api/me/orders').then(({data})=>{
    const orders=data.orders||[]; const so=document.getElementById('statOrders'); if(so) so.textContent=orders.length;
    document.getElementById('orders').innerHTML=orders.map(o=>`<div class="order-row"><div><b>${esc(o.product_name_snapshot)}</b><p class="muted small">${esc(o.created_at)} &middot; Ref ${esc(o.paystack_reference||'-')}</p></div><div style="text-align:right"><div style="font-weight:800">N${(o.price_kobo/100).toLocaleString()}</div><span class="status ${o.status==='paid'?'paid':o.status==='pending'?'pending':'failed'}">${esc(o.status)}</span></div></div>`).join('')||'<div class="empty"><h3>No orders yet</h3><p class="muted">Start with a package.</p><a class="btn" href="/customize.html">START &rarr;</a></div>';
  });
  api('/api/me/results').then(({data})=>{
    const results=data.results||[]; const sr=document.getElementById('statResults'); if(sr) sr.textContent=results.length;
    document.getElementById('results').innerHTML=results.map(r=>{ const s=r.settings_json; return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(r.profile_name)}</b><p class="muted small">${esc(r.created_at)} &middot; ${esc(r.engine_version)}</p></div><button class="btn small btn-outline" onclick="navigator.clipboard.writeText(JSON.stringify(${JSON.stringify(JSON.stringify(s)).replace(/"/g,'&quot;')}))">COPY SETTINGS</button></div><div class="spec-grid" style="margin-top:12px">${[['GENERAL',s.general],['RED DOT',s.red_dot],['2X',s.scope_2x],['4X',s.scope_4x],['SNIPER',s.sniper],['FREE LOOK',s.free_look]].map(([k,v])=>`<div class="spec"><label>${k}</label><b>${v}</b></div>`).join('')}</div><p class="muted small">Fire ${s.fire_button_size} &middot; DPI ${s.dpi_recommended} &middot; ${esc(s.hud_recommendation||'')}</p></div>` }).join('')||'<div class="empty"><h3>No paid results yet</h3><p class="muted">Paid settings appear here after verified payment.</p><a class="btn" href="/customize.html">GET MY SETTINGS &rarr;</a></div>';
  });
}
function initAdmin(){
  const wrap=document.getElementById('adminContent'); if(!wrap) return;
  if(!adminToken()){
    wrap.innerHTML=`<section style="padding:10px 0"><div class="kicker">Admin</div><h1 style="font-size:32px">ADMIN LOGIN</h1><p class="muted">Owner and staff only. Customers use Sign In page.</p></section><div class="grid cols2"><div class="panel"><h3>SIGN IN AS ADMIN</h3><label>Admin Email</label><input id="aem"><label>Password</label><input id="apw" type="password"><button class="btn full" id="alogin" style="margin-top:14px">SIGN IN AS ADMIN</button><p id="amsg" class="muted small"></p></div><div class="panel"><h3>FIRST TIME? CREATE OWNER</h3><p class="muted small">Use ADMIN_SETUP_TOKEN. No hardcoded admin exists.</p><label>Setup Token</label><input id="setupTok"><label>Owner Email</label><input id="oem"><label>Owner Password (min 12)</label><input id="opw" type="password"><button class="btn btn-outline full" id="setupBtn" style="margin-top:12px">CREATE OWNER ACCOUNT</button></div></div>`;
    document.getElementById('alogin').onclick=async()=>{ const r=await apiAdmin('/api/admin/login',{method:'POST', body:JSON.stringify({email:document.getElementById('aem').value, password:document.getElementById('apw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    document.getElementById('setupBtn').onclick=async()=>{ const r=await apiAdmin('/api/admin/setup',{method:'POST', body:JSON.stringify({setup_token:document.getElementById('setupTok').value, email:document.getElementById('oem').value, password:document.getElementById('opw').value})}); if(r.data.ok){ localStorage.setItem('hefge_admin_token', r.data.token); location.reload(); } else document.getElementById('amsg').textContent=r.data.error; };
    return;
  }
  wrap.innerHTML=`<section style="padding:10px 0"><div class="kicker">Admin // Owner Only</div><h1 style="font-size:32px">ADMIN DASHBOARD</h1></section><button class="btn btn-outline small" id="asignout">SIGN OUT</button><div id="ov" style="margin-top:16px">${skeleton(3)}</div><section class="section"><h2>Recent Orders</h2><div id="ao">${skeleton(2)}</div></section><section class="section"><h2>Payment Config</h2><div id="cfg">${skeleton(1)}</div></section>`;
  document.getElementById('asignout').onclick=()=>{ localStorage.removeItem('hefge_admin_token'); location.reload(); };
  apiAdmin('/api/admin/overview').then(({data})=>{ if(!data.ok){ document.getElementById('ov').textContent=data.error; return; } const o=data.overview; document.getElementById('ov').innerHTML=`<div class="stat-row"><div class="stat"><label>TOTAL REVENUE</label><b>N${(o.total_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>TODAY</label><b>N${(o.today_revenue_kobo/100).toLocaleString()}</b></div><div class="stat"><label>CUSTOMERS</label><b>${o.total_customers}</b></div></div><p class="muted small">Paystack mode: ${esc(o.paystack_mode||'live')} &middot; Configured: ${o.paystack_configured?'Yes':'No'}</p>`; document.getElementById('ao').innerHTML=(o.recent_orders||[]).map(x=>`<div class="order-row"><div><b>${esc(x.product_name_snapshot)}</b><p class="muted small">${esc(x.customer_email)}</p></div><div style="text-align:right"><div style="font-weight:800">N${(x.price_kobo/100).toLocaleString()}</div><span class="status ${x.status==='paid'?'paid':x.status==='pending'?'pending':'failed'}">${esc(x.status)}</span></div></div>`).join('')||'<div class="empty"><p class="muted">No orders yet.</p></div>'; });
  apiAdmin('/api/admin/config/payment').then(({data})=>{ document.getElementById('cfg').innerHTML=data.ok?`<div class="panel"><p><b>Mode:</b> ${esc(data.config.mode)}</p><p><b>Configured:</b> ${data.config.configured?'Yes':'No'}</p><p><b>Public key:</b> ${esc(data.config.public_key_masked||'not set')}</p></div>`:'<p>'+esc(data.error)+'</p>'; });
}
document.addEventListener('DOMContentLoaded', ()=>{
  updateAuthBtn();
  const page=document.body.dataset.page;
  if(page==='home'||page==='packages') loadPacks();
  if(page==='customize') initCustomize();
  if(page==='login') initLogin();
  if(page==='register') initRegister();
  if(page==='account') initAccount();
  if(page==='admin') initAdmin();
  document.querySelectorAll('.bottomnav a').forEach(a=>{ if(a.getAttribute('href')===location.pathname) a.classList.add('active'); });
});
