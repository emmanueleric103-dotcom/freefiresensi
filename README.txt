FIX: Wrong password after sign out
Root cause: Register saves password as 2 columns: password_hash + password_salt. But verifyPassword(password, hash, salt) ignored the 3rd arg (salt) and tried to verify hash alone. Hash alone has no salt, so it ALWAYS returned false. Register worked because it does not verify - it just gives token. After Sign Out, Login verifies -> always Wrong Password.
Fix: verifyPassword now uses storedSalt (PBKDF2 60000 with salt) when salt column exists. Old combined-format accounts still work via fallback. Also fixed getAdminToken infinite recursion.
Deploy: unzip, git add src/index.js public/app.js, commit, push. Then login with SAME password you registered with - no need to create new account, no need to reset. Your old account will now work.
Test: Sign out -> Sign in with same email + same password -> should enter My Account. Same fix applies to Admin login.
