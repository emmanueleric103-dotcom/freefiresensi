// Paystack Adapter - REAL implementation from official Paystack docs
// Docs: https://paystack.com/docs/api/transaction/ + https://paystack.com/docs/payments/verify-payments/
// Base: https://api.paystack.co
// Initialize: POST /transaction/initialize - Bearer SECRET_KEY - body {email, amount(kobo), currency, reference, callback_url, metadata, channels}
// Response: {status:true, message:"Authorization URL created", data:{authorization_url, access_code, reference}}
// Verify: GET /transaction/verify/:reference - Bearer SECRET_KEY - fulfil ONLY if data.status==="success" AND amount matches order
// Webhook: header x-paystack-signature (also Paystack-Signature) = HMAC-SHA512 hex of RAW body with secret key
export function getPaystackConfig(env){
  const mode = (env.PAYSTACK_MODE || env.PAYSHARK_MODE || 'live').toLowerCase();
  if(mode==='live'){
    return {
      mode:'live',
      secret: env.PAYSTACK_LIVE_SECRET_KEY || env.PAYSTACK_SECRET_KEY_LIVE || env.PAYSTACK_SECRET_KEY || env.PAYSHARK_LIVE_SECRET || '',
      publicKey: env.PAYSTACK_LIVE_PUBLIC_KEY || env.PAYSTACK_PUBLIC_KEY_LIVE || env.PAYSTACK_PUBLIC_KEY || env.PAYSHARK_LIVE_PUBLIC_KEY || '',
      baseUrl: 'https://api.paystack.co'
    };
  }
  return {
    mode:'test',
    secret: env.PAYSTACK_TEST_SECRET_KEY || env.PAYSTACK_SECRET_KEY_TEST || env.PAYSTACK_SECRET_KEY || env.PAYSHARK_TEST_SECRET || '',
    publicKey: env.PAYSTACK_TEST_PUBLIC_KEY || env.PAYSTACK_PUBLIC_KEY_TEST || env.PAYSTACK_PUBLIC_KEY || env.PAYSHARK_TEST_PUBLIC_KEY || '',
    baseUrl: 'https://api.paystack.co'
  };
}
// Backward compat alias - old code called it getPaysharkConfig
export const getPaysharkConfig = getPaystackConfig;
export function isConfigured(cfg){ return !!(cfg.secret && cfg.publicKey && cfg.secret.startsWith('sk_') && cfg.publicKey.startsWith('pk_')); }

export async function createCheckout(env, {order, amountKobo, currency, customerEmail, callbackUrl}){
  const cfg = getPaystackConfig(env);
  if(!isConfigured(cfg)){
    return {ok:false, code:'PAYSTACK_NOT_CONFIGURED', message:'Paystack not configured. Add PAYSTACK_TEST_SECRET_KEY + PAYSTACK_TEST_PUBLIC_KEY in Cloudflare > Workers > freefiresensi > Settings > Secrets. See PAYSTACK_SETUP.txt'};
  }
  try{
    const res = await fetch(cfg.baseUrl + '/transaction/initialize', {
      method:'POST',
      headers:{ 'Authorization':'Bearer '+cfg.secret, 'Content-Type':'application/json' },
      body: JSON.stringify({
        email: customerEmail,
        amount: amountKobo, // kobo = naira * 100, e.g. 250000 = ₦2,500
        currency: currency || 'NGN',
        reference: order.paystack_reference || order.reference || order.id,
        callback_url: callbackUrl,
        channels: ['card','bank','ussd','bank_transfer'],
        metadata: { order_id: order.id, customer_email: customerEmail, custom_fields: [{display_name:'Order', variable_name:'order_id', value: order.id}] }
      })
    });
    const j = await res.json().catch(()=>({}));
    if(!res.ok || !j.status){
      return {ok:false, code:'PAYSTACK_INITIALIZE_FAILED', message: j.message || ('Paystack initialize failed: HTTP '+res.status)};
    }
    return {ok:true, checkout_url: j.data.authorization_url, access_code: j.data.access_code, reference: j.data.reference};
  }catch(e){
    return {ok:false, code:'PAYSTACK_NETWORK_ERROR', message: 'Paystack network error: '+String(e.message||e)};
  }
}

export async function verifyTransaction(env, reference){
  const cfg = getPaystackConfig(env);
  if(!isConfigured(cfg)) return {ok:false, code:'PAYSTACK_NOT_CONFIGURED', message:'Paystack not configured'};
  try{
    const res = await fetch(cfg.baseUrl + '/transaction/verify/' + encodeURIComponent(reference), {
      method:'GET',
      headers:{ 'Authorization':'Bearer '+cfg.secret }
    });
    const j = await res.json().catch(()=>({}));
    if(!res.ok || !j.status){
      return {ok:false, code:'PAYSTACK_VERIFY_FAILED', message: j.message || ('Paystack verify failed: HTTP '+res.status)};
    }
    const d = j.data || {};
    if(d.status !== 'success'){
      return {ok:false, code:'NOT_SUCCESS', message:'Paystack status: '+d.status, status: d.status, amountKobo: d.amount, currency: d.currency};
    }
    return {ok:true, status:'success', amountKobo: d.amount, currency: d.currency, channel: d.channel, paid_at: d.paid_at, customerEmail: d.customer?.email, gatewayResponse: d.gateway_response, raw: d};
  }catch(e){
    return {ok:false, code:'PAYSTACK_NETWORK_ERROR', message: 'Paystack verify network error: '+String(e.message||e)};
  }
}

function toHex(buf){ return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join(''); }
export async function verifyWebhookSignature(env, rawBody, headers){
  const cfg = getPaystackConfig(env);
  if(!cfg.secret) return {valid:false, reason:'Paystack secret not configured'};
  const sig = headers.get('x-paystack-signature') || headers.get('paystack-signature') || headers.get('X-Paystack-Signature') || '';
  if(!sig) return {valid:false, reason:'Missing x-paystack-signature header'};
  try{
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(cfg.secret), {name:'HMAC', hash:'SHA-512'}, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
    const computed = toHex(mac);
    // Constant-time compare (avoid timing leak)
    if(computed.length !== sig.trim().length) return {valid:false, reason:'Signature length mismatch'};
    let diff = 0; for(let i=0;i<computed.length;i++) diff |= computed.charCodeAt(i) ^ sig.trim().charCodeAt(i);
    if(diff!==0) return {valid:false, reason:'Signature mismatch'};
    return {valid:true};
  }catch(e){
    return {valid:false, reason:'Webhook verify error: '+String(e.message||e)};
  }
}
