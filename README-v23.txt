HEFGE v23 - PAYPAL LOADER FIX
=============================

WHAT HAPPENED
v21: PayPal buttons rendered and checkout opened, then checking again gave
     paypal.Buttons is not a function.
v22: TRY PAYPAL AGAIN button worked, but the namespaced SDK load timed out:
     PayPal button did not finish loading.

v23 FIX
- Back to the default PayPal namespace, which is the one already proven to
  render buttons and open checkout for HEFGE Sensitivity Lab.
- Still waits until Buttons is really a function before rendering.
- Waits on BOTH window.paypal and window.hefgePayPal, so a namespace
  surprise cannot cause a false timeout again.
- Reuses one SDK script tag; on timeout it removes the incomplete script so
  the next tap loads fresh instead of stacking SDK copies.
- Error message now includes load state, e.g.
  paypal=no-buttons, hefgePayPal=missing
  Screenshot that text if it ever fails again; it tells us exactly where
  the SDK stopped.
- Service worker now ignores ALL cross-origin requests. Before, it was
  intercepting PayPal/AdSense script GETs with cache-first logic, which can
  serve stale/mismatched SDK pieces. Same-origin HEFGE files unchanged.
- app.js cache-busted to v=23; service worker cache bumped to
  hefge-v23-paypal-loader-fix.

NO PRICE / SERVER CHANGE
PRO NGN 500 / USD 2.99. REGENERATE NGN 200 / USD 1.99.
No new Cloudflare secret needed.

TEST AFTER DEPLOY
1. Close site tab completely, reopen (new service worker).
2. Pending PRO order > PAY $2.99 WITH PAYPAL.
3. Yellow PayPal + card buttons should show within a few seconds.
4. Tap yellow PayPal > checkout opens > Cancel and return.
5. PAY WITH PAYPAL again on same order > buttons show again.
If step 3 fails, screenshot the full status text including load state.
Do not pay yourself with the merchant PayPal account.
