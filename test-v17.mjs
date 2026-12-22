

import {webcrypto} from 'crypto';
globalThis.crypto=webcrypto;
globalThis.btoa=s=>Buffer.from(s,'binary').toString('base64');
globalThis.atob=s=>Buffer.from(s,'base64').toString('binary');
class Headers{constructor(o={}){this.m={};for(const k in o)this.m[k.toLowerCase()]=o[k];}get(k){return this.m[k.toLowerCase()]||null;}}
class Request{constructor(url,opts={}){this.url=url;this.method=opts.method||'GET';this.headers=new Headers(opts.headers||{});this._body=opts.body;}
 async json(){return JSON.parse(this._body);} async text(){return this._body||'';}}
class Response{constructor(body,opts={}){this._body=body;this.status=opts.status||200;this.headers=new Headers(opts.headers||{});}
 async text(){return typeof this._body==='string'?this._body:'';}
 static redirect(url,status){const r=new Response('',{status,headers:{location:url}});return r;}}
globalThis.Headers=Headers;globalThis.Request=Request;globalThis.Response=Response;
const worker=(await import('./worker-test.mjs')).default;

const users=[],orders=[],results=[],admins=[],adjusts=[];
function stmt(sql){ let args=[]; const q=sql.replace(/\s+/g,' ');
 return { bind(...a){args=a;return this;},
  async run(){
    if(q.includes('ALTER TABLE')) return {};
    if(q.startsWith('INSERT INTO users')){users.push({id:args[0],email:args[1],password_hash:args[2],password_salt:args[3],display_name:args[4],created_at:args[5],last_seen_at:null});return{};}
    if(q.includes('UPDATE users SET last_seen_at')){const u=users.find(x=>x.id===args[1]);if(u)u.last_seen_at=args[0];return{};}
    if(q.includes('UPDATE users SET password_hash')){return{};}
    if(q.startsWith('INSERT INTO orders')){orders.push({id:args[0],user_id:args[1],customer_email:args[2],product_id:args[3],product_name_snapshot:args[4],price_kobo:args[5],status:args[6],device_input_json:args[7],created_at:args[8],paystack_reference:null});return{};}
    if(q.includes('UPDATE orders SET product_id')){const o=orders.find(x=>x.id===args[3]);Object.assign(o,{product_id:args[0],product_name_snapshot:args[1],price_kobo:args[2]});return{};}
    if(q.includes('UPDATE orders SET status')){const o=orders.find(x=>x.id===args[1]);if(o)o.status=args[0];return{};}
    if(q.includes('UPDATE orders SET device_input_json')){const o=orders.find(x=>x.id===args[1]);if(o)o.device_input_json=args[0];return{};}
    if(q.includes('UPDATE orders SET paystack_reference')){const o=orders.find(x=>x.id===args[1]);if(o)o.paystack_reference=args[0];return{};}
    if(q.startsWith('INSERT INTO generated_results')||q.startsWith('INSERT INTO results')){results.push({id:args[0],order_id:args[1],user_id:args[2],profile_name:args[3],settings_json:args[4],engine_version:args[5],created_at:args[6]});return{};}
    if(q.startsWith('DELETE FROM generated_results')||q.startsWith('DELETE FROM results')){for(let i=results.length-1;i>=0;i--)if(results[i].order_id===args[0])results.splice(i,1);return{};}
    if(q.startsWith('INSERT INTO admin_users')){admins.push({id:args[0],email:args[1],password_hash:args[2],password_salt:args[3],role:args[4]||'owner',created_at:args[5]});return{};}
    if(q.startsWith('CREATE TABLE')) return {};
    if(q.startsWith('INSERT INTO hefge_adjusts')){adjusts.push({id:args[0],order_id:args[1]});return{};}
    console.log('UNHANDLED RUN',q,args); return {};
  },
  async first(){
    if(q.includes('FROM users WHERE email')) return users.find(x=>x.email===args[0])||null;
    if(q.includes('FROM users WHERE id')) return users.find(x=>x.id===args[0])||null;
    if(q.includes('FROM admin_users WHERE email')) return admins.find(x=>x.email===args[0])||null;
    if(q.includes('FROM admin_users WHERE id')) return admins.find(x=>x.id===args[0])||null;
    if(q.includes('FROM orders WHERE id=? AND user_id')) return orders.find(x=>x.id===args[0]&&x.user_id===args[1])||null;
    if(q.includes('FROM orders WHERE paystack_reference')) return orders.find(x=>x.paystack_reference===args[0])||null;
    if(q.includes('FROM orders WHERE id')) return orders.find(x=>x.id===args[0])||null;
    if(q.includes('FROM generated_results WHERE order_id')||q.includes('FROM results WHERE order_id')) return results.filter(x=>x.order_id===args[0]).slice(-1)[0]||null;
    if(q.includes('SUM(price_kobo)')) return {total:orders.filter(o=>o.status==='paid').reduce((a,o)=>a+o.price_kobo,0)};
    if(q.includes('COUNT(*)')&&q.includes('FROM hefge_adjusts')) return {c:adjusts.filter(a=>a.order_id===args[0]).length};
    if(q.includes('FROM users')&&q.includes('COUNT')) return {c:users.length};
    console.log('UNHANDLED FIRST',q,args); return null;
  },
  async all(){
    if(q.includes('FROM orders WHERE user_id')) return {results:orders.filter(o=>o.user_id===args[0])};
    if(q.includes('customer_email')) return {results:orders.map(o=>({...o,customer_email:(users.find(u=>u.id===o.user_id)||{}).email}))};
    if(q.includes('last_seen_at')&&q.includes('GROUP BY')) return {results:users.map(u=>({...u,orders_count:orders.filter(o=>o.user_id===u.id).length,paid_count:orders.filter(o=>o.user_id===u.id&&o.status==='paid').length,last_order_at:(orders.filter(o=>o.user_id===u.id).slice(-1)[0]||{}).created_at||null}))};
    if(q.includes('FROM generated_results')||q.includes('FROM results')) return {results:results.filter(r=>r.user_id===args[0])};
    console.log('UNHANDLED ALL',q,args); return {results:[]};
  } };
}
const env={DB:{prepare:stmt},JWT_SECRET:'test-secret',PAYSTACK_SECRET_KEY:'sk_test_x',ADMIN_SETUP_TOKEN:'setup123',ASSETS:null};
globalThis.fetch=async(url,opts)=>{ const u=String(url);
  if(u.includes('paystack.co/transaction/initialize')){ const b=JSON.parse(opts.body); return {json:async()=>({status:true,data:{authorization_url:'https://paystack.test/'+b.reference,reference:b.reference,amount:b.amount}})}; }
  if(u.includes('paystack.co/transaction/verify/')){ return {json:async()=>({status:true,data:{status:'success',reference:decodeURIComponent(u.split('/').pop())}})}; }
  throw new Error('fetch '+u); };
async function call(method,path,body,token){ const r=await worker.fetch(new Request('https://x.test'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),env,{});
  const t=await r.text(); let j; try{j=JSON.parse(t)}catch{j=t} return {status:r.status,j,loc:r.headers.get('location')}; }
const assert=(c,m)=>{ console.log((c?'PASS':'FAIL'),m); if(!c) process.exitCode=1; };
let r=await call('GET','/api/products'); console.log(r.j.products.map(p=>p.id+':'+p.price_kobo).join(' '));
assert(r.j.products.length===3&&r.j.products[1].price_kobo===50000&&r.j.products[2].price_kobo===20000,'products FREE/PRO500/REGEN200');
r=await call('POST','/api/auth/register',{email:'a@test.com',password:'secret123',display_name:'A'}); const tok=r.j.token; assert(!!tok,'register');
r=await call('POST','/api/orders',{product_id:'prod_basic',device_input:{}},tok); assert(r.status===400,'standard rejected: '+r.j.error);
r=await call('POST','/api/orders',{product_id:'prod_pro',device_input:{brand:'Samsung',model:'A33',grip:'claw4'}},tok);
assert(r.j.order.price_kobo===50000,'pro order 50000'); const proId=r.j.order.id;
// simulate old pending pro at 100000 then initiate must fix to 50000
orders.find(o=>o.id===proId).price_kobo=100000;
r=await call('POST','/api/payments/initiate',{order_id:proId},tok);
assert(orders.find(o=>o.id===proId).price_kobo===50000,'old pending pro repriced to 500');
// pay pro via callback
const ref=orders.find(o=>o.id===proId).paystack_reference;
r=await call('GET','/api/payments/callback?reference='+encodeURIComponent(ref));
assert(r.loc.includes('/account.html?payment=success'),'pro callback -> account '+r.loc);
r=await call('GET','/api/orders/'+proId+'/result',null,tok); assert(r.j.ok&&r.j.result.settings_json.general>0,'pro result '+JSON.stringify(r.j.result.settings_json.general));
// adjust POST (body bug fix)
r=await call('GET','/api/adjust?order_id='+proId,null,tok); assert(r.j.adjusts_left===5,'adjusts left 5');
r=await call('POST','/api/adjust',{order_id:proId,symptom:'body',new_settings:{general:190,red_dot:182,scope_2x:167,scope_4x:148,sniper:91,free_look:139}},tok);
assert(r.j.ok&&r.j.adjusts_left===4,'adjust POST works, left 4: '+JSON.stringify(r.j));
// regenerate order 200 + callback -> regenerate page + corrected numbers
r=await call('POST','/api/orders',{product_id:'prod_regenerate',device_input:{old_settings:{general:182,red_dot:176,scope_2x:162,scope_4x:144,sniper:88,free_look:135},symptom:'body',severity:'normal',dpi:450,fire:50}},tok);
assert(r.j.order.price_kobo===20000,'regen order 20000'); const regId=r.j.order.id;
r=await call('POST','/api/payments/initiate',{order_id:regId},tok);
const ref2=orders.find(o=>o.id===regId).paystack_reference;
r=await call('GET','/api/payments/callback?reference='+encodeURIComponent(ref2));
assert(r.loc.includes('/regenerate.html?payment=success')&&r.loc.includes('order_id='+regId),'regen callback -> regenerate '+r.loc);
r=await call('GET','/api/orders/'+regId+'/result',null,tok);
const s=r.j.result.settings_json; console.log('regen settings',s);
assert(s.general===190&&s.red_dot===182&&s.sniper===91&&s.dpi_recommended===470,'regen body correction +8/+6/+3 dpi+20');
// admin users + last seen
r=await call('POST','/api/admin/setup',{setup_token:'setup123',email:'owner@test.com',password:'owner123'}); const atok=r.j.token; assert(!!atok,'admin setup '+JSON.stringify(r.j));
r=await call('GET','/api/admin/overview',null,atok);
console.log('admin users',r.j.overview.users);
assert(r.j.overview.users.length===1&&!!r.j.overview.users[0].last_seen_at&&r.j.overview.users[0].paid_count===2,'admin users last_seen paid=2');
// login again (password format untouched)
r=await call('POST','/api/auth/login',{email:'a@test.com',password:'secret123'}); assert(r.j.ok,'login still works');
console.log('DONE');
