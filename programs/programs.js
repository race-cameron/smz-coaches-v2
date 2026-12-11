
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
function kname(k){return k.name&&k.name.trim()?k.name.trim():'Player '+k.num}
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
  document.body.classList.toggle('in-class',view.name==='class');
  if(view.name==='home')app.innerHTML=homeView();
  else if(view.name==='wizard')app.innerHTML=wizardView();
  else if(view.name==='class')app.innerHTML=classView();
  app.firstElementChild&&app.firstElementChild.classList.add('fadein');
  paintCards(app);
  if(flashSlot>=0){const n=app.querySelector(`.bnode[data-slot="${flashSlot}"] .slot`);if(n)n.animate([{transform:'scale(1.25)',boxShadow:'0 0 0 4px #fff,0 0 40px #facc15'},{transform:'scale(1)'}],{duration:600,easing:'cubic-bezier(.2,1.4,.4,1)'});flashSlot=-1}
  const j=document.getElementById('journey'),n=j&&j.querySelector('.node.now');if(j&&n)j.scrollLeft=Math.max(0,n.offsetLeft-j.clientWidth/2);
}

function homeView(){
  let h=`<div class="ctop"><div class="crumbs"><div class="eyebrow">Your schools and classes</div><h1 class="disp">My Programs</h1></div><div class="gear-row"><button class="allcards" data-act="library">🃏 All cards</button><button class="gear" data-act="settings" aria-label="Settings">⚙︎</button></div></div>`;
  if(!S.schools.length)h+=`<div class="sec" style="text-align:center;padding:46px 20px"><div class="disp" style="font-size:40px">No classes yet</div><p class="muted" style="font-size:16px;margin:8px 0 22px">Add the school you coach at and set up your first 10-week program.</p><button class="btn" data-act="new">+ Add a class</button></div>`;
  else{
    h+=`<div class="tiles">`;
    S.schools.forEach(s=>s.classes.forEach(c=>{const done=c.weeks.filter(w=>w.done).length,wk=c.weeks[Math.min(done,WEEKS-1)],g=G[wk.game];
      h+=`<button class="tile" data-open="${s.id}|${c.id}"><div class="t1">${g&&g.img&&done<WEEKS?`<img class="gimg" src="${g.img}" alt="">`:''}<div style="flex:1;min-width:0"><h2 class="disp">${esc(s.name)}</h2><div class="meta">${esc(c.name)} · ${AGES[c.age]} · ${c.kids.length} kids</div></div><span class="disp" style="font-size:36px;color:var(--gold)">›</span></div>
      <div class="nextg">${done>=WEEKS?'Program complete 🎉':`Week ${done+1} · ${g?esc(g.name):'no game yet'}`}${g&&done<WEEKS?` <span style="color:${PCOL[g.p]}">· ${POWERS[g.p]}</span>`:''}</div><div class="bar"><i style="width:${done*10}%"></i></div></button>`}));
    h+=`<button class="tile add" data-act="new">+ Add a class</button></div>`;
  }
  return `<div>${h}</div>`;
}
function settingsView(){
  const o=document.createElement('div');o.className='ov center';
  o.innerHTML=`<div class="box" style="max-width:560px"><button class="x" data-x>×</button><div class="eyebrow">Settings</div><h2 class="disp" style="margin:2px 0 14px;font-size:40px">This device</h2>
    <button class="mrow" data-sact="backup"><span class="ic">💾</span><span class="tx"><b>Back up my programs</b><small>Saves every class, card and picture to one file.</small></span><span class="go">›</span></button>
    <button class="mrow" data-sact="restore"><span class="ic">📂</span><span class="tx"><b>Load a backup</b><small>Bring programs back from a backup file.</small></span><span class="go">›</span></button>
    <p class="muted" style="margin:6px 0 0;font-size:13px">Programs are saved on this device only. Back up at the end of every week.</p></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();return}const b=e.target.closest('[data-sact]');if(b){o.remove();b.dataset.sact==='backup'?backup():restore()}});document.body.appendChild(o);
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
function nm(k){return k.name&&k.name.trim()?`<span class="nm">${esc(k.name.trim())}</span>`:''}
function kidTile(k,age,mode){return `<button class="pc ${k.name&&k.name.trim()?'named':''}" data-kidtap="${k.id}" data-mode="${mode}"><img class="face" data-kid="${k.id}" alt="${esc(kname(k))}">${k.photo?'':`<span class="num"><b>${k.num}</b><small>${mode==='wiz'?'TAP TO SET UP':'NO PICTURE YET'}</small></span>`}<span class="tag">${TIERS[k.tier].toUpperCase()}</span>${nm(k)}</button>`}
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
const CB=[['today','Today','<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.5l5 3.5-5 3.5z"/></svg>'],['season','Season','<svg viewBox="0 0 24 24"><path d="M4 18c3-1 4-5 8-5s5 4 8 3"/><circle cx="4" cy="18" r="1.6"/><circle cx="12" cy="13" r="1.6"/><circle cx="20" cy="16" r="1.6"/><path d="M12 9V4l4 1.6-4 1.6"/></svg>'],['players','Players','<svg viewBox="0 0 24 24"><rect x="3" y="4" width="8" height="11" rx="1.5"/><rect x="13" y="4" width="8" height="11" rx="1.5"/><path d="M5 19h14"/></svg>'],['cards','Collection','<svg viewBox="0 0 24 24"><rect x="3" y="6" width="11" height="15" rx="1.6" transform="rotate(-8 8.5 13.5)"/><rect x="10" y="3" width="11" height="15" rx="1.6"/><path d="M15.5 8l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/></svg>'],['more','More','<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>']];
function classView(){
  const s=curSchool(),c=curClass();if(!c){view={name:'home'};return homeView()}
  let tab=view.tab||'today';if(!CB.some(x=>x[0]===tab))tab=view.tab='today';
  const done=c.weeks.filter(w=>w.done).length,wi=Math.min(done,WEEKS-1),complete=done>=WEEKS;
  const needPics=c.kids.some(k=>!k.photo)&&done>=1,printWk=done>=8;
  let h=`<div class="ctop"><button class="back" data-go="home">← Back</button><div class="crumbs"><div class="eyebrow">${esc(c.name)} · ${AGES[c.age]}</div><h1 class="disp">${esc(s.name)}</h1></div><span class="wkchip">${complete?'Complete':'Week '+(wi+1)+' of 10'}</span></div>`;
  h+=`<nav class="classbar">${CB.map(([k,l,ic])=>`<button class="${tab===k?'on':''}" data-tab="${k}">${ic}${l}${(k==='players'&&needPics)||(k==='more'&&printWk&&!complete)?'<i class="dot"></i>':''}</button>`).join('')}</nav>`;
  if(tab==='today')h+=todayView(c,wi,done);
  if(tab==='season')h+=seasonView(c,wi,done);
  if(tab==='players')h+=playersView(c,needPics);
  if(tab==='cards')h+=cardsView(c,wi,done);
  if(tab==='more')h+=moreView(c,complete,printWk);
  return `<div>${h}</div>`;
}
function strip10(c,wi,done){
  return `<button class="strip10" data-tab="season"><b>Week ${Math.min(done+1,10)} of 10</b><span class="dots10">${c.weeks.map((w,i)=>{const g=G[w.game];return `<i class="${w.done?'done':i===wi&&done<WEEKS?'now':''}" style="--wc:${g?PCOL[g.p]:'#666'}"></i>`}).join('')}</span><span>See the season ›</span></button>`;
}
let LAYOUT='cards';try{LAYOUT=localStorage.getItem('smz-programs-layout')||'cards'}catch(e){}
function viewSwitch(){return `<span class="viewsw" role="group" aria-label="Show as"><button class="${LAYOUT==='cards'?'on':''}" data-layout="cards"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="9" rx="1"/><rect x="13" y="4" width="7" height="9" rx="1"/><rect x="4" y="15" width="7" height="5" rx="1"/><rect x="13" y="15" width="7" height="5" rx="1"/></svg>Cards</button><button class="${LAYOUT==='list'?'on':''}" data-layout="list"><svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>List</button></span>`}
function pdots(k){return `<span class="pdots" aria-label="${total(k)} of 15 boxes">${[0,1,2,3,4].map(p=>`<span style="--c:${PCOL[p]}">${[0,1,2].map(b=>`<i class="${b<k.scores[p]?'on':''}"></i>`).join('')}</span>`).join('')}</span>`}
function kidRow(k,attr,tagText,cls,pc){return `<button class="lrow ${cls||''}" ${attr} style="--pc:${pc||'#facc15'}"><img class="face lthumb" data-kid="${k.id}" data-scale="0.18" alt="">${k.photo?'':`<span class="lnum">${k.num}</span>`}<span class="ltx"><b>${esc(kname(k))}</b><small>${TIERS[k.tier].toUpperCase()} · ${total(k)}/15</small></span>${pdots(k)}${tagText!=null?`<span class="tag">${tagText}</span>`:''}</button>`}
function head(title,line){return `<div class="sec-head"><h2 class="disp">${title}</h2><p>${line}</p></div>`}
function seasonView(c,wi,done){
  if(view.edit)return `<div class="sec-head" style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px"><div><h2 class="disp">Edit season</h2><p>Drag games onto the weeks. Two games for every power keeps the season balanced.</p></div><button class="btn" data-act="doneseason" style="flex:none">Done ✓</button></div><div class="sec">${curriculumEditor(c.weeks,done)}</div>`;
  const n=balance(c.weeks),ok=n.every(x=>x===2);
  return head('Season','Your 10-week plan. Each game powers up one crystal.')+journeyMap(c,wi,done)+(done?`<p class="jhint">Tap a finished week to fix who earned it.</p>`:'')+`<div class="sec"><div class="sec-title"><h3 class="disp">Power balance</h3><span class="muted">${ok?'Every power has 2 games ✓':'Aim for 2 games per power'}</span></div>${balanceHTML(c.weeks)}</div><div class="mainact"><button class="btn" data-act="editseason">✎ Edit season</button></div>`;
}
function playersView(c,needPics){
  const miss=c.kids.filter(k=>!k.photo).length;
  const named=c.kids.filter(k=>k.name&&k.name.trim()).length;
  return head('Players','Every Super Mover\'s card. Tap a card to see or edit their powers.')+
    (needPics?`<div class="notice"><span style="font-size:24px">📸</span><b>${miss} card${miss>1?'s':''} still need${miss>1?'':'s'} a picture.</b></div>`:'')+
    `<div class="sec-title"><button class="chip" data-act="names">✎ ${named?'Edit names ('+named+'/'+c.kids.length+')':'Add names'}</button>${viewSwitch()}</div>`+
    (LAYOUT==='list'?`<div class="list">${c.kids.map(k=>kidRow(k,`data-kidtap="${k.id}" data-mode="view"`,null)).join('')}</div>`:`<div class="grid small">${c.kids.map(k=>kidTile(k,c.age,'view')).join('')}</div>`)+
    (miss?`<div class="mainact"><button class="btn" data-act="picday">📸 Add pictures</button></div>`:'');
}
function moreView(c,complete,printWk){
  const row=(act,ic,title,sub,badge,off)=>`<button class="mrow ${off?'off':''}" data-act="${act}"><span class="ic">${ic}</span><span class="tx"><b>${title}</b><small>${sub}</small></span>${badge?`<span class="badge2">${badge}</span>`:''}<span class="go">›</span></button>`;
  return head('More','Tools you only need sometimes.')+`<div class="sec">`+
    row('print','🖨️','Print cards','Every kid\'s card with the boxes earned so far.',printWk&&!complete?'PRINT WEEK':'')+
    row('wall','📺','Show everyone\'s cards','Put the whole class\'s cards up on the big screen.')+
    row('classdetails','✏️','Class details','Change the class name or age group.')+
    row('recap','🎬','Season recap','A swipeable story of the season to show the class.',complete?'NEW':'',!complete)+
    row('nextprog','➡️','Start the next program',complete?'Every kid keeps their card, tier and boxes.':'Available after week 10.','',!complete)+
    `</div>`;
}
function classDetails(){
  const c=curClass();const o=document.createElement('div');o.className='ov center';
  o.innerHTML=`<div class="box" style="max-width:560px"><button class="x" data-x>×</button><div class="eyebrow">Class details</div><h2 class="disp" style="margin:2px 0 14px;font-size:40px">${esc(c.name)}</h2>
    <div class="field"><label>Class name</label><input class="input" id="cd-name" value="${esc(c.name)}"></div>
    <div class="field"><label>Age group</label><div class="chips">${AGES.map((a,i)=>`<button class="chip ${c.age===i?'on':''}" data-cdage="${i}">${a}</button>`).join('')}</div></div>
    <button class="btn" data-cdsave>Save</button></div>`;
  let age=c.age;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();return}const b=e.target.closest('[data-cdage]');if(b){age=+b.dataset.cdage;o.querySelectorAll('[data-cdage]').forEach(x=>x.classList.toggle('on',x===b))}
    if(e.target.closest('[data-cdsave]')){c.name=o.querySelector('#cd-name').value.trim()||c.name;c.age=age;save();cache.clear();o.remove();render();toast('Class details saved.')}});
  document.body.appendChild(o);
}

function journeyMap(c,wi,done){
  const W=980,H=250,pts=c.weeks.map((w,i)=>[60+i*(W-120)/9, i%2?168:86]);
  let d='M'+pts[0][0]+' '+pts[0][1];for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],mx=(p[0]+q[0])/2;d+=` C${mx} ${p[1]} ${mx} ${q[1]} ${q[0]} ${q[1]}`}
  const frac=done>=WEEKS?1:wi/9;
  return `<div class="journey" id="journey"><div class="jmap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="${d}"/><path class="glow" d="${d}" pathLength="1" stroke-dasharray="${frac} 1"/><path class="lit" d="${d}" pathLength="1" stroke-dasharray="${frac} 1"/>${frac>0&&done<WEEKS?`<circle class="runner" r="5"><animateMotion dur="2.6s" repeatCount="indefinite" keyPoints="0;${frac.toFixed(3)}" keyTimes="0;1" calcMode="linear" path="${d}"/></circle>`:''}</svg>
  ${c.weeks.map((w,i)=>{const g=G[w.game],st=w.done?'done':i===wi&&done<WEEKS?'now':i>wi?'lock':'';return `<button class="node ${st}" data-node="${i}" style="left:${pts[i][0]/W*100}%;top:${pts[i][1]/H*100}%;--wc:${g?PCOL[g.p]:'#666'}"><span class="ring"></span><div class="slot">${g&&i<=wi?gameArt(w.game):`<img src="${A.back}" alt="">`}${i>wi?'<span class="q">?</span>':''}</div><small>WEEK ${i+1}</small></button>`}).join('')}</div></div>`;
}
let bonusPower=null;
function todayCards(c,wi,g){const gv=givenOf(c),wk=wi+1,gc=gameCardOf(c.weeks[wi].game),rec=recGuardian(c,g.p);
  const thisWk=rec&&rec.all.find(v=>gv[v.id]===wk),v=rec&&(thisWk||rec.next);
  return `<div class="tcards">${v?`<div class="tcard" style="--vc:${PCOL[g.p]}"><img src="${v.img}" alt=""><span><small>Recommended Guardian card</small><b>${esc(v.name)} · ${v.lvl}</b><em>${thisWk?'✓ Handed out this week':'The '+POWERS[g.p]+' Guardian\'s next card for this class'}</em></span>${thisWk?'':`<button class="btn sm" data-tgive="${v.id}">Hand it out</button>`}</div>`:rec?`<div class="tcard"><span><small>Recommended Guardian card</small><b>Every ${esc(rec.all[0].name)} card is handed out ✓</b></span></div>`:''}
    ${gc?`<div class="tcard"><img src="${gc.img}" alt=""><span><small>Game card</small><b>${esc(gc.name)}</b><em>${gv[gc.id]?'✓ In the Collection · week '+gv[gc.id]:'Goes into the Collection when you finish the week'}</em></span></div>`:''}</div>`}
function todayView(c,wi,done){
  if(done>=WEEKS){const lv=c.weeks.reduce((a,w)=>a+w.earned.length,0);return head('Today','This program is finished.')+`<div class="sec" style="text-align:center;padding:30px 18px"><div class="disp" style="font-size:clamp(44px,7vw,66px);color:var(--gold);line-height:1">Program complete!</div>
    <div class="sum"><div><b>10</b><span>GAMES PLAYED</span></div><div><b>${lv}</b><span>LEVELS EARNED</span></div><div><b>${c.rankups||0}</b><span>RANK UPS</span></div></div></div><div class="sec rcpromo"><div><b class="disp">Season recap</b><span>Show the class their season as a story: missions, powers and cards.</span></div><button class="btn" data-act="recap">🎬 Watch the recap</button></div>${pastWeeks(c)}<div class="mainact"><button class="btn" data-act="nextprog">Start the next program →</button></div>`}
  const w=c.weeks[wi],g=G[w.game];
  if(!g)return head('Today','Week '+(wi+1)+' of 10.')+`<div class="sec" style="text-align:center;padding:36px 18px"><div class="disp" style="font-size:36px">No game picked for week ${wi+1}</div><p class="muted">Pick one in the Season section.</p></div><div class="mainact"><button class="btn" data-act="editseason">Pick a game</button></div>`;
  const pc=PCOL[g.p],earned=new Set(w.earned);
  let h=head('Today','Run this week\'s class: play the game, then mark who earned it.')+strip10(c,wi,done);
  h+=`<div class="sec" style="--hc:${pc};border-color:${pc}88"><div class="hero2"><div>${g.img?`<img class="gcard" src="${g.img}" alt="${esc(g.name)} game card">`:''}</div><div><div class="eyebrow" style="color:${pc}">This week's game</div><h3 class="disp">${esc(g.name)}</h3>
    <span class="power-pill" style="--hc:${pc}"><img src="${A.icons[g.p]}" alt="">POWERS UP ${POWERS[g.p].toUpperCase()}</span>
    <details class="lookfor"><summary>WHAT WE'RE LOOKING FOR</summary><p>${esc(g.obj||g.focus||'')}</p></details>
    <div class="mini-act"><button class="ghost" data-act="show" style="min-height:46px">📺 Show the class</button><button class="ghost" data-act="gameday" style="min-height:46px;border-color:${pc}">▶ Start the game</button></div></div></div>${todayCards(c,wi,g)}</div>`;
  h+=`<div class="sec"><div class="sec-title"><div><h3 class="disp">Who earned +1 ${POWERS[g.p]}?</h3><span class="muted">Tap each Super Mover who played it fair, safe and right.</span></div><span class="row" style="gap:12px"><span class="count">${earned.size} / ${c.kids.length}</span>${viewSwitch()}</span></div>
    <div class="mini-act" style="margin-bottom:14px"><button class="chip" data-act="all">✓ Everyone earned it</button>${bonusPower===null?`<button class="chip" data-act="bonus-on">⭐ Give a bonus</button>`:`${POWERS.map((p,i)=>`<button class="chip ${bonusPower===i?'on':''}" data-bp="${i}"><img src="${A.icons[i]}" alt="">${p}</button>`).join('')}<button class="chip" data-act="bonus-off">Done</button>`}</div>
    ${bonusPower!==null?`<p class="muted" style="margin:-4px 0 12px">Bonus mode: pick a power, then tap a card.</p>`:''}
    ${LAYOUT==='list'?`<div class="list award" id="award-grid">${c.kids.map(k=>{const e=earned.has(k.id),full=k.scores[g.p]>=3&&!e;return kidRow(k,`data-award="${k.id}"`,e?'+1 '+POWERS[g.p].toUpperCase():full?'FULL':'TAP IF EARNED',(e?'earned':'')+' '+(full?'full':''),pc)}).join('')}</div>`
    :`<div class="grid small" id="award-grid" style="--pc:${pc}">${c.kids.map(k=>{const full=k.scores[g.p]>=3&&!earned.has(k.id);return `<button class="pc ${earned.has(k.id)?'earned':''} ${full?'full':''} ${k.name&&k.name.trim()?'named':''}" data-award="${k.id}" style="--pc:${pc}"><img class="face" data-kid="${k.id}" alt="${esc(kname(k))}">${k.photo?'':`<span class="num"><b>${k.num}</b></span>`}<span class="tag">${earned.has(k.id)?'+1 '+POWERS[g.p].toUpperCase():full?'FULL':'TAP IF EARNED'}</span>${nm(k)}</button>`}).join('')}</div>`}</div>`;
  h+=`<div class="mainact"><button class="btn" data-act="endweek">Finish week ${wi+1} →</button></div>`;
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
  if(bonusPower!==null){const p=bonusPower;if(kid.bonus[p]){toast(esc(kname(kid))+' already has their '+POWERS[p]+' bonus.');return}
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
  const pd=btn.querySelector('.pdots');if(pd){pd.outerHTML=pdots(kid);const sm=btn.querySelector('.ltx small');if(sm)sm.textContent=TIERS[kid.tier].toUpperCase()+' · '+total(kid)+'/15'}
  const fi=btn.querySelector('img.face');fi.src=await cardURL(kid,c.age,+(fi.dataset.scale||.4));
  const ic=document.createElement('img');ic.className='pop';ic.src=A.icons[p];btn.appendChild(ic);
  const pl=document.createElement('span');pl.className='plus';pl.style.setProperty('--pc',PCOL[p]);pl.textContent=label;btn.appendChild(pl);
  setTimeout(()=>{ic.remove();pl.remove()},1000);
  const cnt=document.querySelector('.count');if(cnt){const w=c.weeks[c.weeks.filter(w=>w.done).length];cnt.textContent=w.earned.length+' / '+c.kids.length}
}
async function checkRank(kid){
  if(total(kid)<15)return;const c=curClass();
  if(kid.tier>=4){toast(esc(kname(kid))+' has a full MASTER card! 🏆');return}
  const oldU=await cardURL(kid,c.age,.5);
  kid.tier++;kid.scores=[0,0,0,0,0];kid.bonus=[0,0,0,0,0];c.rankups=(c.rankups||0)+1;save();
  const newU=await cardURL(kid,c.age,.5);
  const o=document.createElement('div');o.className='rankup';
  o.innerHTML=`<h2 class="disp">Rank up!</h2><div class="cards"><img class="old" src="${oldU}" alt=""><img class="new" src="${newU}" alt=""></div><div class="disp" style="font-size:36px">${esc(kname(kid))} is now a <span style="color:var(--gold)">${TIERS[kid.tier]}</span></div><button class="btn">Awesome!</button>`;
  o.querySelector('button').onclick=()=>{o.remove();render()};document.body.appendChild(o);
}

/* a player's card: show it, or edit their name, tier and levels */
function boxesHTML(kid,i){return [0,1,2].map(b=>`<i class="${b<kid.scores[i]?'on':''} ${kid.bonus&&kid.bonus[i]&&b===kid.scores[i]-1?'bonus':''}"></i>`).join('')}
async function bigCard(kidId,startEdit){
  const c=curClass(),kid=c.kids.find(k=>k.id===kidId);if(!kid.bonus)kid.bonus=[0,0,0,0,0];
  const o=document.createElement('div');o.className='ov';let ed=!!startEdit,changedAny=false;
  const draw=async()=>{const t=total(kid),next=TIERS[kid.tier+1];
    o.innerHTML=`<div class="box kidsheet ${ed?'editing':''}"><button class="x" data-x>×</button><div class="big"><img class="face" id="bigimg" alt=""><div>
    <div class="eyebrow">${TIERS[kid.tier]} · ${AGES[c.age]}${kid.name&&kid.name.trim()?' · Player '+kid.num:''}</div>
    ${ed?`<div class="field" style="margin:6px 0 12px"><label>Name <span style="text-transform:none;letter-spacing:0;font-weight:600">(only shows in the app, never printed)</span></label><input class="input" id="ks-name" placeholder="Player ${kid.num}" value="${esc(kid.name||'')}" maxlength="24" autocomplete="off"></div>
      <div class="field" style="margin-bottom:8px"><label>Tier</label><div class="chips tierchips">${TIERS.map((tn,i)=>`<button class="chip ${kid.tier===i?'on':''}" data-kt="${i}">${tn}</button>`).join('')}</div></div>`
      :`<h2 class="disp" style="margin:2px 0 10px;font-size:48px">${esc(kname(kid))}</h2>`}
    ${POWERS.map((p,i)=>`<div class="prow" style="--pcol:${PCOL[i]}"><img src="${A.icons[i]}" alt=""><span class="name">${p.toUpperCase()}</span>${ed?`<button class="pm" data-kp="${i}" data-d="-1" ${kid.scores[i]?'':'disabled'} aria-label="Take away a ${p} box">−</button>`:''}<span class="boxes">${boxesHTML(kid,i)}</span>${ed?`<button class="pm" data-kp="${i}" data-d="1" ${kid.scores[i]>=3?'disabled':''} aria-label="Add a ${p} box">+</button>`:''}</div>`).join('')}
    <div class="next-tier">${next?`<b>${t} of 15 boxes</b> · ${t>=15?'card is full':(15-t)+' more to reach <span style="color:var(--gold)">'+next+'</span>'}<div class="bar"><i style="width:${t/15*100}%"></i></div>`:`<b>Master tier</b> · the highest card there is. ${t} of 15 boxes.`}</div>
    ${ed&&t>=15&&next?`<div class="tierask"><b>${esc(kname(kid))}'s card is full!</b><span>Tier up to ${next} now?</span><div class="row"><button class="btn" data-tup>Tier up now ⬆</button><button class="ghost" data-tnot>Not yet</button></div></div>`:''}
    <div class="row" style="margin-top:16px">${ed?`<button class="btn" data-ksdone>Done ✓</button>`:`<button class="btn" data-ksedit>✎ Edit name &amp; levels</button><button class="ghost" data-pic>${kid.photo?'Change picture':'Add picture'}</button>`}</div></div></div></div>`;
    o.querySelector('#bigimg').src=await cardURL(kid,c.age,.6)};
  const close=()=>{o.remove();if(changedAny){save();render()}};
  o.addEventListener('input',e=>{if(e.target.id==='ks-name'){kid.name=e.target.value.trim();changedAny=true;save()}});
  o.addEventListener('click',async e=>{
    if(e.target===o||e.target.closest('[data-x]')){close();return}
    const b=e.target.closest('button');if(!b)return;const dd=b.dataset;
    if(dd.ksedit!==undefined){ed=true;await draw();const n=o.querySelector('#ks-name');n&&n.focus({preventScroll:true});return}
    if(dd.ksdone!==undefined){ed=false;save();await draw();toast('Saved.');return}
    if(dd.pic!==undefined){o.remove();pickPhoto(kid,()=>{save();render()});return}
    if(dd.kt!==undefined){kid.tier=+dd.kt;changedAny=true;save();await draw();return}
    if(dd.kp!==undefined){const p=+dd.kp,d=+dd.d;
      if(d>0){if(kid.scores[p]>=3)return;kid.scores[p]++}else{if(!kid.scores[p])return;kid.scores[p]--;kid.bonus[p]=0}
      changedAny=true;save();const st=o.scrollTop;await draw();o.scrollTop=st;return}
    if(dd.tup!==undefined){o.remove();save();await checkRank(kid);return}
    if(dd.tnot!==undefined){const st=o.scrollTop;o.querySelector('.tierask').remove();toast('OK. The card stays full until you tier them up.');o.scrollTop=st;return}
  });
  document.body.appendChild(o);await draw();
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
function wdCards(c,i,g,added){const gv=givenOf(c),wk=i+1,gc=gameCardOf(c.weeks[i].game),rec=recGuardian(c,g.p);let h='';
  if(gc){const on=gv[gc.id];h+=`<div class="wdc ${on?'got':''}"><img src="${gc.img}" alt=""><span><small>Game card</small><b>${esc(gc.name)}</b><em>${on?'✓ In the Collection · week '+on:'Not in the Collection'}</em></span>${on===wk&&added?`<button class="ghost sm" data-wd="undo" data-id="${gc.id}">Undo</button>`:!on?`<button class="btn sm" data-wd="give" data-id="${gc.id}">Add it</button>`:''}</div>`}
  if(rec){const thisWk=rec.all.find(v=>gv[v.id]===wk),v=thisWk||rec.next;
    if(v)h+=`<div class="wdc ${thisWk?'got':''}" style="--vc:${PCOL[g.p]}"><img src="${v.img}" alt=""><span><small>Recommended Guardian card</small><b>${esc(v.name)} · ${v.lvl}</b><em>${thisWk?'✓ Handed out this week':'Goes with '+POWERS[g.p]+' games'}</em></span>${thisWk?`<button class="ghost sm" data-wd="undo" data-id="${v.id}">Undo</button>`:`<button class="btn sm" data-wd="give" data-id="${v.id}">Hand it out</button>`}</div>`;
    else h+=`<div class="wdc got"><span><small>Recommended Guardian card</small><b>Every ${esc(rec.all[0].name)} card is handed out ✓</b></span></div>`}
  return h?`<div class="wdcards">${h}</div>`:''}
function weekDone(c,i,g,w,added){
  const nx=c.weeks[i+1],ng=nx&&G[nx.game];const o=document.createElement('div');o.className='ov center';
  o.innerHTML=`<div class="box" style="max-width:620px;text-align:center"><div class="eyebrow" style="color:${PCOL[g.p]}">Week ${i+1} complete</div><h2 class="disp" style="margin:4px 0 0;font-size:52px;line-height:1">Great class!</h2>
    <div class="sum"><div><b>${w.earned.length}<small style="font-size:22px;color:var(--mut)"> / ${c.kids.length}</small></b><span>EARNED +1 ${POWERS[g.p].toUpperCase()}</span></div></div>
    <div id="wdcards">${wdCards(c,i,g,added)}</div>
    ${ng?`<div class="eyebrow" style="margin-top:18px">Next week's mission</div><div class="flip"><div class="inner"><div class="f"><img src="${A.back}" alt=""></div><div class="f front">${gameArt(nx.game)}</div></div></div>
      <div class="reveal-txt"><div class="disp" style="font-size:40px;line-height:1">${esc(ng.name)}</div><span class="power-pill" style="--hc:${PCOL[ng.p]};margin-top:8px"><img src="${A.icons[ng.p]}" alt="">POWERS UP ${POWERS[ng.p].toUpperCase()}</span></div>`
      :i+1>=WEEKS?`<p style="font-size:18px">That was the last week of the program! 🎉</p>`:`<p class="muted">No game picked for next week yet.</p>`}
    <div style="margin-top:20px"><button class="btn" data-x>See the map →</button></div></div>`;
  o.addEventListener('click',e=>{const b=e.target.closest('[data-wd]');if(b){const gv=givenOf(c);if(b.dataset.wd==='give'){gv[b.dataset.id]=i+1;toast(`<b>${esc(VC[b.dataset.id].name)}</b> card handed out · week ${i+1}`)}else delete gv[b.dataset.id];save();o.querySelector('#wdcards').innerHTML=wdCards(c,i,g,added);return}
    if(e.target.closest('[data-x]')){o.remove();render();window.scrollTo({top:0,behavior:'smooth'})}});document.body.appendChild(o);
}
/* a finished week: fix who earned it, any time (even after the program ends) */
function weekRecap(i){
  const c=curClass(),w=c.weeks[i],g=G[w.game];if(!g){toast('No game was set for week '+(i+1)+'.');return}
  const o=document.createElement('div');o.className='ov';const pc=PCOL[g.p];
  const draw=()=>{const earned=new Set(w.earned),st=o.scrollTop;
    const tiles=LAYOUT==='list'?`<div class="list award">${c.kids.map(k=>{const e=earned.has(k.id),full=k.scores[g.p]>=3&&!e;return kidRow(k,`data-pw="${k.id}"`,e?'+1 '+POWERS[g.p].toUpperCase():full?'FULL':'TAP TO ADD',(e?'earned':'')+' '+(full?'full':''),pc)}).join('')}</div>`
      :`<div class="grid small">${c.kids.map(k=>{const e=earned.has(k.id),full=k.scores[g.p]>=3&&!e;return `<button class="pc ${e?'earned':''} ${full?'full':''} ${k.name&&k.name.trim()?'named':''}" data-pw="${k.id}" style="--pc:${pc}"><img class="face" data-kid="${k.id}" alt="${esc(kname(k))}">${k.photo?'':`<span class="num"><b>${k.num}</b></span>`}<span class="tag">${e?'+1 '+POWERS[g.p].toUpperCase():full?'FULL':'TAP TO ADD'}</span>${nm(k)}</button>`}).join('')}</div>`;
    o.innerHTML=`<div class="box pastwk" style="max-width:1000px"><button class="x" data-x>×</button>
      <div class="pwtop"><div>${g.img?`<img class="pwcard" src="${g.img}" alt="">`:''}</div><div><div class="eyebrow" style="color:${pc}">Week ${i+1} · finished</div><h2 class="disp" style="margin:2px 0 6px;font-size:44px;line-height:1">${esc(g.name)}</h2>
      <span class="power-pill" style="--hc:${pc}"><img src="${A.icons[g.p]}" alt="">+1 ${POWERS[g.p].toUpperCase()}</span>
      <p class="muted" style="margin:10px 0 0">Forgot to mark someone? Tap their card to add or take away this week's level.</p></div></div>
      <div class="sec-title" style="margin-top:16px"><span class="count">${earned.size} / ${c.kids.length} earned</span><span class="row" style="gap:8px"><button class="chip" data-pwall>✓ Everyone earned it</button></span></div>
      ${tiles}<div style="text-align:center;margin-top:22px"><button class="btn" data-x>Done ✓</button></div></div>`;
    paintCards(o);o.scrollTop=st};
  o.addEventListener('click',async e=>{
    if(e.target===o||e.target.closest('[data-x]')){o.remove();render();return}
    if(e.target.closest('[data-pwall]')){const ranks=[];c.kids.forEach(k=>{if(!w.earned.includes(k.id)&&k.scores[g.p]<3){bump(k,g.p,1);w.earned.push(k.id);if(total(k)>=15)ranks.push(k)}});save();draw();for(const k of ranks)await checkRank(k);return}
    const t=e.target.closest('[data-pw]');if(!t)return;const kid=c.kids.find(k=>k.id===t.dataset.pw);const j=w.earned.indexOf(kid.id);
    if(j>=0){w.earned.splice(j,1);bump(kid,g.p,-1);save();draw();return}
    if(kid.scores[g.p]>=3){toast(POWERS[g.p]+' is already full on '+esc(kname(kid))+'\'s card.');return}
    bump(kid,g.p,1);w.earned.push(kid.id);save();draw();toast('+1 '+POWERS[g.p]+' for '+esc(kname(kid))+' · week '+(i+1));if(total(kid)>=15)await checkRank(kid);
  });
  document.body.appendChild(o);draw();
}
/* past weeks as a row of game cards (used when the program is complete) */
function pastWeeks(c){return `<div class="sec"><div class="sec-title"><div><h3 class="disp">Fix a past week</h3><span class="muted">Forgot to give levels? Tap the week.</span></div></div><div class="pastrow">${c.weeks.map((w,i)=>{const g=G[w.game];return `<button class="pwbtn" data-node="${i}" style="--wc:${g?PCOL[g.p]:'#666'}">${g?gameArt(w.game):`<img src="${A.back}" alt="">`}<small>WEEK ${i+1}</small><span>${w.earned.length}/${c.kids.length}</span></button>`}).join('')}</div></div>`}
/* quick naming: every player in one list */
function nameAll(){
  const c=curClass();const o=document.createElement('div');o.className='ov';
  o.innerHTML=`<div class="box" style="max-width:640px"><button class="x" data-x>×</button><div class="eyebrow">${esc(c.name)}</div><h2 class="disp" style="margin:2px 0 4px;font-size:44px">Player names</h2><p class="muted" style="margin:0 0 14px">Names only show in the app. They're never printed on the cards.</p>
    <div class="namelist">${c.kids.map(k=>`<label class="nrow"><img class="face" data-kid="${k.id}" data-scale="0.18" alt="">${k.photo?'':`<span class="lnum">${k.num}</span>`}<span class="nnum">${k.num}</span><input class="input" data-nm="${k.id}" placeholder="Player ${k.num}" value="${esc(k.name||'')}" maxlength="24" autocomplete="off" enterkeyhint="next"></label>`).join('')}</div>
    <div style="text-align:center;margin-top:18px"><button class="btn" data-x>Done ✓</button></div></div>`;
  o.addEventListener('input',e=>{const id=e.target.dataset.nm;if(!id)return;const k=c.kids.find(x=>x.id===id);k.name=e.target.value.trim();save()});
  o.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.nm){e.preventDefault();const all=[...o.querySelectorAll('[data-nm]')],n=all[all.indexOf(e.target)+1];n?n.focus():e.target.blur()}});
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();render();const n=c.kids.filter(k=>k.name).length;if(n)toast(n+' of '+c.kids.length+' players named.')}});
  document.body.appendChild(o);paintCards(o);
}
/* picture day: go through every card without a picture */
function picDay(){
  const c=curClass();let list=c.kids.filter(k=>!k.photo);if(!list.length){toast('Every card already has a picture. 📸');return}
  let i=0;const o=document.createElement('div');o.className='ov center';document.body.appendChild(o);
  async function show(){if(i>=list.length){o.innerHTML=`<div class="box picday" style="max-width:520px"><div class="disp" style="font-size:50px;color:var(--gold)">All done! 📸</div><p class="muted">Every card has its picture.</p><button class="btn" data-x>Back to class</button></div>`;return}
    const k=list[i];o.innerHTML=`<div class="box picday" style="max-width:560px"><div class="eyebrow">Picture day · ${i+1} of ${list.length}</div><div class="prog-dots">${list.map((_,j)=>`<i class="${j<i?'on':j===i?'cur':''}"></i>`).join('')}</div><img id="pd-img" alt=""><div class="disp" style="font-size:40px;line-height:1">${esc(kname(k))}</div>
      <div class="row" style="justify-content:center"><button class="btn" data-pp>📷 Take or choose picture</button><button class="ghost" data-skip>Skip</button></div><button class="ghost" data-x style="min-height:40px">Finish later</button></div>`;
    o.querySelector('#pd-img').src=await cardURL(k,c.age,.45)}
  o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!==undefined){o.remove();render()}else if(b.dataset.skip!==undefined){i++;show()}else if(b.dataset.pp!==undefined){const k=list[i];pickPhoto(k,async()=>{save();o.querySelector('#pd-img').src=await cardURL(k,c.age,.45);toast(esc(kname(k))+' looks awesome!');setTimeout(()=>{i++;show()},900)})}});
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
    <div class="grid">${c.kids.map((k,i)=>`<button class="pc" data-big="${k.id}" style="--dl:${(i*0.06).toFixed(2)}s"><img class="face" data-kid="${k.id}" data-scale="0.45" alt="">${k.photo?'':`<span class="num"><b>${k.num}</b></span>`}<span class="tag">${TIERS[k.tier].toUpperCase()} · ${total(k)}/15</span>${nm(k)}</button>`).join('')}</div>`;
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

/* ───────── end-of-season recap: 3 chapters for the whole class ───────── */
const RC_PORTRAIT=['img/home/guardian-hiro.jpg','img/home/guardian-picklefrog.jpg','img/home/guardian-master-commander.jpg','img/home/guardian-woodsy.jpg','img/home/guardian-serenity.jpg'];
const RC_GUARD=['Hiro','Mrs. Picklefrog','Master Commander','Woodsy','Serenity'];
function recapData(c){
  const s=curSchool(),gv=givenOf(c),per=[0,0,0,0,0];let weeks=0;
  c.weeks.forEach(w=>{const g=G[w.game];if(!w.done)return;weeks++;if(g&&g.p>=0)per[g.p]+=w.earned.length});
  const cols=[0,1,2,3,4].map(p=>{const gl=VAULT.filter(v=>v.kind==='guardian'&&v.p===p&&gv[v.id]);
    const games=[];c.weeks.forEach((w,i)=>{const g=G[w.game];if(w.done&&g&&g.p===p)games.push({id:w.game,wk:i+1,img:g.img||A.back,name:g.name})});
    return {p,top:gl[gl.length-1]||null,games}});
  const trail=[];c.weeks.forEach((w,i)=>{const g=G[w.game];if(w.done&&g)trail.push({wk:i+1,name:g.name,img:g.img||A.back,col:PCOL[g.p]||'#94a3b8'})});
  return {trail,school:s.name,cls:c.name,kids:c.kids.length,weeks,per,total:per.reduce((a,b)=>a+b,0),rank:c.rankups||0,cards:Object.keys(gv).filter(id=>VC[id]).length,cols,max:Math.max(...per,1)};
}
function recapChapter(d,i,wide){
  const bars=`<div class="rc-bars">${[0,1,2,3,4].map(j=>`<i>${j<i?'<b style="width:100%"></b>':j===i?'<b class="rc-fill"></b>':''}</i>`).join('')}</div>`;
  const W=wide?' rc-w':'';
  if(i===1)return recapJourney(d,bars,wide);
  if(i===4)return recapPowerUp(d,bars,wide);
  i=i===0?0:i===2?1:2;
  if(i===0&&wide)return `<div class="rc-ch rc-c1${W}">${bars}<div class="rc-split"><div class="rc-cbox"><div class="rc-collage">
    ${[[1,'l'],[4,'r'],[2,'c'],[0,'bl'],[3,'br']].map(([p,pos],k)=>`<img class="rc-deal rc-p-${pos}" src="${RC_PORTRAIT[p]}" alt="${RC_GUARD[p]}" style="--pc:${PCOL[p]};animation-delay:${(0.15+k*0.18).toFixed(2)}s">`).join('')}</div></div>
    <div class="rc-in rc-txt" style="animation-delay:1.1s"><img class="rc-logo" src="img/smz_logo.png" alt="Super Moverz"><div class="rc-eye">${esc(d.school)} · ${esc(d.cls)}</div><h2 class="disp">The Guardians called. ${d.kids} heroes answered.</h2><p>For ${d.weeks} weeks, our Super Moverz trained with the five Guardians to protect the crystals from the Void.</p></div></div></div>`;
  if(i===0)return `<div class="rc-ch rc-c1">${bars}<img class="rc-logo" src="img/smz_logo.png" alt="Super Moverz"><div class="rc-collage">
    ${[[1,'l'],[4,'r'],[2,'c'],[0,'bl'],[3,'br']].map(([p,pos],k)=>`<img class="rc-deal rc-p-${pos}" src="${RC_PORTRAIT[p]}" alt="${RC_GUARD[p]}" style="--pc:${PCOL[p]};animation-delay:${(0.15+k*0.18).toFixed(2)}s">`).join('')}</div>
    <div class="rc-in rc-txt" style="animation-delay:1.1s"><div class="rc-eye">${esc(d.school)} · ${esc(d.cls)}</div><h2 class="disp">The Guardians called. ${d.kids} heroes answered.</h2><p>For ${d.weeks} weeks, our Super Moverz trained with the five Guardians to protect the crystals from the Void.</p></div></div>`;
  if(i===1&&wide)return `<div class="rc-ch rc-c2${W}">${bars}<div class="rc-split"><div class="rc-big"><div class="rc-eye">TOGETHER WE EARNED</div><div class="disp rc-num" data-count="${d.total}">0</div><div class="disp rc-unit">power levels</div>
    <div class="rc-in rc-foot" style="animation-delay:2.2s">${d.rank?`And <b>${d.rank} Super Mover${d.rank>1?'z':''}</b> ranked up to a new tier!`:'Every level brings them closer to their next tier.'}</div></div>
    <div class="rc-rows">${POWERS.map((p,k)=>`<div class="rc-row" style="--pc:${PCOL[k]}"><i data-fill="${Math.round(d.per[k]/d.max*100)}"></i><img src="${A.icons[k]}" alt=""><span>${p.toUpperCase()}</span><b class="disp">+<em data-count="${d.per[k]}">0</em></b></div>`).join('')}</div></div></div>`;
  if(i===1)return `<div class="rc-ch rc-c2">${bars}<div class="rc-big"><div class="rc-eye">TOGETHER WE EARNED</div><div class="disp rc-num" data-count="${d.total}">0</div><div class="disp rc-unit">power levels</div></div>
    <div class="rc-rows">${POWERS.map((p,k)=>`<div class="rc-row" style="--pc:${PCOL[k]}"><i data-fill="${Math.round(d.per[k]/d.max*100)}"></i><img src="${A.icons[k]}" alt=""><span>${p.toUpperCase()}</span><b class="disp">+<em data-count="${d.per[k]}">0</em></b></div>`).join('')}</div>
    <div class="rc-in rc-foot" style="animation-delay:2.2s">${d.rank?`And <b>${d.rank} Super Mover${d.rank>1?'z':''}</b> ranked up to a new tier!`:'Every level brings them closer to their next tier.'}</div></div>`;
  const miss=d.cols.filter(c=>!c.top);
  return `<div class="rc-ch rc-c3${W}">${bars}<div class="rc-head"><div class="rc-eye" style="color:#c4b5fd">THE VOID WAS PUSHED BACK</div><div class="disp">${d.weeks} missions. ${d.cards} card${d.cards===1?'':'s'} collected.</div></div>
    <div class="rc-legend"><b>BY POWER</b><span>Guardian on top · games below</span></div>
    <div class="rc-cols">${d.cols.map((c,k)=>`<div class="rc-col rc-in" style="--pc:${PCOL[c.p]};animation-delay:${(0.2+k*0.15).toFixed(2)}s"><img class="rc-ic" src="${A.icons[c.p]}" alt="">
      <div class="rc-g ${c.top?'':'locked'}"><img src="${c.top?c.top.img:A.back}" alt="${c.top?esc(c.top.name)+' '+c.top.lvl:'Not collected yet'}">${c.top?'':'<span class="rc-q">?</span>'}</div><hr>
      <div class="rc-gms">${c.games.length?c.games.map((g,j)=>`<div class="rc-gm rc-deal" style="animation-delay:${(0.9+k*0.12+j*0.25).toFixed(2)}s"><img src="${g.img}" alt="${esc(g.name)}"><span>WK ${g.wk}</span></div>`).join(''):'<div class="rc-none">No games</div>'}</div>
      <small>${POWERS[c.p].toUpperCase()}</small></div>`).join('')}</div>
    <div class="rc-foot" style="color:#c4b5fd">${miss.length?`${RC_GUARD[miss[0].p]}'s card is still out there. Next season?`:`Every Guardian joined ${esc(d.cls)}!`}</div>
</div>`;
}
/* slide 2: the trail of games, drawn week by week */
function recapJourney(d,bars,wide){
  const t=d.trail,n=t.length,W=wide?' rc-w':'';if(!n)return `<div class="rc-ch rc-c6${W}">${bars}<div class="rc-head"><div class="rc-eye">OUR JOURNEY</div><div class="disp">No missions yet</div></div></div>`;
  let TW,H,pts;
  if(wide){TW=1184;H=430;const step=TW/n;pts=t.map((s,k)=>({x:k*step+(step-104)/2,y:k%2?236:20,cx:k*step+step/2,cy:(k%2?236:20)+69}))}
  else{TW=316;H=40+(n-1)*54+80;pts=t.map((s,k)=>({x:k%2?222:34,y:10+k*54,cx:k%2?252:64,cy:50+k*54}))}
  let p=`M${pts[0].cx} ${pts[0].cy}`;for(let k=1;k<n;k++){const a=pts[k-1],b=pts[k];p+=wide?` C${(a.cx+b.cx)/2} ${a.cy} ${(a.cx+b.cx)/2} ${b.cy} ${b.cx} ${b.cy}`:` C${a.cx} ${(a.cy+b.cy)/2} ${b.cx} ${(a.cy+b.cy)/2} ${b.cx} ${b.cy}`}
  const dur=2.8,at=k=>(0.4+(n>1?dur*k/(n-1):0)).toFixed(2);
  return `<div class="rc-ch rc-c6${W}">${bars}<div class="rc-head"><div class="rc-eye">OUR JOURNEY</div><div class="disp">${n} mission${n>1?'s':''}, one trail</div></div>
    <div class="rc-trail" style="height:${H}px"><svg viewBox="0 0 ${TW} ${H}" width="${TW}" height="${H}" aria-hidden="true"><path class="rc-path-bg" d="${p}"></path><path class="rc-path" pathLength="1" d="${p}"></path></svg>
    <div class="rc-orb" style="offset-path:path('${p}')"></div>
    ${t.map((s,k)=>`<div class="rc-stop ${k%2?'R':'L'}" style="left:${pts[k].x}px;top:${pts[k].y}px;--pc:${s.col};animation-delay:${at(k)}s"><img src="${s.img}" alt="${esc(s.name)}"><div class="rc-lab"><small>WEEK ${s.wk}${k===n-1?' · FINISH ★':''}</small><b>${esc(s.name)}</b></div></div>`).join('')}</div></div>`;
}
/* last slide: the logo, then POWER UP! bursts onto the screen */
function recapPowerUp(d,bars,wide){
  const W=wide?' rc-w':'',m=wide?2.3:1,cols=[...PCOL,'#facc15','#fde68a'];
  const sparks=Array.from({length:30},(_,k)=>{const a=(k*12+(k%3)*5)*Math.PI/180,r=(115+(k*37)%85)*m;return `<i class="rc-spark" style="--dx:${Math.round(Math.cos(a)*r)}px;--dy:${Math.round(Math.sin(a)*r)}px;--c:${cols[k%cols.length]};animation-delay:${(1+(k%5)*0.03).toFixed(2)}s"></i>`}).join('');
  return `<div class="rc-ch rc-c7${W}">${bars}<div class="rc-boom"><div class="rc-rays"></div><div class="rc-flash"></div>${sparks}
    <img class="rc-plogo" src="img/smz_logo.png" alt="Super Moverz"><div class="rc-puw"><div class="rc-pu disp">POWER UP!</div></div></div>
    <div class="rc-in rc-pfoot" style="animation-delay:2s"><b>See you next season, Super Moverz!</b><span>${esc(d.school)} · ${esc(d.cls)}</span></div></div>`;
}
function tellShell(open){try{if(window.parent!==window)window.parent.postMessage({smz:'recap',open},location.origin)}catch(e){}}
function seasonRecap(){
  const c=curClass(),d=recapData(c);let i=0,raf=0,tx=null;
  const o=document.createElement('div');o.className='recap';
  o.innerHTML=`<div class="rc-stage"><div class="rc-phone" id="rc-phone"></div></div>
    <button class="rc-x" data-rc="x" aria-label="Close recap">×</button><button class="rc-nav prev" data-rc="prev" aria-label="Previous chapter">‹</button><button class="rc-nav next" data-rc="next" aria-label="Next chapter">›</button>
    <button class="rc-replay" data-rc="replay" aria-label="Replay this chapter">↻ <span>Replay</span></button><div class="rc-hint">Tap the right side for the next chapter</div>`;
  const ph=o.querySelector('#rc-phone'),stage=o.querySelector('.rc-stage');let wide=null;
  const fit=()=>{const w=innerWidth>=760&&innerWidth/innerHeight>=1.05,full=!w&&innerWidth<600;o.classList.toggle('full',full);
    if(full){const s=Math.min(innerWidth/360,innerHeight/800);stage.style.width=innerWidth+'px';stage.style.height=innerHeight+'px';ph.style.width=innerWidth/s+'px';ph.style.height=innerHeight/s+'px';ph.style.transform=`scale(${s})`}
    else{const W=w?1280:360,H=w?800:760,s=Math.min((innerHeight-140)/H,(innerWidth-(w?150:24))/W,w?1.6:1.5);ph.style.width='';ph.style.height='';stage.style.width=W*s+'px';stage.style.height=H*s+'px';ph.style.transform=`scale(${s})`}
    if(w!==wide){wide=w;ph.classList.toggle('wide',w);o.classList.toggle('wide',w);if(ph.innerHTML)show()}};
  const count=()=>{cancelAnimationFrame(raf);const t0=performance.now(),els=[...ph.querySelectorAll('[data-count]')],fills=[...ph.querySelectorAll('[data-fill]')];
    const step=now=>{const t=Math.max(0,Math.min(1,(now-t0-500)/1800)),e=1-Math.pow(1-t,3);els.forEach(el=>el.textContent=Math.round(+el.dataset.count*e));fills.forEach(f=>f.style.width=(+f.dataset.fill*e)+'%');if(t<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)};
  const show=()=>{ph.innerHTML=recapChapter(d,i,wide);o.querySelector('.prev').disabled=i===0;o.querySelector('.next').disabled=i===4;count()};
  const go=n=>{if(n<0||n>4)return;i=n;show()};
  const close=()=>{tellShell(false);cancelAnimationFrame(raf);removeEventListener('resize',fit);removeEventListener('keydown',key);o.remove()};
  const key=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowRight')go(i+1);else if(e.key==='ArrowLeft')go(i-1)};
  o.addEventListener('click',e=>{const b=e.target.closest('[data-rc]');if(b){const a=b.dataset.rc;if(a==='x')close();else if(a==='prev')go(i-1);else if(a==='next')go(i+1);else show();return}
    if(e.target.closest('.rc-phone')){const r=ph.getBoundingClientRect();go(e.clientX<r.left+r.width*(wide?.3:.35)?i-1:i+1);o.querySelector('.rc-hint').style.opacity=0}});
  o.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
  o.addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>50){e.preventDefault();go(dx<0?i+1:i-1)}});
  addEventListener('resize',fit);addEventListener('keydown',key);document.body.appendChild(o);tellShell(true);fit();show();setTimeout(fit,120);
}

/* ───────── taps ───────── */
document.addEventListener('input',e=>{if(e.target.id==='w-school')W.school=e.target.value;if(e.target.id==='w-cls')W.cls=e.target.value});
document.addEventListener('click',e=>{
  if(Date.now()-suppress<300)return;
  const sl=e.target.closest('.bnode');if(sl&&!e.target.closest('[data-unslot]')){const i=+sl.dataset.slot,weeks=weeksNow();if(sl.classList.contains('locked')){toast('Week '+(i+1)+' was already played.');return}
    if(selGame){const id=selGame;selGame=null;placeGame(id,i)}else picker(weeks,i,id=>{weeks[i].game=id;changed()});return}
  const t=e.target.closest('button,[data-open]');if(!t||t.closest('.ov,.rankup,.wall,.gday'))return;
  const d=t.dataset;
  if(d.go)go({name:d.go});
  else if(d.open){const[s,c]=d.open.split('|');giveWeek=null;go({name:'class',school:s,cls:c,tab:'today'})}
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
    const c={id:uid(),name:W.cls.trim()||'Program',age:W.age,kids:W.kids,weeks:W.weeks};s.classes.push(c);save();W=null;go({name:'class',school:s.id,cls:c.id,tab:'today'});toast('Program started. Week 1 is ready!')}
  else if(d.tab){giveWeek=null;view.tab=d.tab;view.edit=false;bonusPower=null;render();window.scrollTo(0,0)}
  else if(d.act==='editseason'){view.tab='season';view.edit=true;render();window.scrollTo(0,0)}
  else if(d.act==='doneseason'){view.edit=false;render();window.scrollTo(0,0)}
  else if(d.layout){LAYOUT=d.layout;try{localStorage.setItem('smz-programs-layout',LAYOUT)}catch(e){}keepScroll(render)}
  else if(d.act==='settings')settingsView();
  else if(d.act==='library')libraryView();
  else if(d.cf){cardFilter=d.cf;keepScroll(render)}
  else if(d.tgive){const c=curClass();giveCard(d.tgive,Math.min(c.weeks.filter(w=>w.done).length+1,WEEKS))}
  else if(d.vgive){const c=curClass();giveCard(d.vgive,Math.min(c.weeks.filter(w=>w.done).length+1,WEEKS))}
  else if(d.gw){const c=curClass(),now=Math.min(c.weeks.filter(w=>w.done).length+1,WEEKS);giveWeek=+d.gw===now?null:+d.gw;keepScroll(render)}
  else if(d.vc){const c=curClass(),now=Math.min(c.weeks.filter(w=>w.done).length+1,WEEKS);if(c&&!givenOf(c)[d.vc])giveCard(d.vc,giveWeek&&giveWeek<=now?giveWeek:now);else cardSheet(d.vc)}
  else if(d.act==='addmissing'){const c=curClass(),m=missingGameCards(c);m.forEach(x=>givenOf(c)[x.card.id]=x.wk);save();keepScroll(render);toast(m.length+' game card'+(m.length>1?'s':'')+' added to the Collection ✓')}
  else if(d.act==='classdetails')classDetails();
  else if(d.award)award(d.award);
  else if(d.act==='all'){const c=curClass(),w=c.weeks[c.weeks.filter(w=>w.done).length],g=G[w.game];let ranks=[];c.kids.forEach(k=>{if(!w.earned.includes(k.id)&&k.scores[g.p]<3){bump(k,g.p,1);w.earned.push(k.id);if(total(k)>=15)ranks.push(k)}});save();render();ranks.forEach(checkRank)}
  else if(d.act==='bonus-on'){bonusPower=0;render()}
  else if(d.act==='bonus-off'){bonusPower=null;render()}
  else if(d.bp!==undefined){bonusPower=+d.bp;render()}
  else if(d.act==='endweek'){const c=curClass(),done=c.weeks.filter(w=>w.done).length,w=c.weeks[done],g=G[w.game];w.done=true;
    const gc=gameCardOf(w.game);let added=null;if(gc&&!givenOf(c)[gc.id]){givenOf(c)[gc.id]=done+1;added=gc}
    save();bonusPower=null;weekDone(c,done,g,w,added);}
  else if(d.act==='picday')picDay();
  else if(d.act==='recap')seasonRecap();
  else if(d.act==='names')nameAll();
  else if(d.act==='print')printView();
  else if(d.act==='wall')cardWall();
  else if(d.act==='nextprog')nextProgram();
  else if(d.act==='backup')backup();
  else if(d.act==='restore')restore();
  else if(d.act==='gameday')gameDay();
  else if(d.node!==undefined){const c=curClass(),i=+d.node,done=c.weeks.filter(w=>w.done).length;if(i>Math.min(done,WEEKS-1)){toast('Week '+(i+1)+' is still a surprise! Coaches can see it in The Season tab.')}else if(c.weeks[i].done)weekRecap(i);else{view.tab='today';render();window.scrollTo(0,0)}}
  else if(d.act==='show')showClass();
});
function tierOrPhoto(k){
  const o=document.createElement('div');o.className='ov';o.style.alignItems='center';
  o.innerHTML=`<div class="box" style="max-width:520px"><button class="x" data-x>×</button><div class="eyebrow">Player ${k.num}</div><h2 class="disp" style="margin:2px 0 14px;font-size:38px">Set up this card</h2>
    <div class="field"><label>Name <span style="text-transform:none;letter-spacing:0;font-weight:600">(optional · only shows in the app)</span></label><input class="input" id="to-name" placeholder="Player ${k.num}" value="${esc(k.name||'')}" maxlength="24"></div>
    <div class="field"><label>Current tier</label><div class="chips">${TIERS.map((t,i)=>`<button class="chip ${k.tier===i?'on':''}" data-tier="${i}">${t}</button>`).join('')}</div></div>
    <div class="row"><button class="btn" data-pic>📷 ${k.photo?'Change picture':'Add picture'}</button>${k.photo?'<button class="ghost" data-nopic>Remove picture</button>':''}</div></div>`;
  o.addEventListener('input',e=>{if(e.target.id==='to-name')k.name=e.target.value.trim()});
  o.addEventListener('click',e=>{const b=e.target.closest('[data-tier],[data-pic],[data-nopic],[data-x]');if(e.target===o||(b&&b.dataset.x!==undefined)){o.remove();render();return}if(!b)return;
    if(b.dataset.tier!==undefined){k.tier=+b.dataset.tier;o.remove();render()}else if(b.dataset.pic!==undefined){o.remove();pickPhoto(k,render)}else if(b.dataset.nopic!==undefined){k.photo=null;photoDel(k.id);o.remove();render()}});
  document.body.appendChild(o);
}

/* ───────── cards handed out ───────── */
const VAULT=[{"id": "g:robo-shark", "game": "robo-shark", "name": "Robo Shark", "kind": "game", "p": 0, "file": "Robo_Shark.jpg", "img": "img/Robo_Shark.jpg"}, {"id": "g:crystal-capture", "game": "crystal-capture", "name": "Crystal Capture", "kind": "game", "p": 0, "file": "Crystal_Capture.jpg", "img": "img/Crystal_Capture.jpg"}, {"id": "g:adventure-quest", "game": "adventure-quest", "name": "Adventure Quest", "kind": "game", "p": 1, "file": "Adventure_Quest.jpg", "img": "img/Adventure_Quest.jpg"}, {"id": "g:pirate-ship", "game": "pirate-ship", "name": "Pirate Ship", "kind": "game", "p": 1, "file": "Pirate_Ship.jpg", "img": "img/Pirate_Ship.jpg"}, {"id": "g:survivor", "game": "survivor", "name": "Survivor", "kind": "game", "p": 2, "file": "Survivor.jpg", "img": "img/Survivor.jpg"}, {"id": "g:royal-rescue", "game": "royal-rescue", "name": "Royal Rescue", "kind": "game", "p": 2, "file": "Royal_Rescue.jpg", "img": "img/Royal_Rescue.jpg"}, {"id": "g:sportnite", "game": "sportnite", "name": "Sportnite", "kind": "game", "p": 2, "file": "Sportnite.jpg", "img": "img/Sportnite.jpg"}, {"id": "g:charge", "game": "charge", "name": "Charge", "kind": "game", "p": 3, "file": "Charge.jpg", "img": "img/Charge.jpg"}, {"id": "g:meteor-shower", "game": "meteor-shower", "name": "Meteor Shower", "kind": "game", "p": 3, "file": "Meteor_Shower.jpg", "img": "img/Meteor_Shower.jpg"}, {"id": "g:dragon-slayer", "game": "dragon-slayer", "name": "Dragon Slayer", "kind": "game", "p": 3, "file": "Dragon_Slayer.jpg", "img": "img/Dragon_Slayer.jpg"}, {"id": "g:coco-nuts", "game": "coco-nuts", "name": "Coco-Nuts", "kind": "game", "p": 3, "file": "Coco_Nuts.jpg", "img": "img/Coco_Nuts.jpg"}, {"id": "g:troopers-vs-jedi", "game": "troopers-vs-jedi", "name": "Troopers vs. Jedi", "kind": "game", "p": 4, "file": "Troopers_vs_Jedi.jpg", "img": "img/Troopers_vs_Jedi.jpg"}, {"id": "g:super-seeker", "game": "super-seeker", "name": "Super Seeker", "kind": "game", "p": 4, "file": "Super_Seeker.jpg", "img": "img/Super_Seeker.jpg"}, {"id": "g:zorb-lord", "game": "zorb-lord", "name": "Zord Lords", "kind": "game", "p": -1, "file": "Zord_Lords.jpg", "img": "img/Zord_Lords.jpg"}, {"id": "g:volcano-blaster", "game": "volcano-blaster", "name": "Volcano Blaster", "kind": "game", "p": -1, "file": "Volcano_Blaster.jpg", "img": "img/Volcano_Blaster.jpg"}, {"id": "u:Hiro_3v", "name": "Hiro", "kind": "guardian", "p": 0, "lvl": "Level 1", "file": "Hiro_3v.jpg", "img": "img/Hiro_3v.jpg"}, {"id": "u:Hiro_1", "name": "Hiro", "kind": "guardian", "p": 0, "lvl": "Level 2", "file": "Hiro_1.jpg", "img": "img/Hiro_1.jpg"}, {"id": "u:Hiro_3", "name": "Hiro", "kind": "guardian", "p": 0, "lvl": "Level 3", "file": "Hiro_3.jpg", "img": "img/Hiro_3.jpg"}, {"id": "u:Hiro_Combo", "name": "Hiro", "kind": "guardian", "p": 0, "lvl": "Combo", "file": "Hiro_Combo.jpg", "img": "img/Hiro_Combo.jpg"}, {"id": "u:Picklefrog_3v", "name": "Mrs. Picklefrog", "kind": "guardian", "p": 1, "lvl": "Level 1", "file": "Picklefrog_3v.jpg", "img": "img/Picklefrog_3v.jpg"}, {"id": "u:Picklefrog_1", "name": "Mrs. Picklefrog", "kind": "guardian", "p": 1, "lvl": "Level 2", "file": "Picklefrog_1.jpg", "img": "img/Picklefrog_1.jpg"}, {"id": "u:Picklefrog_3", "name": "Mrs. Picklefrog", "kind": "guardian", "p": 1, "lvl": "Level 3", "file": "Picklefrog_3.jpg", "img": "img/Picklefrog_3.jpg"}, {"id": "u:Picklefrog_Combo", "name": "Mrs. Picklefrog", "kind": "guardian", "p": 1, "lvl": "Combo", "file": "Picklefrog_Combo.jpg", "img": "img/Picklefrog_Combo.jpg"}, {"id": "u:Master_Commander_3v", "name": "Master Commander", "kind": "guardian", "p": 2, "lvl": "Level 1", "file": "Master_Commander_3v.jpg", "img": "img/Master_Commander_3v.jpg"}, {"id": "u:Master_Commander_2", "name": "Master Commander", "kind": "guardian", "p": 2, "lvl": "Level 2", "file": "Master_Commander_2.jpg", "img": "img/Master_Commander_2.jpg"}, {"id": "u:Master_Commander_3", "name": "Master Commander", "kind": "guardian", "p": 2, "lvl": "Level 3", "file": "Master_Commander_3.jpg", "img": "img/Master_Commander_3.jpg"}, {"id": "u:Master_Commander_Combo", "name": "Master Commander", "kind": "guardian", "p": 2, "lvl": "Combo", "file": "Master_Commander_Combo.jpg", "img": "img/Master_Commander_Combo.jpg"}, {"id": "u:Woodsy_3v", "name": "Woodsy the Wizard", "kind": "guardian", "p": 3, "lvl": "Level 1", "file": "Woodsy_3v.jpg", "img": "img/Woodsy_3v.jpg"}, {"id": "u:Woodsy_2", "name": "Woodsy the Wizard", "kind": "guardian", "p": 3, "lvl": "Level 2", "file": "Woodsy_2.jpg", "img": "img/Woodsy_2.jpg"}, {"id": "u:Woodsy_3", "name": "Woodsy the Wizard", "kind": "guardian", "p": 3, "lvl": "Level 3", "file": "Woodsy_3.jpg", "img": "img/Woodsy_3.jpg"}, {"id": "u:Woodsy_Combo", "name": "Woodsy the Wizard", "kind": "guardian", "p": 3, "lvl": "Combo", "file": "Woodsy_Combo.jpg", "img": "img/Woodsy_Combo.jpg"}, {"id": "u:Serenity_3v", "name": "Serenity", "kind": "guardian", "p": 4, "lvl": "Level 1", "file": "Serenity_3v.jpg", "img": "img/Serenity_3v.jpg"}, {"id": "u:Serenity_2", "name": "Serenity", "kind": "guardian", "p": 4, "lvl": "Level 2", "file": "Serenity_2.jpg", "img": "img/Serenity_2.jpg"}, {"id": "u:Serenity_3", "name": "Serenity", "kind": "guardian", "p": 4, "lvl": "Level 3", "file": "Serenity_3.jpg", "img": "img/Serenity_3.jpg"}, {"id": "u:Serenity_Combo", "name": "Serenity", "kind": "guardian", "p": 4, "lvl": "Combo", "file": "Serenity_Combo.jpg", "img": "img/Serenity_Combo.jpg"}, {"id": "u:The_Void", "name": "The Void", "kind": "void", "p": -1, "lvl": "", "file": "The_Void.jpg", "img": "img/The_Void.jpg"}];   // every game card and Guardian card made so far
const VC=Object.fromEntries(VAULT.map(v=>[v.id,v]));
let cardFilter='all',giveWeek=null;  // giveWeek: the week new taps go into (null = this week)
function gameCardOf(gid){return gid?VAULT.find(v=>v.game===gid):null}
/* the Guardian card to hand out next for a power: Level 1, then 2, then 3, then Combo */
function recGuardian(c,p){if(p==null||p<0)return null;const L=VAULT.filter(v=>v.kind==='guardian'&&v.p===p),gv=givenOf(c);return {next:L.find(v=>!gv[v.id])||null,all:L}}
function missingGameCards(c){const gv=givenOf(c),seen=new Set(),out=[];c.weeks.forEach((w,i)=>{const gc=gameCardOf(w.game);if(w.done&&gc&&!gv[gc.id]&&!seen.has(gc.id)){seen.add(gc.id);out.push({card:gc,wk:i+1})}});return out}
function cardCol(v){return v.p>=0?PCOL[v.p]:'#94a3b8'}
function givenOf(c){return c.given||(c.given={})}
function cardTile(v,c,wkNow){
  const g=c?givenOf(c)[v.id]:null,isNow=c&&v.game&&wkNow&&c.weeks[wkNow-1]&&c.weeks[wkNow-1].game===v.game;
  const sub=v.kind==='game'?(v.p>=0?POWERS[v.p]:'Power not set'):v.lvl;
  return `<button class="vcard ${c?(g?'got':'not'):''}" data-vc="${v.id}" style="--vc:${cardCol(v)}">
    <span class="vimg"><img src="${v.img}" alt="${esc(v.name)}">${g?`<span class="vstamp">✓ WK ${g}</span>`:''}${isNow&&!g?'<span class="vnow">THIS WEEK</span>':''}</span>
    <span class="vname">${esc(v.name)}</span><span class="vsub">${esc(sub)}</span></button>`;
}
function cardSections(c,wkNow,filter){
  const games=VAULT.filter(v=>v.kind==='game'),guard=VAULT.filter(v=>v.kind!=='game');
  const keep=v=>!c||filter!=='not'||!givenOf(c)[v.id];
  let h='';
  if(filter!=='guardians'){const L=games.filter(keep);if(L.length)h+=`<div class="vgroup"><div class="vgh"><h3 class="disp">Game cards</h3><span>${c?games.filter(v=>givenOf(c)[v.id]).length+' of ':''}${games.length}</span></div><div class="vgrid">${L.map(v=>cardTile(v,c,wkNow)).join('')}</div></div>`}
  if(filter!=='games'){
    const rows=[0,1,2,3,4].map(p=>guard.filter(v=>v.p===p&&keep(v))).filter(r=>r.length);const vd=guard.filter(v=>v.kind==='void'&&keep(v));
    if(rows.length||vd.length)h+=`<div class="vgroup"><div class="vgh"><h3 class="disp">Guardian cards</h3><span>${c?guard.filter(v=>givenOf(c)[v.id]).length+' of ':''}${guard.length}</span></div>`+
      '<div class="vrows">'+rows.map(r=>`<div class="vrow" style="--vc:${PCOL[r[0].p]}"><div class="vrh"><img src="${A.icons[r[0].p]}" alt=""><b>${esc(r[0].name)}</b><small>${POWERS[r[0].p]}</small></div><div class="vgrid">${r.map(v=>cardTile(v,c,wkNow)).join('')}</div></div>`).join('')+
      (vd.length?`<div class="vrow" style="--vc:#94a3b8"><div class="vrh"><b>The Void</b><small>Guardian foe</small></div><div class="vgrid">${vd.map(v=>cardTile(v,c,wkNow)).join('')}</div></div>`:'')+`</div></div>`;
  }
  return h||`<div class="sec" style="text-align:center;padding:30px"><div class="disp" style="font-size:30px">Every card handed out 🎉</div><p class="muted">This class has the whole collection.</p></div>`;
}
function cardsView(c,wi,done){
  const gv=givenOf(c),n=Object.keys(gv).filter(id=>VC[id]).length,wkNow=Math.min(done+1,WEEKS);
  const tw=c.weeks[wkNow-1],twCard=tw&&VAULT.find(v=>v.game&&v.game===tw.game);
  const chip=(k,l)=>`<button class="chip ${cardFilter===k?'on':''}" data-cf="${k}">${l}</button>`;
  const gw=giveWeek&&giveWeek<=wkNow?giveWeek:wkNow,back=gw!==wkNow,miss=missingGameCards(c);
  const twg=tw&&G[tw.game],rec=twg&&done<WEEKS?recGuardian(c,twg.p):null,recV=rec&&(rec.all.find(v=>gv[v.id]===wkNow)||rec.next);
  const recRow=recV?`<div class="vtw" style="--vc:${PCOL[twg.p]}"><img src="${recV.img}" alt=""><span><small>Recommended Guardian card · week ${wkNow}</small><b>${esc(recV.name)} · ${recV.lvl}</b><em>Goes with ${esc(twg.name)} (${POWERS[twg.p]})</em></span>${gv[recV.id]?`<span class="vok">✓ Handed out</span>`:`<button class="btn" data-vgive="${recV.id}">Hand it out ✓</button>`}</div>`:'';
  const wkRow=`<div class="sec vweek ${back?'catch':''}"><div class="vwt"><b>Handing out in week</b><small>${back?'Catching up: cards you tap now go in <b>week '+gw+'</b>.':'Forgot a week? Pick it here, then tap the cards.'}</small></div>
    <div class="vwk">${Array.from({length:WEEKS},(_,i)=>`<button class="${gw===i+1?'on':''} ${i+1===wkNow?'now':''}" data-gw="${i+1}" ${i+1>wkNow?'disabled':''}>${i+1}</button>`).join('')}</div>
    ${back?`<button class="ghost vback" data-gw="${wkNow}">↩ Back to this week (week ${wkNow})</button>`:''}</div>`;
  return head('Collection','Tap a card when you hand it out to this class. Tap it again to change the week.')+wkRow+
    `<div class="sec vsum"><div class="vbig"><b class="disp">${n}</b><span>of ${VAULT.length}<br>cards handed out</span></div><div class="vbar"><i style="width:${n/VAULT.length*100}%"></i></div>
    ${twCard&&!gv[twCard.id]&&done<WEEKS?`<div class="vtw"><img src="${twCard.img}" alt=""><span><small>Week ${wkNow} game</small><b>${esc(twCard.name)}</b><em>Added for you when you finish the week</em></span><button class="ghost" data-vgive="${twCard.id}">Hand it out now</button></div>`:''}
    ${recRow}
    <button class="vseeall" data-cf="given">📋 See what's been handed out <span>›</span></button></div>`+
    (miss.length?`<div class="notice vmiss"><span style="font-size:24px">🃏</span><span><b>${miss.length} game card${miss.length>1?'s':''} from finished weeks ${miss.length>1?'aren\'t':'isn\'t'} in the Collection yet.</b><small>${miss.map(m=>esc(m.card.name)+' (wk '+m.wk+')').join(' · ')}</small></span><button class="btn sm" data-act="addmissing">Add ${miss.length>1?'them':'it'} ✓</button></div>`:'')+
    `<div class="chips vchips">${chip('all','All cards')}${chip('given','✓ Handed out')}${chip('not','Not handed out yet')}${chip('games','Game cards')}${chip('guardians','Guardian cards')}</div>`+
    (cardFilter==='given'?handedOut(c,wkNow):cardSections(c,wkNow,cardFilter));
}
/* everything handed out, week by week */
function handedOut(c,wkNow){const gv=givenOf(c),ids=Object.keys(gv).filter(id=>VC[id]);
  if(!ids.length)return `<div class="sec" style="text-align:center;padding:30px"><div class="disp" style="font-size:30px">Nothing handed out yet</div><p class="muted">Cards show up here week by week as you hand them out.</p></div>`;
  let h='';for(let wk=1;wk<=Math.max(wkNow,...ids.map(id=>gv[id]));wk++){const w=c.weeks[wk-1],g=w&&G[w.game],L=ids.filter(id=>gv[id]===wk).map(id=>VC[id]).sort((a,b)=>(a.kind==='game'?0:1)-(b.kind==='game'?0:1));
    h+=`<div class="hrow" style="--vc:${g?PCOL[g.p]:'#64748b'}"><div class="hwk"><b class="disp">Week ${wk}</b><small>${g?esc(g.name):'No game'}</small></div>${L.length?`<div class="hcards">${L.map(v=>`<button class="hcard" data-vc="${v.id}"><img src="${v.img}" alt=""><span>${esc(v.name)}${v.lvl?' · '+v.lvl:''}</span></button>`).join('')}</div>`:`<div class="hnone">${w&&w.done||wk<wkNow?'Nothing handed out':'Not played yet'}</div>`}</div>`}
  return `<div class="sec hlist"><div class="sec-title"><h3 class="disp">Handed out so far</h3><span class="count">${ids.length} card${ids.length>1?'s':''}</span></div>${h}</div>`}
function giveCard(id,wk){const c=curClass();givenOf(c)[id]=wk;save();keepScroll(render);
  const el=document.querySelector(`.vcard[data-vc="${CSS.escape(id)}"] .vimg`);if(el)el.animate([{transform:'scale(1.12) rotate(-2deg)',boxShadow:'0 0 0 3px #facc15,0 0 40px #facc15'},{transform:'scale(1)'}],{duration:650,easing:'cubic-bezier(.2,1.4,.4,1)'});
  toast(`<b>${esc(VC[id].name)}</b> card handed out · week ${wk}`)}
function cardSheet(id){
  const c=curClass(),v=VC[id],g=c?givenOf(c)[id]:null;
  const o=document.createElement('div');o.className='ov center';
  o.innerHTML=`<div class="box vsheet" style="--vc:${cardCol(v)}"><button class="x" data-x>×</button><img class="vsimg" src="${v.img}" alt=""><div class="vsr">
    <div class="eyebrow">${v.kind==='game'?'Game card · '+(v.p>=0?POWERS[v.p]:'Power not set'):v.kind==='void'?'Guardian card':'Guardian card · '+v.lvl}</div><h2 class="disp">${esc(v.name)}</h2>
    ${c?`<p class="muted" style="margin:0 0 10px">${g?'Handed out in <b style="color:#fff">week '+g+'</b>. Wrong week? Pick the right one.':'Which week did you hand it out?'}</p>
    <div class="wkchips">${Array.from({length:WEEKS},(_,i)=>`<button class="chip ${g===i+1?'on':''}" data-vwk="${i+1}">${i+1}</button>`).join('')}</div>
    ${g?`<button class="ghost vundo" data-vun>Not handed out</button>`:''}`:libraryLine(id)}</div></div>`;
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();return}const b=e.target.closest('[data-vwk],[data-vun]');if(!b)return;o.remove();
    if(b.dataset.vun!==undefined){delete givenOf(c)[id];save();keepScroll(render);toast(`<b>${esc(v.name)}</b> marked not handed out`)}else giveCard(id,+b.dataset.vwk)});
  document.body.appendChild(o);
}
function libraryLine(id){const who=[];S.schools.forEach(s=>s.classes.forEach(c=>{if(c.given&&c.given[id])who.push(esc(s.name)+' · '+esc(c.name)+' (wk '+c.given[id]+')')}));
  return `<p class="muted" style="margin:4px 0 0">${who.length?'Handed out to:<br><span style="color:#fff">'+who.join('<br>')+'</span>':'Not handed out to any class yet.'}</p>`}
function libraryView(){
  const o=document.createElement('div');o.className='ov lib';
  const render2=()=>{o.innerHTML=`<div class="libin"><div class="ctop"><button class="back" data-x>← Back</button><div class="crumbs"><div class="eyebrow">Every card made so far</div><h1 class="disp">All cards</h1></div></div>
    <div class="chips vchips">${[['all','All cards'],['games','Game cards'],['guardians','Guardian cards']].map(([k,l])=>`<button class="chip ${libF===k?'on':''}" data-lf="${k}">${l}</button>`).join('')}</div>${cardSections(null,0,libF)}</div>`};
  let libF='all';render2();
  o.addEventListener('click',e=>{if(e.target.closest('[data-x]')){o.remove();return}const f=e.target.closest('[data-lf]');if(f){libF=f.dataset.lf;render2();return}const t=e.target.closest('[data-vc]');if(t)cardSheet(t.dataset.vc)});
  document.body.appendChild(o);
}

/* ───────── mockup buttons ───────── */
if(/[?&]embed=1/.test(location.search))document.documentElement.classList.add('embed');
document.getElementById('app').innerHTML='<div class="loading-msg">Loading your programs…</div>';
Promise.all([loadGames(),load()]).then(render).catch(e=>{document.getElementById('app').innerHTML='<div class="loading-msg">Could not load the game library. Check your connection and reload.</div>';console.error(e)});
window.__programs={get S(){return S},go,view:()=>view};
