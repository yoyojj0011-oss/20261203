
// p5.js 負責事件、時間與攝影機控制；Three.js 負責 3D 場景。
let viewSize=50; // 題目指定的視角縮放變數，與透視攝影機 FOV 同步。
let currentMode='day',autoMode=false,paused=false,elapsed=0; // 設定宣告共用狀態與設定所需參數。
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)); // 設定宣告共用狀態與設定所需參數。
const mix=(a,b,t)=>a+(b-a)*t; // 設定宣告共用狀態與設定所需參數。
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)); // 設定宣告共用狀態與設定所需參數。
const VIEW_LABELS={overview:'全景',forest:'森活島',living:'樂活島',art:'藝文島',top:'俯瞰',cinema:'電影運鏡',walk:'第一人稱',follow:'角色跟隨',orbit:'自由視角'}; // 設定宣告共用狀態與設定所需參數。
const VIEW_PRESETS={overview:{x:0,z:0,az:Math.PI/6,el:Math.PI/4,d:83,fov:50},forest:{x:-24,z:0,az:.40,el:.69,d:35,fov:50},living:{x:0,z:0,az:.40,el:.69,d:35,fov:50},art:{x:24,z:0,az:.40,el:.69,d:35,fov:50},top:{x:0,z:0,az:0,el:Math.PI/2-.025,d:83,fov:50}}; // 設定宣告共用狀態與設定所需參數。
let viewMode='overview',orbit={...VIEW_PRESETS.overview},walk={x:-30,z:2.85,yaw:Math.PI/2,pitch:0,fov:70}; // 設定宣告共用狀態與設定所需參數。
let cinemaTime=0,cinemaZoom=50,pose=null,transition=null; // 設定宣告共用狀態與設定所需參數。
let sceneUnavailable=false,renderDirty=true,lastRenderedPose=null,lastRenderedLight=null,lastRenderedRoute=null,pinTick=0,guideWasOpen=false; // 設定宣告共用狀態與設定所需參數。
function setTextIfChanged(id,text){const el=document.getElementById(id);if(el.textContent!==text)el.textContent=text;} // 更新改變的文字。
// 顯示真正例外，不再將所有場景建構問題一律歸因於 WebGL。
function harborProbe(kind){try{const c=document.createElement('canvas'),gl=c.getContext(kind,{failIfMajorPerformanceCaveat:false});if(!gl)return '不可用';gl.getExtension('WEBGL_lose_context')?.loseContext();return '可用';}catch(e){return '錯誤：'+e.message;}}
function harborDiagnostic(message,err){const panel=document.getElementById('diagnostics'),out=document.getElementById('diag-text');panel.hidden=false;panel.open=true;
 const detail=[message,'Three.js：'+(window.THREE?.REVISION||'未載入'),'p5.js：'+(typeof window.p5==='function'?(window.p5.VERSION||'已載入'):'未載入'),'WebGL 2：'+harborProbe('webgl2'),'WebGL 1：'+harborProbe('webgl'),'渲染模式：'+harborRenderMode,'錯誤：'+(err?.message||message),err?.stack?.split('\n').slice(0,4).join('\n')||''].join('\n');out.textContent=detail;
 document.getElementById('diag-copy').onclick=async()=>{try{await navigator.clipboard.writeText(detail);document.getElementById('diag-copy-status').textContent='已複製。';}catch{const selection=window.getSelection();const range=document.createRange();range.selectNodeContents(out);selection.removeAllRanges();selection.addRange(range);document.getElementById('diag-copy-status').textContent='已選取文字，請按 Ctrl+C 複製。';}};
}
function showSceneFailure(message,err){harborDiagnostic(message,err);document.getElementById("boot-note").hidden=true;sceneUnavailable=true;clearInputs();const error=document.getElementById('error');error.textContent=message+'；仍可使用數學集章地圖、探索手冊及問答。';error.style.display='block';document.getElementById('retry-scene').hidden=false;document.getElementById('retry-scene').onclick=()=>location.reload();document.getElementById('controls').hidden=true;document.getElementById('player-controls').hidden=true;document.getElementById('pause').disabled=true;document.getElementById('guide-focus').disabled=true;document.getElementById('walkControls').hidden=true;document.getElementById('status').hidden=true;setTextIfChanged('period','文字導覽模式');if(renderer?.domElement?.style)renderer.domElement.style.display='none';for(const site of GUIDE_SITES)guideEl('pin-'+site.id).hidden=true; // 啟用錯誤備援。
  if(!guideProjection&&!uxInitialized){initGuide();if(typeof initUX==='function')initUX();}if(typeof noLoop==='function')noLoop();} // 判斷啟用錯誤備援的條件。
const pointers=new Map(),heldKeys=new Set(),heldTouch=new Map(); // 設定啟用錯誤備援所需參數。
// 窄螢幕自動拉遠，維持三島完整構圖；第一人稱不使用距離補償。
function orbitPose(o,aspect){const d=o.d*Math.max(1,1.42/Math.max(.15,aspect));const horizontal=d*Math.cos(o.el);return {x:o.x+horizontal*Math.sin(o.az),y:.8+d*Math.sin(o.el),z:o.z+horizontal*Math.cos(o.az),yaw:o.az+Math.PI,pitch:-o.el,fov:o.fov};} // 計算環繞視角。
// 36 秒循環，採週期函數控制位置、角度及高度；無首尾跳接。
function cinemaOrbit(t){const a=t*2*Math.PI/36;return {x:18*Math.sin(a),z:0,az:.48+.55*Math.sin(a+.45),el:.69+.15*Math.cos(a),d:66+9*Math.cos(a),fov:cinemaZoom};} // 計算電影運鏡。
let followAz=.42,followEl=.65,followFov=60;
function targetPose(){if(viewMode==='follow'&&player){const p=player.g.position;const d=innerWidth<600?11:9.5,h=d*Math.cos(followEl);return {x:p.x+h*Math.sin(followAz),y:p.y+1.1+d*Math.sin(followEl),z:p.z+h*Math.cos(followAz),yaw:followAz+Math.PI,pitch:-followEl,fov:followFov};}if(viewMode==='walk')return {x:walk.x,y:1.95,z:walk.z,yaw:walk.yaw,pitch:walk.pitch,fov:walk.fov};return orbitPose(viewMode==='cinema'?cinemaOrbit(cinemaTime):orbit,camera.aspect);} // 取得目標姿態。
function interpolatePose(a,b,t,lift=0){const u=t*t*(3-2*t);return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)+lift*Math.sin(Math.PI*u),z:mix(a.z,b.z,u),yaw:a.yaw+angleDelta(a.yaw,b.yaw)*u,pitch:mix(a.pitch,b.pitch,u),fov:mix(a.fov,b.fov,u)};} // 插值攝影機姿態。
function syncView(){for(const name of ['overview','forest','living','art','top','cinema','walk','follow'])document.getElementById('view-'+name).setAttribute('aria-pressed',String(viewMode===name));document.getElementById('walkControls').hidden=!['walk','follow'].includes(viewMode);document.getElementById('explore-hud').hidden=viewMode!=='follow';document.body.classList.toggle('explore-active',viewMode==='follow');document.getElementById('viewLabel').textContent=VIEW_LABELS[viewMode];document.getElementById('gestureHelp').textContent=viewMode==='follow'?'WASD／方向鍵操作角色 · E 互動':viewMode==='walk'?'拖曳看向四周 · WASD／方向鍵或下方方向按鈕移動':'左／右鍵或單指拖曳 · 滾輪／雙指捏合縮放';} // 同步視角介面。
function selectView(mode,instant=false){if(!(mode in VIEW_LABELS)||mode==='orbit')return; // 設定視角轉場。
  const previous=viewMode;heldKeys.clear();heldTouch.clear();pointers.clear();viewMode=mode; // 設定設定視角轉場所需參數。
  if(mode==='follow'){if(!player)return;if(!playerMode)playerApply();}else if(mode==='cinema'){cinemaTime=0;cinemaZoom=50;}else if(mode==='walk'){walk={x:-30,z:2.85,yaw:Math.PI/2,pitch:0,fov:70};}else orbit={...VIEW_PRESETS[mode]}; // 判斷設定視角轉場的條件。
  // 轉場從實際當前姿態開始；快速再次切換不會跳到舊終點。
  transition=instant||!pose||(typeof uxReduced!=='undefined'&&uxReduced)?null:{from:{...pose},time:0,duration:1.6,lift:previous==='walk'||mode==='walk'?6:2};if(!transition)pose=targetPose();syncView();} // 設定視角轉場。
function manualOrbit(){if(viewMode==='cinema'){orbit={...cinemaOrbit(cinemaTime)};viewMode='orbit';syncView();}else if(viewMode==='top'){viewMode='orbit';syncView();}} // 手動接管運鏡。
function dragView(dx,dy){if(viewMode==='follow'){followAz-=dx*.006;followEl=clamp(followEl+dy*.006,.45,1.35);}else if(viewMode==='walk'){walk.yaw-=dx*.006;walk.pitch=clamp(walk.pitch+dy*.006,-1.05,1.05);}else{manualOrbit();orbit.az-=dx*.006;orbit.el=clamp(orbit.el+dy*.006,.18,1.545);}} // 拖曳調整角度。
function zoomView(delta){if(viewMode==='follow')followFov=clamp(followFov+delta,50,100);else if(viewMode==='walk')walk.fov=clamp(walk.fov+delta,50,120);else if(viewMode==='cinema')cinemaZoom=clamp(cinemaZoom+delta,50,120);else orbit.fov=clamp(orbit.fov+delta,50,120);} // 調整視野。
// 單指旋轉、雙指捏合；使用 Pointer Events 同時支援滑鼠及觸控。
function pointerDown(e,el){if(e.pointerType==='mouse'&&e.button!==0&&e.button!==2)return;e.preventDefault();if(pointers.size>=2)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});el.setPointerCapture(e.pointerId);} // 記錄指標。
function pointerMove(e){if(!pointers.has(e.pointerId))return;e.preventDefault();const before=pointers.get(e.pointerId),next={x:e.clientX,y:e.clientY};if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];const a=Math.hypot(before.x-other.x,before.y-other.y),b=Math.hypot(next.x-other.x,next.y-other.y);if(a>8&&b>8)zoomView(-45*Math.log(b/a));}else dragView(next.x-before.x,next.y-before.y);pointers.set(e.pointerId,next);} // 處理拖曳與捏合。
const KEY_DIRECTION={w:'forward',arrowup:'forward',s:'back',arrowdown:'back',a:'left',arrowleft:'left',d:'right',arrowright:'right'}; // 設定處理拖曳與捏合所需參數。
function moveWalk(dt){let forward=0,side=0;const actions=new Set([...Array.from(heldKeys,k=>KEY_DIRECTION[k]),...heldTouch.values()]);if(actions.has('forward'))forward++;if(actions.has('back'))forward--;if(actions.has('right'))side++;if(actions.has('left'))side--;const length=Math.hypot(forward,side);if(!length)return; // 計算第一人稱移動。
  const speed=3.2*dt/length; // 第一人稱限於南側連續人行步道及橋面，避免踏入水域、建築區或自行車道。
  walk.x=clamp(walk.x+speed*(forward*Math.sin(walk.yaw)-side*Math.cos(walk.yaw)),-32.7,32.7); // 計算第一人稱移動。
  walk.z=clamp(walk.z+speed*(forward*Math.cos(walk.yaw)+side*Math.sin(walk.yaw)),2.35,3.35); // 計算第一人稱移動。
} // 結束目前區塊。
function clearInputs(){pointers.clear();heldKeys.clear();heldTouch.clear();} // 清除輸入狀態。
function updateCamera(dt){if(viewMode==='cinema'&&!paused)cinemaTime=(cinemaTime+dt)%36;if(viewMode==='walk'&&!transition)moveWalk(dt);const target=targetPose(); // 更新攝影機。
  if(transition){transition.time=Math.min(transition.duration,transition.time+dt);pose=interpolatePose(transition.from,target,transition.time/transition.duration,transition.lift);if(transition.time>=transition.duration){transition=null;pose=target;}} // 判斷更新攝影機的條件。
  else pose=target; // 更新攝影機。
  camera.position.set(pose.x,pose.y,pose.z);const h=Math.cos(pose.pitch);camera.lookAt(pose.x+h*Math.sin(pose.yaw),pose.y+Math.sin(pose.pitch),pose.z+h*Math.cos(pose.yaw));viewSize=pose.fov;if(camera.fov!==pose.fov){camera.fov=pose.fov;camera.updateProjectionMatrix();} // 更新攝影機。
} // 結束目前區塊。
function setup(){window.harborBootStarted=true;document.getElementById("boot-note").hidden=true;noCanvas();if(typeof THREE==='undefined'){showSceneFailure('Three.js 函式庫載入失敗');return;}try{makeScene();}catch(err){console.error(err);showSceneFailure('3D 初始化失敗',err);return;}if(typeof frameRate==='function')frameRate(sceneQuality.fps); // 初始化場景及操作事件。
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();showSceneFailure('WebGL 顯示資源中斷，請重新載入以恢復 3D 場景');}); // 初始化場景及操作事件。
  const el=renderer.domElement;el.addEventListener('contextmenu',e=>e.preventDefault());el.addEventListener('wheel',e=>{e.preventDefault();zoomView(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)*.045);},{passive:false}); // 設定初始化場景及操作事件所需參數。
  el.addEventListener('pointerdown',e=>pointerDown(e,el));el.addEventListener('pointermove',pointerMove);for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>pointers.delete(e.pointerId)); // 初始化場景及操作事件。
  for(const mode of Object.keys(VIEW_PRESETS).concat(['cinema','walk','follow']))document.getElementById('view-'+mode).onclick=()=>selectView(mode); // 逐一處理初始化場景及操作事件的項目。
  for(const dir of ['forward','back','left','right']){const b=document.getElementById('move-'+dir);b.addEventListener('pointerdown',e=>{e.preventDefault();if(['walk','follow'].includes(viewMode)){heldTouch.set(e.pointerId,dir);b.setPointerCapture(e.pointerId);}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>heldTouch.delete(e.pointerId));} // 逐一處理初始化場景及操作事件的項目。
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['walk','follow'].includes(viewMode)&&k in KEY_DIRECTION&&!document.querySelector('dialog[open]')&&!guideOpen&&!e.target?.closest?.('input,textarea,select,[contenteditable=true]')){e.preventDefault();heldKeys.add(k);}});window.addEventListener('keyup',e=>heldKeys.delete(e.key.toLowerCase()));window.addEventListener('blur',clearInputs);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs();}); // 初始化場景及操作事件。
  for(const mode of LIGHT_ORDER)document.getElementById(mode).onclick=()=>chooseLight(mode); // 逐一處理初始化場景及操作事件的項目。
  document.getElementById('auto').onclick=()=>{if(autoMode){chooseLight(LIGHT_ORDER[Math.round(lightPhase)%4]);}else{autoMode=true;setAutoLighting(true,currentMode);syncLightButtons();}}; // 初始化場景及操作事件。
  document.getElementById('pause').onclick=()=>{paused=!paused;const b=document.getElementById('pause');b.textContent=paused?'繼續':'暫停';b.setAttribute('aria-pressed',String(paused));document.getElementById('clock').textContent=paused?'場景已暫停':'場景運行中';}; // 初始化場景及操作事件。
  const routeButton=document.getElementById('routes');routeButton.onclick=()=>{const on=routeButton.getAttribute('aria-pressed')!=='true';showTrafficRoutes(on);routeButton.setAttribute('aria-pressed',String(on));document.getElementById('routeLegend').hidden=!on;}; // 設定初始化場景及操作事件所需參數。
  document.getElementById('reset').onclick=()=>selectView('overview');selectView('overview',true);adjustFraming();updateCamera(0);animateScene(0);if(typeof initPlayer==='function')initPlayer();initGuide();if(typeof initUX==='function')initUX();initExplore(); // 初始化場景及操作事件。
} // 結束目前區塊。
function chooseLight(mode){if(typeof mode==='boolean')mode=mode?'night':'day';autoMode=false;currentMode=mode;selectLighting(mode,paused||(typeof uxReduced!=='undefined'&&uxReduced));syncLightButtons();} // 選擇光影時段。
function syncLightButtons(){for(const mode of LIGHT_ORDER)document.getElementById(mode).setAttribute('aria-pressed',String(!autoMode&&currentMode===mode));document.getElementById('auto').setAttribute('aria-pressed',String(autoMode));document.getElementById('period').textContent=autoMode?'自動循環 '+autoTimeLabel():LIGHT_LABELS[currentMode];} // 同步時段介面。
// 暫停且畫面未變更時，不送出重複繪製；背景分頁不推進動畫。
function draw(){if(!renderer||sceneUnavailable||document.hidden)return;const dt=Math.max(0,Math.min(Number.isFinite(deltaTime)?deltaTime:0,100))/1000;if(!paused)elapsed+=dt;updateCamera(dt);updateLighting(dt,paused);if(autoMode)setTextIfChanged('period','自動循環 '+autoTimeLabel());if(!paused)animateScene(elapsed);if(!document.querySelector('dialog[open]')&&!guideOpen&&(!paused||viewMode==='follow'))updatePlayer(dt);updateExploreHUD();if(viewMode==='follow')updateCamera(0); // 更新動畫與按需繪製。
  const poseChanged=!lastRenderedPose||Object.keys(pose).some(k=>Math.abs(pose[k]-lastRenderedPose[k])>1e-8);const lightChanged=lastRenderedLight!==lightCurrent;const routeChanged=lastRenderedRoute!==routeOverlay.visible; // 設定更新動畫與按需繪製所需參數。
  if(!paused||renderDirty||poseChanged||lightChanged||routeChanged){try{renderer.render(scene,camera);}catch(err){console.error(err);showSceneFailure('3D 渲染發生錯誤',err);return;}lastRenderedPose={...pose};lastRenderedLight=lightCurrent;lastRenderedRoute=routeOverlay.visible;renderDirty=false;} // 判斷更新動畫與按需繪製的條件。
  // 地標 DOM 投影最多約 10 次/秒，且只在導覽開啟時執行。
  if(guideOpen){pinTick+=dt;if(!guideWasOpen||pinTick>=.1){updateGuidePins();pinTick=0;}}guideWasOpen=guideOpen;setTextIfChanged('fov','視角 '+Math.round(pose.fov)+'°'); // 判斷更新動畫與按需繪製的條件。
} // 結束目前區塊。
// 直式螢幕拉遠時，霧距與遠裁切面同步延伸，避免島嶼被霧完全遮住。
function adjustFraming(){const factor=Math.max(1,1.42/Math.max(.15,camera.aspect));camera.far=350*factor;scene.fog.near=120*factor;scene.fog.far=260*factor;camera.updateProjectionMatrix();} // 調整畫面裁切及霧距。
function windowResized(){if(!renderer||sceneUnavailable)return;camera.aspect=innerWidth/Math.max(1,innerHeight);adjustFraming();sizeRenderer();renderDirty=true;} // 更新視窗比例。

