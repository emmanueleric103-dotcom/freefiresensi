HEFGE SENSITIVITY LAB - CAPACITOR + NATIVE PLUGIN - BUILD ON ANDROID PHONE ONLY

YOU DO NOT RUN GRADLE ON YOUR PHONE. Termux = unzip + push. GitHub Actions = builds APK.

WHAT THIS ZIP IS:
- Same website you already have (public/ from v10)
- + capacitor.config.ts (appId com.hefge.sensitivitylab)
- + package.json (Capacitor 6)
- + android/ (native shell, MainActivity + DeviceInfoPlugin.java)
- + public/native-scan.js (calls Java plugin for REAL model + inches)
- + .github/workflows/android.yml (GitHub builds APK + AAB)

WHAT NATIVE PLUGIN READS (REAL, NOT BROWSER):
- Build.BRAND, Build.MODEL (e.g. TECNO Spark 20)
- DisplayMetrics: widthPixels, heightPixels, xdpi, ydpi -> real diagonal inches
- Display.getRefreshRate() -> real Hz
- ActivityManager.getMemoryInfo() -> real RAM GB
- Runtime.availableProcessors() -> real CPU cores

TERMUX STEPS (paste whole block):
1. Download this ZIP to Download folder
2. In Termux:
   cd /storage/emulated/0/HefgeWeb
   unzip -o /storage/emulated/0/Download/hefge-capacitor-real-app.zip
   git add -A
   git commit -m "capacitor native real scan"
   git push

3. Go to github.com -> your repo -> Actions tab
   - Wait 3-5 mins, green tick = built
   - Click the run -> Artifacts -> download hefge-debug-apk
   - Install APK on your phone: allow Unknown sources

4. Open the APP (not Chrome):
   - Go to CUSTOMIZE
   - You will see new green button: NATIVE SCAN - REAL MODEL + REAL INCHES
   - Tap it -> should show your REAL model + REAL inches (e.g. TECNO Spark 20 • 6.6" • 90Hz)
   - Do DRAG TEST -> GENERATE FREE

PLAY STORE (later):
- In GitHub Actions, the AAB is also built: hefge-release-aab
- You need Google Play Developer account ($25 once)
- Upload AAB to Play Console, add assetlinks.json to website (already in public/.well-known if needed)

IF BUILD FAILS:
- Screenshot the red error in Actions -> Logs, send it. Do not try to fix Gradle in Termux.
