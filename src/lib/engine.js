// HEFGE Engine v1.0 DETERMINISTIC
export function clamp(v,min=0,max=200){return Math.max(min,Math.min(max,Math.round(v)));}
export function calculateSensitivity(input, deviceProfile=null, params={}){
  const base=params.base||{general:100,red_dot:105,scope_2x:110,scope_4x:115,sniper:95,free_look:120,fire_button:52};
  const styleAdj=(params.style_adjust||{})[input.play_style]||{};
  const weaponAdj=(params.weapon_adjust||{})[input.weapon_category]||{};
  const explanations=[];
  let dpi=Number(input.dpi)||(deviceProfile?.base_dpi||400);
  let dpiFactor=0;
  if(dpi>0){dpiFactor=Math.max(-20,Math.min(20,(400-dpi)/40)); explanations.push('DPI '+dpi+': adj '+dpiFactor.toFixed(1));}
  let refresh=Number(input.refresh_rate)||deviceProfile?.refresh_rate||60;
  let refreshFactor=refresh>=120?-5:refresh>=90?-2:0;
  if(refreshFactor) explanations.push('Refresh '+refresh+'Hz: '+refreshFactor);
  let ram=Number(input.ram_gb)||deviceProfile?.ram_gb||4;
  let ramFactor=ram<=3?-4:ram>=8?2:0;
  if(ramFactor) explanations.push('RAM '+ram+'GB: '+ramFactor);
  let fingers=input.fingers||'2';
  let fingerAdj={'2':{free_look:0,fire_button:0},'3':{free_look:6,fire_button:-2},'4':{free_look:10,fire_button:-4},'5':{free_look:12,fire_button:-6}}[String(fingers)]||{free_look:0,fire_button:0};
  let deviceOffset=0;
  try{const cal=deviceProfile?.calibration_json?JSON.parse(deviceProfile.calibration_json):{}; deviceOffset=cal.general_offset||0; if(deviceOffset) explanations.push('Device offset '+deviceOffset);}catch{}
  const drag=input.drag_preference||'balanced';
  const dragAdj=drag==='fast'?6:drag==='controlled'?-6:0;
  if(dragAdj) explanations.push('Drag '+drag+': '+dragAdj);
  const get=(key)=>{let v=(base[key]||100)+deviceOffset+dpiFactor+refreshFactor+ramFactor+(styleAdj[key]||0)+(weaponAdj[key]||0); if(key==='general'||key==='red_dot') v+=dragAdj; if(key==='free_look') v+=fingerAdj.free_look; return clamp(v);};
  let fireButton=clamp((Number(input.fire_button_size)||base.fire_button)+fingerAdj.fire_button,30,80);
  let dpiRec=dpi>=600?Math.round(dpi*0.9):dpi<=320?Math.round(dpi*1.1):dpi; dpiRec=Math.max(320,Math.min(800,dpiRec));
  return {general:get('general'),red_dot:get('red_dot'),scope_2x:get('scope_2x'),scope_4x:get('scope_4x'),sniper:get('sniper'),free_look:get('free_look'),fire_button_size:fireButton,dpi_recommended:dpiRec,hud_recommendation:fingers==='2'?'2-finger: Fire right-thumb, joystick left. Enable Quick Weapon Switch.':fingers==='3'?'3-finger: Fire index, movement thumb, scope middle.':'4/5-finger claw: Fire+scope on index, movement+jump on thumbs.',explanations,engine_version:'v1.0',disclaimer:'Sensitivity improves control, it does not guarantee headshots. Practice 15-20 mins in Training Ground.'};
}
