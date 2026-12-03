
// 第八階段：以原生 HTML 控制項提供低負擔操作與學習紀念證書。
const UX_SEEN='harbor-help-seen-v1',UX_MOTION='harbor-reduced-motion-v1';
let uxReduced=false,uxInitialized=false;
const uxEl=id=>document.getElementById(id);
function uxRead(key){try{return localStorage.getItem(key)}catch{return null}}
function uxWrite(key,value){try{localStorage.setItem(key,value)}catch{}}
function uxComplete(){return guideProgress.visited.length===6&&guideProgress.passed.length===3;}
function uxRefresh(){uxEl('mini-progress').textContent=`學習 ${guideProgress.visited.length+guideProgress.passed.length}/9`;uxEl('certificate-open').disabled=!uxComplete();if(!uxComplete()&&uxEl('certificate-dialog').open)uxEl('certificate-dialog').close();}
function uxMotion(on){uxReduced=!!on;uxEl('reduce-motion').setAttribute('aria-pressed',String(uxReduced));uxWrite(UX_MOTION,String(uxReduced));if(uxReduced&&!sceneUnavailable){if(!paused)uxEl('pause').click();if(viewMode==='cinema')selectView('overview',true);if(autoMode)chooseLight(LIGHT_ORDER[Math.round(lightPhase)%4]);if(transition)transition=null;selectLighting(currentMode,true);}}
function uxOpenCertificate(){if(!uxComplete())return false;uxEl('certificate-date').textContent='證書產生日期：'+new Date().toLocaleDateString('zh-TW');uxEl('certificate-dialog').showModal();return true;}
function initUX(){if(uxInitialized)return;uxInitialized=true;const help=uxEl('help-dialog'),cert=uxEl('certificate-dialog');
 uxEl('help-open').onclick=()=>{clearInputs();help.showModal()};uxEl('help-close').onclick=()=>help.close();uxEl('help-start').onclick=()=>{help.close();setGuideOpen(true);uxEl('guide-close').focus()};help.addEventListener('close',()=>uxWrite(UX_SEEN,'1'));
 uxEl('certificate-open').onclick=uxOpenCertificate;uxEl('certificate-close').onclick=()=>cert.close();uxEl('certificate-print').onclick=()=>{if(uxComplete()&&cert.open)window.print()};
 for(const [id,dx,dy] of [['turn-left',-42,0],['turn-right',42,0],['tilt-up',0,-32],['tilt-down',0,32]])uxEl(id).onclick=()=>dragView(dx,dy);
 uxEl('zoom-in').onclick=()=>zoomView(-8);uxEl('zoom-out').onclick=()=>zoomView(8);
 // 原生按鈕可用 Enter / Space，為觸控長按提供單步替代。
 for(const dir of ['forward','back','left','right'])uxEl('move-'+dir).onclick=e=>{if(e.detail===0&&viewMode==='walk'&&!transition){const key='ux-'+dir;heldTouch.set(key,dir);moveWalk(.15);heldTouch.delete(key)}};
 uxEl('reduce-motion').onclick=()=>uxMotion(!uxReduced);const saved=uxRead(UX_MOTION);if(saved==='true'||(saved===null&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))uxMotion(true);
 const canvas=renderer?.domElement;if(canvas&&!sceneUnavailable){canvas.tabIndex=0;canvas.setAttribute('aria-label','三島城市 3D 畫布；可使用場景設定按鈕或第一人稱方向鍵操作');canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}));}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!help.open&&!cert.open&&guideOpen){setGuideOpen(false);uxEl('guide-toggle').focus()}});
 uxRefresh();if(uxRead(UX_SEEN)!=='1')help.showModal();
}

