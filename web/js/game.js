/* Scene, player, editing, UI, input, effects, map and tour. */
// ---------- scene ----------
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});}catch(e){$('start').insertAdjacentHTML('beforeend','<p id="notice">This browser could not start WebGL, which the 3D world needs.</p>');throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(75,1,.1,300);camera.rotation.order='YXZ';
const touch=matchMedia('(pointer:coarse)').matches,VIEW=touch?4:6;
scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,VIEW*8,VIEW*16);
const hemi=new THREE.HemisphereLight(0xcfe0ff,0x55483a,.7),sun=new THREE.DirectionalLight(0xfff0d0,.7);scene.add(hemi,sun);
const material=new THREE.MeshLambertMaterial({vertexColors:true}),meshes=new Map();
const avatar=new THREE.Mesh(new THREE.BoxGeometry(.6,1.7,.4),new THREE.MeshLambertMaterial({color:0xe9e2cf}));avatar.visible=false;scene.add(avatar);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));resize();
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('Graphics paused. Reloading the view…');});
renderer.domElement.addEventListener('webglcontextrestored',()=>{meshes.clear();store.clear();});

const FACES=[[[1,0,0],[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[0,0,0],[1,0,0],[0,0,1]],[[0,0,1],[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,0,0],[0,1,0],[1,0,0]]];
function build(cx,cz){const k=cx+','+cz,d=chunkData(cx,cz),P=[],N=[],C=[],color=new THREE.Color();
 const ox=cx*16,oz=cz*16,at=(a,b,c)=>{const i=a-ox,k=c-oz;return i>=0&&i<16&&k>=0&&k<16&&b>=0&&b<SY?d[i+k*16+b*256]:get(a,b,c);};
 let last=d.length-1;while(last>0&&!d[last])last--;
 for(let y=0;y<=last>>8;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){const id=d[x+z*16+y*256];if(!id)continue;const wx=cx*16+x,wz=cz*16+z;
  for(const [n,o,u,v] of FACES){const a=wx+n[0],b=y+n[1],c=wz+n[2];if(at(a,b,c))continue;const pts=[],ao=[];
   for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){pts.push([0,1,2].map(q=>[wx,y,wz][q]+o[q]+u[q]*i+v[q]*j));const s=i*2-1,t=j*2-1;
    const e=at(a+u[0]*s,b+u[1]*s,c+u[2]*s)?1:0,f=at(a+v[0]*t,b+v[1]*t,c+v[2]*t)?1:0,g=at(a+u[0]*s+v[0]*t,b+u[1]*s+v[1]*t,c+u[2]*s+v[2]*t)?1:0;ao.push(e&&f?3:e+f+g);}
   for(const i of ao[0]+ao[2]>ao[1]+ao[3]?[1,2,3,1,3,0]:[0,1,2,0,2,3]){P.push(...pts[i]);N.push(...n);color.setHex(COL[id]??0xff00ff).multiplyScalar((1-ao[i]*.17)*(1+((wx*7+y*13+wz*5)%5+5)%5*.025));C.push(color.r,color.g,color.b);}}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
 drop(k);const mesh=new THREE.Mesh(geo,material);scene.add(mesh);meshes.set(k,mesh);}
function drop(k){const m=meshes.get(k);if(m){scene.remove(m);m.geometry.dispose();meshes.delete(k);}}
function stream(){const px=Math.floor(pos[0])>>4,pz=Math.floor(pos[2])>>4;let best=null,bd=1e9;
 for(let z=-VIEW;z<=VIEW;z++)for(let x=-VIEW;x<=VIEW;x++){const d=x*x+z*z;if(d<bd&&!meshes.has((px+x)+','+(pz+z))){bd=d;best=[px+x,pz+z];}}
 if(best)build(...best);
 for(const k of meshes.keys()){const [x,z]=k.split(',').map(Number);if(Math.max(Math.abs(x-px),Math.abs(z-pz))>VIEW+1){drop(k);store.delete(k);}}}

// ---------- player ----------
const HOME=[CAP[0]+.5,G+2,CAP[1]+112.5];
if(!pos){pos=HOME.slice();yaw=0;pitch=.12;}
else{ // never resume inside solid ground
 for(let i=0;i<SY&&solidAt0(pos);i++)pos[1]++;}
function solidAt0(p){for(let b=Math.floor(p[1]);b<=Math.floor(p[1]+1.75);b++)if(get(Math.floor(p[0]),b,Math.floor(p[2])))return true;return false;}
let flying=false,descending=false,vy=0,ground=false,third=false,held=1,playing=false,stick=[0,0],jumping=false;const keys={};
const paused=()=>document.querySelector('.panel.on')!==null;
const solidAt=(x,y,z)=>{for(let a=Math.floor(x-.3);a<=Math.floor(x+.3);a++)for(let b=Math.floor(y);b<=Math.floor(y+1.75);b++)for(let c=Math.floor(z-.3);c<=Math.floor(z+.3);c++)if(get(a,b,c))return true;return false;};
function move(dt){let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick[0],iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick[1];const l=Math.max(1,Math.hypot(ix,iz)),sp=keys.ShiftLeft||Math.hypot(...stick)>.95?8.5:5;ix*=sp/l;iz*=sp/l;
 if(flying){ix*=3;iz*=3;}const stood=ground;const vx=ix*Math.cos(yaw)+iz*Math.sin(yaw),vz=iz*Math.cos(yaw)-ix*Math.sin(yaw);
 const wet=!flying&&pos[1]<WATER-.6,up=jumping||keys.Space;
 if(flying)vy=up?14:keys.KeyX||descending?-14:0;else{if(ground&&up)vy=8.2;vy=wet?Math.max(vy-6*dt,-2.5):Math.max(vy-24*dt,-30);if(wet&&up)vy=4.5;}ground=false;
 const steps=Math.max(1,Math.ceil(dt*45/.3));for(let s=0;s<steps;s++)[vx,vy,vz].forEach((v,i)=>{const next=pos.slice();next[i]+=v*dt/steps;if(!solidAt(...next))pos=next;else if(i!==1&&stood&&v&&!solidAt(next[0],next[1]+1.05,next[2]))pos=[next[0],next[1]+1.05,next[2]];else if(i===1){if(vy<0)ground=true;vy=0;}});
 if(pos[1]<-10){pos=HOME.slice();vy=0;}}
const forward=()=>new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
function aim(){const o=third?camera.position:new THREE.Vector3(pos[0],pos[1]+1.6,pos[2]);const f=forward();let last=null;
 for(let t=0;t<(third?11:6);t+=.05){const p=[o.x+f.x*t,o.y+f.y*t,o.z+f.z*t].map(Math.floor);if(get(...p))return[p,last];last=p;}return null;}
const BLOCKS=[1,2,3,4,5,14,19,9,17];
// recent local edits and a sequence stamp (shared with the online room relay)
const mine=[];let seq=Date.now();
function setBlock([x,y,z],id){const old=get(x,y,z);if(y<1||y>=SY||(!old)===(!id)||(id&&!BLOCKS.includes(id)))return;burst(x,y,z,COL[old||id]);tone(old?90:160,.12,'square');
 const cx=x>>4,cz=z>>4,i=(x&15)+(z&15)*16+y*256;chunkData(cx,cz)[i]=id;(edits[cx+','+cz]||={})[i]=id;delete remoteEdits[cx+','+cz]?.[i];mine.push([x,y,z,id,++seq]);if(mine.length>60)mine.shift();
 for(let a=(x-1)>>4;a<=(x+1)>>4;a++)for(let b=(z-1)>>4;b<=(z+1)>>4;b++)if(meshes.has(a+','+b))build(a,b);
 if(old===6)collect(x,z);
 if(window.Net&&Net.online)Net.onLocalEdit(x,y,z,id);
 save();}
const capIndex=(x,z)=>CAP_RELICS.findIndex(r=>r[0]===x&&r[2]===z),capCount=()=>CAP_RELICS.filter((r,i)=>cells['cap'+i]).length;
function collect(x,z){[392,494,587,784].forEach((n,i)=>tone(n,1.6,'sine',i*.18));const ci=capIndex(x,z);
 if(ci>=0){const r=RELICS[BY_ID.get(['cap-archive','cap-council','cap-library','cap-water','cap-royal'][ci])],dup=codex.has(r.id);cells['cap'+ci]=r.id;codex.add(r.id);showReveal(r,dup,'capital');updateCounts();
  if(capCount()===5)toast('The great tower wakes. Look up.',6000);Society.onRelic(x,z,r);return;}const rcx=Math.floor(x/CELL),rcz=Math.floor(z/CELL),k=rcx+','+rcz;
 const r=RELICS[relicFor(rcx,rcz)],dup=codex.has(r.id);cells[k]=r.id;codex.add(r.id);
 showReveal(r,dup,ruinKind(rcx,rcz));updateCounts();Society.onRelic(x,z,r);}
function act(a){if(!playing||paused())return;const t=aim();
 if(a==='view')third=!third;
 else if(a==='block')held=BLOCKS[(BLOCKS.indexOf(held)+1)%BLOCKS.length];
 else if(a==='jump')jumping=true;
 else if(a==='fly'){if(auto)setAuto(false);flying=!flying;vy=0;toast(flying?'Flying. Jump rises, Down descends.':'Landed.');}
 else if(a==='use')Interact();
 else if(a==='object'){Media.renderObjects();openPanel('objects');}
 else if(a==='mine'&&t)setBlock(t[0],0);
 else if(a==='place'){if(Media.pending()){if(t)Media.tryPlaceAim(t);return;}if(t&&t[1]){const c=t[1],hit=[0,2].every(i=>c[i]<pos[i]+.3&&c[i]+1>pos[i]-.3)&&c[1]<pos[1]+1.75&&c[1]+1>pos[1];if(!hit)setBlock(c,held);}}}
setInterval(()=>playing&&save(),10000);document.addEventListener('visibilitychange',()=>document.hidden&&save());addEventListener('pagehide',save);

// ---------- UI ----------
let toastT=0;function toast(msg,ms=3500){const t=$('toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms);}
function updateCounts(){$('codexCount').textContent=codex.size;
 const q=$('quizBtn');q.textContent=codex.size>=QUIZ_UNLOCK?'Quiz':'Quiz 🔒';q.title=codex.size>=QUIZ_UNLOCK?'Evidence Detective quiz':'Collect '+QUIZ_UNLOCK+' different relics to unlock';}
function fragmentHTML(r,kind){if(r.lore)return '<div class="kick">'+esc(r.cat)+'</div><h2>'+esc(r.title)+'</h2><div class="meta">'+esc(r.when)+' · original game story</div><p style="line-height:1.6">'+esc(r.lore)+'</p>';return '<div class="kick">'+esc(RUINS[kind||r.ruin].name)+' · '+esc(r.cat)+'</div><h2>'+esc(r.title)+'</h2><div class="meta">'+esc(r.when)+' · '+esc(r.where)+'</div>'+
 '<div class="cmp"><section class="claim"><h3>Claim</h3><p>'+esc(r.claim)+'</p></section><section class="record"><h3>Record</h3><p>'+esc(r.record)+'</p></section></div>'+
 (r.question?'<div class="oq"><h3>Open question</h3><p>'+esc(r.question)+'</p></div>':'')+
 (r.sources.length?'<ul class="srcs">'+r.sources.map(([n,u])=>'<li>'+(u?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(n)+' ↗</a>':esc(n))+'</li>').join('')+'</ul>':'');}
let lastFocus=null;
function openPanel(id){lastFocus=document.activeElement;document.querySelectorAll('.panel.on').forEach(p=>p.classList.remove('on'));
 $(id).classList.add('on');stick=[0,0];jumping=false;for(const k in keys)keys[k]=false;if(document.pointerLockElement)document.exitPointerLock();
 const b=$(id).querySelector('[data-close]');b&&b.focus({preventScroll:true});}
function closePanels(){document.querySelectorAll('.panel.on').forEach(p=>p.classList.remove('on'));if(lastFocus&&lastFocus.focus)try{lastFocus.focus({preventScroll:true});}catch(_){}}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closePanels);
document.querySelectorAll('.panel').forEach(p=>p.addEventListener('pointerdown',e=>{if(e.target===p)closePanels();}));
function showReveal(r,dup,kind){$('cardTitle').textContent=dup?'Relic recovered · already in your Codex':'Relic recovered · new Codex entry';
 $('cardBody').innerHTML=fragmentHTML(r,kind)+'<p class="note">Codex: '+codex.size+' of '+RELICS.length+' fragments. Claim and record are presented side by side; weigh them yourself.'+
 (codex.size===QUIZ_UNLOCK?' The Evidence Detective quiz is now unlocked.':'')+'</p><div class="row"><button data-close2>Keep exploring</button><button id="toCodex">Open Codex</button></div>';
 $('cardBody').querySelector('[data-close2]').onclick=closePanels;$('toCodex').onclick=()=>{renderCodex('relics');openPanel('codex');};
 openPanel('reveal');}
let codexTab='relics',codexFilter='all';
function renderCodex(tab){codexTab=tab||codexTab;document.querySelectorAll('#codex .tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===codexTab));
 const body=$('codexBody');
 if(codexTab==='relics'){
  const cats=['all',...new Set(RELICS.map(r=>r.ruin))];
  let h='<div class="meta">'+codex.size+' of '+RELICS.length+' fragments recovered · '+Object.keys(cells).length+' ruins mined'+(codex.size<QUIZ_UNLOCK?' · quiz unlocks at '+QUIZ_UNLOCK:'')+'</div><div class="bar"><i style="width:'+(100*codex.size/RELICS.length)+'%"></i></div>';
  h+='<div class="tabs">'+cats.map(c=>'<button data-f="'+c+'" aria-pressed="'+(c===codexFilter)+'">'+(c==='all'?'All':esc(RUINS[c].name))+'</button>').join('')+'</div>';
  for(const r of [...RELICS].sort((a,b)=>codex.has(b.id)-codex.has(a.id))){if(codexFilter!=='all'&&r.ruin!==codexFilter)continue;const got=codex.has(r.id);
   h+=got?'<details class="entry"><summary><b>'+esc(r.title)+'</b><span class="pill">'+esc(r.when)+'</span><span class="pill">'+esc(RUINS[r.ruin].name)+'</span></summary><div class="in">'+fragmentHTML(r)+'</div></details>'
    :'<details class="entry locked"><summary><b>Undiscovered fragment</b><span class="pill">'+esc(RUINS[r.ruin].name)+'</span></summary><div class="in"><p class="note">'+esc(RUINS[r.ruin].about)+' Find and mine a relic in this kind of ruin.</p></div></details>';}
  body.innerHTML=h;body.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{codexFilter=b.dataset.f;renderCodex('relics');});
 }else if(codexTab==='timeline'){
  body.innerHTML='<p class="note">Timeline entries from the Forbidden Atlas (1540–1915). Each gives the record and a question to test.</p><ol class="tl">'+TIMELINE.map(t=>'<li><span class="y">'+t.year+'</span> · <b>'+esc(t.title)+'</b><br>'+esc(t.record)+'<br><i style="color:var(--question)">Open question: '+esc(t.question)+'</i></li>').join('')+'</ol>';
 }else if(codexTab==='societies'){
  body.innerHTML=Society.codexHTML();
 }else{
  body.innerHTML='<p>The World Before is a playful expedition through real research notes. Fragments come from the Forbidden Atlas markers, research cases and timeline. They are phrased as <b style="color:var(--claim)">claim</b>, <b style="color:var(--record)">record</b> and <b style="color:var(--question)">open question</b>, and the game never marks a claim proven or disproven.</p>'+
  '<p>Ruin shapes are visual themes only. An azimuthal-equidistant map, a star-shaped fort or a dome is a design, not evidence by itself of a physical disk or a lost empire.</p>'+
  '<p>Continue the investigation in <a href="'+ATLAS+'" target="_blank" rel="noopener noreferrer">The Forbidden Atlas on GitHub ↗</a>.</p>'+
  '<p class="note">Controls: '+(touch?'left side moves, right side looks.':'WASD / arrows move, Space jump, Shift sprint, Q camera, 1–5 blocks, left click mine, right click place.')+' C opens the Codex, J opens the quiz, Esc closes panels.</p>'+
  '<div class="row"><button id="resetBtn">Start a new world…</button></div>';
  $('resetBtn').onclick=newWorld;}
}
document.querySelectorAll('#codex .tabs button').forEach(b=>b.onclick=()=>renderCodex(b.dataset.t));
$('codexBtn').onclick=()=>{renderCodex();openPanel('codex');};

// quiz
let qi=0,qScore=0,qAnswered=false;
function openQuiz(){if(codex.size<QUIZ_UNLOCK){toast('Collect '+(QUIZ_UNLOCK-codex.size)+' more different relic'+(QUIZ_UNLOCK-codex.size>1?'s':'')+' to unlock the quiz.');return;}
 qi=0;qScore=0;renderQuizStart();openPanel('quiz');}
function renderQuizStart(){$('quizBox').innerHTML='<p>'+QUIZ.length+' puzzles from photographs, maps, fairs and geometry. Pick the answer that best fits the evidence. Each answer shows both the anomaly and the record.</p>'+(quizBest!==null?'<p class="meta">Best score: '+quizBest+' / '+QUIZ.length+'</p>':'')+'<button id="quizStart">Start the investigation</button>';
 $('quizStart').onclick=()=>{qi=0;qScore=0;renderQuestion();};}
function renderQuestion(){qAnswered=false;const q=QUIZ[qi];
 $('quizBox').innerHTML='<div class="meta">Puzzle '+(qi+1)+' / '+QUIZ.length+' · Score '+qScore+'</div><h3>'+esc(q.q)+'</h3>'+q.options.map((o,i)=>'<button class="quiz-opt" data-i="'+i+'">'+esc(o)+'</button>').join('')+'<div id="quizFb" aria-live="polite"></div>';
 $('quizBox').querySelectorAll('.quiz-opt').forEach(b=>b.onclick=()=>answerQ(+b.dataset.i));}
function answerQ(i){if(qAnswered)return;qAnswered=true;const q=QUIZ[qi];if(i===q.answer)qScore++;
 $('quizBox').querySelectorAll('.quiz-opt').forEach((b,bi)=>{b.disabled=true;if(bi===q.answer)b.classList.add('correct');else if(bi===i)b.classList.add('wrong');});
 $('quizFb').innerHTML='<div class="oq"><h3>'+(i===q.answer?'Good check · ':'Not quite · ')+'Anomaly</h3><p>'+esc(q.anomaly)+'</p></div><div class="cmp" style="margin-top:8px"><section class="record" style="grid-column:1/-1"><h3>Record</h3><p>'+esc(q.record)+'</p></section></div><div class="row"><button id="quizNext">'+(qi===QUIZ.length-1?'See my rank':'Next puzzle →')+'</button></div>';
 $('quizNext').onclick=()=>{if(qi===QUIZ.length-1)renderResult();else{qi++;renderQuestion();}};}
function renderResult(){if(quizBest===null||qScore>quizBest)quizBest=qScore;save();const pct=qScore/QUIZ.length;
 const rank=pct===1?'Master Archivist':pct>=.75?'Senior Evidence Detective':pct>=.5?'Field Investigator':'Curious Newcomer';
 $('quizBox').innerHTML='<h3>'+rank+'</h3><div class="score">'+qScore+' / '+QUIZ.length+'</div><p>Ranks reward checking the record, not picking a side.</p><p>Keep investigating in <a href="'+ATLAS+'" target="_blank" rel="noopener noreferrer">The Forbidden Atlas ↗</a>.</p><div class="row"><button id="quizAgain">Play again</button><button data-close3>Close</button></div>';
 $('quizAgain').onclick=renderQuizStart;$('quizBox').querySelector('[data-close3]').onclick=closePanels;}
$('quizBtn').onclick=openQuiz;

function newWorld(){if(!confirm('Start a new world? Your current world, edits and Codex progress will be cleared.'))return;
 try{localStorage.removeItem(SAVE);localStorage.removeItem(OLD_SAVE);}catch(_){}
 location.reload();}
$('newWorld').onclick=newWorld;
if(notice)$('notice').textContent=notice;
if(hadSave)$('go').textContent='Continue expedition';
updateCounts();

// ---------- input ----------
const cv=renderer.domElement,look=(dx,dy)=>{yaw-=dx*.004;pitch=Math.max(-1.5,Math.min(1.5,pitch-dy*.004));};
$('help').textContent=touch?'Touch: left side moves, right side looks. Use the buttons to Mine, Place, Use, Object, Jump and switch view. Codex, Quiz, Map, Societies and Online are at the top right.':'Keyboard & mouse: WASD or arrows move, Space jump, Shift sprint, Q camera, 1–5 choose block. Left click mines, right click places. E speaks to residents and opens Memory Vaults / Media Players. B builds objects, K opens Societies, P opens Online, M map, T starts or stops the auto tour (N next stop), F flies, C Codex, J quiz, Esc closes panels.';
function enter(){const A=window.AudioContext||window.webkitAudioContext;if(A&&!audio)audio=new A();playing=true;$('start').style.display='none';$('menu').style.display='flex';$('hud').style.display='block';if(touch)$('pad').style.display='grid';
 if(codex.size)toast('Welcome back. Codex: '+codex.size+' of '+RELICS.length+' fragments.');else toast('Follow the relic signal. Mine the glowing block to recover a fragment. E talks to residents and opens objects, B builds, T starts the tour.',5200);}
$('go').onclick=enter;
addEventListener('keydown',e=>{
 if(e.code==='Escape'){closePanels();return;}
 if(e.code==='KeyC'&&!e.repeat&&playing){paused()&&$('codex').classList.contains('on')?closePanels():(renderCodex(),openPanel('codex'));return;}
 if(e.code==='KeyJ'&&!e.repeat&&playing){$('quiz').classList.contains('on')?closePanels():openQuiz();return;}
 if(paused()||!playing)return;
 keys[e.code]=true;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(e.code==='KeyQ'&&!e.repeat)act('view');if(/^Digit[1-5]$/.test(e.code))held=+e.code[5];});
addEventListener('keydown',e=>{if(!playing||e.repeat)return;if(e.code==='KeyM')toggleMap();else if(e.code==='KeyF')act('fly');});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;stick=[0,0];});
const fingers={};let dragged=0;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.onpointerdown=e=>{if(!playing||paused())return;cv.setPointerCapture?.(e.pointerId);dragged=0;
 if(e.pointerType==='touch')fingers[e.pointerId]={move:e.clientX<innerWidth*.45,x:e.clientX,y:e.clientY};
 else if(document.pointerLockElement)act(e.button===2?'place':'mine');
 else{fingers[e.pointerId]={x:e.clientX,y:e.clientY,button:e.button};try{const r=cv.requestPointerLock();r&&r.catch&&r.catch(()=>{});}catch(_){}}};
cv.onpointermove=e=>{if(paused())return;if(document.pointerLockElement){look(e.movementX*.7,e.movementY*.7);return;}const f=fingers[e.pointerId];if(!f)return;const dx=e.clientX-f.x,dy=e.clientY-f.y;
 if(f.move){const l=Math.max(60,Math.hypot(dx,dy));stick=[dx/l,dy/l];}else{look(dx,dy);dragged+=Math.abs(dx)+Math.abs(dy);f.x=e.clientX;f.y=e.clientY;}};
cv.onpointerup=cv.onpointercancel=e=>{const f=fingers[e.pointerId];if(!f)return;if(f.move)stick=[0,0];else if(e.pointerType!=='touch'&&!document.pointerLockElement&&dragged<4&&!paused())act(f.button===2?'place':'mine');delete fingers[e.pointerId];};
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();act(b.dataset.a);};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{if(b.dataset.a==='jump')jumping=false;};});

// ---------- effects and map ----------
// water, sky, beams, sound, debris
const water=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshLambertMaterial({color:0x2a7fa8,transparent:true,opacity:.65,side:THREE.DoubleSide}));water.rotation.x=-Math.PI/2;scene.add(water);
const sp=[];for(let i=0;i<500;i++){const a=rand(i,1,31)%6283/1000,h=.05+rand(i,2,32)%950/1000,r=Math.sqrt(1-h*h);sp.push(Math.cos(a)*r*200,h*200,Math.sin(a)*r*200);}
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.5,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));scene.add(stars);
const glow=o=>new THREE.MeshBasicMaterial({color:0x4dfbe8,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
const beams=Array.from({length:9},()=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,90,8,1,true),glow(.35));scene.add(b);return b;});
const halo=new THREE.Mesh(new THREE.TorusGeometry(30,1,8,64),glow(.6));halo.rotation.x=Math.PI/2;scene.add(halo);
let audio=null;function tone(freq,len,type,wait=0){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+wait;o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);}
const bits=[],cube=new THREE.BoxGeometry(.14,.14,.14);
function burst(x,y,z,c){const m=new THREE.MeshLambertMaterial({color:c});for(let i=0;i<10;i++){const b=new THREE.Mesh(cube,m);b.position.set(x+Math.random(),y+Math.random(),z+Math.random());scene.add(b);bits.push({b,life:.7,v:[Math.random()*4-2,Math.random()*4,Math.random()*4-2]});}}
function debris(dt){for(let i=bits.length-1;i>=0;i--){const p=bits[i];p.v[1]-=14*dt;p.b.position.x+=p.v[0]*dt;p.b.position.y+=p.v[1]*dt;p.b.position.z+=p.v[2]*dt;if((p.life-=dt)<0){scene.remove(p.b);bits.splice(i,1);}}}

// planet map
const chart=$('map'),mx=chart.getContext('2d');let painted=null;
function paint(){const n=160,img=mx.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*51.2-4096,z=j*51.2-4096,h=height(x,z);
 const c=h<20||riverDist(x,z)<30?[42,110,150]:Math.hypot(x+3300,z+3500)<900||h>58?[225,235,245]:Math.hypot(x-1200,z-1400)<750?[205,180,115]:h>40?[120,115,105]:[70+h,120+h,70];img.data.set([...c,255],(j*n+i)*4);}
 const t=document.createElement('canvas');t.width=t.height=n;t.getContext('2d').putImageData(img,0,0);return t;}
function drawMap(){mx.imageSmoothingEnabled=false;mx.drawImage(painted||=paint(),0,0,640,640);mx.font='15px system-ui';mx.lineWidth=3;mx.strokeStyle='#000';
 const dot=(x,z,label,col)=>{const a=(x+4096)/12.8,b=(z+4096)/12.8;mx.fillStyle=col;mx.beginPath();mx.arc(a,b,5,0,7);mx.fill();mx.textAlign=a>480?'right':'left';const tx=a+(a>480?-8:8);mx.strokeText(label,tx,b+5);mx.fillText(label,tx,b+5);};
 PLACES.forEach(([n,x,z])=>dot(x,z,n,'#e9e2cf'));others.forEach(o=>dot(o.p[0],o.p[2],'Friend','#f0a36b'));dot(pos[0],pos[2],'You','#4dfbe8');}
function toggleMap(){if(auto)setAuto(false);if($('atlas').classList.contains('on'))closePanels();else{openPanel('atlas');drawMap();}}
function travel(x,z){x=Math.round(x);z=Math.round(z);let y=SY-1;while(y>0&&!get(x,y,z))y--;pos=[x+.5,Math.max(y+1,WATER)+.1,z+.5];vy=0;save();}
chart.onclick=e=>{const b=chart.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*8192-4096,z=(e.clientY-b.top)/b.height*8192-4096;
 const hit=PLACES.find(p=>Math.hypot(p[1]-x,p[2]-z)<250);closePanels();if(hit&&hit[1]===CAP[0]){travel(CAP[0],CAP[1]+112);yaw=0;}else hit?travel(hit[1],hit[2]):travel(x,z);};
$('mapb').onclick=toggleMap;$('fly').onclick=()=>act('fly');
const down=$('down');down.onpointerdown=()=>descending=true;down.onpointerup=down.onpointercancel=down.onpointerleave=()=>descending=false;
