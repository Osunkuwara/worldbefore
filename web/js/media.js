/* In-world objects: Memory Vaults (save files inside an object) and Multimedia Players
   (placeable kiosks plus players installed inside the capital's buildings and society pavilions).
   Files live in the browser (IndexedDB) in solo play and on the room server when online. */
var Media=(()=>{
 const $=(id)=>document.getElementById(id);
 const CHANNELS=[
  {id:'terraced',name:'Terraced Kingdoms · Highland Terraces',src:'assets/audio/ambient_terraced_kingdoms.ogg',mood:'mist over stone terraces'},
  {id:'maritime',name:'Maritime Republics · Harbour Tide',src:'assets/audio/ambient_maritime_republics.ogg',mood:'dhows at anchor'},
  {id:'imperial',name:'Imperial Cities · Forum Dawn',src:'assets/audio/ambient_imperial_cities.ogg',mood:'columns in early light'},
  {id:'exchange',name:'Great Exchange · Caravan Road',src:'assets/audio/ambient_great_exchange.ogg',mood:'bells on the steppe road'},
  {id:'sacred',name:'Sacred Territories · Temple Rain',src:'assets/audio/ambient_sacred_territories.ogg',mood:'rain on stepwell stone'},
  {id:'ancestral',name:'Ancestral Republics · Plaza Drums',src:'assets/audio/ambient_ancestral_republics.ogg',mood:'voices in the round'},
  {id:'sealed',name:'Sealed Territories · Signal Seven',src:'assets/audio/ambient_sealed_territories.ogg',mood:'cold carrier wave'}
 ];
 const CHANNEL_BY={};CHANNELS.forEach(c=>CHANNEL_BY[c.id]=c);
 const objects=new Map();      // active room/local objects (not fixtures)
 const localObjects=[];        // the player's own objects, persisted in the save file
 const fixtures=new Map();     // media players installed in buildings (always present, deterministic)
 const groups=new Map();       // id -> THREE.Group
 const urls=new Map();         // file id -> object URL (local blobs)
 const memBlobs=new Map();     // fallback when IndexedDB is blocked
 const settings={vol:.7};
 let pendingPlace=null, panelObj=null, screenDirty=new Map(), lastScreen=0;

 // ---------- small helpers ----------
 const rid=(p)=>p+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
 const fmtSize=(n)=>n<1024?n+' B':n<1048576?(n/1024).toFixed(n<10240?1:0)+' KB':(n/1048576).toFixed(1)+' MB';
 const distTo=(p,o)=>Math.hypot(o.x+.5-p[0],o.y+.5-(p[1]+.8),o.z+.5-p[2]);
 const typeLabel=(t)=>t==='vault'?'Memory Vault':'Media Player';
 const escAttr=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function myName(){return (window.Net&&Net.me&&Net.me.name)||'Wanderer';}
 function myId(){return (window.Net&&Net.online&&Net.me&&Net.me.id)||'local';}
 const online=()=>!!(window.Net&&Net.online);
 const canEdit=(o)=>o.fixture?false:(o.owner==='local'?true:(o.owner===myId())||!online());

 // ---------- IndexedDB blob store ----------
 let dbp=null;
 function db(){if(!('indexedDB'in window))return Promise.resolve(null);return dbp||(dbp=new Promise(res=>{try{const r=indexedDB.open('wb-object-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(e){res(null);}}));}
 async function putBlob(id,blob){const d=await db();if(!d){memBlobs.set(id,blob);return makeUrl(id,blob);}return new Promise(res=>{try{const t=d.transaction('blobs','readwrite');t.objectStore('blobs').put(blob,id);t.oncomplete=()=>res(makeUrl(id,blob));t.onerror=()=>{memBlobs.set(id,blob);res(makeUrl(id,blob));};}catch(e){memBlobs.set(id,blob);res(makeUrl(id,blob));}});}
 async function getBlob(id){if(memBlobs.has(id))return memBlobs.get(id);const d=await db();if(!d)return null;return new Promise(res=>{try{const t=d.transaction('blobs','readonly'),r=t.objectStore('blobs').get(id);r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null);}catch(e){res(null);}});}
 async function delBlob(id){if(memBlobs.delete(id))return;const d=await db();if(!d)return;try{const t=d.transaction('blobs','readwrite');t.objectStore('blobs').delete(id);}catch(e){}}
 function makeUrl(id,blob){const u=URL.createObjectURL(blob);urls.set(id,u);return u;}
 const assetUrl=(m)=>m.storage==='server'?(m.url||'/uploads/'+m.id):(urls.get(m.id)||'');

 // ---------- 3D models ----------
 function vaultModel(){
  const g=new THREE.Group();
  const stone=new THREE.MeshLambertMaterial({color:0x8f918c}),trim=new THREE.MeshLambertMaterial({color:0x3b3431});
  const gold=new THREE.MeshLambertMaterial({color:0xe2b95a,emissive:0x6b4f14,emissiveIntensity:.5});
  const core=new THREE.MeshLambertMaterial({color:0x4dfbe8,emissive:0x2cd8c6,emissiveIntensity:1});
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;};
  add(new THREE.BoxGeometry(.86,.2,.86),trim,0,.1,0);
  add(new THREE.BoxGeometry(.7,.5,.7),stone,0,.45,0);
  const c=add(new THREE.BoxGeometry(.34,.34,.34),core,0,.9,0);
  const r=add(new THREE.TorusGeometry(.32,.035,6,18),gold,0,.9,0);r.rotation.x=Math.PI/2;
  g.userData={core:c,ring:r,kind:'vault'};
  return g;
 }
 function drawScreen(canvas,obj){
  const c=canvas.getContext('2d'),ch=obj.channel;
  const g=c.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,'#0b1c22');g.addColorStop(1,'#14333c');c.fillStyle=g;c.fillRect(0,0,canvas.width,canvas.height);
  c.strokeStyle='#2a5a66';c.lineWidth=4;c.strokeRect(4,4,canvas.width-8,canvas.height-8);
  c.fillStyle=ch&&ch.playing?'#4dfbe8':'#e2b95a';c.font='700 13px system-ui,sans-serif';c.fillText(ch&&ch.playing?'NOW PLAYING':'STANDBY',14,24);
  c.fillStyle='#e9e2cf';c.font='600 17px system-ui,sans-serif';
  const title=(ch&&ch.playing?ch.name:obj.title)||'Media Player';
  const words=String(title).split(' ');let line='',y=50;
  for(const w of words){const t=line?line+' '+w:w;if(c.measureText(t).width>canvas.width-28&&line){c.fillText(line,14,y);y+=20;line=w;}else line=t;}
  c.fillText(line,14,y);
  if(ch&&ch.playing){const t=(Date.now()/1000)%1;c.fillStyle='#2a5a66';c.fillRect(14,canvas.height-26,canvas.width-28,8);c.fillStyle='#4dfbe8';for(let i=0;i<12;i++){const h=4+Math.abs(Math.sin(performance.now()/260+i))*14;c.fillRect(16+i*18,canvas.height-27-h/2,10,h);}}
 }
 function mediaModel(obj){
  const g=new THREE.Group();
  const body=new THREE.MeshLambertMaterial({color:0x1b2b31}),trim=new THREE.MeshLambertMaterial({color:0x6b4a2f});
  const glow=new THREE.MeshLambertMaterial({color:0x4dfbe8,emissive:0x2cd8c6,emissiveIntensity:.9});
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;};
  add(new THREE.BoxGeometry(1.12,.5,.62),body,0,.25,0);
  add(new THREE.BoxGeometry(1.16,.06,.66),trim,0,.03,0);
  add(new THREE.BoxGeometry(1.0,.58,.1),body,0,.84,0);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=144;
  const tex=new THREE.CanvasTexture(canvas);tex.minFilter=THREE.LinearFilter;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.88,.5),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
  screen.position.set(0,.84,.056);g.add(screen);
  const spoke=new THREE.BoxGeometry(.12,.34,.05);
  for(const sx of [-.38,.38]){add(spoke,glow,sx,.32,.335);}
  add(new THREE.BoxGeometry(.9,.035,.1),glow,0,.56,.36);
  g.userData={screen,canvas,tex,kind:'media',objId:obj.id,lastDraw:0};
  drawScreen(canvas,obj);
  return g;
 }
 function ensureGroup(obj){
  let g=groups.get(obj.id);
  if(g)return g;
  g=obj.type==='media'?mediaModel(obj):vaultModel(obj);
  g.position.set(obj.x+.5,obj.y,obj.z+.5);
  g.rotation.y=Number.isFinite(obj.yaw)?obj.yaw:0;
  scene.add(g);groups.set(obj.id,g);
  return g;
 }
 function dropGroup(id){const g=groups.get(id);if(g){scene.remove(g);groups.delete(id);}}

 // ---------- fixtures installed in buildings ----------
 function buildFixtures(){
  if(fixtures.size)return;
  const add=(id,title,building,x,y,z,chId)=>{
   const c=CHANNEL_BY[chId];
   const o={id,fixture:true,type:'media',x:Math.round(x),y:Math.round(y),z:Math.round(z),yaw:0,title,building,owner:'building',ownerName:building,files:[],
    channel:{key:'builtin:'+chId,kind:'builtin',name:c.name,src:c.src,playing:false,startedAt:0,by:''}};
   fixtures.set(id,o);
  };
  const G1=30;
  add('fx-enclosure','Enclosure Herald','The Great Enclosure',CAP[0]+22,G1+1,CAP[1]+20,'terraced');
  add('fx-council','Herald of the Round Council','The Council Ring',CAP[0]+170,G1+1,CAP[1]-50+22,'ancestral');
  add('fx-library','Library Reading Console','The Great Library',CAP[0]-160,G1+1,CAP[1]-150+26,'exchange');
  add('fx-water','Waterworks Sound Basin','The Sacred Waterworks',CAP[0]-250,G1+1,CAP[1]+30+37,'maritime');
  add('fx-gardens','Pavilion Gramophone','The Sacred Gardens',CAP[0]+22,G1+1,CAP[1]-300,'sacred');
  add('fx-gate','Southern Gate Watch Player','The Southern Gate',CAP[0]+22,G1+1,CAP[1]+300,'imperial');
  if(window.SOCIETIES)SOCIETIES.forEach(s=>{
   if(!s.channel||!CHANNEL_BY[s.channel])return;
   const x=Math.round(s.seat[0]+3.2),z=Math.round(s.seat[1]);const y=Math.hypot(x-CAP[0],z-CAP[1])<360?topY(x,z):height(x,z)+1;
   add('fx-'+s.id,'Herald of '+s.name,s.place+' · '+s.hall,x,y,z,s.channel);
  });
 }

 // ---------- object lifecycle ----------
 function afterObjectChange(obj,{saveNow=true,sync=true}={}){
  if(obj&&!obj.fixture){
   const i=localObjects.findIndex(o=>o.id===obj.id);
   const mine=obj.owner==='local'||(window.Net&&Net.online&&obj.owner===myId())||!Net.online;
   if(mine){if(i>=0)localObjects[i]=obj;else localObjects.push(obj);}
  }
  if(saveNow)save();
  if(sync&&window.Net&&Net.online&&obj&&!obj.fixture)Net.sendObject(obj);
 }
 function hydrateLocal(){
  const list=(loadedSave&&Array.isArray(loadedSave.mediaObj))?loadedSave.mediaObj:[];
  if(loadedSave&&Number.isFinite(loadedSave.vol))settings.vol=Math.max(0,Math.min(1,loadedSave.vol));
  for(const o of list){
   if(!o||typeof o.id!=='string')continue;
   o.type=o.type==='media'?'media':'vault';o.files=Array.isArray(o.files)?o.files:[];o.owner=o.owner||'local';
   if(o.channel)o.channel.playing=false;
   localObjects.push(o);
   if(!online())objects.set(o.id,o);
   for(const f of o.files)if(f.storage!=='server'&&!urls.has(f.id))getBlob(f.id).then(b=>{if(b){makeUrl(f.id,b);if(panelObj===o)renderPanel();}});
  }
 }
 function addObject(o){objects.set(o.id,o);ensureGroup(o);}
 function removeObject(id){
  const o=objects.get(id);if(!o)return;
  objects.delete(id);dropGroup(id);
  const i=localObjects.findIndex(x=>x.id===id);if(i>=0)localObjects.splice(i,1);
  if(play.obj===o)stopPlayback();
  save();if(window.Net&&Net.online)Net.sendEvent({t:'objdel',id});
  renderObjects();if(panelObj===o)closePanels();
 }
 function placeObject(type,cell){
  const [x,y,z]=cell;
  if(y<1||y>=SY-2||get(x,y,z)){toast('That spot is not clear.');return false;}
  if(!get(x,y-1,z)){toast('Objects need a solid block beneath them.');return false;}
  if(x+.5>pos[0]-.8&&x+.5<pos[0]+.8&&z+.5>pos[2]-.8&&z+.5<pos[2]+.8&&y>pos[1]-1.4&&y<pos[1]+1.8){toast('Step back before placing that.');return false;}
  const o={id:rid('o_'),type,x,y,z,yaw:Math.round((-yaw)/Math.PI*2)*Math.PI/2,title:type==='vault'?'Memory Vault':'Media Player',owner:myId(),ownerName:myName(),created:Date.now(),files:[],channel:null};
  addObject(o);afterObjectChange(o);
  toast(type==='vault'?'Memory Vault set. Press E beside it to store files.':'Media Player set. Press E to choose what it plays.',4200);
  return true;
 }
 function tryPlaceAim(t){if(!pendingPlace||!t||!t[1])return false;const ok=placeObject(pendingPlace,t[1]);if(ok)setPending(null);return ok;}
 function setPending(type){
  pendingPlace=type;
  if(type){closePanels();toast('Aim at a block and press Place (or right-click) to set your '+(type==='vault'?'Memory Vault':'Media Player')+'. Esc cancels.',5000);}
 }
 function cancelPending(){if(pendingPlace){pendingPlace=null;toast('Placement cancelled.');return true;}return false;}

 // ---------- files: saved in the object ----------
 async function uploadFiles(obj,fileList){
  if(!obj||obj.fixture)return toast('This building player cannot store files.');
  if(!canEdit(obj))return toast('Only the owner can add files to this object.');
  const files=[...fileList];if(!files.length)return;
  let added=0;
  for(const file of files){
   if(file.size>12*1024*1024){toast('"'+file.name+'" is larger than 12 MB and was skipped.');continue;}
   if(obj.files.length>=24){toast('This object already holds 24 files.');continue;}
   const meta={id:rid('f_'),name:(file.name||'file').slice(0,120),mime:file.type||'application/octet-stream',size:file.size||0,uploader:myName(),added:Date.now()};
   try{
    if(window.Net&&Net.online){
     const r=await Net.upload(file);if(!r)throw new Error('upload failed');
     meta.storage='server';meta.id=r.id;meta.url=r.url;
    }else{
     meta.storage='local';await putBlob(meta.id,file);
    }
    obj.files.push(meta);added++;
   }catch(e){toast('Could not save "'+meta.name+'"'+(Net.online?' to the room server':'' )+'.');}
  }
  if(added){afterObjectChange(obj);toast(added+' file'+(added>1?'s':'')+' saved in "'+obj.title+'".',3500);}
  renderPanel();renderObjects();
 }
 async function removeFile(obj,f){
  const i=obj.files.findIndex(x=>x.id===f.id);if(i<0)return;
  obj.files.splice(i,1);
  if(f.storage!=='server'){await delBlob(f.id);if(urls.has(f.id)){URL.revokeObjectURL(urls.get(f.id));urls.delete(f.id);}}
  afterObjectChange(obj);renderPanel();
 }

 // ---------- media playback (nearest playing object is heard; video appears on its screen) ----------
 const play={obj:null,key:null,el:null,video:null,kind:null,tex:null,texObj:null,warned:false};
 function stopPlayback(){
  if(play.el){play.el.pause();play.el.removeAttribute('src');try{play.el.load();}catch(e){}}
  if(play.video){play.video.pause();play.video.removeAttribute('src');try{play.video.load();}catch(e){}}
  if(play.texObj){const g=groups.get(play.texObj);if(g&&g.userData.screen){g.userData.screen.material.map=g.userData.tex;g.userData.screen.material.needsUpdate=true;}}
  Object.assign(play,{obj:null,key:null,kind:null,tex:null,texObj:null});
 }
 function hiddenEl(id,tag){let el=$(id);if(!el){el=document.createElement(tag);el.id=id;el.setAttribute('aria-hidden','true');el.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-10px;bottom:0';document.body.appendChild(el);}return el;}
 function mediaKind(ch,meta){const mime=(meta&&meta.mime)||'';const src=String(ch.src||'').toLowerCase();
  if(mime.startsWith('video/')||/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/.test(src))return 'video';
  if(mime.startsWith('audio/')||/\.(mp3|ogg|oga|wav|m4a|aac|flac|opus)(\?|#|$)/.test(src))return 'audio';
  return /^data:video\//i.test(src)?'video':'audio';}
 function startPlayback(obj){
  const ch=obj.channel;if(!ch||!ch.playing)return stopPlayback();
  const meta=ch.kind==='file'?obj.files.find(f=>f.id===ch.fileId):null;
  const src=ch.kind==='file'?(meta?assetUrl(meta):''):ch.src;
  if(!src){stopPlayback();return;}
  const kind=ch.kind==='file'?mediaKind(ch,meta):mediaKind(ch,null);
  stopPlayback();
  const started=Number.isFinite(ch.startedAt)?ch.startedAt:Date.now();
  const startAt=Math.max(0,((Date.now()-started)/1000)%1800);
  if(kind==='video'){
   const v=hiddenEl('wb-video','video');v.muted=false;v.loop=true;v.playsInline=true;v.src=src;
   const g=groups.get(obj.id);
   if(g&&g.userData.screen){try{const tex=new THREE.VideoTexture(v);tex.minFilter=THREE.LinearFilter;play.tex=tex;play.texObj=obj.id;g.userData.screen.material.map=tex;g.userData.screen.material.needsUpdate=true;}catch(e){}}
   v.addEventListener('loadedmetadata',()=>{try{v.currentTime=startAt%(v.duration||1800);}catch(e){}},{once:true});
   v.play().catch(()=>{});
   Object.assign(play,{obj,key:obj.id+'|'+ch.key,el:v,video:v,kind});
  }else{
   const a=hiddenEl('wb-audio','audio');a.loop=ch.kind==='builtin';a.src=src;
   a.addEventListener('loadedmetadata',()=>{if(ch.kind!=='builtin'){try{a.currentTime=startAt%(a.duration||1800);}catch(e){}}},{once:true});
   a.play().catch(()=>{});
   Object.assign(play,{obj,key:obj.id+'|'+ch.key,el:a,video:null,kind});
  }
 }
 function setPlayback(obj,channel){
  // Anyone in the room may choose what a media player plays; files, rename and removal stay with the owner.
  obj.channel=channel;
  // only one player per room/space is "on air" at a time for the person who pressed play
  if(channel&&channel.playing)for(const o of allObjects())if(o!==obj&&o.channel&&o.channel.playing&&canEdit(o)){o.channel.playing=false;afterObjectChange(o,{sync:true,saveNow:false});}
  afterObjectChange(obj);
  renderPanel();
 }
 function channelForBuiltin(id){const c=CHANNEL_BY[id];return {key:'builtin:'+c.id,kind:'builtin',name:c.name,src:c.src,playing:true,startedAt:Date.now(),by:myName()};}
 function playBuiltin(obj,id){setPlayback(obj,channelForBuiltin(id));}
 function playFile(obj,f){const kind=mediaKind({src:f.name},f);setPlayback(obj,{key:'file:'+f.id,kind:'file',fileId:f.id,name:f.name,src:assetUrl(f)||('/uploads/'+f.id),mime:f.mime,playing:true,startedAt:Date.now(),by:myName(),video:kind==='video'});}
 function playUrl(obj,raw){
  let u;try{u=new URL(raw,location.href);}catch(e){return toast('That does not look like a valid media address.');}
  if(!/^https?:$/.test(u.protocol))return toast('Only http(s) audio or video addresses can be played.');
  const channel={key:'url:'+u.href,kind:'url',name:raw.split('/').pop().slice(0,60)||'Stream',src:u.href,playing:true,startedAt:Date.now(),by:myName()};
  setPlayback(obj,channel);
 }
 function stopObject(obj){if(obj.channel){obj.channel.playing=false;}afterObjectChange(obj);renderPanel();}

 // ---------- per-frame update ----------
 function update(dt,now){
  // spawn/refresh fixtures once societies exist
  if(!fixtures.size&&window.SOCIETIES&&typeof SOCIETIES!=='undefined')buildFixtures();
  // nearest audible player
  let best=null,bd=54;
  for(const o of allObjects()){
   if(!o.channel||!o.channel.playing)continue;const d=distTo(pos,o);if(d<bd){bd=d;best=o;}
  }
  if(best){
   const key=best.id+'|'+best.channel.key;
   if(!play.obj||play.key!==key)startPlayback(best);
   const att=Math.max(0,Math.min(1,1.06-bd/54));if(play.el)play.el.volume=Math.max(0,Math.min(1,settings.vol*att));
   if(play.el&&play.el.paused&&!play.el.ended&&play.el.readyState>=2){const p=play.el.play();if(p&&p.catch)p.catch(()=>{});}
  }else if(play.obj){stopPlayback();}
  // geometry animation + visibility
  let dirty=false;
  for(const [id,g] of groups){
   const o=objects.get(id)||fixtures.get(id);if(!o)continue;
   const d=Math.hypot(o.x+.5-pos[0],o.z+.5-pos[2]);
   g.visible=d<150;
   if(!g.visible)continue;
   if(g.userData.kind==='vault'){const t=now/1000;g.userData.core.rotation.y=t*1.3;g.userData.core.position.y=.9+Math.sin(t*2)*.05;g.userData.ring.rotation.z=t*.9;g.userData.ring.position.y=.9+Math.sin(t*2)*.05;}
   else if(g.userData.kind==='media'){
    const active=play.texObj===id;
    if(!active&&o.channel&&o.channel.playing&&now-g.userData.lastDraw>450){drawScreen(g.userData.canvas,o);g.userData.tex.needsUpdate=true;g.userData.lastDraw=now;}
    if(!o.channel||!o.channel.playing)g.userData.lastDraw=0;
   }
  }
  // volume slider live update
  const sl=$('mediaVol');if(sl&&Math.abs(+sl.value-settings.vol)>.001)settings.vol=+sl.value;
 }

 // ---------- UI ----------
 const fileCardHTML=(o,f)=>{
  const u=assetUrl(f),name=escAttr(f.name),isImg=/^image\//.test(f.mime),isAudio=/^audio\//.test(f.mime),isVideo=/^video\//.test(f.mime)||/\.(mp4|webm|ogv|mov)$/i.test(f.name),isText=/^text\//.test(f.mime)||/\.(txt|md|csv|json)$/i.test(f.name);
  let preview='';
  if(u){
   if(isImg)preview='<a href="'+u+'" target="_blank" rel="noopener"><img class="thumb" src="'+u+'" alt="'+name+'" loading="lazy"></a>';
   else if(isAudio)preview='<audio controls preload="none" src="'+u+'"></audio>';
   else if(isVideo)preview='<video controls preload="metadata" playsinline src="'+u+'"></video>';
   else if(isText)preview='<a class="filelink" href="'+u+'" target="_blank" rel="noopener">Open text file ↗</a>';
  }
  const playBtn=o.type==='media'&&(isAudio||isVideo)?'<button class="mini" data-playfile="'+escAttr(f.id)+'">Play on this player</button>':'';
  return '<div class="filecard"><div class="fmeta"><b>'+escAttr(f.name)+'</b><span class="pill">'+Math.round(f.size/102.4)/10+' KB</span>'+
   '<span class="pill">'+escAttr((f.mime||'').split('/')[0]||'file')+'</span></div>'+preview+
   '<div class="row tight">'+playBtn+(u?'<a class="mini linkbtn" href="'+u+'" download="'+name+'">Download</a>':'')+
   (canEdit(o)&&!o.fixture?'<button class="mini danger" data-delfile="'+escAttr(f.id)+'">Remove</button>':'')+'</div></div>';
 };
 function renderPanel(){
  const o=panelObj;if(!o)return;
  const isVault=o.type==='vault';
  const panelId=isVault?'vault':'mediaP';
  const titleEl=$(isVault?'vaultTitle':'mediaTitle'),body=$(isVault?'vaultBody':'mediaBody');
  titleEl.textContent=o.title||typeLabel(o.type);
  let h='<div class="kick">'+escAttr(typeLabel(o.type))+(o.building?' · installed in '+escAttr(o.building):'')+'</div><h2>'+escAttr(o.title)+'</h2>'+
   '<div class="meta">'+(o.building?'Building fixture':('Kept by '+escAttr(o.ownerName||'someone')))+' · cell '+o.x+', '+o.y+', '+o.z+'</div>';
  if(o.type==='media'){
   const ch=o.channel,playing=ch&&ch.playing;
   h+='<div class="nowplay'+(playing?' on':'')+'"><span class="dot"></span><div><div class="kick">'+(playing?'Now playing':'Standby')+'</div><b>'+(playing?escAttr(ch.name):'Nothing is playing on this player')+'</b>'+(playing?'<div class="note">'+(ch.by?'Chosen by '+escAttr(ch.by):'')+(o.fixture?' · building player':'')+'</div>':'')+'</div>'+
    (playing?'<button class="mini" data-stop>Stop</button>':'')+'</div>';
   h+='<div class="cols"><div><h3 class="sub">Building channels</h3><div class="chanlist">'+
    CHANNELS.map(c=>'<button class="chan'+(playing&&ch.kind==='builtin'&&ch.key==='builtin:'+c.id?' on':'')+'" data-chan="'+c.id+'"><b>'+escAttr(c.name)+'</b><span>'+escAttr(c.mood)+'</span></button>').join('')+'</div></div>';
   h+='<div><h3 class="sub">Play a vault or player file</h3>';
   const playable=[];for(const ob of allObjects())for(const f of ob.files||[])if(/^audio\//.test(f.mime)||/^video\//.test(f.mime)||/\.(mp3|ogg|wav|m4a|mp4|webm)$/i.test(f.name))playable.push([ob,f]);
   h+=playable.length?'<div class="chanlist">'+playable.slice(0,14).map(([ob,f])=>'<button class="chan'+(playing&&ch.kind==='file'&&ch.fileId===f.id?' on':'')+'" data-playother="'+escAttr(ob.id)+'|'+escAttr(f.id)+'"><b>'+escAttr(f.name)+'</b><span>in '+escAttr(ob.title)+'</span></button>').join('')+'</div>':'<p class="note">Upload audio or video into any Memory Vault or Media Player and it will be listed here.</p>';
   h+='<h3 class="sub">Play from an address</h3><div class="row tight"><input id="mediaUrl" type="url" placeholder="https://…/track.mp3 or clip.mp4" autocomplete="off" aria-label="Media address"><button class="mini" data-url>Play address</button></div>'+
    '<noscript></noscript><p class="note">Video appears on the player’s screen in the world; audio is heard by anyone standing near it. Online, everyone in the room hears the same channel.</p></div></div>';
   h+='<div class="row tight"><label class="vol">Volume <input id="mediaVol" type="range" min="0" max="1" step="0.01" value="'+settings.vol+'"></label><span class="note">Players near the same place become quiet when you walk away.</span></div>';
  }
  // stored files (both object types)
  h+='<h3 class="sub">'+(isVault?'Files saved in this object':'Files on this player')+'</h3>';
  h+=o.files&&o.files.length?'<div class="filelist">'+o.files.map(f=>fileCardHTML(o,f)).join('')+'</div>':'<p class="note">Nothing stored here yet. Save notes, images, audio, video or any file up to 12 MB.</p>';
  if(!o.fixture&&canEdit(o)){
   h+='<div class="row tight"><label class="btnlike">'+(isVault?'Save files here…':'Add files to this player…')+'<input id="fileUp" type="file" multiple hidden></label>'+
    '<span class="note">Stored '+(Net.online?'on this room’s server so others can open them':'in this browser (IndexedDB)')+'.</span></div>';
  }else if(o.fixture){h+='<p class="note">Installed in the building. Files can be played from here but not stored on a fixture.</p>';}
  if(!o.fixture&&canEdit(o)){
   h+='<div class="row tight"><button class="mini" data-rename>Rename</button><button class="mini danger" data-delobj>Remove this '+typeLabel(o.type).toLowerCase()+'</button></div>';
  }
  body.innerHTML=h;body.scrollTop=0;
  const up=$('fileUp');if(up)up.onchange=e=>{uploadFiles(o,e.target.files);e.target.value='';};
  body.querySelectorAll('[data-delfile]').forEach(b=>b.onclick=()=>{const f=o.files.find(x=>x.id===b.dataset.delfile);if(f)removeFile(o,f);});
  body.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{stopObject(o);});
  body.querySelectorAll('[data-playfile]').forEach(b=>b.onclick=()=>{const f=o.files.find(x=>x.id===b.dataset.playfile);if(f)playFile(o,f);});
  body.querySelectorAll('[data-playother]').forEach(b=>b.onclick=()=>{const [oid,fid]=b.dataset.playother.split('|');const ob=byId(oid);const f=ob&&ob.files.find(x=>x.id===fid);if(f)playFile(o,f);});
  body.querySelectorAll('[data-chan]').forEach(b=>b.onclick=()=>playBuiltin(o,b.dataset.chan));
  body.querySelectorAll('[data-url]').forEach(b=>b.onclick=()=>{const inp=$('mediaUrl');if(inp&&inp.value.trim())playUrl(o,inp.value.trim());});
  body.querySelectorAll('[data-rename]').forEach(b=>b.onclick=()=>{const t=prompt('Name this '+(o.type==='vault'?'Memory Vault':'Media Player'),o.title);if(t&&t.trim()){o.title=t.trim().slice(0,60);afterObjectChange(o);renderPanel();renderObjects();}});
  body.querySelectorAll('[data-delobj]').forEach(b=>b.onclick=()=>{if(confirm('Remove "'+o.title+'"? Files stored inside will be forgotten.'))removeObject(o.id);});
 }
 function openObject(o){
  if(!o)return;panelObj=o;openPanel(o.type==='vault'?'vault':'mediaP');renderPanel();
 }
 function renderObjects(){
  const body=$('objectsBody');if(!body)return;
  const list=[...objects.values()].sort((a,b)=>distTo(pos,a)-distTo(pos,b));
  let h='<div class="kick">Build</div><h2>Objects in this world</h2><p class="note">Memory Vaults store your files inside the world. Media Players play building ambience, saved audio and video, or an address — placed by you or installed in the great buildings.</p>'+
   '<div class="row tight"><button id="placeVault" class="primary">Place Memory Vault</button><button id="placeMedia" class="primary">Place Media Player</button></div>'+
   '<h3 class="sub">Your placed objects</h3>';
  h+=list.length?'<div class="objlist">'+list.map(o=>{const d=Math.round(distTo(pos,o));const mine=canEdit(o);
   return '<div class="objrow"><span class="tdot '+(o.type==='vault'?'vault':'media')+'"></span><div class="fmeta"><b>'+escAttr(o.title)+'</b><span class="pill">'+Math.round(d)+' m</span><span class="pill">'+(o.files.length)+' file'+(o.files.length===1?'':'s')+'</span>'+(o.channel&&o.channel.playing?'<span class="pill live">on air</span>':'')+'</div>'+
    '<div class="row tight"><button class="mini" data-open="'+escAttr(o.id)+'">Open</button>'+(mine?'<button class="mini danger" data-del="'+escAttr(o.id)+'">Remove</button>':'')+'</div></div>';}).join('')+'</div>':'<p class="note">No objects placed yet. Press Place, aim at the ground and press Place (or right-click).</p>';
  h+='<h3 class="sub">Installed in buildings</h3><div class="objlist">'+[...fixtures.values()].map(o=>{const d=Math.round(distTo(pos,o));
   return '<div class="objrow"><span class="tdot media"></span><div class="fmeta"><b>'+escAttr(o.title)+'</b><span class="pill">'+escAttr(o.building)+'</span><span class="pill">'+d+' m</span>'+(o.channel&&o.channel.playing?'<span class="pill live">on air</span>':'')+'</div><button class="mini" data-open="'+escAttr(o.id)+'">Open</button></div>';}).join('')+'</div>'+
   '<p class="note">Online rooms share placed objects and their channels with everyone in the room.</p>';
  body.innerHTML=h;
  $('placeVault').onclick=()=>setPending('vault');$('placeMedia').onclick=()=>setPending('media');
  body.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const o=byId(b.dataset.open);if(!o)return;if(distTo(pos,o)>9)return toast('Walk closer to that object ('+Math.round(distTo(pos,o))+' m away).');openObject(o);});
  body.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const o=objects.get(b.dataset.del);if(o&&confirm('Remove "'+o.title+'"?'))removeObject(o.id);});
 }

 // ---------- lookup + room sync ----------
 const allObjects=()=>[...objects.values(),...fixtures.values()];
 const byId=(id)=>objects.get(id)||fixtures.get(id);
 function aimedObject(){
  // Look-ray test against objects (so you can simply face a vault or player and press E).
  const f=forward(),ox=pos[0],oy=pos[1]+1.6,oz=pos[2];let best=null,bd=1.5;
  for(const o of allObjects()){
   const cx=o.x+.5,cy=o.y+.85,cz=o.z+.5,dx=cx-ox,dy=cy-oy,dz=cz-oz,tp=dx*f.x+dy*f.y+dz*f.z;
   if(tp<.4||tp>7.5)continue;
   const d=Math.hypot(cx-(ox+f.x*tp),cy-(oy+f.y*tp),cz-(oz+f.z*tp));
   if(d<bd){bd=d;best=o;}
  }
  if(best)return best;
  const t=aim();if(!t)return nearestObject(2.4);
  const [hit]=t;
  for(const o of allObjects()){if(o.x===hit[0]&&o.z===hit[2]&&(hit[1]===o.y||hit[1]===o.y+1))return o;}
  return nearestObject(2.4);
 }
 function nearestObject(maxD){let b=null,bd=maxD||4.5;for(const o of allObjects()){const d=distTo(pos,o);if(d<bd){bd=d;b=o;}}return b;}
 function setRoomObjects(list){
  for(const id of [...objects.keys()]){if(!localObjects.some(o=>o.id===id))removeObjectLocalOnly(id);}
  for(const o of list||[])if(o&&o.id){objects.set(o.id,o);ensureGroup(o);}
  renderObjects();if(panelObj)renderPanel();
 }
 function removeObjectLocalOnly(id){objects.delete(id);dropGroup(id);if(play.obj&&play.obj.id===id)stopPlayback();}
 function upsertRemote(o){
  if(!o||!o.id||o.fixture)return;
  const ex=objects.get(o.id);
  objects.set(o.id,o);
  if(!ex)ensureGroup(o);
  else{const g=groups.get(o.id);if(g&&(g.position.x!==o.x+.5||g.position.z!==o.z+.5)){g.position.set(o.x+.5,o.y,o.z+.5);}}
 }
 function clearRoom(){
  for(const id of [...objects.keys()])if(!localObjects.some(o=>o.id===id))removeObjectLocalOnly(id);
  for(const o of localObjects){objects.set(o.id,o);ensureGroup(o);}
  renderObjects();if(panelObj)renderPanel();
 }
 saveExtras.push({save:()=>({mediaObj:localObjects,vol:settings.vol})});

 function init(){
  hydrateLocal();
  buildFixtures();
  for(const o of allObjects())ensureGroup(o);
  const b=$('objectsBtn');if(b)b.onclick=()=>{renderObjects();openPanel('objects');};
  const bb=$('buildBtn');if(bb)bb.onclick=()=>{if(playing)act('object');};
  addEventListener('keydown',e=>{
   if(!playing||e.repeat)return;
   if(e.code==='KeyB'){if($('objects').classList.contains('on'))closePanels();else{renderObjects();openPanel('objects');}}
   if(e.code==='Escape'&&pendingPlace)cancelPending();
  });
  return true;
 }
 return {init,update,allObjects,byId,openObject,openPanel:openObject,renderObjects,renderPanel,
  tryPlaceAim,placeObject,cancelPending,pending:()=>pendingPlace,setPending,aimedObject,nearestObject,
  setRoomObjects,upsertRemote,removeRemote:(id)=>removeObjectLocalOnly(id),removeObject,clearRoom,localObjects,uploadFiles,removeFile,
  playBuiltin,playFile,playUrl,stopObject,playFileOn:playFile,settings,assetUrl,fmtSize,distTo,
  setPendingFromPad:(t)=>setPending(t), _test:{get active(){return objects},fixtures,play,CHANNELS}};
})();
