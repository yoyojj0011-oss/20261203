
// Three.js 場景模組：三島、橋梁、植栽、燈光與交通動畫。
let scene,camera,renderer,sun,ambient,water; const walkers=[],ripples=[],lamps=[],nightLights=[]; const windPlants=[],fountains=[]; let floatingLeaves, natureDummy; const WATER_BASE=-.475; const waterUniforms={}; let routeOverlay; const windows=[],bridgeLamps=[]; let lightCurrent,lightStart,lightTarget,lightProgress=1,lightAuto=false,lightPhase=0; // 設定宣告共用狀態與設定所需參數。
const palette={sand:0xe6dfcc,road:0x56686f,green:0x85b49b,purple:0xb4a4ce,yellow:0xeab94f,ink:0x354e55}; // 設定宣告共用狀態與設定所需參數。
// 第九階段：共用不可變幾何及靜態材質；會變色或改透明度的材質保持獨立。
const geometryCache=new Map(),materialCache=new Map(); // 設定宣告共用狀態與設定所需參數。
function cachedGeometry(type,args){const key=type+':'+args.join(',');if(!geometryCache.has(key))geometryCache.set(key,new THREE[type](...args));return geometryCache.get(key);} // 共用幾何。
function cachedMaterial(color,opts){const keys=Object.keys(opts);if(keys.some(k=>k!=='flatShading'))return new THREE.MeshStandardMaterial({color,...opts});const key=color+':'+Boolean(opts.flatShading);if(!materialCache.has(key))materialCache.set(key,new THREE.MeshStandardMaterial({color,...opts}));return materialCache.get(key);} // 共用靜態材質。
function model(geo,color,x,y,z,parent=scene,opts={}){const m=new THREE.Mesh(geo,cachedMaterial(color,opts));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;} // 建立網格。
function box(w,h,d,c,x,y,z,p=scene,o={}){return model(cachedGeometry('BoxGeometry',[w,h,d]),c,x,y,z,p,o);} // 建立方塊。
function cyl(r1,r2,h,c,x,y,z,p=scene,o={}){return model(cachedGeometry('CylinderGeometry',[r1,r2,h,10]),c,x,y,z,p,o);} // 建立圓柱。
function orb(r,c,x,y,z,p=scene,o={}){return model(cachedGeometry('IcosahedronGeometry',[r,0]),c,x,y,z,p,{flatShading:true,...o});} // 建立多面體球。
// 自動品質分級為保守估計，不代表實測效能；保留全部模型、動畫與光影。
function qualityProfile(w,h,cores,memory){const low=Math.min(w,h)<=600||(Number.isFinite(cores)&&cores<=4)||(Number.isFinite(memory)&&memory<=4);return low?{low:true,dpr:1,pixels:1000000,shadow:1024,waterX:80,waterY:72,fps:30}:{low:false,dpr:1.5,pixels:2500000,shadow:2048,waterX:160,waterY:144,fps:60};} // 設定裝置品質。
let sceneQuality; // 設定設定裝置品質所需參數。
function renderPixelRatio(w,h,dpr,q){return Math.min(Math.max(.1,dpr||1),q.dpr,Math.sqrt(q.pixels/Math.max(1,w*h)));} // 限制像素預算。
function sizeRenderer(){renderer.setPixelRatio(renderPixelRatio(innerWidth,innerHeight,devicePixelRatio,sceneQuality));renderer.setSize(innerWidth,innerHeight);} // 更新渲染尺寸。
// 低多邊形樹：圓柱樹幹加三顆不同大小的球體。
function tree(x,z,purple=false){ // 建立樹木。
  if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,2.05,2.05); // 玩家避開樹幹及樹冠。
  cyl(.15,.23,1.6,0x8b684f,x,1.1,z); // 樹幹固定，樹冠以樹幹頂部為轉軸。
  const colors=purple?[0x9978c8,0xc5a3df,0xb296dc]:[0x5b9668,0x79b77d,0x98c58c]; // 設定建立樹木所需參數。
  const crown=new THREE.Group();crown.position.set(x,1.89,z);scene.add(crown); // 設定建立樹木所需參數。
  orb(.95,colors[0],0,.23,0,crown);orb(.67,colors[1],-.55,.69,.13,crown);orb(.50,colors[2],.48,.85,-.18,crown); // 建立樹木。
  windPlants.push({g:crown,phase:x*.23+z*.37,strength:.065}); // 建立樹木。
} // 結束目前區塊。
// 公園長椅，包含木質椅面、椅背與支架。
function bench(x,z){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,1.8,.75);for(const a of [-.65,.65])box(.13,.55,.6,palette.ink,x+a,.56,z);box(1.7,.15,.62,0xb98459,x,.86,z);box(1.7,.45,.12,0xb98459,x,1.12,z-.28);} // 建立長椅。
// 路燈在夜間會點亮，燈泡使用自發光材質。
function lamp(x,z){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,.25,.25);cyl(.065,.11,2.9,palette.ink,x,1.75,z);box(.62,.08,.08,palette.ink,x+.25,3.15,z);const bulb=box(.38,.16,.36,0xffe9a5,x+.48,3.05,z,scene,{emissive:0xffc467,emissiveIntensity:0});lamps.push(bulb);} // 建立路燈。
// 平台側面繪製黃黑斜紋：在正反側各配置斜向色帶。
function hazard(x,z){ // 以貼圖呈現整齊的黃黑斜紋，避免斜條伸出平台。
  if(!hazard.texture){ // 三座島共用一張紋理。
    const cv=document.createElement('canvas');cv.width=128;cv.height=128; // 建立可重複的圖樣。
    const c=cv.getContext('2d');c.fillStyle='#262626';c.fillRect(0,0,128,128); // 深色底。
    c.strokeStyle='#eab94f';c.lineWidth=34; // 黃色斜紋。
    for(let i=-128;i<256;i+=64){c.beginPath();c.moveTo(i,128);c.lineTo(i+90,0);c.stroke();} // 繪製條紋。
    const t=new THREE.CanvasTexture(cv);t.wrapS=THREE.RepeatWrapping;t.repeat.set(20,1);t.colorSpace=THREE.SRGBColorSpace;hazard.texture=t; // 橫向重複。
  } // 紋理初始化結束。
  for(let k=0;k<4;k++){ // 四個側面使用一致的條紋。
    const angle=k*Math.PI/2;const m=new THREE.Mesh(cachedGeometry('PlaneGeometry',[20,.35]),new THREE.MeshStandardMaterial({map:hazard.texture})); // 建立側面。
    m.rotation.y=angle;m.position.set(x+Math.sin(angle)*10.01,-.06,z+Math.cos(angle)*10.01);scene.add(m); // 放置在平台側面。
  } // 側面完成。
} // 黃黑斜紋完成。
// 兩座橋以黃色欄杆串接平台，保留中央通行空間。
function bridge(x){ // 橋梁延續島上道路與公共設施的配色。
  box(4.4,.46,7.35,0xb5a38a,x,.11,0); // 基礎橋面。
  box(4.2,.04,3.8,palette.road,x,.36,0); // 中央通道與島上道路銜接。
  for(const z of [-3.62,3.62]){ // 兩側黃色欄杆。
    for(let a=-2;a<=2;a+=.5)box(.09,.88,.09,palette.yellow,x+a,.69,z); // 欄杆立柱。
    for(const y of [.62,1.12])box(4.35,.09,.09,palette.yellow,x,y,z); // 橫向欄杆。
    box(4.3,.06,.12,0xdac7a4,x,.38,z); // 步道邊界。
  } // 欄杆完成。
  for(const side of [-1,1]){box(4.5,.05,1.65,0xd9cbb3,x,.36,side*2.85);box(4.5,.035,.10,0xf4ead5,x,.39,side*1.97);} // 橋上延續獨立人行道。
  for(const a of [-1.3,0,1.3])box(.65,.025,.08,0xffdc79,x+a,.395,0); // 延續道路分隔線。
} // 橋梁完成。
// 依島嶼主題建造特色建物與公共空間。
function pavilion(x,z,color){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,4.4,3.3);for(const a of [-1.8,1.8])for(const b of [-1.3,1.3])cyl(.12,.16,2.5,0xf4ead5,x+a,1.55,z+b);box(4.4,.18,3.3,color,x,2.92,z);box(4.1,.14,3,0xf4ead5,x,.38,z);} // 建立休憩亭。
function building(x,z,w,h,d,c){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,w+.28,d+.75); // 統一街屋比例，增加屋頂、門窗及遮陽棚。
  box(w,h,d,c,x,h/2+.39,z); // 主體牆面。
  box(w+.28,.18,d+.28,0x637e80,x,h+.47,z); // 深青色屋頂。
  box(w+.14,.12,d+.14,0xe9e1cf,x,.45,z); // 建築基座。
  box(.75,1.02,.055,0x546b73,x,.93,z+d/2+.035); // 入口。
  box(1.45,.10,.70,0xeab94f,x,1.57,z+d/2+.32); // 入口遮陽棚。
  for(let y=1.95;y<h-.12;y+=.8){ // 依樓層配置窗戶。
    for(let a=-w/2+.48;a<w/2-.22;a+=.8){box(.47,.48,.045,0xe9e1cf,x+a,y,z+d/2+.026);glazedWindow(.34,.36,.055,x+a,y,z+d/2+.043);} // 窗框與玻璃。
  } // 樓層窗戶完成。
  for(let a=-d/2+.6;a<d/2-.2;a+=.9)glazedWindow(.045,.46,.42,x+w/2+.025,Math.min(2.1,h-.4),z+a); // 側面採光窗。
} // 街屋完成。
// 窗玻璃共享設計語彙，利用自發光模擬室內暖光。
function glazedWindow(w,h,d,x,y,z){const m=box(w,h,d,0x8fbcc3,x,y,z,scene,{emissive:0xffbd69,emissiveIntensity:0});windows.push(m);return m;} // 建立發光窗戶。
function paving(x,z,w,d,color=0xd9cbb3){ // 公共空間鋪面。
  box(w,.045,d,color,x,.40,z); // 與島面保持細小高度差。
} // 鋪面完成。
function planter(x,z,purple=false){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,1.65,1.05); // 小型花圃，以相同石材收邊。
  box(1.65,.24,1.05,0xc4b69d,x,.49,z); // 石材花槽。
  box(1.46,.03,.86,0x758e70,x,.625,z); // 土壤及地被。
  for(let i=-1;i<=1;i++){ // 逐一處理建立發光窗戶的項目。
    const g=new THREE.Group();g.position.set(x+i*.44,.65,z);scene.add(g); // 設定建立發光窗戶所需參數。
    orb(.28,purple?0xb5a0d4:0x79a98a,0,.18,0,g); // 建立發光窗戶。
    windPlants.push({g,phase:x*.23+z*.37+i*.8,strength:.095}); // 建立發光窗戶。
  } // 花圃植栽使用較輕盈的微風動畫。
} // 花圃完成。
function deckRail(x,z,w){ // 水岸後方低欄杆，保留主要入口。
  for(let i=-w/2;i<=w/2;i+=1.1)box(.10,.65,.10,0x5f7479,x+i,.69,z); // 支柱。
  box(w,.085,.10,0x5f7479,x,1.02,z); // 上方扶手。
} // 水岸欄杆完成。
function fountain(x,z){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,3,3); // 森活島的低矮水景。
  cyl(1.38,1.50,.22,0xc3b49c,x,.52,z); // 石材池緣。
  cyl(1.18,1.18,.045,0x78b6c5,x,.65,z); // 池水。
  cyl(.17,.31,.72,0xe5d9c1,x,.92,z); // 中央噴泉柱。
  orb(.13,0xa8d8df,x,1.42,z); // 中央出水口。
  makeFountainEffects(x,z); // 共用粒子模型，避免每幀建立或刪除物件。
} // 水景完成。
function artPiece(x,z){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x,z,3.7,3.7); // 藝文島的幾何地標。
  cyl(1.85,1.85,.20,0xd9cbb3,x,.49,z); // 圓形基座。
  const ring=model(cachedGeometry('TorusGeometry',[1.04,.13,8,32]),0x8f79b4,x,2.05,z);ring.rotation.y=.25; // 紫色環形雕塑。
  const gem=orb(.65,0xd8b85f,x,2.06,z);gem.rotation.y=.35; // 金色多面體。
  cyl(.19,.38,.80,0x627b80,x,.98,z); // 支撐柱。
} // 公共藝術完成。
function sign(text,x,z,color){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,128);ctx.fillStyle='#ffffff';ctx.font='bold 54px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const board=new THREE.Mesh(new THREE.PlaneGeometry(3.8,.95),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));board.rotation.x=-Math.PI/2;board.position.set(x,.435,z);scene.add(board);} // 建立文字貼圖。
// 交通動畫：以圓角閉合路徑取代端點瞬間掉頭。
// 路徑以實際距離取樣，直線與圓弧共用恆定速度及連續切線。
function capsuleRoute(left,right,center,radius){ // 計算閉合交通路徑。
  const straight=right-left,arc=Math.PI*radius,total=2*(straight+arc); // 設定計算閉合交通路徑所需參數。
  return {total,at(distance){ // 回傳計算閉合交通路徑結果。
    let d=((distance%total)+total)%total; // 設定計算閉合交通路徑所需參數。
    if(d<straight)return {x:left+d,z:center-radius,heading:0}; // 判斷計算閉合交通路徑的條件。
    d-=straight; // 計算閉合交通路徑。
    if(d<arc){const a=-Math.PI/2+d/radius;return {x:right+radius*Math.cos(a),z:center+radius*Math.sin(a),heading:a+Math.PI/2};} // 判斷計算閉合交通路徑的條件。
    d-=arc; // 計算閉合交通路徑。
    if(d<straight)return {x:right-d,z:center+radius,heading:Math.PI}; // 判斷計算閉合交通路徑的條件。
    d-=straight;const a=Math.PI/2+d/radius;return {x:left+radius*Math.cos(a),z:center+radius*Math.sin(a),heading:a+Math.PI/2}; // 計算閉合交通路徑。
  }}; // 計算閉合交通路徑。
} // 結束目前區塊。
// 讓肢體與車架沿兩個端點連接；圓柱長度由比例調整。
function limb(parent,color,width){return cyl(width,width,1,color,0,0,0,parent);} // 建立肢體。
function connect(m,ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az;const len=Math.hypot(dx,dy,dz);m.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);m.scale.y=len;m.rotation.z=-Math.atan2(dx,dy);} // 計算肢體方向長度。
function person(color,cycle=false){ // 組裝交通模型。
  const g=new THREE.Group();scene.add(g);const body=new THREE.Group();g.add(body); // 設定組裝交通模型所需參數。
  const skin=0xe8bd98,pants=0x394e5e,shoe=0x33434b,legs=[],arms=[],wheels=[],pedals=[]; // 設定組裝交通模型所需參數。
  if(cycle){ // 判斷組裝交通模型的條件。
    // 車輪具有輪圈、六根輻條與輪軸，整組繞 Z 軸旋轉。
    for(const x of [-.56,.56]){const w=new THREE.Group();w.position.set(x,.32,0);g.add(w);model(cachedGeometry('TorusGeometry',[.29,.037,8,24]),palette.ink,0,0,0,w);for(let i=0;i<6;i++){const a=i*Math.PI/3;const spoke=box(.24,.012,.014,0xb8c9cb,Math.cos(a)*.13,Math.sin(a)*.13,0,w);spoke.rotation.z=a;}cyl(.04,.04,.10,0xb8c9cb,0,0,0,w).rotation.x=Math.PI/2;wheels.push(w);} // 逐一處理組裝交通模型的項目。
    // 三角車架、座墊、把手及踏板。
    for(const [ax,ay,bx,by] of [[-.56,.32,-.14,.77],[-.14,.77,.41,.67],[.41,.67,.03,.39],[.03,.39,-.56,.32],[-.14,.77,.03,.39],[.41,.67,.56,.32]]){connect(limb(g,0x49a7a3,.037),ax,ay,0,bx,by,0);} // 逐一處理組裝交通模型的項目。
    box(.28,.07,.17,palette.ink,-.14,.81,0,g);box(.08,.06,.43,palette.ink,.43,.84,0,g); // 組裝交通模型。
    for(const z of [-.15,.15])pedals.push(box(.18,.05,.13,0x667c80,0,0,z,g)); // 逐一處理組裝交通模型的項目。
  } // 結束目前區塊。
  const hip=cycle?.89:.51,shoulder=cycle?1.19:.84; // 設定組裝交通模型所需參數。
  const torso=cyl(.15,.19,.36,color,cycle?-.03:0,(hip+shoulder)/2,0,body);if(cycle)torso.rotation.z=-.34; // 設定組裝交通模型所需參數。
  orb(.14,skin,cycle?.12:0,shoulder+.20,0,body);orb(.148,cycle?color:0x54483e,cycle?.12:0,shoulder+.27,0,body); // 組裝交通模型。
  for(const z of [-.115,.115]){ // 逐一處理組裝交通模型的項目。
    legs.push({upper:limb(body,pants,.065),lower:limb(body,pants,.052),foot:box(.19,.07,.12,shoe,0,0,z,body),z}); // 組裝交通模型。
    arms.push({upper:limb(body,color,.051),lower:limb(body,skin,.043),z:z*1.52}); // 組裝交通模型。
  } // 結束目前區塊。
  return {g,body,legs,arms,wheels,pedals,cycle}; // 回傳組裝交通模型結果。
} // 結束目前區塊。
// 二節腿部逆向幾何：腳落在踏板或步態目標位置，膝蓋自然朝前。
function bendLeg(leg,hx,hy,fx,fy,l1,l2){const dx=fx-hx,dy=fy-hy,d=Math.max(.001,Math.hypot(dx,dy)),safe=Math.min(d,l1+l2-.0001),along=(l1*l1-l2*l2+safe*safe)/(2*safe),offset=Math.sqrt(Math.max(0,l1*l1-along*along));const ux=dx/d,uy=dy/d,kx=hx+ux*along-uy*offset,ky=hy+uy*along+ux*offset;connect(leg.upper,hx,hy,leg.z,kx,ky,leg.z);connect(leg.lower,kx,ky,leg.z,fx,fy,leg.z);leg.foot.position.set(fx+.045,fy-.025,leg.z);} // 計算膝部及腳的位置。
function addTraveler(color,cycle,route,speed,phase){walkers.push({...person(color,cycle),route,speed,phase});} // 設定交通角色。
function animateTraveler(p,t){ // 更新交通角色姿態。
  const d=t*p.speed+p.phase,pos=p.route.at(d);p.g.position.set(pos.x,.39,pos.z);p.g.rotation.y=-pos.heading; // 設定更新交通角色姿態所需參數。
  if(p.cycle){ // 判斷更新交通角色姿態的條件。
    // 車輪角度=行駛距離/半徑；踏板和雙腿保持半圈相位差。
    for(const wheel of p.wheels)wheel.rotation.z=-d/.29; // 逐一處理更新交通角色姿態的項目。
    for(let i=0;i<2;i++){const a=-d*3.2+i*Math.PI,fx=.03+.13*Math.cos(a),fy=.40+.13*Math.sin(a);p.pedals[i].position.set(fx,fy-.04,p.legs[i].z);bendLeg(p.legs[i],-.14,.89,fx,fy+.03,.34,.35);const arm=p.arms[i];connect(arm.upper,.055,1.18,arm.z,.28,1.04,arm.z);connect(arm.lower,.28,1.04,arm.z,.43,.86,arm.z);} // 逐一處理更新交通角色姿態的項目。
  }else{ // 更新交通角色姿態。
    // 步長與行走距離連動，交替抬腳及擺臂，避免原地滑步。
    const a=d*2*Math.PI/.95;const bob=.025*(1-Math.cos(2*a));p.body.position.y=bob; // 設定更新交通角色姿態所需參數。
    for(let i=0;i<2;i++){const q=a+i*Math.PI,fx=.22*Math.sin(q),fy=.055+.15*Math.max(0,Math.cos(q))-bob;bendLeg(p.legs[i],0,.51,fx,fy,.29,.29);const arm=p.arms[i],ex=-.14*Math.sin(q);connect(arm.upper,0,.83,arm.z,ex,.65,arm.z);connect(arm.lower,ex,.65,arm.z,ex-.04,.48,arm.z);} // 逐一處理更新交通角色姿態的項目。
  } // 結束目前區塊。
} // 結束目前區塊。
// 可選擇顯示三條實際交通路線，便於觀察分流及圓角掉頭。
function showTrafficRoutes(visible){if(routeOverlay)routeOverlay.visible=visible;} // 切換路線顯示。
function addRouteGuide(route,color){for(let d=0;d<route.total;d+=1.65){const p=route.at(d);const mark=box(.76,.018,.075,color,p.x,.43,p.z,routeOverlay,{emissive:color,emissiveIntensity:.35});mark.rotation.y=-p.heading;mark.castShadow=false;mark.receiveShadow=false;}} // 建立路線提示。
// 優先保留正常畫質，建立失敗才改用低負載 WebGL 設定。
let harborRenderMode='尚未建立';
function createCompatibleRenderer(){
 const attempts=[];
 try{const r=new THREE.WebGLRenderer({antialias:!sceneQuality.low,failIfMajorPerformanceCaveat:false});harborRenderMode='標準';return r;}catch(e){attempts.push('標準：'+(e.message||String(e)));}
 for(const kind of ['webgl2','webgl']){
   const canvas=document.createElement('canvas');let gl;
   try{gl=canvas.getContext(kind,{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:false});if(!gl){attempts.push(kind+'：瀏覽器未提供 context');continue;}
     const r=new THREE.WebGLRenderer({canvas,context:gl,antialias:false,failIfMajorPerformanceCaveat:false});sceneQuality=qualityProfile(320,480,2,2);harborRenderMode='相容模式 '+kind;return r;
   }catch(e){attempts.push(kind+'：'+(e.message||String(e)));try{gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch{}}
 }
 throw new Error('無法建立 WebGL renderer。'+attempts.join(' | '));
}
function makeScene(){ // 建立三島場景。
  scene=new THREE.Scene();scene.background=new THREE.Color(0xcfe5e8);scene.fog=new THREE.Fog(0xcfe5e8,120,260); // 建立天空與霧。
  camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,350); // 透視攝影機。
  const nav=typeof navigator==='undefined'?{}:navigator;sceneQuality=qualityProfile(innerWidth,innerHeight,nav.hardwareConcurrency,nav.deviceMemory);renderer=createCompatibleRenderer();sizeRenderer();renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.appendChild(renderer.domElement); // 啟用柔和陰影。
  ambient=new THREE.HemisphereLight(0xffffff,0x849c99,2.0);scene.add(ambient); // 建立三島場景。
  sun=new THREE.DirectionalLight(0xfff1d5,2.5);sun.position.set(-32,50,35);sun.castShadow=true;sun.shadow.mapSize.set(sceneQuality.shadow,sceneQuality.shadow);Object.assign(sun.shadow.camera,{left:-49,right:49,top:40,bottom:-40,near:1,far:130});sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;sun.shadow.camera.updateProjectionMatrix();scene.add(sun); // 建立三島場景。
  makeNaturalWater(); // GPU 波浪、方向光高光與近似天空反射。
  natureDummy=new THREE.Object3D();makeFloatingLeaves(); // 共用實例矩陣暫存物件。
  // 三島採相同道路、步道和水岸邊界，各自的主題集中在前後兩區。
  for(let j=0;j<3;j++){ // 左、中、右島。
    const x=(j-1)*24;const theme=[0x85b49b,0xdab780,0xb4a4ce][j]; // 低彩度主題色。
    box(20,.65,20,palette.sand,x,0,0);hazard(x,0); // 方形平台與側面斜紋。
    box(19.8,.045,3.8,palette.road,x,.35,0); // 橫向交通主軸。
    for(let i=-9;i<10;i+=2)box(.8,.024,.08,0xffdc79,x+i,.39,0); // 分隔線。
    for(let i=0;i<7;i++)box(.19,.024,3.15,0xf8faf6,x+5.5+i*.35,.40,0); // 斑馬線。
    for(const side of [-1,1]){ // 道路兩側共同設計語彙。
      box(19.5,.05,1.65,0xd9cbb3,x,.36,side*2.85); // 連續人行步道。
      box(19.2,.04,5.85,theme,x,.36,side*6.7); // 主題區底色。
      box(19.4,.045,.75,0xd9cbb3,x,.40,side*9.25); // 水岸散步帶。
      deckRail(x,side*9.73,18.7); // 防止視覺上出現無邊界的水岸。
      for(const a of [-8,8]){tree(x+a,side*7.5,j===2||(j===1&&a>0));lamp(x+a,side*4.05);} // 植栽與照明留在人行帶之外。
    } // 共通配置完成。
    paving(x,6.65,8.8,4.5); // 前側低矮廣場，保留預設視角的開闊感。
    if(j===0){ // 森活島：水景與自然休憩。
      fountain(x,6.65);bench(x-3.2,6.7);bench(x+3.2,6.7); // 公園水景與座椅。
      for(const a of [-3.6,0,3.6])tree(x+a,-6.7); // 後側小樹林。
      paving(x,-4.45,8.5,1.2);planter(x-5.4,5.1);planter(x+5.4,5.1); // 花圃及林間步道。
    }else if(j===1){ // 樂活島：街屋與生活廣場。
      building(x-3.1,-6.65,3.7,4.4,3.1,0xe3c4a1);building(x+2.5,-6.65,3.6,3.5,3.3,0xeee0c5); // 後方建築群。
      pavilion(x,6.6,0x9eac98);bench(x-3.35,6.8);bench(x+3.35,6.8); // 公共休憩亭。
      planter(x-5.6,5.1);planter(x+5.6,5.1); // 廣場兩側花圃。
    }else{ // 藝文島：紫色樹冠與公共藝術。
      artPiece(x,-6.45);paving(x,-6.45,6.2,4.5); // 後側地標廣場。
      for(const a of [-2.3,0,2.3]){if(typeof registerPlayerObstacle==='function')registerPlayerObstacle(x+a,6.6,1.26,1.26);cyl(.53,.63,.22,0xe4dac8,x+a,.51,6.6);orb(.53,a===0?0xe0bb68:0xb69bce,x+a,1.13,6.6);} // 前側雕塑展區。
      bench(x-4.2,8.1);bench(x+4.2,8.1);planter(x-5.6,5.1,true);planter(x+5.6,5.1,true); // 座椅及紫色花圃。
    } // 各島主題完成。
    const glow=new THREE.PointLight(0xffce87,0,16,2);glow.position.set(x+4,4,5);scene.add(glow);nightLights.push(glow); // 夜景柔和區域照明。
    sign(['森活島','樂活島','藝文島'][j],x,8.95,['#527b60','#9c7139','#765c9d'][j]); // 地面導覽標記。
    // 交通角色統一在三座平台與橋梁完成後配置。
  } // 三座平台完成。
  bridge(-12);bridge(12); // 串接三島。
  // 橋端小型導引燈，不占用原本交通路線。
  for(const x of [-13.7,-10.3,10.3,13.7])for(const z of [-3.62,3.62]){const m=box(.15,.10,.15,0xffe5ab,x,1.19,z,scene,{emissive:0xffbd69,emissiveIntensity:0});bridgeLamps.push(m);} // 逐一處理建立三島場景的項目。
  // 三條獨立封閉路線均位於實際道路或人行道範圍內。
  const cycleRoute=capsuleRoute(-32,32,0,.85),north=capsuleRoute(-32,32,-2.85,.29),south=capsuleRoute(-32,32,2.85,.29); // 設定建立三島場景所需參數。
  // 同一路線使用相同速度及等距起點，避免追撞或重疊。
  [0x397f9c,0xe19353,0x9577b5].forEach((c,i)=>addTraveler(c,true,cycleRoute,2.25,cycleRoute.total*i/3)); // 建立三島場景。
  [0xcf806c,0x5696a7,0xb18ad4].forEach((c,i)=>addTraveler(c,false,south,1.05,south.total*i/3)); // 建立三島場景。
  [0x6e9b72,0xd7a355].forEach((c,i)=>addTraveler(c,false,north,.95,north.total*(i+.25)/2)); // 建立三島場景。
  routeOverlay=new THREE.Group();scene.add(routeOverlay);addRouteGuide(cycleRoute,0x4cbfc0);addRouteGuide(north,0xe4ab62);addRouteGuide(south,0xe4ab62);showTrafficRoutes(false); // 建立三島場景。
  lightCurrent={...LIGHT_PRESETS.day};lightStart={...lightCurrent};lightTarget={...lightCurrent};applyLighting(lightCurrent); // 初始白晝。
} // 結束目前區塊。
// 四種環境參數：低角度暖光、高角度日光、夕照及冷色月光。
const LIGHT_PRESETS={ // 設定建立三島場景所需參數。
  sunrise:{sky:0xf3c6ab,ground:0xa38b84,hemi:0xffe1c4,sunColor:0xffbe83,water:0x84aabd,ripple:0xffdfc4,ambient:1.42,direct:2.05,exposure:1.10,x:-54,y:19,z:-22,lamp:.48,window:.38,area:5,shine:.45}, // 建立三島場景。
  day:{sky:0xcfe5e8,ground:0x849c99,hemi:0xffffff,sunColor:0xfff1d5,water:0x79b9cc,ripple:0xc3ebef,ambient:2,direct:2.5,exposure:1.12,x:-32,y:50,z:35,lamp:0,window:0,area:0,shine:.5}, // 建立三島場景。
  sunset:{sky:0xe9ac91,ground:0x827587,hemi:0xffd2b3,sunColor:0xffac69,water:0x748ea8,ripple:0xffc99a,ambient:1.15,direct:2.1,exposure:1.08,x:55,y:17,z:28,lamp:1.2,window:.85,area:12,shine:.42}, // 建立三島場景。
  night:{sky:0x21334f,ground:0x42516d,hemi:0xadc7ed,sunColor:0xadc4fa,water:0x355e7f,ripple:0x91bddb,ambient:.67,direct:.48,exposure:1.12,x:24,y:49,z:-39,lamp:2.5,window:1.65,area:26,shine:.29} // 建立三島場景。
}; // 結束目前區塊。
const LIGHT_ORDER=['sunrise','day','sunset','night']; // 設定建立三島場景所需參數。
const LIGHT_LABELS={sunrise:'日出 06:00',day:'白晝 12:00',sunset:'黃昏 18:00',night:'夜晚 00:00'}; // 設定建立三島場景所需參數。
const COLOR_KEYS=new Set(['sky','ground','hemi','sunColor','water','ripple']); // 設定建立三島場景所需參數。
function blendHex(a,b,t){let n=0;for(const shift of [16,8,0])n|=Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t)<<shift;return n;} // 混合色彩。
function blendLighting(a,b,t){const out={};for(const k of Object.keys(a))out[k]=COLOR_KEYS.has(k)?blendHex(a[k],b[k],t):a[k]+(b[k]-a[k])*t;return out;} // 混合光影。
function smoothLight(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);} // 平滑插值。
function applyLighting(p){ // 同步時段光影。
  scene.background.setHex(p.sky);scene.fog.color.setHex(p.sky); // 同步時段光影。
  ambient.color.setHex(p.hemi);if(ambient.groundColor)ambient.groundColor.setHex(p.ground);ambient.intensity=p.ambient; // 同步時段光影。
  sun.color.setHex(p.sunColor);sun.intensity=p.direct;sun.position.set(p.x,p.y,p.z);renderer.toneMappingExposure=p.exposure; // 同步時段光影。
  water.material.color.setHex(p.water); // 同步時段光影。
  waterUniforms.sky.value.setHex(p.sky); // 近似天空反射跟隨四時段。
  waterUniforms.reflectivity.value=.16+.12*p.shine; // 同步時段光影。
  for(const f of fountains){f.drops.material.color.setHex(p.ripple);for(const ring of f.rings)ring.material.color.setHex(p.ripple);} // 逐一處理同步時段光影的項目。
  for(const {r} of ripples)r.material.color.setHex(p.ripple); // 逐一處理同步時段光影的項目。
  for(const m of [...lamps,...bridgeLamps])m.material.emissiveIntensity=p.lamp; // 逐一處理同步時段光影的項目。
  for(const m of windows)m.material.emissiveIntensity=p.window; // 逐一處理同步時段光影的項目。
  for(const l of nightLights)l.intensity=p.area; // 逐一處理同步時段光影的項目。
} // 結束目前區塊。
// 手動模式使用目前的光線作為起點，因此快速切換也不會突然跳色。
function selectLighting(mode,instant=false){if(!LIGHT_PRESETS[mode])return;lightAuto=false;lightStart={...lightCurrent};lightTarget={...LIGHT_PRESETS[mode]};lightProgress=instant?1:0;if(instant){lightCurrent={...lightTarget};applyLighting(lightCurrent);}} // 選擇時段。
function setNight(night){selectLighting(night?'night':'day',true);} // 保留第三階段測試相容介面。
function setAutoLighting(on,mode='day'){lightAuto=on;lightStart={...lightCurrent};lightProgress=0;if(on){lightPhase=Math.max(0,LIGHT_ORDER.indexOf(mode));}else{lightTarget={...lightCurrent};lightProgress=1;}} // 設定自動光影。
// 一個展示日為 96 秒（每段 24 秒）；不是即時天文模擬。
function updateLighting(dt,paused=false){if(paused)return; // 更新時段光影。
  if(lightAuto){lightPhase=(lightPhase+dt/24)%4;const i=Math.floor(lightPhase);const target=blendLighting(LIGHT_PRESETS[LIGHT_ORDER[i]],LIGHT_PRESETS[LIGHT_ORDER[(i+1)%4]],smoothLight(lightPhase-i));lightProgress=Math.min(1,lightProgress+dt/1.8);lightCurrent=blendLighting(lightStart,target,smoothLight(lightProgress));} // 判斷更新時段光影的條件。
  else if(lightProgress<1){lightProgress=Math.min(1,lightProgress+dt/1.8);lightCurrent=blendLighting(lightStart,lightTarget,smoothLight(lightProgress));} // 更新時段光影。
  else return; // 更新時段光影。
  applyLighting(lightCurrent); // 更新時段光影。
} // 結束目前區塊。
function autoTimeLabel(){const minutes=Math.round((360+lightPhase*360)%1440)%1440;return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');} // 顯示時間。
// 水面：兩組低幅度波浪使用相同數學式，GPU 計算表面與法線，CPU 只取樣漂浮物。
function waveAt(x,z,t){return .055*Math.sin(.52*x+.34*z-1.05*t)+.035*Math.sin(-.25*x+.72*z+.78*t);} // 計算水面高度。
function makeNaturalWater(){ // 建立水面著色器。
  waterUniforms.time={value:0};waterUniforms.sky={value:new THREE.Color(0xcfe5e8)};waterUniforms.reflectivity={value:.22}; // 建立水面著色器。
  const material=new THREE.MeshStandardMaterial({color:0x79b9cc,roughness:.30,metalness:.08}); // 設定建立水面著色器所需參數。
  // 保留 Three.js 原有光照與陰影管線，只注入波形及近似 Fresnel 天空反射。
  material.onBeforeCompile=shader=>{ // 建立水面著色器。
    shader.uniforms.harborTime=waterUniforms.time;shader.uniforms.harborSky=waterUniforms.sky;shader.uniforms.harborReflectivity=waterUniforms.reflectivity; // 建立水面著色器。
    shader.vertexShader='uniform float harborTime;\n'+shader.vertexShader; // 建立水面著色器。
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec2 hq=vec2(position.x,-position.y);
      float ha=0.52*hq.x+0.34*hq.y-1.05*harborTime;
      float hb=-0.25*hq.x+0.72*hq.y+0.78*harborTime;
      float hdx=0.055*0.52*cos(ha)-0.035*0.25*cos(hb);
      float hdz=0.055*0.34*cos(ha)+0.035*0.72*cos(hb);
      objectNormal=normalize(vec3(-hdx,hdz,1.0));`);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.z+=0.055*sin(ha)+0.035*sin(hb);`);
    shader.fragmentShader='uniform vec3 harborSky;\nuniform float harborReflectivity;\n'+shader.fragmentShader; // 建立水面著色器。
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float hf=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
      outgoingLight=mix(outgoingLight,harborSky,harborReflectivity*(0.25+0.75*hf));
      #include <opaque_fragment>`);
  }; // 結束目前區塊。
  // 水域中央使用足夠細分的網格；原場景 220×200 的範圍保持不變。
  water=new THREE.Mesh(new THREE.PlaneGeometry(220,200,sceneQuality.waterX,sceneQuality.waterY),material);water.rotation.x=-Math.PI/2;water.position.set(0,WATER_BASE,0);water.receiveShadow=true;water.castShadow=false;scene.add(water); // 建立水面著色器。
  // 水面短波紋僅在開放水域，避免穿入平台及橋梁。
  for(let i=0;i<48;i++){ // 逐一處理建立水面著色器的項目。
    const x=Math.sin(i*12.9898)*47,z=(i%2?1:-1)*(12+Math.abs(Math.cos(i*78.233))*17); // 設定建立水面著色器所需參數。
    const r=box(.85+(i%4)*.38,.012,.035,0xc3ebef,x,WATER_BASE,z,scene,{transparent:true,opacity:.22,depthWrite:false}); // 設定建立水面著色器所需參數。
    r.castShadow=false;r.receiveShadow=false;ripples.push({r,x,z,phase:i*.83}); // 建立水面著色器。
  } // 結束目前區塊。
} // 結束目前區塊。
// 24 片漂浮葉，以單一 InstancedMesh 繪製；全部活動範圍位於島外水域。
function makeFloatingLeaves(){ // 建立漂浮葉片。
  const material=new THREE.MeshStandardMaterial({color:0xc9bb78,roughness:.85}); // 設定建立漂浮葉片所需參數。
  floatingLeaves=new THREE.InstancedMesh(cachedGeometry('IcosahedronGeometry',[1,0]),material,24); // 建立漂浮葉片。
  floatingLeaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);floatingLeaves.frustumCulled=false;scene.add(floatingLeaves); // 建立漂浮葉片。
} // 結束目前區塊。
// 森活島噴泉：48 個循環水滴與 3 個擴散水環，固定粒子數、共用材質。
function makeFountainEffects(x,z){ // 建立水滴及水環。
  const drops=new THREE.InstancedMesh(cachedGeometry('IcosahedronGeometry',[1,0]),new THREE.MeshStandardMaterial({color:0xc3ebef,roughness:.22,emissive:0x376877,emissiveIntensity:.15}),48); // 設定建立水滴及水環所需參數。
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);drops.frustumCulled=false;scene.add(drops); // 建立水滴及水環。
  const rings=[];for(let i=0;i<3;i++){ // 設定建立水滴及水環所需參數。
    const r=new THREE.Mesh(cachedGeometry('TorusGeometry',[1,.012,5,48]),new THREE.MeshBasicMaterial({color:0xc3ebef,transparent:true,opacity:.3,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(x,.686,z);scene.add(r);rings.push(r); // 設定建立水滴及水環所需參數。
  } // 結束目前區塊。
  fountains.push({x,z,drops,rings}); // 建立水滴及水環。
} // 結束目前區塊。
function leafPose(i,t){const a=i*2.399963,side=i%2?1:-1;const x=Math.sin(a)*42+Math.sin(t*.14+a)*2.0,z=side*(13+Math.abs(Math.cos(a))*11)+Math.cos(t*.18+a)*.85;return {x,z,y:WATER_BASE+waveAt(x,z,t)+.035,angle:a+Math.sin(t*.23+a)*.45};} // 計算葉片姿態。
function dropPose(i,t){const u=(t/1.45+i/48)%1,angle=i*2.399963;const radius=.12+.78*u;return {x:Math.cos(angle)*radius,z:Math.sin(angle)*radius,y:1.46+4.2*u*(1-u)-.77*u,size:.035+.022*Math.sin(Math.PI*u)};} // 計算水滴姿態。
function animateNature(t){ // 更新自然動畫。
  waterUniforms.time.value=t; // 更新自然動畫。
  for(const p of windPlants){const gust=.78+.22*Math.sin(t*.36+p.phase*.4);p.g.rotation.z=p.strength*gust*Math.sin(t*1.15+p.phase);p.g.rotation.x=p.strength*.55*Math.cos(t*.83+p.phase);} // 逐一處理更新自然動畫的項目。
  for(const {r,x,z,phase} of ripples){const px=x+Math.sin(t*.65+phase)*.38,pz=z+Math.cos(t*.48+phase)*.13;r.position.set(px,WATER_BASE+waveAt(px,pz,t)+.035,pz);r.material.opacity=(lightCurrent?.shine??.5)*(.25+.20*Math.sin(t+phase));} // 逐一處理更新自然動畫的項目。
  for(let i=0;i<24;i++){const p=leafPose(i,t);natureDummy.position.set(p.x,p.y,p.z);natureDummy.rotation.set(.09*Math.sin(t+i),p.angle,.08*Math.cos(t+i));natureDummy.scale.set(.23,.025,.11);natureDummy.updateMatrix();floatingLeaves.setMatrixAt(i,natureDummy.matrix);}floatingLeaves.instanceMatrix.needsUpdate=true; // 逐一處理更新自然動畫的項目。
  for(const f of fountains){for(let i=0;i<48;i++){const p=dropPose(i,t);natureDummy.position.set(f.x+p.x,p.y,f.z+p.z);natureDummy.rotation.set(0,0,0);natureDummy.scale.set(p.size,p.size*1.5,p.size);natureDummy.updateMatrix();f.drops.setMatrixAt(i,natureDummy.matrix);}f.drops.instanceMatrix.needsUpdate=true; // 逐一處理更新自然動畫的項目。
    for(let i=0;i<3;i++){const u=(t*.68+i/3)%1;const r=f.rings[i],radius=.19+.90*u;r.scale.set(radius,radius,1);r.material.opacity=.38*Math.sin(Math.PI*u);} // 逐一處理更新自然動畫的項目。
  } // 結束目前區塊。
} // 結束目前區塊。
// 交通與自然動畫共用 p5.js 的 elapsed 時間；暫停時所有動作同步停止。
function animateScene(t){for(const p of walkers)animateTraveler(p,typeof playerTrafficTime==='function'?playerTrafficTime(p,t):t);animateNature(t);} // 更新場景動畫。

