
// 額外玩家模式：使用離散地圖尋路、保守碰撞半徑及固定模型，無需新函式庫。
const PLAYER_RADIUS=.65, PLAYER_STEP=.5;
let player=null,playerMode=false,playerPath=[],playerTravel=0;
const playerObstacles=[];
// 使用與場景配置一致的水平矩形；將樹冠及裝飾物也納入保守範圍。
function registerPlayerObstacle(x,z,w,d){playerObstacles.push({x,z,w,d});}
function playerStaticOK(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const island=[-24,0,24].some(c=>Math.abs(x-c)<=10-PLAYER_RADIUS&&Math.abs(z)<=10-PLAYER_RADIUS);
  const bridge=[-12,12].some(c=>Math.abs(x-c)<=2.2+PLAYER_RADIUS&&Math.abs(z)<=3.45-PLAYER_RADIUS);
  return (island||bridge)&&!playerObstacles.some(o=>Math.abs(x-o.x)<o.w/2+PLAYER_RADIUS&&Math.abs(z-o.z)<o.d/2+PLAYER_RADIUS);
}
// 每一小段都檢查，防止低幀率或斜向插值穿越障礙。
function playerSegmentOK(a,b){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.10));for(let i=0;i<=n;i++)if(!playerStaticOK(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;}
function playerDynamicOK(x,z){return walkers.every(p=>Math.hypot(x-p.g.position.x,z-p.g.position.z)>=PLAYER_RADIUS+(p.cycle?.78:.30));}
// 四鄰接 BFS：固定網格、有限搜尋範圍，禁止斜穿角落。
function playerFindPath(start,end){
  if(!playerStaticOK(end.x,end.z))return null;
  // 鄰近網格若碰到障礙，尋找可從實際點安全抵達的替代節點。
  const snap=p=>{const x=Math.round(p.x/PLAYER_STEP)*PLAYER_STEP,z=Math.round(p.z/PLAYER_STEP)*PLAYER_STEP,c=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q={x:x+i*PLAYER_STEP,z:z+j*PLAYER_STEP};if(playerSegmentOK(p,q))c.push(q)}c.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));return c[0]};
  const a=snap(start),b=snap(end),key=p=>`${p.x},${p.z}`;
  if(!a||!b)return null;
  const queue=[a],prev=new Map([[key(a),null]]);let found=false;
  for(let i=0;i<queue.length;i++){const p=queue[i];if(key(p)===key(b)){found=true;break;}for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const q={x:p.x+dx,z:p.z+dz},k=key(q);if(prev.has(k)||!playerSegmentOK(p,q))continue;prev.set(k,p);queue.push(q);}}
  if(!found)return null;const path=[end];let p=b;while(p){path.push(p);p=prev.get(key(p));}return path.reverse();
}
function playerMessage(msg){const el=document.getElementById('player-status');if(el.textContent!==msg)el.textContent=msg;}
function playerGoal(x,z){if(!player||!playerMode)return false;const path=playerFindPath(player.g.position,{x,z});if(!path){playerPath=[];playerMessage('此位置不可通行，請選擇平台或橋面上的空地。');return false;}playerPath=path;playerMessage(player.name+'：前往選定位置');renderDirty=true;return true;}
// 模型建立一次，變更造型時只更新專用材質及可見性。
function createPlayer(){
  const g=new THREE.Group();scene.add(g);g.position.set(-24,.40,4.25);
  const shirt=box(.38,.39,.27,0x548d9b,0,.70,0,g,{roughness:.81});
  const hair=orb(.19,0x4d382a,0,1.13,0,g,{roughness:.81});
  orb(.17,0xe8bd98,.035,1.00,0,g);
  const legs=[],arms=[];for(const z of [-.115,.115]){legs.push(box(.12,.41,.13,0x394e5e,0,.28,z,g));arms.push(box(.12,.34,.11,0xe8bd98,0,.68,z*2.1,g));}
  const hat=new THREE.Group();g.add(hat);cyl(.24,.24,.045,0x426859,0,1.20,0,hat);cyl(.16,.19,.15,0x426859,0,1.29,0,hat);
  const pack=box(.18,.34,.32,0xc29b62,-.24,.73,0,g);
  const pet=new THREE.Group();g.add(pet);pet.position.set(0,.12,.43);box(.25,.20,.15,0xc3915e,0,.07,0,pet);orb(.12,0xc3915e,.13,.18,0,pet);for(const z of [-.07,.07])orb(.045,0x815b3b,.13,.28,z,pet);
  player={g,shirt,hair,hat,pack,pet,legs,arms,name:'探索者'};g.visible=false;
}
function playerApply(){if(!player)return;const el=id=>document.getElementById(id);player.name=el('player-name').value.trim().slice(0,20)||'探索者';for(const [id,m] of [['player-shirt',player.shirt],['player-hair',player.hair]]){const value=el(id).value;if(/^#[0-9a-f]{6}$/i.test(value))m.material.color.setHex(parseInt(value.slice(1),16));}player.hat.visible=el('player-hat').checked;player.pack.visible=el('player-pack').checked;player.pet.visible=el('player-pet').checked;if(!playerMode&&!playerDynamicOK(player.g.position.x,player.g.position.z))player.g.position.set(-24,.40,4.25);playerMode=true;player.g.visible=true;renderDirty=true;playerMessage(player.name+'：點擊地面移動，拖曳仍可旋轉視角。');el('player-toggle').setAttribute('aria-pressed','true');}
function playerToggle(){if(!player)return;if(!playerMode){playerApply();return;}playerMode=false;player.g.visible=false;playerPath=[];if(viewMode==='follow')selectView('overview');renderDirty=true;document.getElementById('player-toggle').setAttribute('aria-pressed','false');playerMessage('玩家模式已關閉。');}
// NPC 遇玩家時暫停前進，避免自行車或行人直接穿過角色；離開後繼續原路線。
function playerTrafficTime(p,t){if(!playerMode){p.playerLast=t;return t-(p.playerDelay||0);}const dt=Math.max(0,t-(p.playerLast??t));p.playerLast=t;const delay=p.playerDelay||0;const pos=p.route.at((t-delay)*p.speed+p.phase);if(Math.hypot(pos.x-player.g.position.x,pos.z-player.g.position.z)<PLAYER_RADIUS+(p.cycle?.78:.30))p.playerDelay=delay+dt;return t-(p.playerDelay||0);}
function updatePlayer(dt){if(!playerMode||!player)return;if(viewMode==='follow'&&moveControlledPlayer(dt))return;if(!playerPath.length){for(const limb of [...player.legs,...player.arms])limb.rotation.z=0;return;}const pos=player.g.position;let budget=2.25*dt,moved=false;while(budget>1e-6&&playerPath.length){const q=playerPath[0],d=Math.hypot(q.x-pos.x,q.z-pos.z);if(d<1e-6){playerPath.shift();continue;}const s=Math.min(budget,d,.10),next={x:pos.x+(q.x-pos.x)*s/d,z:pos.z+(q.z-pos.z)*s/d};if(!playerSegmentOK(pos,next)||!playerDynamicOK(next.x,next.z)){playerMessage(player.name+'：等待行人或自行車通過。');break;}player.g.rotation.y=-Math.atan2(q.z-pos.z,q.x-pos.x);pos.set(next.x,.40,next.z);budget-=s;playerTravel+=s;moved=true;if(s>=d-1e-6)playerPath.shift();}for(let i=0;i<2;i++){const a=moved?Math.sin(playerTravel*10+i*Math.PI)*.36:0;player.legs[i].rotation.z=a;player.arms[i].rotation.z=-a;}if(moved)renderDirty=true;if(!playerPath.length){for(const limb of [...player.legs,...player.arms])limb.rotation.z=0;playerMessage(player.name+'：已抵達。');}}
// 短點擊才尋路；雙指與拖曳保留原攝影機操作。射線和地面高度求交。
function initPlayer(){createPlayer();const el=renderer.domElement,press=new Map();document.getElementById('player-apply').onclick=playerApply;document.getElementById('player-toggle').onclick=playerToggle;
  for(const [id,x,z] of [['player-forest',-24,4.25],['player-living',0,4],['player-art',24,4]])document.getElementById(id).onclick=()=>playerGoal(x,z);
  el.addEventListener('pointerdown',e=>{if(press.size)for(const p of press.values())p.invalid=true;press.set(e.pointerId,{x:e.clientX,y:e.clientY,invalid:press.size>0||e.button!==0});});
  el.addEventListener('pointermove',e=>{const p=press.get(e.pointerId);if(p&&Math.hypot(p.x-e.clientX,p.y-e.clientY)>7)p.invalid=true;});
  el.addEventListener('pointerup',e=>{const p=press.get(e.pointerId);press.delete(e.pointerId);if(!p||p.invalid||!playerMode||viewMode==='walk'||!THREE.Raycaster)return;const r=el.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);const dy=ray.ray.direction.y;if(Math.abs(dy)<1e-6)return;const t=(.40-ray.ray.origin.y)/dy;if(t>0)playerGoal(ray.ray.origin.x+t*ray.ray.direction.x,ray.ray.origin.z+t*ray.ray.direction.z);});
  for(const event of ['pointercancel','lostpointercapture'])el.addEventListener(event,e=>press.delete(e.pointerId));
}

