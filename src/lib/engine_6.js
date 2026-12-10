// HEFGE Engine v1.1 - TRUST-FIRST, DETERMINISTIC
// Rule: Never replace a player's sensitivity with a random absolute number.
// If user gives current Free Fire values, we only adjust by max +/-30.
// If no current given, fall back to base + factors.
// True DPI = sqrt(w^2 + h^2) / diagonal_inches when screen + resolution given.
export function clamp(v,min=0,max=200){return Math.max(min,Math.min(max,Math.round(v)));}
export function calcTrueDPI(w,h,diagonal){
  w=Number(w); h=Number(h); diagonal=Number(diagonal);
  if(!w||!h||!diagonal||diagonal<4||diagonal>10) return null;
  return Math.round(Math.sqrt(w*w + h*h) / diagonal);
}
export function calculateSensitivity(input, deviceProfile=null, params={}){
  const base=params.base||{general:100,red_dot:105,scope_2x:110,scope_4x:115,sniper:95,free_look:120,fire_button:52};
  const styleAdj=(params.style_adjust||{})[input.play_style]||{};
  const weaponAdj=(params.weapon_adjust||{})[input.weapon_category]||{};
  const explanations=[];
  // --- True DPI ---
  let dpi = Number(input.dpi)||(deviceProfile?.base_dpi||400);
  let trueDpi = calcTrueDPI(input.resolution_width, input.resolution_height, input.screen_size_inches);
  let dpiSource = 'entered / device default';
  if(trueDpi){ dpi = trueDpi; dpiSource = 'calculated from screen '+input.resolution_width+'x'+input.resolution_height+' / '+input.screen_size_inches+' inch'; explanations.push('True DPI '+trueDpi+' ('+dpiSource+')'); }
  else { explanations.push('DPI '+dpi+' ('+dpiSource+')'); }
  let dpiFactor = 0;
  if(dpi>0){ dpiFactor = Math.max(-20, Math.min(20, (400-dpi)/40)); }
  if(dpiFactor) explanations.push('DPI factor '+dpiFactor.toFixed(1)+' — lower DPI needs slightly higher in-game sensitivity');
  // --- Refresh / RAM ---
  let refresh = Number(input.refresh_rate)||deviceProfile?.refresh_rate||60;
  let refreshFactor = refresh>=120?-5:refresh>=90?-2:0;
  if(refreshFactor) explanations.push('Refresh '+refresh+'Hz: '+refreshFactor);
  let ram = Number(input.ram_gb)||deviceProfile?.ram_gb||4;
  let ramFactor = ram<=3?-4:ram>=8?2:0;
  if(ramFactor) explanations.push('RAM '+ram+'GB: '+ramFactor);
  // --- Fingers / Drag ---
  let fingers = String(input.fingers||'2');
  let fingerAdj = {'2':{free_look:0,fire_button:0},'3':{free_look:6,fire_button:-2},'4':{free_look:10,fire_button:-4},'5':{free_look:12,fire_button:-6}}[fingers]||{free_look:0,fire_button:0};
  let deviceOffset = 0;
  try{ const cal = deviceProfile?.calibration_json ? JSON.parse(deviceProfile.calibration_json) : {}; deviceOffset = cal.general_offset||0; if(deviceOffset) explanations.push('Device offset '+deviceOffset+' for '+deviceProfile?.manufacturer+' '+deviceProfile?.model); }catch{}
  // Feel: how current aim feels — the simple question that replaces copying 6 values
  const feel = input.feel||'just_right';
  const feelDelta = feel==='too_fast'?-10:feel==='too_slow'?10:feel==='shaky'?-12:feel==='laggy'?-8:0;
  if(feelDelta) explanations.push('Feel '+feel+': '+feelDelta+' — your aim told us it is too fast/slow/shaky, so we correct it');
  const drag = input.drag_preference||'balanced';
  const dragAdj = drag==='fast'?6:drag==='controlled'?-6:0;
  if(dragAdj) explanations.push('Drag '+drag+': '+dragAdj);
  // --- Current sensitivity (the scam-prevention part) ---
  const cur = {...(input.current_sensitivity||{})};
  // If user only gave General (new simplified form), estimate other 5 from General — same ratios as frontend, so backend alone also works
  const g = Number(cur.general);
  if(cur.general!=='' && cur.general!=null && !isNaN(g)){
    const est = (d)=>Math.max(0,Math.min(200,Math.round(g+d)));
    if(cur.red_dot===''||cur.red_dot==null) cur.red_dot = est(5);
    if(cur.scope_2x===''||cur.scope_2x==null) cur.scope_2x = est(10);
    if(cur.scope_4x===''||cur.scope_4x==null) cur.scope_4x = est(15);
    if(cur.sniper===''||cur.sniper==null) cur.sniper = est(-5);
    if(cur.free_look===''||cur.free_look==null) cur.free_look = est(20);
  }
  const hasCurrent = ['general','red_dot','scope_2x','scope_4x','sniper','free_look'].some(k=>{ const v=Number(cur[k]); return v>=0 && v<=200 && cur[k]!=='' && cur[k]!=null; });
  if(hasCurrent) explanations.push('Using YOUR current Free Fire values as base. Max change limited to +/-30 so your aim does not break overnight.');
  else explanations.push('No current values given — using HEFGE base as starting point. For best accuracy, enter your current values from Free Fire > Settings > Sensitivity.');
  const keys = ['general','red_dot','scope_2x','scope_4x','sniper','free_look'];
  const breakdown = [];
  const out = {};
  for(const key of keys){
    let delta = deviceOffset + dpiFactor + refreshFactor + ramFactor + feelDelta + (styleAdj[key]||0) + (weaponAdj[key]||0);
    if(key==='general'||key==='red_dot') delta += dragAdj;
    if(key==='free_look') delta += fingerAdj.free_look;
    delta = Math.max(-30, Math.min(30, Math.round(delta)));
    const curVal = Number(cur[key]);
    const hasCur = cur[key]!=='' && cur[key]!=null && curVal>=0 && curVal<=200;
    let before, after;
    if(hasCur){ before = curVal; after = clamp(before + delta, before-30, before+30); after = clamp(after,0,200); }
    else { before = null; after = clamp((base[key]||100) + delta); }
    out[key] = after;
    breakdown.push({key, label: key==='general'?'General':key==='red_dot'?'Red Dot':key==='scope_2x'?'2X Scope':key==='scope_4x'?'4X Scope':key==='sniper'?'Sniper':key==='free_look'?'Free Look':key, before, delta, after});
  }
  // Fire button
  let curFire = Number(cur.fire_button_size ?? cur.fire_button);
  let fireDelta = fingerAdj.fire_button;
  let fireAfter;
  if(cur.fire_button_size!=='' && cur.fire_button_size!=null && curFire>=20 && curFire<=100){ fireAfter = clamp(curFire + fireDelta, curFire-10, curFire+10, 30, 80); }
  else { fireAfter = clamp((Number(input.fire_button_size)||base.fire_button) + fireDelta, 30, 80); }
  // DPI recommendation
  let dpiRec = dpi>=600?Math.round(dpi*0.9):dpi<=320?Math.round(dpi*1.1):dpi;
  dpiRec = Math.max(320, Math.min(800, dpiRec));
  const hud = fingers==='2'?'2-finger: Fire right-thumb, joystick left. Enable Quick Weapon Switch.':fingers==='3'?'3-finger: Fire index, movement thumb, scope middle.':'4/5-finger claw: Fire + scope on index, movement + jump on thumbs.';
  return {
    general: out.general, red_dot: out.red_dot, scope_2x: out.scope_2x, scope_4x: out.scope_4x, sniper: out.sniper, free_look: out.free_look,
    fire_button_size: fireAfter, dpi_recommended: dpiRec, dpi_used: dpi, dpi_source: dpiSource, true_dpi: trueDpi,
    hud_recommendation: hud, explanations, breakdown, has_current: hasCurrent,
    apply_guide: [
      '1. Open Free Fire > Settings (gear) > Sensitivity.',
      '2. Set each value to the AFTER number in your result — do not change anything else.',
      '3. Set Fire Button size to '+fireAfter+' in Controls > Custom HUD.',
      '4. Go to Training Ground, play 15 minutes. Do not judge in 1 match.',
      '5. If it feels too fast, lower General by 5 only. If too slow, raise General by 5 only. Never change more than 5 at once.',
      '6. If still uncomfortable after 2 days, come back to History and try the Balanced variant.'
    ],
    test_plan: '15 mins Training Ground, then 2 Casual matches. Adjust General by +/-5 only if needed.',
    engine_version: 'v1.1', disclaimer: 'Sensitivity improves control, it does not guarantee headshots. Practice 15-20 mins in Training Ground. Max change is +/-30 from your current values to protect your muscle memory.'
  };
}
