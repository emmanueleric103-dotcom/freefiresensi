HEFGE v26 - PAYPAL BUTTONS BACK (FORMER OPTIONS)
==================================================

WHAT USER ASKED
Options must come out on HEFGE page like former screenshot:
  [ yellow PayPal ]
  [ black Debit or Credit Card ]
  Powered by PayPal
Inside INTERNATIONAL panel. Not green HEFGE buttons.
Not redirect straight to PayPal login.

v26 FIX
Restored PayPal JavaScript SDK Buttons, auto-loaded when
payment choice opens. No first green PAY WITH PAYPAL tap.
SDK: components=buttons, enable-funding=card,
disable-funding=paylater,venmo, currency USD, intent capture.
Style: layout vertical, color gold, shape rect, label paypal.
That renders yellow PayPal + black Debit or Credit Card.
Regenerate page same options come out ($1.99).
Server create: checkout_type=sdk, no forced landing_page,
buyer button choice decides PayPal login vs card guest.
Capture + server verification before unlock unchanged.
If SDK cannot load on buyer network: TRY AGAIN plus backup
redirect PayPal/Card buttons appear only then.
PRO NGN 500 / USD 2.99. REGENERATE NGN 200 / USD 1.99.
Paystack unchanged. app.js v=26.

TEST
1. Close tab, reopen, pending PRO > COMPLETE PAYMENT.
2. INTERNATIONAL panel must bring out yellow PayPal and
   black Debit or Credit Card by itself.
3. Tap Debit or Credit Card > card form, cancel > back HEFGE,
   options still there.
4. Tap yellow PayPal > PayPal login/checkout, cancel > back,
   options still there.
Do not pay yourself with merchant account.
