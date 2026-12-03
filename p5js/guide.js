
// 第七階段：情境探索、形成性評量與本機學習紀錄。
// 地標座標對應 scene.js 的實際物件；知識卡區分模型呈現與真實城市原理。
const GUIDE_SITES=[
 {id:'forest-pool',island:'forest',title:'循環水景',xyz:[-24,2.9,6.65],idea:'水資源',observe:'觀察中央噴泉的水滴與擴散水環。',knowledge:'真實噴泉若採循環供水，可減少持續取用新水的需求，但仍需補充蒸發損失、清潔與用電。本模型只有水滴動畫，未模擬用水量。',task:'想一想：如何維護公共噴泉，讓水景兼顧衛生及節水？'},
 {id:'forest-trees',island:'forest',title:'城市小樹林',xyz:[-24,3.5,-6.7],idea:'都市綠化',observe:'找到島後方樹林與微風吹動的樹冠。',knowledge:'樹冠可提供遮蔭，植物蒸散在適合條件下有助降低局部熱負荷。真實效益與樹種、氣候及植栽配置有關。',task:'比較有樹與沒有樹的步行空間，你會選擇在哪裡休息？'},
 {id:'living-street',island:'living',title:'生活街屋',xyz:[-3.1,5.4,-6.65],idea:'建築採光',observe:'觀察街屋的窗戶、遮陽棚，切換日夜查看燈光。',knowledge:'適當採光可減少白天人工照明需求，遮陽則可降低部分日射熱負荷；仍須兼顧通風、眩光與季節差異。模型未計算節電量。',task:'如果下午陽光直射窗戶，你會如何調整遮陽？'},
 {id:'living-bridge',island:'living',title:'低碳通行橋',xyz:[-12,1.75,0],idea:'友善交通',observe:'打開交通路線，觀察自行車與行人的分流。',knowledge:'連續且安全的步行與自行車路網，可讓部分短程出行不必依賴汽車。分流及清楚的交會設計有助減少衝突。',task:'找出橋上人行道與自行車道的位置，想想交會點如何更安全。'},
 {id:'art-ring',island:'art',title:'環形公共藝術',xyz:[24,3.65,-6.45],idea:'文化與公共空間',observe:'找到紫色環形雕塑及中央金色多面體。',knowledge:'公共藝術可以提供地方識別、交流與文化表達的機會。規劃時應考量不同年齡與能力者的參與及可及性。',task:'如果要加入社區居民的故事，你會設計什麼公共藝術？'},
 {id:'art-plaza',island:'art',title:'共享藝文廣場',xyz:[24,2.1,6.6],idea:'共融休憩',observe:'觀察三座小雕塑、長椅及紫色植栽。',knowledge:'友善公共空間需考量遮蔭、座椅、連續無障礙動線與清楚導引。本模型提供部分設施示意，尚未驗證符合無障礙規範。',task:'若有長者或輪椅使用者來訪，你會再改善哪些設施？'}
];
const GUIDE_ISLANDS={forest:'森活島',living:'樂活島',art:'藝文島'};
const GUIDE_QUIZ={
 forest:{q:'想降低公共噴泉持續取用新水的需求，何者較適合？',options:['一直更換全部池水','循環供水並定期維護','增加噴水高度即可'],answer:1,why:'循環供水可減少新水需求，但仍須補水及維護。'},
 living:{q:'哪項設計較能改善步行與自行車交通的安全？',options:['取消所有通行標示','讓行人和自行車共用狹窄通道','設置連續分流路線及清楚交會標示'],answer:2,why:'連續路線與清楚的交會設計有助降低交通衝突。'},
 art:{q:'規劃共融的公共藝文廣場時，應優先考量什麼？',options:['不同使用者的可及性與休憩需求','只有雕塑的大小','只允許特定年齡使用'],answer:0,why:'共融空間重視不同年齡與能力者的參與及可及性。'}
};
const GUIDE_KEY='harbor-learning-v1';
const guideEl=id=>document.getElementById(id);
let guideProgress={visited:[],passed:[]},guideOpen=false,guideSite=GUIDE_SITES[0],guideFeedback='',guideSaved=true,guideProjection=null;
function normalizeGuide(value){const obj=value&&typeof value==='object'?value:{};const visited=GUIDE_SITES.filter(s=>Array.isArray(obj.visited)&&obj.visited.includes(s.id)).map(s=>s.id);const passed=Object.keys(GUIDE_ISLANDS).filter(i=>Array.isArray(obj.passed)&&obj.passed.includes(i)&&GUIDE_SITES.filter(s=>s.island===i).every(s=>visited.includes(s.id)));return {visited,passed};}
function loadGuide(){try{const raw=localStorage.getItem(GUIDE_KEY);guideProgress=normalizeGuide(raw?JSON.parse(raw):{});guideSaved=true;}catch(e){guideProgress=normalizeGuide({});guideSaved=false;}}
function saveGuide(){try{localStorage.setItem(GUIDE_KEY,JSON.stringify(guideProgress));guideSaved=true;}catch(e){guideSaved=false;}}
function islandReady(island){return GUIDE_SITES.filter(s=>s.island===island).every(s=>guideProgress.visited.includes(s.id));}
function guideSelect(id){const site=GUIDE_SITES.find(s=>s.id===id);if(!site)return;guideSite=site;guideFeedback='';setGuideOpen(true);}
function guideVisit(){if(!guideProgress.visited.includes(guideSite.id)){guideProgress.visited.push(guideSite.id);saveGuide();}guideFeedback='已記錄此地標。可以繼續探索其他地標。';renderGuide();}
function guideAnswer(index){const island=guideSite.island,q=GUIDE_QUIZ[island];if(!islandReady(island)||!Number.isInteger(index)||index<0||index>=q.options.length||guideProgress.passed.includes(island))return false;const correct=index===q.answer;if(correct){guideProgress.passed.push(island);saveGuide();}guideFeedback=correct?'答對了！'+q.why:'再試一次：回到兩張知識卡，找出與問題相關的設計。';renderGuide();return correct;}
function guideReset(){guideProgress={visited:[],passed:[]};saveGuide();guideFeedback='學習進度已重新開始。';renderGuide();}
function setGuideOpen(open){guideOpen=open;document.body.classList?.toggle('guide-active',open);if(open&&typeof uxRefresh==='function')guideEl('controls').open=false;guideEl('guidePanel').hidden=!open;guideEl('guide-toggle').setAttribute('aria-expanded',String(open));if(open)clearInputs();else for(const site of GUIDE_SITES)guideEl('pin-'+site.id).hidden=true;renderGuide();}
function renderGuide(){const n=guideProgress.visited.length,p=guideProgress.passed.length,i=guideSite.island;guideEl('guide-count').textContent=`地標 ${n}/6 · 問答 ${p}/3`;guideEl('guide-progress').value=n+p;guideEl('guide-summary').textContent=n===6&&p===3?'恭喜完成三島探索！':'探索每島兩個地標，再完成該島問答。';guideEl('guide-storage').textContent=guideSaved?'進度僅儲存在此瀏覽器，不需帳號。':'目前無法使用本機儲存，進度僅保留於這次頁面。';
 for(const site of GUIDE_SITES){const done=guideProgress.visited.includes(site.id);const b=guideEl('site-'+site.id);b.textContent=(done?'✓ ':'')+site.title;b.setAttribute('aria-pressed',String(site.id===guideSite.id));guideEl('pin-'+site.id).textContent=(done?'✓ ': '● ')+site.title;}
 guideEl('guide-island').textContent=GUIDE_ISLANDS[i]+' · '+guideSite.idea;guideEl('guide-title').textContent=guideSite.title;for(const key of ['observe','knowledge','task'])guideEl('guide-'+key).textContent=guideSite[key];const visit=guideEl('guide-visit');visit.disabled=guideProgress.visited.includes(guideSite.id);visit.textContent=visit.disabled?'已完成觀察':'完成觀察，記錄地標';
 const q=GUIDE_QUIZ[i];const ready=islandReady(i),passed=guideProgress.passed.includes(i);guideEl('guide-quiz').hidden=!ready;guideEl('guide-lock').textContent=ready?(passed?'本島問答已完成。':'本島問答已解鎖。'):'先完成本島兩個地標的觀察，即可解鎖問答。';guideEl('guide-question').textContent=q.q;for(let j=0;j<3;j++){const b=guideEl('guide-answer-'+j);b.textContent=q.options[j];b.disabled=!ready||passed;}guideEl('guide-feedback').textContent=guideFeedback||(passed?q.why:'');if(typeof uxRefresh==='function')uxRefresh();
}
function initGuide(){loadGuide();guideProjection=typeof THREE!=='undefined'&&!sceneUnavailable?new THREE.Vector3():null;for(const site of GUIDE_SITES){guideEl('site-'+site.id).onclick=()=>guideSelect(site.id);guideEl('pin-'+site.id).onclick=()=>guideSelect(site.id);guideEl('pin-'+site.id).hidden=true;}guideEl('guide-toggle').onclick=()=>{setGuideOpen(!guideOpen);if(guideOpen)guideEl('guide-close').focus();};guideEl('guide-close').onclick=()=>{setGuideOpen(false);guideEl('guide-toggle').focus();};guideEl('guide-visit').onclick=()=>{guideVisit();if(islandReady(guideSite.island)&&!guideProgress.passed.includes(guideSite.island))guideEl('guide-answer-0').focus();else guideEl('guide-focus').focus();};guideEl('guide-focus').onclick=()=>{if(!sceneUnavailable)selectView(guideSite.island);};for(let i=0;i<3;i++)guideEl('guide-answer-'+i).onclick=()=>{if(guideAnswer(i)){if(guideProgress.passed.length===3&&guideProgress.visited.length===6)guideEl('certificate-open').focus();else guideEl('site-'+guideSite.id).focus();}};guideEl('guide-reset').onclick=()=>{if(window.confirm('確定清除這個瀏覽器的探索與問答紀錄？'))guideReset();};renderGuide();}
// 將真實世界座標投影為 HTML 按鈕；不攔截畫布拖曳，不增加 WebGL 繪製物件。
// 只在導覽開啟時投影，超出畫面或重疊的標記隱藏；清單仍可使用。
function updateGuidePins(){if(!guideOpen||!guideProjection||sceneUnavailable)return;const rect=renderer.domElement.getBoundingClientRect();const used=[];const panel=guideEl('guidePanel').getBoundingClientRect(),main=guideEl('mainPanel').getBoundingClientRect();for(const site of [guideSite,...GUIDE_SITES.filter(s=>s!==guideSite)]){const pin=guideEl('pin-'+site.id),p=guideProjection.set(...site.xyz).project(camera);const x=rect.left+(p.x+1)*rect.width/2,y=rect.top+(1-p.y)*rect.height/2;const overlaps=r=>x+65>r.left&&x-65<r.right&&y+18>r.top&&y-18<r.bottom;const visible=Number.isFinite(x)&&Number.isFinite(y)&&p.z>=-1&&p.z<=1&&x>rect.left+65&&x<rect.right-65&&y>rect.top+20&&y<rect.bottom-20&&!overlaps(panel)&&!overlaps(main)&&!used.some(a=>Math.abs(a.x-x)<130&&Math.abs(a.y-y)<36);pin.hidden=!visible;if(visible){pin.style.left=x+'px';pin.style.top=y+'px';used.push({x,y});}}}

