HEFGE v22 - PAYPAL BUTTONS RETRY FIX
====================================

BUG SEEN
First PayPal open worked and PayPal checkout opened for HEFGE Sensitivity Lab.
Checking again showed: paypal.Buttons is not a function
The PayPal choice button also stayed hidden, so there was no retry button.

CAUSE
v21 treated the SDK as ready as soon as window.paypal existed.
Sometimes the Buttons component finishes registering after that.
v21 also cached that incomplete SDK promise, so checking again reused it.

FIX
- Load PayPal SDK under its own namespace: hefgePayPal.
- Wait until Buttons is really a function before rendering (up to 15 seconds).
- Clear the cached SDK promise on any load failure so retry loads fresh.
- Close the previous Buttons instance before rendering again.
- If loading fails, show TRY PAYPAL AGAIN instead of hiding the button.
- Friendly error text instead of raw paypal.Buttons error.
- app.js cache-busted to v=22 on all pages.
- Service worker cache bumped to hefge-v22-paypal-retry-fix.

NO PRICE / SERVER CHANGE
PRO stays NGN 500 Paystack / USD 2.99 PayPal.
REGENERATE stays NGN 200 Paystack / USD 1.99 PayPal.
No new Cloudflare secret needed.

TEST AFTER DEPLOY
1. Close the site tab completely and reopen it (new service worker).
2. Open the pending PRO order and tap PAY $2.99 WITH PAYPAL.
3. Yellow PayPal + card buttons should show.
4. Tap yellow PayPal, confirm PayPal checkout opens, then Cancel and return.
5. Tap PAY WITH PAYPAL again on the same order. Buttons must show again
   with no paypal.Buttons error. This second-open test is the v22 proof.
Do not pay yourself with the merchant PayPal account.
