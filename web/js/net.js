/* Online multiplayer client: rooms, presence, block edits, shared objects, shared media channels and chat.
   Talks to the small Node relay in ../server.mjs over plain HTTP (join, poll sync, upload). Optional: solo play never connects. */
var others=[];
var Net=(()=>{
 const $=(id)=>document.getElementById(id);
 let online=false,room='',since=0,seqCheck=0,timer=null,busy=false,fail=0,chat=[],joined=false;
 const me={id:(sessionStorage.getItem('wb-pid')||(sessionStorage.setItem('wb-pid','p_'+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4)),sessionStorage.getItem('wb-pid'))),name:'',color:'#4dfbe6'};
 const peers=new Map(), outbox=[], seenEvents=new Set();
 let lastSync=0,lastUpload=0;

 const api=async(path,body)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(path+' '+r.status);return r.json();};
 function hashHue(s){let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h%360;}
 function colorOf(name,seedn){const h=(hashHue(name)+(seedn||0))%360;return 'hsl('+h+' 62% 62%)';}
 function colorHex(name,seedn){return '#'+new THREE.Color(colorOf(name,seedn)).getHexString();}
 function labelSprite(text,hex){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.font='600 24px system-ui,sans-serif';const w=Math.min(c.width-8,x.measureText(text).width+30);
  x.fillStyle='rgba(6,20,26,.76)';x.beginPath();x.roundRect((c.width-w)/2,8,w,46,12);x.fill();x.fillStyle=hex;x.beginPath();x.arc((c.width-w)/2+18,31,7,0,7);x.fill();
  x.fillStyle='#e9e2cf';x.textBaseline='middle';x.fillText(text,(c.width-w)/2+30,32);
  const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,fog:false}));spr.scale.set(1.75,.36,1);return spr;
 }

 // ---------- peers ----------
 function ensurePeer(p){
  let q=peers.get(p.id);
  if(!q){
   const hex=colorHex(p.name,p.color);
   const mesh=Society.makeHumanoid(new THREE.Color(hex).getHex(),{hat:false});
   const lab=labelSprite(p.name,p.color||'#4dfbe8');lab.position.y=2.25;mesh.add(lab);
   mesh.position.set(...p.pos);scene.add(mesh);
   q={id:p.id,name:p.name,color:p.color||'#4dfbe8',pos:p.pos.slice(0,4),mesh,ts:p.ts};peers.set(p.id,q);
  }
  q.name=p.name;q.color=p.color||q.color;q.ts=p.ts;
  if(Array.isArray(p.pos)&&p.pos.length>=4&&p.pos.every(Number.isFinite)){
   // a freshly joined peer arrives at its position; otherwise keep interpolation targets
   if(!q.target)q.mesh.position.set(p.pos[0],p.pos[1],p.pos[2]);
   q.target=p.pos;
  }
  return q;
 }
 function applyPeers(list){
  const live=new Set();
  let newcomer=false;
  for(const p of list||[]){if(!p||!p.id||p.id===me.id)continue;live.add(p.id);if(!peers.has(p.id)&&joined)newcomer=true;ensurePeer(p);}
  for(const [id,q] of peers)if(!live.has(id)){scene.remove(q.mesh);peers.delete(id);}
  others=[...peers.values()].map(q=>({id:q.id,p:[q.mesh.position.x,q.mesh.position.y,q.mesh.position.z,q.mesh.rotation.y]}));
  if(newcomer&&playing)toast('An explorer joined the room.',2600);
  const b=$('friends');if(b)b.textContent=online?('Online · '+(peers.size+1)):'Online';
  if($('online').classList.contains('on'))updateOnlineLive();
 }
 function tick(now,dt){
  for(const q of peers.values()){
   if(!q.target)continue;
   const t=q.target;
   q.mesh.position.x+=(t[0]-q.mesh.position.x)*Math.min(1,dt*9);
   q.mesh.position.y+=(t[1]-q.mesh.position.y)*Math.min(1,dt*9);
   q.mesh.position.z+=(t[2]-q.mesh.position.z)*Math.min(1,dt*9);
   let dy=t[3]-q.mesh.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));q.mesh.rotation.y+=dy*Math.min(1,dt*9);
   const moving=Math.hypot(t[0]-q.mesh.position.x,t[2]-q.mesh.position.z)>.08;
   if(q.mesh.userData.legL){const s=moving?Math.sin(now/1000*8)*.5:0;q.mesh.userData.legL.rotation.x+=(s-q.mesh.userData.legL.rotation.x)*.3;q.mesh.userData.legR.rotation.x+=(-s-q.mesh.userData.legR.rotation.x)*.3;}
  }
 }

 // ---------- remote edits (live for this session, never overwrite your saved world) ----------
 const cleanEdit=e=>Array.isArray(e)&&e.length>=4&&e.slice(0,4).every(Number.isInteger)&&Math.abs(e[0])<=4100&&Math.abs(e[2])<=4100&&e[1]>0&&e[1]<SY&&(e[3]===0||BLOCKS.includes(e[3]));
 function applyRemote(e){
  if(!cleanEdit(e))return;
  const [x,y,z,id]=e,cx=x>>4,cz=z>>4,k=cx+','+cz,i=(x&15)+(z&15)*16+y*256;
  if(CAP_RELICS.some(r=>r[0]===x&&r[1]===y&&r[2]===z))return;
  const d=store.get(k);if(d&&d[i]===6)return;
  (remoteEdits[k]||={})[i]=id;if(!d)return;d[i]=id;
  for(let a=(x-1)>>4;a<=(x+1)>>4;a++)for(let b=(z-1)>>4;b<=(z+1)>>4;b++)if(meshes.has(a+','+b))build(a,b);
 }

 // ---------- events ----------
 function applyEvent(ev){
  if(!ev||typeof ev!=='object')return;
  if(ev.t==='edit')applyRemote(ev.d);
  else if(ev.t==='obj'&&ev.o){Media.upsertRemote(ev.o);if(online&&$('objects').classList.contains('on'))Media.renderObjects();}
  else if(ev.t==='objdel'&&ev.id){if(Media.removeRemote)Media.removeRemote(ev.id);}
  else if(ev.t==='chat'){
   const m={name:ev.name||'Explorer',text:String(ev.text||'').slice(0,240),ts:ev.ts||Date.now(),mine:ev.from===me.id};
   chat.push(m);if(chat.length>80)chat.shift();
   if($('online').classList.contains('on'))renderChat();
  }
 }
 function sendEvent(ev){if(online&&ev)outbox.push(ev);}
 function sendObject(o){
  if(!online||!o||o.fixture)return;
  try{sendEvent({t:'obj',o:JSON.parse(JSON.stringify(o))});}catch(e){}
 }
 function sanitizeLocal(o){o.owner=me.id;o.ownerName=me.name;return o;}

 // ---------- join / leave ----------
 async function join(roomName,name,autoSeed){
  roomName=String(roomName||'').trim().toLowerCase().replace(/[^a-z0-9-]/g,'-').slice(0,32)||'grand-square';
  name=String(name||'').trim().slice(0,24)||'Wanderer';
  setStatus('Connecting…');
  try{
   const localSeed=seed;
   const r=await api('/api/room/join',{room:roomName,id:me.id,name,seed:localSeed,pos:[+pos[0].toFixed(2),+pos[1].toFixed(2),+pos[2].toFixed(2),+yaw.toFixed(2)],color:hashHue(name)%360});
   if(!r||!r.ok)throw new Error(r&&r.error||'join failed');
   me.name=name;me.color=colorOf(name);
   localStorage.setItem('wb-name',name);sessionStorage.setItem('wb-last-room',roomName);
   const sameWorld=!!r.sameWorld;
   if(!sameWorld){adoptWorld(r.seed);}
   online=true;room=roomName;since=r.seq||0;seqCheck=r.seq||0;joined=false;fail=0;chat=[];outbox.length=0;seenEvents.clear();
   for(const [id,q] of peers){scene.remove(q.mesh);}peers.clear();others=[];
   // room world: shared edits + shared objects
   for(const e of r.edits||[])applyRemote(e);
   Media.setRoomObjects(r.objects||[]);
   if(sameWorld){for(const o of Media.localObjects){sanitizeLocal(o);sendObject(o);}}
   applyPeers(r.peers||[]);joined=true;
   if(!dataEventBound)bindDataEvents();
   startLoop();
   setStatus('');
   if(playing)toast('Joined room "'+room+'". '+(sameWorld?'Your world is shared.':'The room’s world seed was loaded.'),4200);
   renderOnline();
   save();
  }catch(e){
   setStatus('Could not join: the relay could not be reached. Solo play still works.');
   console.log('[v0] join failed',e&&e.message);
  }
 }
 function adoptWorld(newSeed){
  seed=newSeed;
  for(const k of [...meshes.keys()])drop(k);
  store.clear();
  for(const k in remoteEdits)delete remoteEdits[k];
  edits={};cells={};
  pos=HOME.slice();yaw=0;pitch=.12;vy=0;flying=false;ground=false;
  if(window.Tour&&Tour.resync)Tour.resync();
  if(window.Society&&Society.onSeedChange)Society.onSeedChange();
  if(window.Media){Media.localObjects.length=0;Media.clearRoom?Media.clearRoom():null;}
 }
 function leave(silent){
  if(!online&&!room)return;
  navigator.sendBeacon&&navigator.sendBeacon('/api/room/leave',JSON.stringify({room,id:me.id}));
  online=false;joined=false;connectedOnce=false;
  if(timer){clearTimeout(timer);timer=null;}
  if(room){closeRoom(room);}
  for(const [id,q] of peers)scene.remove(q.mesh);
  peers.clear();others=[];outbox.length=0;chat=[];
  Media.clearRoom();
  const b=$('friends');if(b)b.textContent='Online';
  if(!silent){toast('Left the room. You are playing solo again.',3200);renderOnline();}
 }
 async function closeRoom(r){try{await fetch('/api/room/leave',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room:r,id:me.id})});}catch(e){}}

 let dataEventBound=false;
 function bindDataEvents(){
  dataEventBound=true;
  addEventListener('pagehide',()=>{if(online)navigator.sendBeacon&&navigator.sendBeacon('/api/room/leave',JSON.stringify({room,id:me.id}));});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&online){/* presence simply times out on the relay */}});
 }
 function startLoop(){
  if(timer)clearTimeout(timer);
  const run=async()=>{
   if(!online)return;
   busy=true;
   try{
    const evs=outbox.splice(0,24);
    const r=await api('/api/room/sync',{room,id:me.id,name:me.name,seed,color:hashHue(me.name)%360,
     pos:[+pos[0].toFixed(2),+pos[1].toFixed(2),+pos[2].toFixed(2),+yaw.toFixed(2)],since,ev:evs});
    busy=false;
    if(!online||r.room!==room)return;
    if(typeof r.seq==='number')since=r.seq;
    fail=0;setStatus('');
    applyPeers(r.peers||[]);
    for(const ev of r.events||[])applyEvent(ev);
    if(r.closed)throw new Error('room closed');
   }catch(e){
    busy=false;fail++;
    if(fail===1)setStatus('Reconnecting to the relay…');
    if(fail>8){toast('Lost the room connection. Returning to solo play.',4200);leave(true);renderOnline();return;}
   }
   if(online)timer=setTimeout(run,fail?Math.min(3500,450*fail):170);
  };
  timer=setTimeout(run,30);
 }
 async function upload(file){
  const r=await fetch('/api/upload?room='+encodeURIComponent(room)+'&name='+encodeURIComponent(file.name||'file'),{method:'POST',headers:{'content-type':file.type||'application/octet-stream'},body:file});
  if(!r.ok)throw new Error('upload '+r.status);
  return r.json();
 }
 function onLocalEdit(x,y,z,id){sendEvent({t:'edit',d:[x,y,z,id]});}

 // ---------- UI ----------
 let statusMsg='';
 function setStatus(m){statusMsg=m;const el=$('onlineStatus');if(el){el.textContent=m;el.style.display=m?'block':'none';}}
 function renderChat(){
  const log=$('chatLog');if(!log)return;
  log.innerHTML=chat.map(m=>'<div class="chatline'+(m.mine?' mine':'')+'"><b>'+esc(m.name)+'</b> '+esc(m.text)+'</div>').join('')||'<span class="note">No messages yet. Say hello to the room.</span>';
  log.scrollTop=log.scrollHeight;
 }
 let lastPeerHTML='';
 function updateOnlineLive(){
  if(!online)return;
  const sum=$('onlineSummary'),pl=$('peerList');if(!sum||!pl)return;
  sum.innerHTML='You are exploring with '+(peers.size?('<b>'+peers.size+'</b> other explorer'+(peers.size>1?'s':'')+' in this room'):'no one else yet')+'. Block edits, placed objects, media channels and chat are shared live. Your personal Codex and saves stay yours.';
  const html=peers.size?[...peers.values()].map(q=>'<div class="peerrow"><span class="tdot" style="background:'+q.color+'"></span><b>'+esc(q.name)+'</b><span class="pill">'+(q.target?Math.round(Math.hypot(q.target[0]-pos[0],q.target[2]-pos[2])/5)*5+' m':'nearby')+'</span><button class="mini" data-jump="'+esc(q.id)+'">Jump to</button></div>').join(''):'<p class="note">Share the invite link — anyone who opens it can join this room.</p>';
  if(html===lastPeerHTML)return;lastPeerHTML=html;
  pl.innerHTML=html;
  pl.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{const q=peers.get(b.dataset.jump);if(!q||!q.target)return;setAuto(false);pos=[q.target[0]+1.5,q.target[1]+.2,q.target[2]];flying=true;vy=0;closePanels();toast('Moved to '+q.name+'.',2500);});
 }
 function renderOnline(){
  const body=$('onlineBody');if(!body)return;
  if(online){
   body.innerHTML='<div class="kick">Online room</div><h2>'+esc(room)+'</h2>'+
    '<p class="note" id="onlineSummary"></p>'+
    '<div class="row tight"><button class="mini" id="copyInvite">Copy invite link</button><button class="mini" id="leaveRoom">Leave room</button></div>'+
    '<h3 class="sub">Explorers</h3><div class="peerlist" id="peerList"></div>'+
    '<h3 class="sub">Room chat</h3><div class="chatlog" id="chatLog" aria-live="polite"></div>'+
    '<form class="row tight" id="chatForm"><input id="chatInput" maxlength="240" placeholder="Message the room…" autocomplete="off" aria-label="Room chat message"><button class="mini" type="submit">Send</button></form>';
   const link=location.origin+location.pathname+'?room='+encodeURIComponent(room);
   $('copyInvite').onclick=async()=>{try{await navigator.clipboard.writeText(link);toast('Invite link copied.',2500);}catch(e){prompt('Copy this invite link',link);}};
   $('leaveRoom').onclick=()=>leave();
   $('chatForm').onsubmit=e=>{e.preventDefault();const inp=$('chatInput');const t=inp.value.trim();if(t){sendEvent({t:'chat',text:t.slice(0,240)});inp.value='';}};
   updateOnlineLive();renderChat();setStatus(statusMsg);return;
  }
  const saved=(localStorage.getItem('wb-name')||'').replace(/"/g,'&quot;');
  const pref=(new URLSearchParams(location.search).get('room')||sessionStorage.getItem('wb-last-room')||'grand-square').replace(/"/g,'&quot;');
  body.innerHTML='<div class="kick">Online multiplayer</div><h2>Explore together</h2>'+
   '<p class="note">Join a room to walk the same world with other players: shared block edits, shared Memory Vaults, synced media players and room chat. Rooms live on this app’s own relay. Solo play stays local and never connects unless you press Join.</p>'+
   '<div class="formgrid"><label>Explorer name<input id="netName" maxlength="24" autocomplete="nickname" value="'+saved+'" placeholder="e.g. Imani"></label><label>Room code<input id="netRoom" maxlength="32" autocomplete="off" value="'+pref+'" placeholder="grand-square"></label></div>'+
   '<div class="row tight"><button id="netJoin" class="primary">Join or create room</button><button class="mini" id="refreshRooms">Refresh open rooms</button></div>'+
   '<div id="openRooms" class="roomlist"><p class="note">Press “Refresh open rooms” to see who is exploring right now.</p></div>';
  $('netJoin').onclick=()=>join($('netRoom').value,$('netName').value);
  $('refreshRooms').onclick=loadRooms;
  if(statusMsg)setStatus(statusMsg);
 }
 async function loadRooms(){
  const box=$('openRooms');if(!box)return;box.innerHTML='<p class="note">Looking for open rooms…</p>';
  try{
   const r=await fetch('/api/rooms');const j=await r.json();
   const rooms=(j.rooms||[]).sort((a,b)=>b.players-a.players).slice(0,12);
   box.innerHTML=rooms.length?rooms.map(x=>'<div class="roomrow"><b>'+esc(x.room)+'</b><span class="pill">'+(x.players||0)+' online</span><span class="pill">'+esc(String(x.seed).slice(0,8))+'</span><button class="mini" data-room="'+esc(x.room)+'">Use</button></div>').join(''):'<p class="note">No rooms yet. Create one by joining any room code.</p>';
   box.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{const inp=$('netRoom');if(inp)inp.value=b.dataset.room;});
  }catch(e){box.innerHTML='<p class="note">The relay is not reachable right now. Solo play is unaffected.</p>';}
 }

 function init(){
  me.name=localStorage.getItem('wb-name')||'';
  const b=$('friends');if(b)b.onclick=()=>{if($('online').classList.contains('on')){closePanels();return;}renderOnline();openPanel('online');};
  addEventListener('keydown',e=>{if(!playing||e.repeat)return;if(e.code==='KeyP'&&!paused()&&!online){renderOnline();openPanel('online');}});
  const room=new URLSearchParams(location.search).get('room');
  if(room){me.name=me.name||'';setStatus('Invited to room "'+room+'". Pick a name and press Join.');}
  return true;
 }
 return {init,tick,sendEvent,sendObject,upload,join,leave,onLocalEdit,applyRemote,renderOnline,
  get online(){return online;},get room(){return room;},get me(){return me;},get peers(){return peers;},
  _test:{applyRemote,applyEvent,peers,chat:()=>chat}};
})();
