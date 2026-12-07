
/* ───────── Super Moverz · Programs ─────────
   Schools → classes → a 10-week season of power-up games → player cards.
   Everything is read from the app's own files: the card studio art (js/card-assets.js),
   the game library (data/), game cards (assets/game-cards/), diagrams (diagrams/)
   and the Field HUD roles and song (js/hud-data.js).
   Saved on this device only: class data in localStorage, kids' pictures in IndexedDB. */
const A=CARD_ASSETS;
let GAMES=[],G={},DIAG={};
const HUD=(typeof HUD_GAMES!=='undefined')?HUD_GAMES:{};
const SONG=(typeof HUD_SONG!=='undefined')?HUD_SONG:{title:'Game music',url:'#'};
async function loadGames(){
  const P={'Safety':0,'Unity':1,'Will Power':2,'Energy':3,'Reaction':4};
  const idx=await fetch('data/index.json').then(r=>r.json());
  const list=idx.filter(g=>P[g.crystal]!==undefined);
  const full=await Promise.all(list.map(g=>fetch('data/games/'+g.id+'.json').then(r=>r.json()).catch(()=>g)));
  GAMES=full.map(d=>{const hasCard=typeof GAME_CARDS!=='undefined'&&GAME_CARDS.includes(d.id);if(d.diagramReady&&d.diagram)DIAG[d.id]=d.diagram;
    return {id:d.id,name:d.name,p:P[d.crystal],focus:(d.focus||'').trim(),obj:(d.coachingObjective||'').trim(),img:hasCard?'assets/game-cards/'+d.id+'.jpg':null,setup:(d.setup||'').trim(),steps:d.steps||[]}});
  GAMES.sort((x,y)=>(x.img?0:1)-(y.img?0:1)||x.name.localeCompare(y.name));
  G=Object.fromEntries(GAMES.map(g=>[g.id,g]));
}
const POWERS=['Safety','Unity','Will Power','Energy','Reaction'];
const PCOL=['#ef4444','#22c55e','#3b82f6','#eab308','#a855f7'];
const TIERS=['Apprentice','Ranger','Hero','Mystic','Master'];
const AGES=['Micro Moverz','Mini Moverz','Mega Moverz','Mighty Moverz','Master Moverz'];
const WEEKS=10;

(function(){const r=document.getElementById('motes');for(let i=0;i<60;i++){const m=document.createElement('div');const big=Math.random()<.22;m.className='mote'+(Math.random()<.18?' blue':'');const s=big?5+Math.random()*4:2+Math.random()*3;m.style.cssText=`width:${s}px;height:${s}px;left:${Math.random()*100}%;bottom:${-10-Math.random()*20}%;animation-duration:${14+Math.random()*22}s;animation-delay:${-Math.random()*30}s`;r.appendChild(m)}})();

/* ───────── saved data ───────── */
const KEY='smz-programs-v1';
let S={schools:[]};
let IDB=null;
function idbOpen(){return new Promise(res=>{try{const r=indexedDB.open('smz-programs',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}})}
function idbAll(){return new Promise(res=>{if(!IDB)return res({});const out={},tx=IDB.transaction('photos','readonly'),st=tx.objectStore('photos'),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){out[c.key]=c.value;c.continue()}else res(out)};rq.onerror=()=>res(out)})}
function photoPut(id,data){if(!IDB)return;try{IDB.transaction('photos','readwrite').objectStore('photos').put(data,id)}catch(e){}}
function photoDel(id){if(!IDB)return;try{IDB.transaction('photos','readwrite').objectStore('photos').delete(id)}catch(e){}}
async function load(){
  IDB=await idbOpen();
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.schools)S=d}catch(e){}
  const pics=await idbAll();
  S.schools.forEach(s=>s.classes.forEach(c=>c.kids.forEach(k=>{if(k.photo==='idb')k.photo=pics[k.id]||null})));
}
function save(){
  // pictures live in IndexedDB; the class data stays small
  const text=JSON.stringify(S,(k,v)=>(k==='photo'&&IDB&&typeof v==='string'&&v.startsWith('data:'))?'idb':v);
  try{localStorage.setItem(KEY,text)}catch(e){toast('This device is out of room to save. Make a backup, then remove old programs.')}
}
function uid(){return Math.random().toString(36).slice(2,9)}
let view={name:'home'};
function go(v){view=v;render();window.scrollTo(0,0)}

/* ───────── drawing a player card (same layout as the card studio) ───────── */
const L={px:26,py:170,pw:698,ph:540,nameY:741,nameH:44,nameW:299,boxSz:59,boxes:[[68,107,146],[200,239,278],[334,373,412],[471,510,549],[602,641,680]],catYs:[837,836,835,837,837],lgY:944,lgX:[201,288,375,462,549],lgSz:143};
const IMG={};
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(i);i.src=src})}
const ready=Promise.all([...A.fronts.map(loadImg),...A.icons.map(loadImg),...A.grps.map(loadImg),loadImg(A.logo)]).then(a=>{IMG.fronts=a.slice(0,5);IMG.icons=a.slice(5,10);IMG.grps=a.slice(10,15);IMG.logo=a[15]});
const cache=new Map();
async function cardURL(kid,age,scale){
  scale=scale||0.4;const k=[kid.photo?kid.photo.length+kid.photo.slice(-24):'', kid.tier,kid.scores.join(''),age,scale].join('|');
  if(cache.has(k))return cache.get(k);
  await ready;const c=document.createElement('canvas');c.width=750*scale;c.height=1050*scale;const x=c.getContext('2d');x.scale(scale,scale);
  x.drawImage(IMG.fronts[kid.tier]||IMG.fronts[0],0,0,750,1050);
  if(kid.photo){const p=await loadImg(kid.photo);if(p.naturalWidth){const s=Math.max(L.ph/p.naturalHeight,L.pw/p.naturalWidth),dw=p.naturalWidth*s,dh=p.naturalHeight*s;x.save();x.beginPath();x.rect(L.px,L.py,L.pw,L.ph);x.clip();x.drawImage(p,L.px+(L.pw-dw)/2,L.py+L.ph-dh,dw,dh);x.restore()}}
  else{const g=x.createLinearGradient(0,L.py,0,L.py+L.ph);g.addColorStop(0,'rgba(8,14,28,.55)');g.addColorStop(1,'rgba(8,14,28,.85)');x.fillStyle=g;x.fillRect(L.px,L.py,L.pw,L.ph);
    x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.arc(375,L.py+205,92,0,Math.PI*2);x.fill();x.beginPath();x.ellipse(375,L.py+L.ph+40,210,190,0,Math.PI,0);x.fill()}
  const gi=IMG.grps[age];if(gi&&gi.naturalWidth){const s=Math.min(L.nameW/gi.naturalWidth,L.nameH/gi.naturalHeight),dw=gi.naturalWidth*s,dh=gi.naturalHeight*s;x.drawImage(gi,(750-dw)/2,L.nameY-dh/2,dw,dh)}
  for(let ci=0;ci<5;ci++)for(let b=0;b<3;b++){x.globalAlpha=b<kid.scores[ci]?1:.18;x.drawImage(IMG.icons[ci],L.boxes[ci][b]-L.boxSz/2,L.catYs[ci]-L.boxSz/2,L.boxSz,L.boxSz)}
  x.globalAlpha=1;const sh=Math.min(5,Math.floor(total(kid)/3));for(let i=0;i<sh;i++)x.drawImage(IMG.logo,L.lgX[i]-L.lgSz/2,L.lgY-L.lgSz/2,L.lgSz,L.lgSz);
  const u=c.toDataURL('image/jpeg',.86);cache.set(k,u);return u}
function total(k){return k.scores.reduce((a,b)=>a+b,0)}
async function paintCards(root){const cls=curClass();for(const im of (root||document).querySelectorAll('img[data-kid]')){const kid=cls.kids.find(k=>k.id===im.dataset.kid);if(kid)im.src=await cardURL(kid,cls.age,+im.dataset.scale||0.4)}}

/* ───────── helpers ───────── */
const $=s=>document.querySelector(s);
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function toast(t){const o=$('.toast');if(o)o.remove();const d=document.createElement('div');d.className='toast';d.innerHTML=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
function curSchool(){return S.schools.find(s=>s.id===view.school)}
function curClass(){const s=curSchool();return s&&s.classes.find(c=>c.id===view.cls)}
function gameArt(id,big){const g=G[id];if(!g)return '';return g.img?`<img src="${g.img}" alt="${esc(g.name)}">`:`<div class="noart" style="--wc:${PCOL[g.p]}">${esc(g.name)}</div>`}
function topbar(title,sub,back){return `<div class="top">${back?`<button class="back" data-go="${back}">← Back</button>`:''}<div class="crumbs"><div class="eyebrow">${sub||'Program Tracker'}</div><h1 class="disp">${esc(title)}</h1></div></div>`}
function balance(weeks){const n=[0,0,0,0,0];weeks.forEach(w=>{if(w.game&&G[w.game])n[G[w.game].p]++});return n}
function balanceHTML(weeks){const n=balance(weeks);return `<div class="balance">${POWERS.map((p,i)=>`<div class="bal ${n[i]===2?'ok':n[i]>2?'over':''}" style="--bc:${PCOL[i]}"><img src="${A.icons[i]}" alt=""><div><b>${p.toUpperCase()}</b><div class="dots"><i class="${n[i]>0?'on':''}"></i><i class="${n[i]>1?'on':''}"></i></div><small class="muted">${n[i]===2?'Balanced ✓':n[i]>2?n[i]+' games, too many':n[i]+' of 2 games'}</small></div></div>`).join('')}</div>`}

/* ───────── screens ───────── */
function render(){
  const app=$('#app');
  if(view.name==='home')app.innerHTML=homeView();
  else if(view.name==='wizard')app.innerHTML=wizardView();
  else if(view.name==='class')app.innerHTML=classView();
  app.firstElementChild&&app.firstElementChild.classList.add('fadein');
  paintCards(app);
  if(flashSlot>=0){const n=app.querySelector(`.bnode[data-slot="${flashSlot}"] .slot`);if(n)n.animate([{transform:'scale(1.25)',boxShadow:'0 0 0 4px #fff,0 0 40px #facc15'},{transform:'scale(1)'}],{duration:600,easing:'cubic-bezier(.2,1.4,.4,1)'});flashSlot=-1}
  const j=document.getElementById('journey'),n=j&&j.querySelector('.node.now');if(j&&n)j.scrollLeft=Math.max(0,n.offsetLeft-j.clientWidth/2);
}

function homeView(){
  let h=topbar('My Programs','Schools · Classes · Curriculum');
  if(!S.schools.length)h+=`<div class="card-panel" style="text-align:center;padding:50px 20px"><div class="disp" style="font-size:40px">No schools yet</div><p class="muted" style="font-size:17px;margin:8px 0 22px">Start by adding the school you coach at. Setup takes about 2 minutes.</p><button class="btn" data-act="new">+ Add a school</button></div>`;
  else{
    S.schools.forEach(s=>s.classes.forEach(c=>{const done=c.weeks.filter(w=>w.done).length,wk=c.weeks[Math.min(done,WEEKS-1)],g=G[wk.game];
      h+=`<div class="card-panel school" data-open="${s.id}|${c.id}"><div class="badge disp">${esc(s.name.slice(0,3).toUpperCase())}</div><div class="prog"><div class="eyebrow">${esc(c.name)} · ${AGES[c.age]} · ${c.kids.length} Super Moverz</div><h2 class="disp">${esc(s.name)}</h2>
      <div class="muted" style="font-weight:700;margin-top:6px">${done>=WEEKS?'Program complete 🎉':`Week ${done+1} of 10 · ${g?esc(g.name)+' · '+POWERS[g.p]:'game not chosen yet'}`}</div><div class="bar"><i style="width:${done*10}%"></i></div></div><span class="disp" style="font-size:40px;color:var(--gold)">›</span></div>`}));
    h+=`<button class="ghost" data-act="new" style="margin-top:6px">+ Add another school or class</button><div class="home-tools"><button class="ghost" data-act="backup">💾 Back up my schools</button><button class="ghost" data-act="restore">📂 Load a backup</button><span class="muted" style="align-self:center;font-size:13px">Saves everything to one file, so nothing is lost if this device breaks.</span></div>`;
  }
  return `<div>${h}</div>`;
}

/* setup wizard: 1 school · 2 class · 3 students · 4 curriculum */
let W=null;
function newWizard(){W={step:0,school:'',cls:'Fall Program',age:3,count:12,kids:[],weeks:Array.from({length:WEEKS},()=>({game:null,done:false,earned:[]}))};go({name:'wizard'})}
function wizardView(){
  const st=['School','Class','Students','Curriculum'];
  let h=topbar('Set up a program','Step '+(W.step+1)+' of 4','home');
  h+=`<div class="steps">${st.map((s,i)=>`<div class="${i===W.step?'on':i<W.step?'ok':''}"><b>${i+1}${i<W.step?' ✓':''}</b>${s}</div>`).join('')}</div><div class="card-panel">`;
  if(W.step===0)h+=`<div class="field"><label>School name</label><input class="input" id="w-school" placeholder="e.g. CDS" value="${esc(W.school)}" autocomplete="off"></div><p class="muted" style="margin:0">Each coach's schools are saved on their own device.</p>`;
  if(W.step===1)h+=`<div class="field"><label>Class name</label><input class="input" id="w-cls" value="${esc(W.cls)}" autocomplete="off"></div>
    <div class="field"><label>Age group (shows on every card)</label><div class="chips">${AGES.map((a,i)=>`<button class="chip ${W.age===i?'on':''}" data-age="${i}">${a}</button>`).join('')}</div></div>
    <div class="field"><label>How many Super Moverz?</label><div class="stepper"><button data-cnt="-1">−</button><span id="w-cnt">${W.count}</span><button data-cnt="1">+</button></div></div>
    <p class="muted" style="margin:0">Every program runs <b style="color:#fff">10 weeks</b>, one class a week.</p>`;
  if(W.step===2){
    if(W.kids.length!==W.count){W.kids=Array.from({length:W.count},(_,i)=>W.kids[i]||{id:uid(),num:i+1,photo:null,tier:0,scores:[0,0,0,0,0],bonus:[0,0,0,0,0]})}
    h+=`<p style="margin:0 0 6px;font-size:17px;font-weight:700">Every Super Mover starts as a numbered card.</p><p class="muted" style="margin:0 0 18px">Add their picture any time (usually week 2): just tap their card. Set the tier for returning kids.</p><div class="grid">${W.kids.map(k=>kidTile(k,W.age,'wiz')).join('')}</div>`;
  }
  if(W.step===3)h+=curriculumEditor(W.weeks);
  h+=`</div><div class="wiz-foot">${W.step?`<button class="ghost" data-wiz="-1">← Back</button>`:'<span></span>'}${W.step<3?`<button class="btn" data-wiz="1">Next →</button>`:`<button class="btn" data-act="finish">Start the program 🚀</button>`}</div>`;
  return `<div>${h}</div>`;
}
function kidTile(k,age,mode){return `<button class="pc" data-kidtap="${k.id}" data-mode="${mode}"><img class="face" data-kid="${k.id}" alt="Player ${k.num}">${k.photo?'':`<span class="num"><b>${k.num}</b><small>${mode==='wiz'?'TAP TO ADD PICTURE':'NO PICTURE YET'}</small></span>`}<span class="tag">${TIERS[k.tier].toUpperCase()}</span></button>`}
// the wizard draws kid cards from W, not from a saved class
const _paint=paintCards;paintCards=async function(root){if(view.name==='wizard'&&W){for(const im of (root||document).querySelectorAll('img[data-kid]')){const k=W.kids.find(x=>x.id===im.dataset.kid);if(k)im.src=await cardURL(k,W.age,.4)}return}return _paint(root)};

let trayFilter=-1,selGame=null;
function curriculumEditor(weeks,locked){
  locked=locked||0;
  const W=980,H=280,pts=weeks.map((w,i)=>[60+i*(W-120)/9,i%2?186:92]);
  let d='M'+pts[0][0]+' '+pts[0][1];for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],mx=(p[0]+q[0])/2;d+=` C${mx} ${p[1]} ${mx} ${q[1]} ${q[0]} ${q[1]}`}
  const filled=weeks.filter(w=>w.game).length,used={};weeks.forEach((w,i)=>{if(w.game)used[w.game]=i});
  const list=GAMES.filter(g=>trayFilter<0||g.p===trayFilter);
  return `<p class="hint"><b>Drag a game onto a week.</b> Drag a week onto another week to swap them, or tap × to empty it. ${filled}/10 weeks planned.</p>
  ${balanceHTML(weeks)}
  <div class="journey bjourney" id="bjourney"><div class="jmap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="${d}"/></svg>
  ${weeks.map((w,i)=>{const g=G[w.game],lk=i<locked;return `<div class="bnode ${g?'':'empty'} ${lk?'locked':''} ${selGame&&!lk?'target':''}" data-slot="${i}" ${g&&!lk?`data-drag-slot="${i}"`:''} style="left:${pts[i][0]/W*100}%;top:${pts[i][1]/H*100}%;--wc:${g?PCOL[g.p]:'#facc15'}"><span class="ring"></span><div class="slot">${g?gameArt(w.game):`<b>+</b>DROP<br>HERE`}</div>${g&&!lk?`<button class="unslot" data-unslot="${i}" aria-label="Empty week ${i+1}">×</button>`:''}<small>WEEK ${i+1}</small></div>`}).join('')}</div></div>
  <div class="row" style="margin-top:12px"><button class="ghost" data-act="autofill" style="min-height:44px">✨ Fill the empty weeks for me</button><button class="ghost" data-act="clearweeks" style="min-height:44px">Clear the season</button></div>
  <div class="tray"><div class="tray-head"><b style="margin-right:4px">Game library</b><button class="chip ${trayFilter<0?'on':''}" data-tf="-1">All</button>${POWERS.map((p,i)=>`<button class="chip ${trayFilter===i?'on':''}" data-tf="${i}"><img src="${A.icons[i]}" alt="">${p}</button>`).join('')}</div>
  <div class="strip" id="strip">${list.map(g=>`<button class="tcard ${used[g.id]!==undefined?'used':''} ${selGame===g.id?'sel':''}" data-drag-game="${g.id}" data-wk="${used[g.id]!==undefined?'WEEK '+(used[g.id]+1):''}" style="--wc:${PCOL[g.p]}"><div class="slot">${gameArt(g.id)}</div><b>${esc(g.name)}</b><small><img src="${A.icons[g.p]}" alt="">${POWERS[g.p].toUpperCase()}</small></button>`).join('')}</div>
  <p class="muted" style="margin:6px 0 0;font-size:13px">On a phone or iPad: drag a card up onto the map, or tap a card and then tap a week.</p></div>`;
}
function weeksNow(){return view.name==='wizard'?W.weeks:curClass().weeks}
function lockedNow(){return view.name==='wizard'?0:curClass().weeks.filter(w=>w.done).length}
function keepScroll(fn){const j=document.getElementById('bjourney'),s=document.getElementById('strip'),jx=j?j.scrollLeft:0,sx=s?s.scrollLeft:0,y=window.scrollY;fn();const j2=document.getElementById('bjourney'),s2=document.getElementById('strip');if(j2)j2.scrollLeft=jx;if(s2)s2.scrollLeft=sx;window.scrollTo(0,y)}
function changed(){if(view.name==='class')save();keepScroll(render)}
function placeGame(id,slot){const weeks=weeksNow(),lk=lockedNow();if(slot<lk)return;const from=weeks.findIndex((w,i)=>i>=lk&&w.game===id);
  if(from===slot)return;if(from>=0)weeks[from].game=weeks[slot].game;weeks[slot].game=id;const g=G[id];flashSlot=slot;changed();}
function swapSlots(a,b){const weeks=weeksNow(),lk=lockedNow();if(a<lk||b<lk||a===b)return;const x=weeks[a].game;weeks[a].game=weeks[b].game;weeks[b].game=x;flashSlot=b;changed()}
let flashSlot=-1;
/* dragging works with a finger, a pencil or a mouse */
let drag=null,suppress=0;
document.addEventListener('pointerdown',e=>{
  if(e.button>0)return;const src=e.target.closest('[data-drag-game],[data-drag-slot]');if(!src||e.target.closest('[data-unslot]'))return;
  drag={src,x:e.clientX,y:e.clientY,started:false,game:src.dataset.dragGame||weeksNow()[+src.dataset.dragSlot].game,from:src.dataset.dragSlot!==undefined?+src.dataset.dragSlot:-1,over:null};
});
document.addEventListener('pointermove',e=>{
  if(!drag)return;
  if(!drag.started){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;drag.started=true;
    const gh=document.createElement('div');gh.className='ghost-drag';gh.innerHTML=G[drag.game].img?`<img src="${G[drag.game].img}" alt="">`:`<div class="noart">${esc(G[drag.game].name)}</div>`;document.body.appendChild(gh);drag.ghost=gh;
    drag.src.classList.add('dragging');document.querySelectorAll('.bnode:not(.locked)').forEach(n=>n.classList.add('target'))}
  e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  const el=document.elementFromPoint(e.clientX,e.clientY),n=el&&el.closest('.bnode:not(.locked)');
  if(drag.over&&drag.over!==n)drag.over.classList.remove('over');if(n){n.classList.add('over');drag.over=n}else drag.over=null;
  const j=document.getElementById('bjourney');if(j){const r=j.getBoundingClientRect();if(e.clientY>r.top&&e.clientY<r.bottom){if(e.clientX<r.left+50)j.scrollLeft-=12;else if(e.clientX>r.right-50)j.scrollLeft+=12}}
},{passive:false});
function endDrag(e,drop){
  if(!drag)return;const d=drag;drag=null;if(!d.started)return;suppress=Date.now();
  d.ghost.remove();d.src.classList.remove('dragging');document.querySelectorAll('.bnode').forEach(n=>n.classList.remove('target','over'));
  if(!drop)return;const el=document.elementFromPoint(e.clientX,e.clientY),n=el&&el.closest('.bnode:not(.locked)');
  if(n){const s=+n.dataset.slot;if(d.from>=0)swapSlots(d.from,s);else placeGame(d.game,s)}
  else if(d.from>=0&&!(el&&el.closest('#bjourney'))){weeksNow()[d.from].game=null;changed();toast('Week '+(d.from+1)+' emptied.')}
}
document.addEventListener('pointerup',e=>endDrag(e,true));
document.addEventListener('pointercancel',e=>endDrag(e,false));
function picker(weeks,i,onPick){
  const used=new Set(weeks.map(w=>w.game).filter(Boolean)),n=balance(weeks);
  const o=document.createElement('div');o.className='ov';
  o.innerHTML=`<div class="box"><button class="x" data-x>×</button><div class="eyebrow">Week ${i+1}</div><h2 class="disp" style="margin:2px 0 4px;font-size:40px">Choose the game</h2><p class="muted" style="margin:0">Powers that still need games are listed first.</p>
  ${[0,1,2,3,4].sort((a,b)=>(n[a]>=2)-(n[b]>=2)||a-b).map(p=>`<div class="gp-sec" style="color:${PCOL[p]}"><img src="${A.icons[p]}" alt="">${POWERS[p]}<span class="muted" style="font-family:'DM Sans';font-size:13px;font-weight:700;letter-spacing:0">${n[p]>=2?'already has 2':'needs '+(2-n[p])+' more'}</span></div>
    <div class="gp">${GAMES.filter(g=>g.p===p).map(g=>`<button class="gopt ${used.has(g.id)&&weeks[i].game!==g.id?'used':''}" data-g="${g.id}" style="--wc:${PCOL[p]}"><div class="slot">${gameArt(g.id)}</div><b>${esc(g.name)}</b><small>${esc(g.focus||'')}</small></button>`).join('')}</div>`).join('')}
  ${weeks[i].game?`<div style="margin-top:18px"><button class="ghost" data-g="">Clear this week</button></div>`:''}</div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){onPick(b.dataset.g||null);o.remove()}else if(e.target===o||e.target.closest('[data-x]'))o.remove()});
  document.body.appendChild(o);
}
function autofill(weeks){
  const n=balance(weeks),pool={};GAMES.forEach(g=>(pool[g.p]=pool[g.p]||[]).push(g.id));
  const used=new Set(weeks.map(w=>w.game).filter(Boolean)),need=[];
  [0,1,2,3,4].forEach(p=>{for(let k=n[p];k<2;k++)need.push(p)});
  // spread the powers out so the same power isn't two weeks in a row
  const order=[];const left=need.slice();let last=-1;
  while(left.length){let j=left.findIndex(p=>p!==last);if(j<0)j=0;last=left[j];order.push(left.splice(j,1)[0])}
  weeks.forEach((w,wi)=>{if(w.game||w.done||!order.length)return;const p=order.shift();const opts=pool[p].filter(id=>!used.has(id));const id=opts[0]||pool[p][0];used.add(id);w.game=id});
}

/* the class: this week · season · cards */
function classView(){
  const s=curSchool(),c=curClass();if(!c){view={name:'home'};return homeView()}
  const tab=view.tab||'week',done=c.weeks.filter(w=>w.done).length,wi=Math.min(done,WEEKS-1);
  let h=topbar(s.name+' · '+c.name,AGES[c.age]+' · '+c.kids.length+' Super Moverz','home');
  h+=journeyMap(c,wi,done);
  h+=`<div class="tabs">${[['week','This Week'],['season','The Season'],['cards','Player Cards']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-tab="${k}">${l}</button>`).join('')}</div>`;
  if(tab==='week')h+=weekTab(c,wi,done);
  if(tab==='season')h+=`<div class="card-panel">${curriculumEditor(c.weeks,done)}</div>`;
  if(tab==='cards')h+=`<div class="award-head"><p class="muted" style="margin:0;font-size:15px">Tap a card to see that Super Mover's powers and how close they are to the next tier.</p><div class="row"><button class="ghost" data-act="picday">📸 Pictures</button><button class="ghost" data-act="print">🖨️ Print</button><button class="btn" data-act="wall">📺 Show everyone's cards</button></div></div><div class="grid">${c.kids.map(k=>kidTile(k,c.age,'view')).join('')}</div>`;
  return `<div>${h}</div>`;
}
function journeyMap(c,wi,done){
  const W=980,H=250,pts=c.weeks.map((w,i)=>[60+i*(W-120)/9, i%2?168:86]);
  let d='M'+pts[0][0]+' '+pts[0][1];for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],mx=(p[0]+q[0])/2;d+=` C${mx} ${p[1]} ${mx} ${q[1]} ${q[0]} ${q[1]}`}
  const frac=done>=WEEKS?1:wi/9;
  return `<div class="journey" id="journey"><div class="jmap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="${d}"/><path class="glow" d="${d}" pathLength="1" stroke-dasharray="${frac} 1"/><path class="lit" d="${d}" pathLength="1" stroke-dasharray="${frac} 1"/>${frac>0&&done<WEEKS?`<circle class="runner" r="5"><animateMotion dur="2.6s" repeatCount="indefinite" keyPoints="0;${frac.toFixed(3)}" keyTimes="0;1" calcMode="linear" path="${d}"/></circle>`:''}</svg>
  ${c.weeks.map((w,i)=>{const g=G[w.game],st=w.done?'done':i===wi&&done<WEEKS?'now':i>wi?'lock':'';return `<button class="node ${st}" data-node="${i}" style="left:${pts[i][0]/W*100}%;top:${pts[i][1]/H*100}%;--wc:${g?PCOL[g.p]:'#666'}"><span class="ring"></span><div class="slot">${g&&i<=wi?gameArt(w.game):`<img src="${A.back}" alt="">`}${i>wi?'<span class="q">?</span>':''}</div><small>WEEK ${i+1}</small></button>`}).join('')}</div></div>`;
}
let bonusPower=null;
function weekTab(c,wi,done){
  if(done>=WEEKS){const lv=c.weeks.reduce((a,w)=>a+w.earned.length,0);return `<div class="card-panel" style="text-align:center;padding:36px 20px"><div class="eyebrow">${esc(curSchool().name)} · ${esc(c.name)}</div><div class="disp" style="font-size:clamp(46px,7vw,72px);color:var(--gold);line-height:1;margin:6px 0">Program complete!</div>
    <div class="sum"><div><b>10</b><span>GAMES PLAYED</span></div><div><b>${lv}</b><span>LEVELS EARNED</span></div><div><b>${c.rankups||0}</b><span>RANK UPS</span></div></div>
    <div class="row" style="justify-content:center;margin-top:18px"><button class="ghost" data-act="wall">📺 Show everyone's cards</button><button class="ghost" data-act="print">🖨️ Print cards</button><button class="btn" data-act="nextprog">Start the next program →</button></div>
    <p class="muted" style="margin:14px 0 0">The next program keeps every kid's card, tier and boxes.</p></div>`}
  const w=c.weeks[wi],g=G[w.game];
  if(!g)return `<div class="card-panel" style="text-align:center;padding:40px"><div class="disp" style="font-size:40px">No game picked for week ${wi+1}</div><p class="muted">Choose one in The Season tab.</p><button class="btn" data-tab="season">Go to The Season</button></div>`;
  const pc=PCOL[g.p],earned=new Set(w.earned),noPic=c.kids.filter(k=>!k.photo).length;
  let h='';
  if(noPic&&wi>=1)h+=`<div class="banner"><span class="em">📸</span><div><b>${wi===1?'Picture day!':'Pictures still needed'}</b><span>${noPic} of ${c.kids.length} cards still need a picture.</span></div><button class="btn" data-act="picday">Add pictures</button></div>`;
  if(wi>=8)h+=`<div class="banner"><span class="em">🖨️</span><div><b>Print week</b><span>Cards print with whatever boxes each kid has right now.</span></div><button class="btn" data-act="print">Print cards</button></div>`;
  h+=`<div class="hero" style="--hc:${pc}"><div class="gslot">${g.img?`<img class="gcard" src="${g.img}" alt="${esc(g.name)} game card">`:''}</div><div><div class="eyebrow" style="color:${pc}">Week ${wi+1} of 10 · this week's power-up game</div><h2 class="disp">${esc(g.name)}</h2>
    <span class="power-pill"><img src="${A.icons[g.p]}" alt="">POWERS UP ${POWERS[g.p].toUpperCase()}</span>
    <div class="moves"><b>WHAT WE'RE LOOKING FOR</b>${esc(g.obj||g.focus||'')}</div>
    <div class="row"><button class="btn" data-act="gameday">▶ Start the game</button><button class="ghost" data-act="show">📺 Show the class</button></div></div></div>`;
  h+=`<div class="award-head"><div><div class="eyebrow">After the game</div><h3 class="disp">Tap every Super Mover who played it right</h3></div><div class="row"><span class="count">${earned.size} / ${c.kids.length} EARNED +1 ${POWERS[g.p].toUpperCase()}</span><button class="ghost" data-act="all" style="min-height:44px">Everyone earned it</button></div></div>`;
  h+=`<div class="bonusbar"><b style="margin-right:4px">⭐ Bonus box:</b>${bonusPower===null?`<span class="muted">for a Super Mover who went above and beyond.</span><button class="chip" data-act="bonus-on">Give a bonus</button>`:`${POWERS.map((p,i)=>`<button class="chip ${bonusPower===i?'on':''}" data-bp="${i}"><img src="${A.icons[i]}" alt="">${p}</button>`).join('')}<span class="muted">then tap a card</span><button class="chip" data-act="bonus-off">Done</button>`}</div>`;
  h+=`<div class="grid" id="award-grid" style="--pc:${pc}">${c.kids.map(k=>{const full=k.scores[g.p]>=3&&!earned.has(k.id);return `<button class="pc ${earned.has(k.id)?'earned':''} ${full?'full':''}" data-award="${k.id}" style="--pc:${pc}"><img class="face" data-kid="${k.id}" alt="Player ${k.num}">${k.photo?'':`<span class="num"><b>${k.num}</b><small>NO PICTURE YET</small></span>`}<span class="tag">${earned.has(k.id)?'+1 '+POWERS[g.p].toUpperCase():full?POWERS[g.p].toUpperCase()+' FULL':'TAP IF EARNED'}</span></button>`}).join('')}</div>`;
  h+=`<div class="wiz-foot"><span class="muted" style="align-self:center">Tap a card again to undo.</span><button class="btn" data-act="endweek">Finish week ${wi+1} →</button></div>`;
  return h;
}

/* awarding */
function bump(kid,p,d,isBonus){
  if(d>0){if(kid.scores[p]>=3)return 'full';kid.scores[p]++;if(isBonus)kid.bonus[p]=1}
  else{kid.scores[p]=Math.max(0,kid.scores[p]-1)}
  return 'ok';
}
async function award(kidId){
  const c=curClass(),done=c.weeks.filter(w=>w.done).length,w=c.weeks[done],g=G[w.game],kid=c.kids.find(k=>k.id===kidId);if(!g||!kid)return;
  if(bonusPower!==null){const p=bonusPower;if(kid.bonus[p]){toast('Player '+kid.num+' already has their '+POWERS[p]+' bonus.');return}
    if(bump(kid,p,1,true)==='full'){toast(POWERS[p]+' is already full on this card.');return}save();await refreshKid(kid,p,'⭐');checkRank(kid);return}
  const i=w.earned.indexOf(kid.id);
  if(i>=0){w.earned.splice(i,1);bump(kid,g.p,-1);save();render();return}
  if(kid.scores[g.p]>=3){toast(POWERS[g.p]+' is full on this card. They need to fill their other powers to reach the next tier.');return}
  bump(kid,g.p,1);w.earned.push(kid.id);save();await refreshKid(kid,g.p,'+1');checkRank(kid);
}
async function refreshKid(kid,p,label){
  const c=curClass();const btn=document.querySelector(`[data-award="${kid.id}"]`);if(!btn){render();return}
  const g=G[c.weeks[c.weeks.filter(w=>w.done).length].game];const earned=c.weeks[c.weeks.filter(w=>w.done).length].earned.includes(kid.id);
  btn.classList.toggle('earned',earned);btn.style.setProperty('--pc',PCOL[p]);
  btn.querySelector('.tag').textContent=earned?'+1 '+POWERS[g.p].toUpperCase():'TAP IF EARNED';
  btn.querySelector('img.face').src=await cardURL(kid,c.age,.4);
  const ic=document.createElement('img');ic.className='pop';ic.src=A.icons[p];btn.appendChild(ic);
  const pl=document.createElement('span');pl.className='plus';pl.style.setProperty('--pc',PCOL[p]);pl.textContent=label;btn.appendChild(pl);
  setTimeout(()=>{ic.remove();pl.remove()},1000);
  const cnt=document.querySelector('.count');if(cnt){const w=c.weeks[c.weeks.filter(w=>w.done).length];cnt.textContent=w.earned.length+' / '+c.kids.length+' EARNED +1 '+POWERS[g.p].toUpperCase()}
}
async function checkRank(kid){
  if(total(kid)<15)return;const c=curClass();
  if(kid.tier>=4){toast('Player '+kid.num+' has a full MASTER card! 🏆');return}
  const oldU=await cardURL(kid,c.age,.5);
  kid.tier++;kid.scores=[0,0,0,0,0];kid.bonus=[0,0,0,0,0];c.rankups=(c.rankups||0)+1;save();
  const newU=await cardURL(kid,c.age,.5);
  const o=document.createElement('div');o.className='rankup';
  o.innerHTML=`<h2 class="disp">Rank up!</h2><div class="cards"><img class="old" src="${oldU}" alt=""><img class="new" src="${newU}" alt=""></div><div class="disp" style="font-size:36px">Player ${kid.num} is now a <span style="color:var(--gold)">${TIERS[kid.tier]}</span></div><button class="btn">Awesome!</button>`;
  o.querySelector('button').onclick=()=>{o.remove();render()};document.body.appendChild(o);
}

/* big card view */
async function bigCard(kidId){
  const c=curClass(),kid=c.kids.find(k=>k.id===kidId);const t=total(kid),next=TIERS[kid.tier+1];
  const o=document.createElement('div');o.className='ov';
  o.innerHTML=`<div class="box"><button class="x" data-x>×</button><div class="big"><img class="face" id="bigimg" alt=""><div>
    <div class="eyebrow">${TIERS[kid.tier]} · ${AGES[c.age]}</div><h2 class="disp" style="margin:2px 0 10px;font-size:48px">Player ${kid.num}</h2>
    ${POWERS.map((p,i)=>`<div class="prow" style="--pcol:${PCOL[i]}"><img src="${A.icons[i]}" alt=""><span class="name">${p.toUpperCase()}</span><span class="boxes">${[0,1,2].map(b=>`<i class="${b<kid.scores[i]?'on':''} ${kid.bonus[i]&&b===kid.scores[i]-1?'bonus':''}"></i>`).join('')}</span></div>`).join('')}
    <div class="next-tier">${next?`<b>${t} of 15 boxes</b> · ${15-t} more to reach <span style="color:var(--gold)">${next}</span><div class="bar"><i style="width:${t/15*100}%"></i></div>`:`<b>Master tier</b> · the highest card there is.`}</div>
    <div class="row" style="margin-top:16px"><button class="ghost" data-pic>${kid.photo?'Change picture':'Add picture'}</button>${kid.photo?'':''}</div></div></div></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove();else if(e.target.closest('[data-pic]')){o.remove();pickPhoto(kid,()=>{save();render()})}});
  document.body.appendChild(o);$('#bigimg').src=await cardURL(kid,c.age,.6);
}
function showClass(){
  const c=curClass(),w=c.weeks[c.weeks.filter(w=>w.done).length],g=G[w.game];const o=document.createElement('div');o.className='ov';o.style.alignItems='center';
  o.innerHTML=`<div style="text-align:center;max-width:900px" class="fadein"><div class="eyebrow" style="color:${PCOL[g.p]};font-size:16px">This week's mission</div><h2 class="disp" style="font-size:clamp(60px,10vw,120px);margin:0;line-height:.9">${esc(g.name)}</h2>
    <div style="display:flex;gap:30px;align-items:center;justify-content:center;flex-wrap:wrap;margin:22px 0">${g.img?`<img src="${g.img}" style="width:min(300px,60vw);border-radius:14px;box-shadow:0 0 60px ${PCOL[g.p]}88;animation:flipin .9s cubic-bezier(.2,1,.3,1) both" alt="">`:''}
    <div style="max-width:380px;text-align:left"><img src="${A.icons[g.p]}" style="height:80px;filter:drop-shadow(0 0 20px ${PCOL[g.p]})" alt=""><div class="disp" style="font-size:44px;color:${PCOL[g.p]};line-height:1">Power up ${POWERS[g.p]}</div><p style="font-size:20px;line-height:1.5;color:#dbe4f0">Play it fair, safe and the right way to earn a ${POWERS[g.p]} box on your card!</p></div></div>
    <button class="btn" data-x>Let's play!</button></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove()});document.body.appendChild(o);
}

/* game day: diagram, timer, music, roles, rules */
let T=null;
function gameDay(){
  const c=curClass(),w=c.weeks[c.weeks.filter(w=>w.done).length],g=G[w.game],hc=PCOL[g.p],roles=(HUD[g.id]&&HUD[g.id].roles)||[];
  const o=document.createElement('div');o.className='gday';o.style.setProperty('--hc',hc);
  o.innerHTML=`<div class="gd-top"><span class="power-pill" style="--hc:${hc}"><img src="${A.icons[g.p]}" alt="">${POWERS[g.p].toUpperCase()}</span><h2 class="disp">${esc(g.name)}</h2><button class="ghost" data-gd="rules" style="min-height:44px">📜 Rules</button><button class="x" data-gd="close" style="width:44px;height:44px;border-radius:50%;border:1px solid #ffffff33;background:#0b1527;font-size:22px">×</button></div>
  <div class="gd-body"><div class="gd-diag">${DIAG[g.id]?`<img src="${DIAG[g.id]}" alt="${esc(g.name)} field diagram">`:`<div class="none">No field diagram for this game yet.</div>`}</div>
  <div class="gd-side">
    <div class="gd-box"><h4>ROUND TIMER</h4><div class="timer"><div class="clock" id="gd-clock"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" id="gd-arc" cx="50" cy="50" r="44" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/></svg><b id="gd-time">5:00</b></div>
      <div class="tctl"><div class="row">${[1,3,5].map(m=>`<button class="pre ${m===5?'on':''}" data-min="${m}">${m} MIN</button>`).join('')}</div><div class="row"><button class="btn" id="gd-go" style="flex:1">Start</button><button class="ghost" id="gd-reset">Reset</button></div></div></div></div>
    <div class="gd-box"><a class="music" href="${SONG.url}" target="_blank" rel="noopener">${g.img?`<img src="${g.img}" alt="">`:''}<div><b>${esc(SONG.title)}</b><span>Game music · opens Apple Music</span></div><i>▶</i></a></div>
    ${roles.length?`<div class="gd-box"><h4>ROLES IN THIS GAME</h4><div class="roles">${roles.map((r,i)=>`<div class="role"><span>${esc(r)}</span><button data-role="${i}" data-d="-1">−</button><b id="role${i}">0</b><button data-role="${i}" data-d="1">+</button></div>`).join('')}</div></div>`:''}
    <div class="gd-box rules" id="gd-rules" hidden><h4>HOW TO PLAY</h4>${g.setup?`<p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#dbe4f0"><b>Setup:</b> ${esc(g.setup)}</p>`:''}<ol>${(g.steps||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div>
  </div></div>
  <div class="gd-foot"><button class="ghost" data-gd="close">Back</button><button class="btn" data-gd="award">Game over: award levels →</button></div>`;
  document.body.appendChild(o);
  let lock=null;try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{})}catch(e){}
  const _rm=o.remove.bind(o);o.remove=()=>{try{lock&&lock.release()}catch(e){}_rm()};
  let total=300,left=300,run=false,iv=0;const counts=roles.map(()=>0);
  function draw(){const m=Math.floor(left/60),s=left%60;o.querySelector('#gd-time').textContent=m+':'+String(s).padStart(2,'0');o.querySelector('#gd-arc').style.strokeDashoffset=(1-left/total).toFixed(4);o.querySelector('#gd-clock').classList.toggle('end',left===0);o.querySelector('#gd-go').textContent=run?'Pause':left===0?'Again':'Start'}
  function stop(){clearInterval(iv);run=false}
  function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)();[0,.25,.5].forEach(t0=>{const os=a.createOscillator(),gn=a.createGain();os.frequency.value=880;gn.gain.value=.18;os.connect(gn);gn.connect(a.destination);os.start(a.currentTime+t0);os.stop(a.currentTime+t0+.18)})}catch(e){}}
  T={stop};
  o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const dd=b.dataset;
    if(dd.min){stop();total=left=+dd.min*60;o.querySelectorAll('.pre').forEach(p=>p.classList.toggle('on',p===b));draw()}
    else if(b.id==='gd-go'){if(run){stop()}else{if(left===0)left=total;run=true;iv=setInterval(()=>{left=Math.max(0,left-1);if(left===0){stop();beep()}draw()},1000)}draw()}
    else if(b.id==='gd-reset'){stop();left=total;draw()}
    else if(dd.role!==undefined){const i=+dd.role;counts[i]=Math.max(0,counts[i]+(+dd.d));o.querySelector('#role'+i).textContent=counts[i]}
    else if(dd.gd==='rules'){const r=o.querySelector('#gd-rules');r.hidden=!r.hidden;if(!r.hidden)r.scrollIntoView({behavior:'smooth',block:'nearest'})}
    else if(dd.gd==='close'){stop();o.remove()}
    else if(dd.gd==='award'){stop();o.remove();const gEl=document.getElementById('award-grid');if(gEl)gEl.scrollIntoView({behavior:'smooth',block:'start'})}});
  draw();
}

/* finishing a week: summary, then next week's game is revealed */
function weekDone(c,i,g,w){
  const nx=c.weeks[i+1],ng=nx&&G[nx.game];const o=document.createElement('div');o.className='ov center';
  o.innerHTML=`<div class="box" style="max-width:620px;text-align:center"><div class="eyebrow" style="color:${PCOL[g.p]}">Week ${i+1} complete</div><h2 class="disp" style="margin:4px 0 0;font-size:52px;line-height:1">Great class!</h2>
    <div class="sum"><div><b>${w.earned.length}<small style="font-size:22px;color:var(--mut)"> / ${c.kids.length}</small></b><span>EARNED +1 ${POWERS[g.p].toUpperCase()}</span></div></div>
    ${ng?`<div class="eyebrow" style="margin-top:18px">Next week's mission</div><div class="flip"><div class="inner"><div class="f"><img src="${A.back}" alt=""></div><div class="f front">${gameArt(nx.game)}</div></div></div>
      <div class="reveal-txt"><div class="disp" style="font-size:40px;line-height:1">${esc(ng.name)}</div><span class="power-pill" style="--hc:${PCOL[ng.p]};margin-top:8px"><img src="${A.icons[ng.p]}" alt="">POWERS UP ${POWERS[ng.p].toUpperCase()}</span></div>`
      :i+1>=WEEKS?`<p style="font-size:18px">That was the last week of the program! 🎉</p>`:`<p class="muted">No game picked for next week yet.</p>`}
    <div style="margin-top:20px"><button class="btn" data-x>See the map →</button></div></div>`;
  o.addEventListener('click',e=>{if(e.target.closest('[data-x]')){o.remove();render();window.scrollTo({top:0,behavior:'smooth'})}});document.body.appendChild(o);
}
/* looking back at a finished week */
function weekRecap(i){
  const c=curClass(),w=c.weeks[i],g=G[w.game];const o=document.createElement('div');o.className='ov';
  o.innerHTML=`<div class="box" style="max-width:760px"><button class="x" data-x>×</button><div class="eyebrow" style="color:${PCOL[g.p]}">Week ${i+1} · finished</div><h2 class="disp" style="margin:2px 0 8px;font-size:44px">${esc(g.name)}</h2>
    <span class="power-pill" style="--hc:${PCOL[g.p]}"><img src="${A.icons[g.p]}" alt="">${w.earned.length} OF ${c.kids.length} EARNED +1 ${POWERS[g.p].toUpperCase()}</span>
    <div class="mini">${w.earned.map(id=>`<img data-kid="${id}" data-scale="0.25" alt="">`).join('')||'<p class="muted">Nobody was marked this week.</p>'}</div></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove()});document.body.appendChild(o);paintCards(o);
}
/* picture day: go through every card without a picture */
function picDay(){
  const c=curClass();let list=c.kids.filter(k=>!k.photo);if(!list.length){toast('Every card already has a picture. 📸');return}
  let i=0;const o=document.createElement('div');o.className='ov center';document.body.appendChild(o);
  async function show(){if(i>=list.length){o.innerHTML=`<div class="box picday" style="max-width:520px"><div class="disp" style="font-size:50px;color:var(--gold)">All done! 📸</div><p class="muted">Every card has its picture.</p><button class="btn" data-x>Back to class</button></div>`;return}
    const k=list[i];o.innerHTML=`<div class="box picday" style="max-width:560px"><div class="eyebrow">Picture day · ${i+1} of ${list.length}</div><div class="prog-dots">${list.map((_,j)=>`<i class="${j<i?'on':j===i?'cur':''}"></i>`).join('')}</div><img id="pd-img" alt="Player ${k.num}"><div class="disp" style="font-size:40px;line-height:1">Player ${k.num}</div>
      <div class="row" style="justify-content:center"><button class="btn" data-pp>📷 Take or choose picture</button><button class="ghost" data-skip>Skip</button></div><button class="ghost" data-x style="min-height:40px">Finish later</button></div>`;
    o.querySelector('#pd-img').src=await cardURL(k,c.age,.45)}
  o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!==undefined){o.remove();render()}else if(b.dataset.skip!==undefined){i++;show()}else if(b.dataset.pp!==undefined){const k=list[i];pickPhoto(k,async()=>{save();o.querySelector('#pd-img').src=await cardURL(k,c.age,.45);toast('Player '+k.num+' looks awesome!');setTimeout(()=>{i++;show()},900)})}});
  show();
}
/* print week: the whole class as it will print */
function printView(){
  const c=curClass(),done=c.weeks.filter(w=>w.done).length;const o=document.createElement('div');o.className='ov';
  o.innerHTML=`<div class="box"><button class="x" data-x>×</button><div class="eyebrow">Print cards</div><h2 class="disp" style="margin:2px 0 4px;font-size:44px">${c.kids.length} cards ready to print</h2><p class="muted" style="margin:0">Each card shows the boxes earned through week ${done}. 9 cards per page, 2.5\" × 3.5\" with crop marks, same as the card studio's class sheets.</p>
    <div class="sheet">${c.kids.map(k=>`<img data-kid="${k.id}" data-scale="0.3" alt="">`).join('')}</div>
    <div class="row"><button class="btn" data-pdf>⬇ Download print-ready PDF</button><span class="muted">${c.kids.filter(k=>!k.photo).length?'⚠️ '+c.kids.filter(k=>!k.photo).length+' cards still have no picture.':'Every card has a picture ✓'}</span></div></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))o.remove();else if(e.target.closest('[data-pdf]'))printPDF(c)});
  document.body.appendChild(o);paintCards(o);
}
async function printPDF(c){
  if(!window.jspdf){toast('The PDF maker needs an internet connection the first time. Try again when online.');return}
  toast('Making the PDF…');const pdf=new window.jspdf.jsPDF({unit:'in',format:'letter'});
  for(let i=0;i<c.kids.length;i++){const k=c.kids[i],slot=i%9;if(i&&!slot)pdf.addPage();
    const x=0.5+(slot%3)*2.5,y=0.25+Math.floor(slot/3)*3.5;pdf.addImage(await cardURL(k,c.age,1),'JPEG',x,y,2.5,3.5);
    if(slot===8||i===c.kids.length-1)marks(pdf)}
  pdf.save((curSchool().name+'_'+c.name+'_cards').replace(/[^a-z0-9]+/gi,'_')+'.pdf');
}
function marks(pdf){pdf.setDrawColor(0,0,0);pdf.setLineWidth(0.004);const mk=0.12,gp=0.04;
  [[0.5,0.25],[3.0,0.25],[5.5,0.25],[8.0,0.25],[0.5,3.75],[8.0,3.75],[0.5,7.25],[8.0,7.25],[0.5,10.75],[3.0,10.75],[5.5,10.75],[8.0,10.75]].forEach(([x,y])=>{
    if(x<=0.51)pdf.line(x-gp-mk,y,x-gp,y);if(x>=7.99)pdf.line(x+gp,y,x+gp+mk,y);if(y<=0.26)pdf.line(x,y-gp-mk,x,y-gp);if(y>=10.74)pdf.line(x,y+gp,x,y+gp+mk)})}
/* the card wall: show the whole class their cards */
function cardWall(){
  const c=curClass();const o=document.createElement('div');o.className='wall';
  o.innerHTML=`<button class="x" data-x>×</button><div class="eyebrow" style="text-align:center">${esc(curSchool().name)} · ${esc(c.name)}</div><h2 class="disp">Our Super Moverz</h2>
    <div class="grid">${c.kids.map((k,i)=>`<button class="pc" data-big="${k.id}" style="--dl:${(i*0.06).toFixed(2)}s"><img class="face" data-kid="${k.id}" data-scale="0.45" alt="">${k.photo?'':`<span class="num"><b>${k.num}</b></span>`}<span class="tag">${TIERS[k.tier].toUpperCase()} · ${total(k)}/15</span></button>`).join('')}</div>`;
  o.addEventListener('click',e=>{if(e.target.closest('[data-x]'))o.remove();else{const b=e.target.closest('[data-big]');if(b)bigCard(b.dataset.big)}});
  document.body.appendChild(o);paintCards(o);
}
/* the next program: same school, every kid keeps their card */
function nextProgram(){
  const s=curSchool(),c=curClass();
  W={step:1,school:s.name,cls:'Next Program',age:c.age,count:c.kids.length,kids:JSON.parse(JSON.stringify(c.kids)),weeks:Array.from({length:WEEKS},()=>({game:null,done:false,earned:[]}))};go({name:'wizard'});
  toast('Every kid keeps their card, tier and boxes.');
}
/* backup + restore */
function backup(){const b=new Blob([JSON.stringify(S)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='super-moverz-programs-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();toast('Backup saved to your downloads. 💾')}
function restore(){const f=document.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=()=>{const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.schools)throw 0;S=d;S.schools.forEach(s=>s.classes.forEach(c=>c.kids.forEach(k=>{if(k.photo&&k.photo.startsWith('data:'))photoPut(k.id,k.photo)})));save();cache.clear();go({name:'home'});toast('Backup loaded.')}catch(e){toast('That file is not a Super Moverz backup.')}};r.readAsText(f.files[0])};f.click()}

/* pictures */
let picCb=null;
function pickPhoto(kid,cb){picCb={kid,cb};$('#file').value='';$('#file').click()}
$('#file').addEventListener('change',e=>{const f=e.target.files[0];if(!f||!picCb)return;const r=new FileReader();r.onload=async()=>{const im=await loadImg(r.result);const s=Math.min(1,700/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=im.naturalWidth*s;c.height=im.naturalHeight*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);picCb.kid.photo=c.toDataURL('image/jpeg',.82);photoPut(picCb.kid.id,picCb.kid.photo);picCb.cb();picCb=null};r.readAsDataURL(f)});

/* ───────── taps ───────── */
document.addEventListener('input',e=>{if(e.target.id==='w-school')W.school=e.target.value;if(e.target.id==='w-cls')W.cls=e.target.value});
document.addEventListener('click',e=>{
  if(Date.now()-suppress<300)return;
  const sl=e.target.closest('.bnode');if(sl&&!e.target.closest('[data-unslot]')){const i=+sl.dataset.slot,weeks=weeksNow();if(sl.classList.contains('locked')){toast('Week '+(i+1)+' was already played.');return}
    if(selGame){const id=selGame;selGame=null;placeGame(id,i)}else picker(weeks,i,id=>{weeks[i].game=id;changed()});return}
  const t=e.target.closest('button,[data-open]');if(!t||t.closest('.ov,.rankup,.wall,.gday'))return;
  const d=t.dataset;
  if(d.go)go({name:d.go});
  else if(d.open){const[s,c]=d.open.split('|');go({name:'class',school:s,cls:c,tab:'week'})}
  else if(d.act==='new')newWizard();
  else if(d.wiz){const n=W.step+(+d.wiz);if(n===1&&!W.school.trim()){toast('Type the school name first.');return}W.step=n;render();window.scrollTo(0,0)}
  else if(d.age){W.age=+d.age;render()}
  else if(d.cnt){W.count=Math.max(1,Math.min(30,W.count+(+d.cnt)));$('#w-cnt').textContent=W.count}
  else if(d.kidtap&&d.mode==='wiz'){const k=W.kids.find(x=>x.id===d.kidtap);tierOrPhoto(k)}
  else if(d.kidtap&&d.mode==='view')bigCard(d.kidtap);
  else if(d.dragGame){selGame=selGame===d.dragGame?null:d.dragGame;keepScroll(render);if(selGame)toast('Now tap the week for <b>'+esc(G[selGame].name)+'</b>.')}
  else if(d.unslot!==undefined){weeksNow()[+d.unslot].game=null;changed()}
  else if(d.tf!==undefined){trayFilter=+d.tf;keepScroll(render)}
  else if(d.act==='clearweeks'){const lk=lockedNow();weeksNow().forEach((w,i)=>{if(i>=lk)w.game=null});changed()}
  else if(d.pickwk!==undefined){const weeks=view.name==='wizard'?W.weeks:curClass().weeks;const i=+d.pickwk;if(view.name==='class'&&weeks[i].done){toast('Week '+(i+1)+' is already finished.');return}picker(weeks,i,id=>{weeks[i].game=id;if(view.name==='class')save();render()})}
  else if(d.act==='autofill'){autofill(weeksNow());changed()}
  else if(d.act==='finish'){if(W.weeks.some(w=>!w.game)&&!confirm('Some weeks have no game yet. You can pick them later. Start anyway?'))return;
    let s=S.schools.find(x=>x.name.toLowerCase()===W.school.trim().toLowerCase());if(!s){s={id:uid(),name:W.school.trim(),classes:[]};S.schools.push(s)}
    const c={id:uid(),name:W.cls.trim()||'Program',age:W.age,kids:W.kids,weeks:W.weeks};s.classes.push(c);save();W=null;go({name:'class',school:s.id,cls:c.id,tab:'week'});toast('Program started. Week 1 is ready!')}
  else if(d.tab){view.tab=d.tab;bonusPower=null;render()}
  else if(d.award)award(d.award);
  else if(d.act==='all'){const c=curClass(),w=c.weeks[c.weeks.filter(w=>w.done).length],g=G[w.game];let ranks=[];c.kids.forEach(k=>{if(!w.earned.includes(k.id)&&k.scores[g.p]<3){bump(k,g.p,1);w.earned.push(k.id);if(total(k)>=15)ranks.push(k)}});save();render();ranks.forEach(checkRank)}
  else if(d.act==='bonus-on'){bonusPower=0;render()}
  else if(d.act==='bonus-off'){bonusPower=null;render()}
  else if(d.bp!==undefined){bonusPower=+d.bp;render()}
  else if(d.act==='endweek'){const c=curClass(),done=c.weeks.filter(w=>w.done).length,w=c.weeks[done],g=G[w.game];w.done=true;save();bonusPower=null;weekDone(c,done,g,w);}
  else if(d.act==='picday')picDay();
  else if(d.act==='print')printView();
  else if(d.act==='wall')cardWall();
  else if(d.act==='nextprog')nextProgram();
  else if(d.act==='backup')backup();
  else if(d.act==='restore')restore();
  else if(d.act==='gameday')gameDay();
  else if(d.node!==undefined){const c=curClass(),i=+d.node,done=c.weeks.filter(w=>w.done).length;if(i>Math.min(done,WEEKS-1)){toast('Week '+(i+1)+' is still a surprise! Coaches can see it in The Season tab.')}else if(c.weeks[i].done)weekRecap(i);else{view.tab='week';render()}}
  else if(d.act==='show')showClass();
});
function tierOrPhoto(k){
  const o=document.createElement('div');o.className='ov';o.style.alignItems='center';
  o.innerHTML=`<div class="box" style="max-width:520px"><button class="x" data-x>×</button><div class="eyebrow">Player ${k.num}</div><h2 class="disp" style="margin:2px 0 14px;font-size:38px">Set up this card</h2>
    <div class="field"><label>Current tier</label><div class="chips">${TIERS.map((t,i)=>`<button class="chip ${k.tier===i?'on':''}" data-tier="${i}">${t}</button>`).join('')}</div></div>
    <div class="row"><button class="btn" data-pic>📷 ${k.photo?'Change picture':'Add picture'}</button>${k.photo?'<button class="ghost" data-nopic>Remove picture</button>':''}</div></div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-tier],[data-pic],[data-nopic],[data-x]');if(e.target===o||(b&&b.dataset.x!==undefined)){o.remove();return}if(!b)return;
    if(b.dataset.tier!==undefined){k.tier=+b.dataset.tier;o.remove();render()}else if(b.dataset.pic!==undefined){o.remove();pickPhoto(k,render)}else if(b.dataset.nopic!==undefined){k.photo=null;photoDel(k.id);o.remove();render()}});
  document.body.appendChild(o);
}

/* ───────── mockup buttons ───────── */
if(/[?&]embed=1/.test(location.search))document.documentElement.classList.add('embed');
document.getElementById('app').innerHTML='<div class="loading-msg">Loading your programs…</div>';
Promise.all([loadGames(),load()]).then(render).catch(e=>{document.getElementById('app').innerHTML='<div class="loading-msg">Could not load the game library. Check your connection and reload.</div>';console.error(e)});
window.__programs={get S(){return S},go,view:()=>view};
