/* The World Before — web edition server.
   Zero-dependency Node host: static files, an optional multiplayer relay (rooms, presence, shared edits,
   shared objects, shared media channels, chat), file uploads stored inside in-world objects, and room persistence.
   Run: node server.mjs   (PORT env respected, default 3000) */
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const ROOT=path.dirname(fileURLToPath(import.meta.url));
const DATA=path.join(ROOT,'data');
const UPLOADS=path.join(DATA,'uploads');
const STATE_FILE=path.join(DATA,'state.json');
const PORT=Number(process.env.PORT)||3000;
const SY=96,PEER_TTL=12000,MAX_PEERS=24,MAX_EVENTS=600,MAX_EDITS=12000,MAX_OBJECTS=300;
const MAX_JSON=300*1024,MAX_UPLOAD=12*1024*1024,MAX_ROOM_AGE_DAYS=30;
const BLOCK_IDS=new Set([0,1,2,3,4,5,9,14,17,19]);
const SAFE_ID=/^[A-Za-z0-9_-]{4,48}$/;
const SAFE_ROOM=/^[a-z0-9-]{1,32}$/i;
const BUILTIN_RE=/^assets\/audio\/ambient_[a-z_]+\.ogg$/;
const INLINE_TYPES=/^(image\/|audio\/|video\/|text\/plain|application\/pdf)/i;

// ---------- state ----------
const state={rooms:{},uploads:{}};
let saveTimer=null;
try{const raw=JSON.parse(await fsp.readFile(STATE_FILE,'utf8'));if(raw&&typeof raw==='object'){Object.assign(state.rooms,raw.rooms||{});Object.assign(state.uploads,raw.uploads||{});}}catch(e){/* first run */}
for(const r of Object.values(state.rooms)){r.editKeys=new Set((r.edits||[]).map(e=>e[0]+','+e[1]+','+e[2]));r.events=r.events||[];r.peers={};r.objects=r.objects||{};r.edits=r.edits||[];r.seq=Number.isFinite(r.seq)?r.seq:0;}
await fsp.mkdir(UPLOADS,{recursive:true});
function persistPayload(){
 const rooms={};for(const [name,r] of Object.entries(state.rooms))rooms[name]={seed:r.seed,created:r.created,seq:r.seq,edits:r.edits,objects:r.objects};
 return JSON.stringify({v:1,saved:Date.now(),rooms,uploads:state.uploads});
}
function saveSoon(){if(saveTimer)return;saveTimer=setTimeout(async()=>{saveTimer=null;try{const tmp=STATE_FILE+'.tmp';await fsp.writeFile(tmp,persistPayload());await fsp.rename(tmp,STATE_FILE);}catch(e){console.log('[v0] persist failed',e.message);}},700);}

// ---------- helpers ----------
const json=(res,code,obj)=>{const b=JSON.stringify(obj);res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(b);};
const baseHeaders={'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'};
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.ogg':'audio/ogg','.wav':'audio/wav','.mp3':'audio/mpeg','.mp4':'video/mp4','.webm':'video/webm','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.pdf':'application/pdf'};
function readBody(req,max){return new Promise((resolve,reject)=>{let n=0;const chunks=[];req.on('data',c=>{n+=c.length;if(n>max){reject(Object.assign(new Error('too large'),{status:413}));req.destroy();return;}chunks.push(c);});req.on('end',()=>resolve(Buffer.concat(chunks)));req.on('error',reject);});}
async function readJSON(req){const buf=await readBody(req,MAX_JSON);if(!buf.length)return {};try{return JSON.parse(buf.toString('utf8'));}catch(e){throw Object.assign(new Error('bad json'),{status:400});}}
const cleanName=(s,n)=>String(s??'').replace(/[\x00-\x1f<>]/g,'').trim().slice(0,n);
const validRoom=(s)=>typeof s==='string'&&SAFE_ROOM.test(s)?s.toLowerCase():null;
const validPos=(p)=>Array.isArray(p)&&p.length>=4&&p.slice(0,4).every(Number.isFinite)&&Math.abs(p[0])<6000&&Math.abs(p[2])<6000&&p[1]>-50&&p[1]<200;
function peerList(room,exceptId){const now=Date.now();const out=[];for(const p of Object.values(room.peers)){if(p.id===exceptId)continue;if(now-p.ts>PEER_TTL)continue;out.push({id:p.id,name:p.name,color:p.color,pos:p.pos,ts:p.ts});}return out;}
function pushEvent(room,ev){const e={s:++room.seq,...ev};room.events.push(e);if(room.events.length>MAX_EVENTS)room.events.splice(0,room.events.length-MAX_EVENTS);return e;}
function touchPeer(room,body){const id=typeof body.id==='string'&&SAFE_ID.test(body.id)?body.id:null;if(!id)return null;
 let p=room.peers[id];if(!p){p=room.peers[id]={id,name:cleanName(body.name,24)||'Wanderer',color:Number.isFinite(body.color)?body.color:180,pos:[0,40,0,0],ts:0};}
 if(body.name)p.name=cleanName(body.name,24)||p.name;if(Number.isFinite(body.color))p.color=body.color;if(validPos(body.pos))p.pos=body.pos.slice(0,4);p.ts=Date.now();return p;}

// ---------- room operations ----------
function cleanupPeers(){const now=Date.now();for(const room of Object.values(state.rooms)){for(const [id,p] of Object.entries(room.peers))if(now-p.ts>PEER_TTL*4)delete room.peers[id];}}
setInterval(cleanupPeers,15000).unref();

function joinRoom(body){
 const name=validRoom(body.room);if(!name)return {code:400,error:'Room codes use letters, numbers and dashes (1–32).'};
 const id=typeof body.id==='string'&&SAFE_ID.test(body.id)?body.id:null;if(!id)return {code:400,error:'Missing explorer id.'};
 let room=state.rooms[name];let created=false;
 if(!room){
  if(Object.keys(state.rooms).length>400)return {code:503,error:'Room limit reached.'};
  const seed=Number.isInteger(body.seed)?body.seed:((Math.random()*1e6)|0)+1;
  room=state.rooms[name]={name,seed,created:Date.now(),seq:0,events:[],edits:[],editKeys:new Set(),objects:{},peers:{}};created=true;saveSoon();
 }
 const now=Date.now();for(const [pid,p] of Object.entries(room.peers))if(now-p.ts>PEER_TTL)delete room.peers[pid];
 if(!room.peers[id]&&Object.keys(room.peers).length>=MAX_PEERS)return {code:409,error:'This room is full (24 explorers).'};
 const sameWorld=room.seed===body.seed;
 const peer=touchPeer(room,body);
 return {data:{ok:true,room:name,seed:room.seed,created,sameWorld,seq:room.seq,peers:peerList(room,id),objects:Object.values(room.objects),edits:room.edits.slice(-3000),serverTime:Date.now()},name,peer};
}

function sanitizeFile(f,room){
 if(!f||!SAFE_ID.test(f.id||''))return null;
 const meta=state.uploads[f.id];
 if(meta&&meta.room&&meta.room!==room)return null;
 return {id:f.id,name:cleanName(f.name,120)||'file',mime:cleanName(f.mime,80)||'application/octet-stream',size:Number.isFinite(f.size)?Math.max(0,Math.min(MAX_UPLOAD,f.size)):0,storage:'server',uploader:cleanName(f.uploader,24)||'Explorer',added:Number.isFinite(f.added)?f.added:Date.now(),url:'/uploads/'+f.id};
}
function sanitizeChannel(ch,room){
 if(!ch||typeof ch!=='object')return null;
 const kind=['builtin','file','url'].includes(ch.kind)?ch.kind:null;if(!kind)return null;
 const out={key:String(ch.key||'').slice(0,300),kind,name:cleanName(ch.name,120)||'Stream',src:'',playing:!!ch.playing,startedAt:Number.isFinite(ch.startedAt)?ch.startedAt:Date.now(),by:cleanName(ch.by,24)};
 if(kind==='builtin'){if(!BUILTIN_RE.test(String(ch.src||'')))return null;out.key='builtin:'+String(ch.src).replace(/^assets\/audio\/ambient_|\.ogg$/g,'');out.src=String(ch.src);out.fileId=undefined;}
 else if(kind==='file'){if(!SAFE_ID.test(ch.fileId||''))return null;const meta=state.uploads[ch.fileId];if(!meta&&ch.storage!=='local')return null;if(meta&&meta.room&&meta.room!==room)return null;out.fileId=ch.fileId;out.src='/uploads/'+ch.fileId;out.key='file:'+ch.fileId;}
 else{let u;try{u=new URL(String(ch.src||''));}catch(e){return null;}if(!/^https?:$/.test(u.protocol))return null;out.src=u.href;out.key='url:'+u.href;}
 return out;
}
function sanitizeObject(o,room,peer,existing){
 if(!o||typeof o!=='object'||!SAFE_ID.test(o.id||''))return null;
 if(!['vault','media'].includes(o.type))return null;
 const x=Math.round(o.x),y=Math.round(o.y),z=Math.round(o.z);
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||Math.abs(x)>4100||Math.abs(z)>4100||y<1||y>SY-2)return null;
 if(existing&&existing.owner!==peer.id)return null;
 if(!existing&&Object.keys(room.objects).length>=MAX_OBJECTS)return null;
 const files=(Array.isArray(o.files)?o.files.slice(0,24):[]).map(f=>sanitizeFile(f,room.name)).filter(Boolean);
 return {id:o.id,type:o.type,x,y,z,yaw:Number.isFinite(o.yaw)?o.yaw:0,title:cleanName(o.title,60)||(o.type==='vault'?'Memory Vault':'Media Player'),owner:existing?existing.owner:peer.id,ownerName:existing?existing.ownerName:peer.name,created:existing?existing.created:Date.now(),files,channel:o.channel?sanitizeChannel(o.channel,room.name):null};
}
function processEvents(room,peer,evs){
 if(!Array.isArray(evs))return;
 for(const ev of evs.slice(0,24)){
  if(!ev||typeof ev!=='object')continue;
  if(ev.t==='edit'){
   const d=ev.d;if(!Array.isArray(d)||d.length<4||!d.slice(0,4).every(Number.isInteger))continue;
   const [x,y,z,id]=d;if(Math.abs(x)>4100||Math.abs(z)>4100||y<1||y>=SY||!BLOCK_IDS.has(id))continue;
   if(room.edits.length>=MAX_EDITS)continue;
   const k=x+','+y+','+z;if(room.editKeys.has(k))continue;room.editKeys.add(k);room.edits.push([x,y,z,id]);
   pushEvent(room,{t:'edit',d:[x,y,z,id],from:peer.id});saveSoon();
  }else if(ev.t==='obj'){
   const existing=room.objects[ev.o&&ev.o.id];
   if(existing&&existing.owner!==peer.id){
    // Room members may change what someone else's media player is playing, nothing else.
    if(existing.type!=='media'||!ev.o||typeof ev.o!=='object')continue;
    const ch=sanitizeChannel(ev.o.channel,room.name);if(!ch)continue;
    if(JSON.stringify(existing.channel)===JSON.stringify(ch))continue;
    existing.channel=ch;pushEvent(room,{t:'obj',o:existing,from:peer.id});saveSoon();continue;
   }
   const o=sanitizeObject(ev.o,room,peer,existing);if(!o)continue;
   if(existing&&JSON.stringify(existing)===JSON.stringify(o))continue;
   room.objects[o.id]=o;pushEvent(room,{t:'obj',o,from:peer.id});saveSoon();
  }else if(ev.t==='objdel'){
   const id=String(ev.id||'');const existing=room.objects[id];if(!existing||existing.owner!==peer.id)continue;
   delete room.objects[id];pushEvent(room,{t:'objdel',id,from:peer.id});saveSoon();
  }else if(ev.t==='chat'){
   const text=cleanName(ev.text,240);if(!text)continue;
   pushEvent(room,{t:'chat',from:peer.id,name:peer.name,text,ts:Date.now()});
  }
 }
}

// ---------- static + uploads ----------
const ALLOWED_STATIC=/^\/(index\.html|expedition\.html|js\/[A-Za-z0-9_.-]+\.js|assets\/audio\/[A-Za-z0-9_.-]+\.ogg|assets\/img\/[A-Za-z0-9_.-]+\.(png|jpg|webp)|favicon\.ico)$/;
const HTML_CSP="default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self'; object-src 'none'; base-uri 'self'";
async function serveStatic(req,res,pathname){
 let rel=pathname==='/'?'/index.html':pathname;
 if(!ALLOWED_STATIC.test(rel)){res.writeHead(404,{...baseHeaders,'content-type':'text/plain'});res.end('Not found');return;}
 const file=path.join(ROOT,rel);
 try{const st=await fsp.stat(file);if(!st.isFile())throw 0;
  const ext=path.extname(file).toLowerCase();
  const headers={...baseHeaders,'content-type':MIME[ext]||'application/octet-stream','cache-control':(ext==='.html'||ext==='.js')?'no-store':'public, max-age=600'};
  if(ext==='.html')headers['content-security-policy']=HTML_CSP;
  res.writeHead(200,headers);
  if(req.method==='HEAD'){res.end();return;}
  fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(404,{...baseHeaders,'content-type':'text/plain'});res.end('Not found');}
}
async function serveUpload(req,res,id){
 if(!SAFE_ID.test(id)){res.writeHead(404,{...baseHeaders,'content-type':'text/plain'});res.end('Not found');return;}
 const meta=state.uploads[id];const file=path.join(UPLOADS,id);
 let st;try{st=await fsp.stat(file);}catch(e){res.writeHead(404,{...baseHeaders,'content-type':'text/plain'});res.end('Not found');return;}
 const mime=(meta&&meta.mime)||'application/octet-stream';
 const safeMime=/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(mime)?mime:'application/octet-stream';
 const inline=INLINE_TYPES.test(safeMime);
 const headers={...baseHeaders,'content-type':safeMime,'accept-ranges':'bytes','cache-control':'private, max-age=3600','content-security-policy':"sandbox; default-src 'none'",'content-disposition':(inline?'inline':'attachment')+'; filename="'+(meta&&meta.name?meta.name.replace(/["\\\r\n]/g,''):id)+'"'};
 let start=0,end=st.size-1,code=200;
 const range=req.headers.range;
 if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(m){if(m[1]===''&&m[2]!==''){start=Math.max(0,st.size-Number(m[2]));}else{start=Number(m[1]||0);if(m[2]!=='')end=Math.min(st.size-1,Number(m[2]));}if(!Number.isFinite(start)||!Number.isFinite(end)||start>end||start>=st.size){res.writeHead(416,{...baseHeaders,'content-range':'bytes */'+st.size});res.end();return;}code=206;headers['content-range']='bytes '+start+'-'+end+'/'+st.size;}}
 headers['content-length']=end-start+1;
 res.writeHead(code,headers);
 if(req.method==='HEAD'){res.end();return;}
 fs.createReadStream(file,{start,end}).pipe(res);
}

// ---------- HTTP ----------
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const p=url.pathname;
  if(req.method==='GET'&&p==='/api/health'){const rooms=Object.keys(state.rooms).length;let players=0;for(const r of Object.values(state.rooms))players+=Object.keys(r.peers).filter(id=>Date.now()-r.peers[id].ts<PEER_TTL).length;return json(res,200,{ok:true,rooms,players,uploads:Object.keys(state.uploads).length,uptime:process.uptime()});}
  if(req.method==='GET'&&p==='/api/rooms'){const now=Date.now();const rooms=Object.entries(state.rooms).map(([room,r])=>({room,players:Object.values(r.peers).filter(x=>now-x.ts<PEER_TTL*4).length,seed:r.seed,objects:Object.keys(r.objects).length,created:r.created})).sort((a,b)=>b.players-a.players);return json(res,200,{rooms});}
  if(req.method==='POST'&&p==='/api/room/join'){const body=await readJSON(req);const r=joinRoom(body);if(r.error)return json(res,r.code||400,{ok:false,error:r.error});return json(res,200,r.data);}
  if(req.method==='POST'&&p==='/api/room/sync'){
   const body=await readJSON(req);const room=state.rooms[validRoom(body.room)||''];const id=typeof body.id==='string'&&SAFE_ID.test(body.id)?body.id:null;
   if(!room||!id)return json(res,200,{ok:false,closed:true,room:null,seq:0,peers:[],events:[]});
   const peer=touchPeer(room,body);if(!peer)return json(res,400,{ok:false,error:'bad peer'});
   processEvents(room,peer,body.ev);
   const since=Number.isFinite(body.since)?body.since:room.seq;
   const events=room.events.filter(e=>e.s>since&&e.from!==id);
   return json(res,200,{ok:true,room:room.name,seed:room.seed,seq:room.seq,events,peers:peerList(room,id),serverTime:Date.now()});
  }
  if(req.method==='POST'&&p==='/api/room/leave'){
   let body={};try{body=await readJSON(req);}catch(e){}
   const room=state.rooms[validRoom(body.room)||''];if(room&&typeof body.id==='string')delete room.peers[body.id];
   return json(res,200,{ok:true});
  }
  if(req.method==='POST'&&p==='/api/upload'){
   const room=validRoom(url.searchParams.get('room')||'')||'';
   let rawName='';try{rawName=decodeURIComponent(url.searchParams.get('name')||'');}catch(e){rawName='file';}
   const name=cleanName(rawName,120)||'file';
   let buf;try{buf=await readBody(req,MAX_UPLOAD);}catch(e){return json(res,e.status||413,{ok:false,error:'File is larger than 12 MB.'});}
   if(!buf.length)return json(res,400,{ok:false,error:'Empty upload.'});
   const id='u_'+crypto.randomBytes(9).toString('hex');
   const ct=String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
   const ext=path.extname(name).toLowerCase();
   const mime=/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(ct)&&ct!=='application/octet-stream'?ct:(MIME[ext]||'application/octet-stream');
   await fsp.writeFile(path.join(UPLOADS,id),buf);
   state.uploads[id]={id,name,mime,size:buf.length,room,created:Date.now()};
   saveSoon();
   return json(res,200,{ok:true,id,url:'/uploads/'+id,name,mime,size:buf.length});
  }
  if((req.method==='GET'||req.method==='HEAD')&&p.startsWith('/uploads/'))return serveUpload(req,res,p.slice('/uploads/'.length));
  if(req.method==='GET'||req.method==='HEAD')return serveStatic(req,res,p);
  res.writeHead(405,{...baseHeaders,'content-type':'text/plain'});res.end('Method not allowed');
 }catch(e){
  const code=e&&e.status?e.status:500;
  if(code===413)return json(res,413,{ok:false,error:'Request too large.'});
  console.log('[v0] request error',req.method,req.url,e&&e.message);
  if(!res.headersSent)json(res,code,{ok:false,error:'Server error.'});else res.end();
 }
});
server.listen(PORT,'0.0.0.0',()=>{console.log('[v0] The World Before web edition on http://localhost:'+PORT);});
process.on('SIGTERM',()=>{server.close();process.exit(0);});
