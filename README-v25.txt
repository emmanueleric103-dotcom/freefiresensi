HEFGE v25 - PAYPAL OR CARD CHOICE
==================================

PROBLEM IN v24
One PayPal button, no landing_page set. PayPal default NO_PREFERENCE
chooses login or card based on buyer previous PayPal interaction.
Buyer with PayPal cookie/email known gets login only, no card option.

v25 FIX: CHOICE ON HEFGE, LIKE FORMER BUTTONS
International panel now has two buttons:
  PAY $2.99 WITH PAYPAL  -> landing_page LOGIN
  PAY $2.99 WITH CARD    -> landing_page GUEST_CHECKOUT
Regenerate page same:
  PAY $1.99 WITH PAYPAL
  PAY $1.99 WITH CARD
Card opens PayPal guest checkout page to enter debit/credit card.
No PayPal account/login needed for card.
Still server redirect, no broken SDK Buttons.
Capture + verification before unlock unchanged.
PRO NGN 500 / USD 2.99. REGENERATE NGN 200 / USD 1.99.
Paystack unchanged. app.js v=25.

PAYPAL ACCOUNT SETTING TO CHECK (once)
Guest card also needs this ON in merchant PayPal:
Account Settings > Website payments > Website preferences > Update
> PayPal account optional: On
PayPal can still limit guest checkout for some buyers based on
risk, cookies, location, purchase history. That part is PayPal side.

TEST
1. Close tab, reopen, pending PRO order > Complete payment.
2. You must see PAY WITH PAYPAL and PAY WITH CARD.
3. Tap PAY WITH CARD > PayPal page should ask card details,
   not only login. Cancel > return HEFGE, nothing charged.
4. Tap PAY WITH PAYPAL > login page. Cancel > return HEFGE.
Do not pay yourself with merchant account.
