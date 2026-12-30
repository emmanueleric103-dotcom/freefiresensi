HEFGE v33 - HUD CODES BY FINGER
Built from v32. Sensitivity engine, payments, pricing and admin user profiles unchanged.

CUSTOMER HUD PAGE
- New /hud page (also /free-fire-hud-code) with 2, 3 and 4 finger layouts.
- Each layout has phone diagram, finger assignments, button sizes, tips and COPY HUD CODE button.
- Homepage HUD section + top nav + mobile bottom nav + footer link.
- How to paste steps, backup warning, keep current sensitivity warning.
- Added to sitemap (static + Worker) for Google.

ADMIN HUD MANAGER
- Admin dashboard now has SET HUD CODES: 2-finger, 3-finger, 4-finger inputs + SAVE HUD CODES.
- Owner sets layout in Free Fire, taps Share to generate code, pastes code in admin, saves.
- No redeploy needed when codes change. Stored in D1 table hud_codes (auto-created).
- Validation: code must start with #FFHUD, no spaces. Blank = Code Coming Soon on customer page.
- No fake codes are included. Customer copy button activates only after owner saves a real code.

API
- GET /api/hud (public)
- POST /api/admin/hud (admin only) {huds:[{finger,code}]}

LAYOUTS TO SET IN GAME
2 FINGER CLEAN DRAG: Fire 54, Scope 42, Jump 46, Crouch 42, Gloo 50, Joystick 58, Reload 38, Ability 42.
3 FINGER DRAG CONTROL: Left Fire 50, Right Fire 46, Scope 42, Jump 46, Crouch 42, Gloo 50, Joystick 56, Ability 40.
4 FINGER CLAW CONTROL: Left Fire 47, Right Fire 44, Scope 42, Jump 44, Crouch 40, Gloo 48, Joystick 54, Ability 40.
Use the diagrams on /hud for exact positions.

TEST AFTER DEPLOY
1. Open /hud?v=33 - cards and diagrams load, codes show Coming Soon if not saved yet.
2. Admin > SET HUD CODES > paste one real code > SAVE.
3. Refresh /hud - COPY button appears. Tap copy, paste in Free Fire spare preset.
4. Confirm sensitivity sync warning is visible.
