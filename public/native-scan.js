
// HEFGE NATIVE SCAN - runs only inside Capacitor app
// If you open website in Chrome, this does nothing - browser scan is used.
// If you open the APK, this calls the Java plugin for REAL model + inches.

window.hefgeNativeScan = async function() {
  // Check if we are inside Capacitor app
  if (!window.Capacitor || !window.Capacitor.Plugins || !window.Capacitor.Plugins.HefgeDevice) {
    return null;
  }
  try {
    const res = await window.Capacitor.Plugins.HefgeDevice.getRealDeviceInfo();
    // res = { brand, model, screenInch, refreshRate, totalRamGB, widthPixels, ... }
    window.hefgeRealScan = {
      isNative: true,
      source: 'NATIVE - Android Build + DisplayMetrics',
      brand: res.brand,
      manufacturer: res.manufacturer,
      model: res.model, // REAL e.g. TECNO Spark 20
      device: res.device,
      androidVersion: res.androidVersion,
      screenInch: res.screenInch, // REAL e.g. 6.6
      screenInchRaw: res.screenInchRaw,
      widthPixels: res.widthPixels,
      heightPixels: res.heightPixels,
      xdpi: res.xdpi,
      ydpi: res.ydpi,
      refresh_measured: Math.round(res.refreshRate),
      refresh_raw: [Math.round(res.refreshRate)],
      refresh_label: Math.round(res.refreshRate) + ' Hz (NATIVE Display.getRefreshRate)',
      ram_gb: res.totalRamGB,
      ram: res.totalRamGB,
      cpu_cores: res.cpuCores,
      gpu: window.hefgeRealScan?.gpu || 'See WebGL in app',
      css_w: res.widthPixels,
      css_h: res.heightPixels,
      dpr: res.density,
      tier: res.totalRamGB >= 8 ? 5 : res.totalRamGB >= 6 ? 4 : 3,
    };
    window.hefgeConfirmedScreen = res.screenInch;
    window.hefgeConfirmedScreenLabel = 'Native Real ' + res.screenInch + '"';
    // Fill UI
    const manu = document.getElementById('manu');
    if (manu) manu.value = res.brand + ' ' + res.model;
    const mdl = document.getElementById('model');
    if (mdl) mdl.value = res.model;
    const ramEl = document.getElementById('ram');
    if (ramEl) ramEl.value = Math.round(res.totalRamGB);
    const rf = document.getElementById('refresh');
    if (rf) rf.value = Math.round(res.refreshRate);
    const sc = document.getElementById('screenInch');
    if (sc) sc.value = res.screenInch;
    return window.hefgeRealScan;
  } catch (e) {
    console.log('Native scan failed', e);
    return null;
  }
};

// Auto-try native scan on customize page if in app
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('scanBtn');
  if (!btn) return;
  // Add NATIVE button if in app
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
    const nativeBtn = document.createElement('button');
    nativeBtn.className = 'btn';
    nativeBtn.type = 'button';
    nativeBtn.textContent = '📱 NATIVE SCAN - REAL MODEL + REAL INCHES';
    nativeBtn.style.cssText = 'width:100%;margin-top:10px;background:#00FF88;color:#000;font-weight:900;padding:16px';
    nativeBtn.onclick = async () => {
      nativeBtn.textContent = 'READING REAL PHONE...';
      const r = await window.hefgeNativeScan();
      if (r) {
        const box = document.getElementById('scanResult');
        if (box) {
          box.style.display = 'block';
          box.innerHTML = `<div style="border:2px solid #00FF88;border-radius:10px;padding:14px;background:#04120B"><span class="badge green">✓ NATIVE REAL SCAN - ANDROID OS, NOT BROWSER</span><h3 style="margin:8px 0 4px">${r.brand} ${r.model} • ${r.screenInch}" • ${r.refresh_measured}Hz</h3><p class="muted" style="margin:0">Brand: ${r.brand} | Model: ${r.model} | Android ${r.androidVersion} | RAM ${r.ram_gb}GB (real) | CPU ${r.cpu_cores} cores</p><p class="muted small" style="margin:8px 0 0">Screen: ${r.widthPixels} x ${r.heightPixels} px • xdpi ${Math.round(r.xdpi)} • ydpi ${Math.round(r.ydpi)} • Diagonal ${r.screenInchRaw.toFixed(2)}" → ${r.screenInch}"</p><p class="muted small" style="margin:6px 0 0">Source: Android Build + DisplayMetrics. This is the 100% real number. No guess.</p></div>`;
        }
        const cp = document.getElementById('confirmPanel'); if (cp) cp.style.display = 'block';
        const dp = document.getElementById('dragTestPanel'); if (dp) dp.style.display = 'block';
        const gp = document.getElementById('generatePanel'); if (gp) gp.style.display = 'block';
        nativeBtn.textContent = '✓ NATIVE SCAN DONE - ' + r.model;
      } else {
        nativeBtn.textContent = 'NATIVE SCAN FAILED - USE REAL SCAN BELOW';
      }
    };
    btn.parentNode.insertBefore(nativeBtn, btn.nextSibling);
  }
});
