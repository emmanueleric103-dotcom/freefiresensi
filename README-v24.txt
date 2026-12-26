HEFGE v24 - PAYPAL SERVER REDIRECT (NO SDK BUTTONS)
====================================================

WHY
PayPal script loaded but Buttons never appeared:
  paypal=no-buttons, hefgePayPal=missing
v21 buttons rendered once and checkout opened, proving the Worker can
create PayPal orders. The fragile part is only the browser button SDK.

v24 REMOVES THE BUTTON SDK COMPLETELY
1. Buyer taps PAY $2.99 WITH PAYPAL.
2. HEFGE Worker creates the PayPal order server-side (price set by server).
3. Browser redirects to PayPal approval page (approve / payer-action link).
4. Buyer approves on PayPal (balance or card there).
5. PayPal returns buyer to HEFGE with paypal_return=1 + order_id + token.
6. HEFGE page automatically calls capture; Worker captures and verifies
   COMPLETED + USD amount + HEFGE order ID before unlock (unchanged).
7. Cancel returns with paypal_cancel=1; banner says nothing charged,
   order stays pending.

This is PayPal documented Orders v2 redirect flow: create order,
redirect buyer to approval URL, buyer returns, merchant captures.

UNCHANGED
PRO NGN 500 Paystack / USD 2.99 PayPal.
REGENERATE NGN 200 Paystack / USD 1.99 PayPal.
No new Cloudflare secret. Paystack untouched.
app.js v=24, service worker hefge-v24-paypal-redirect.

TEST AFTER DEPLOY
1. Close site tab completely, reopen.
2. Pending PRO order > PAY $2.99 WITH PAYPAL.
3. Page should go straight to PayPal checkout (no yellow buttons on HEFGE).
4. Cancel on PayPal > return to HEFGE > banner: PayPal cancelled,
   nothing charged, order pending.
5. Tap PAY WITH PAYPAL again > PayPal checkout opens again.
That second open is the proof. Do not pay yourself with merchant account.
