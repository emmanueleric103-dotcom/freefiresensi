HEFGE v32 - ADMIN USER PROFILES + PASSWORD RESET
Built from v31 AdSense approval fix. No sensitivity engine, payment, pricing or design changes outside admin.

ADMIN REDESIGN
- Compact 2-column stats on phone (Total Revenue, Today, PayPal, Customers).
- Search users by name/email. Filters: All / Paid / Pending / No Order.
- Every user card is clickable. Recent orders are clickable too.
- User profile shows: name, email, user ID, joined, last seen, paid/all/pending/cancelled orders, total spent NGN + PayPal, result count, last order, password last reset.
- Full order history per user: product, amount, status, date, paid date, provider, reference, order ID, phone/device info, saved sensitivity result, raw device/support data.

PASSWORD RESET
- Inside each user profile: GENERATE temporary password or type one (min 8), COPY PASSWORD, RESET PASSWORD FOR THIS USER.
- COPY MESSAGE TO SEND USER appears after successful reset.
- Only signed-in admin can reset (admin JWT checked on server). Customer password hash is never shown.
- Reset sets password_changed_at; old customer sessions/tokens stop working. User signs in with temporary password.
- Verify identity before resetting: confirm email + payment/order proof.

NEW API
- GET /api/admin/users/:id
- POST /api/admin/users/:id/reset-password {new_password}
- Overview users now include pending_count, total_spent_kobo, paypal_spent_cents.
- users.password_changed_at column auto-created if missing. No manual D1 SQL needed.

TEST AFTER DEPLOY
1. Open /admin.html?v=32 and sign in as admin.
2. Search a user, tap the card, confirm profile + orders open.
3. Tap a recent order, confirm it opens that user.
4. On your own test user, generate + reset password, sign out customer, sign in with temporary password.
5. Confirm old customer session no longer loads account/orders.

FIX INCLUDED: robots/sitemap/ads.txt Worker strings converted to valid template literals (v31 src had multiline double-quoted strings that fail JS syntax check).
