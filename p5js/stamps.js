

// 五個集章點：以三島座標及獨立平面地圖提供相同題目。
const STAMP_SITES=[
 {name:'森活水景',xyz:[-24,2.9,6.65],map:[18,72],q:'噴泉每分鐘循環 12 公升水，5 分鐘共循環多少公升？',opts:['17 公升','48 公升','60 公升','72 公升'],answer:2,why:'12 × 5 = 60 公升。'},
 {name:'森活樹林',xyz:[-24,3.5,-6.7],map:[18,27],q:'樹林有 24 棵樹，其中 1/4 是紫色樹，共有幾棵紫色樹？',opts:['6 棵','8 棵','12 棵','18 棵'],answer:0,why:'24 ÷ 4 = 6 棵。'},
 {name:'樂活街屋',xyz:[-3.1,5.4,-6.65],map:[50,27],q:'一塊長 8 公尺、寬 5 公尺的廣場，面積是多少平方公尺？',opts:['13','26','35','40'],answer:3,why:'長 × 寬 = 8 × 5 = 40 平方公尺。'},
 {name:'通行橋',xyz:[12,1.75,0],map:[66,50],q:'自行車以每分鐘 120 公尺的速度行進，3 分鐘走了多少公尺？',opts:['240','360','420','480'],answer:1,why:'120 × 3 = 360 公尺。'},
 {name:'藝文廣場',xyz:[24,2.1,6.6],map:[82,72],q:'藝文活動原有 80 位參加者，增加 25% 後共有多少位？',opts:['85 位','95 位','100 位','105 位'],answer:2,why:'80 × 25% = 20，80 + 20 = 100 位。'}
];
// 進度只記錄答對的點；與原有永續導覽及證書分開。
const STAMP_KEY='harbor-math-stamps-v1';
const stampEl=id=>document.getElementById(id);
let stampDone=new Set(),stampCurrent=0,stampVector=null,stampLast=0,stampReturn=null;
try{const saved=JSON.parse(localStorage.getItem(STAMP_KEY)||'[]');if(Array.isArray(saved))stampDone=new Set(saved.filter(n=>Number.isInteger(n)&&n>=0&&n<5));}catch(e){}
function stampSave(){try{localStorage.setItem(STAMP_KEY,JSON.stringify([...stampDone]));}catch(e){}}
function stampRender(){stampEl('stamp-count').textContent=stampDone.size+'/5';stampEl('stamp-complete').hidden=stampDone.size!==5;for(let i=0;i<5;i++){const done=stampDone.has(i),site=STAMP_SITES[i];const check=stampEl('stamp-check-'+i);check.textContent=done?'✓':String(i+1);check.classList.toggle('done',done);check.setAttribute('aria-label',site.name+(done?'已答對':'尚未答對'));for(const prefix of ['stamp-map-','stamp-world-']){const b=stampEl(prefix+i);b.classList.toggle('done',done);b.textContent=done?'✓':String(i+1);b.setAttribute('aria-label',`${i+1} ${site.name}，${done?'已答對':'尚未答對'}`);}}}
function stampShow(i){clearInputs();stampCurrent=i;stampReturn=document.activeElement;const site=STAMP_SITES[i],done=stampDone.has(i);stampEl('stamp-title').textContent=`第 ${i+1} 站｜${site.name}`;stampEl('stamp-question').textContent=site.q;const feedback=stampEl('stamp-feedback');feedback.textContent=done?'✓ 已完成！'+site.why:'';feedback.className=done?'right':'';stampEl('stamp-back').hidden=!done;const options=stampEl('stamp-options');options.replaceChildren();site.opts.forEach((option,j)=>{const b=document.createElement('button');b.type='button';b.textContent='ABCD'[j]+'. '+option;b.disabled=done;b.classList.toggle('right',done&&j===site.answer);b.onclick=()=>stampAnswer(j,b);options.append(b);});const d=stampEl('stamp-dialog');if(!d.open)d.showModal();}
function stampAnswer(j,b){if(stampDone.has(stampCurrent))return;const site=STAMP_SITES[stampCurrent],feedback=stampEl('stamp-feedback');if(j!==site.answer){b.classList.add('wrong');b.textContent='✗ '+'ABCD'[j]+'. '+site.opts[j];feedback.className='wrong';feedback.textContent='✗ 答錯了，再試一次！';return;}stampDone.add(stampCurrent);stampSave();stampRender();b.classList.add('right');feedback.className='right';feedback.textContent='✓ 答對了！'+site.why+(stampDone.size===5?' 恭喜，全部集章完成！':'');for(const option of stampEl('stamp-options').children)option.disabled=true;stampEl('stamp-back').hidden=false;stampEl('stamp-back').focus();}
// DOM 地標不增加 WebGL 模型數量；每 100 毫秒重新投影。
function stampProject(){const now=performance.now();if(now-stampLast<100)return;stampLast=now;const available=typeof THREE!=='undefined'&&typeof renderer!=='undefined'&&renderer&&camera&&!sceneUnavailable&&!guideOpen&&(stampEl('stamp-map-panel').open||viewMode==='follow');const r=available?renderer.domElement.getBoundingClientRect():null;const panel=stampEl('mainPanel').getBoundingClientRect(),status=stampEl('status').getBoundingClientRect();const used=[];for(let i=0;i<5;i++){const b=stampEl('stamp-world-'+i);if(!available){b.hidden=true;continue;}stampVector=stampVector||new THREE.Vector3();const p=stampVector.set(...STAMP_SITES[i].xyz).project(camera);const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;const overlaps=a=>x+20>a.left&&x-20<a.right&&y+20>a.top&&y-20<a.bottom;const visible=Number.isFinite(x)&&Number.isFinite(y)&&p.z>=-1&&p.z<=1&&x>r.left+22&&x<r.right-22&&y>r.top+22&&y<r.bottom-22&&!overlaps(panel)&&!overlaps(status)&&!used.some(a=>Math.hypot(x-a.x,y-a.y)<42);b.hidden=!visible;if(visible){b.style.left=x+'px';b.style.top=y+'px';used.push({x,y});}}}
// 不依賴 Three.js 或 p5.js，初始化失敗仍能完成數學集章。
for(let i=0;i<5;i++){const site=STAMP_SITES[i],check=document.createElement('span');check.id='stamp-check-'+i;stampEl('stamp-checks').append(check);for(const [prefix,parent] of [['stamp-map-','stamp-map'],['stamp-world-','stamp-world-pins']]){const b=document.createElement('button');b.type='button';b.id=prefix+i;b.className='stamp-pin'+(parent==='stamp-world-pins'?' stamp-world':'');if(parent==='stamp-map'){b.style.left=site.map[0]+'%';b.style.top=site.map[1]+'%';}else b.hidden=true;b.onclick=()=>stampShow(i);stampEl(parent).append(b);}}
stampEl('stamp-close').onclick=stampEl('stamp-back').onclick=()=>stampEl('stamp-dialog').close();stampEl('stamp-dialog').addEventListener('close',()=>stampReturn?.focus());stampEl('stamp-reset').onclick=()=>{if(confirm('確定重新開始五個數學集章點？')){stampDone.clear();stampSave();stampRender();}};stampRender();
// 獨立定時器讓暫停場景及 WebGL 備援時的地標狀態也能同步。
setInterval(stampProject,100);

