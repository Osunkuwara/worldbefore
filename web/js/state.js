/* State, save file and migration. Schema v3 adds in-world objects, society standing and profile; v1/v2 saves still load. */
let seed=1337,edits={},cells={},codex=new Set(),quizBest=null,canSave=true,pos=null,yaw=0,pitch=0,notice='',hadSave=false;
let loadedSave=null;
const saveExtras=[];
const validPos=p=>Array.isArray(p)&&p.length>=5&&p.slice(0,5).every(Number.isFinite);
function cellKey(x,z){return Math.floor(x/CELL)+','+Math.floor(z/CELL);}
function loadSave(){
 let raw=null,fromV1=false;
 try{raw=localStorage.getItem(SAVE);if(!raw){raw=localStorage.getItem(OLD_SAVE);fromV1=!!raw;}}catch(e){canSave=false;notice='Saving is unavailable in this browser (storage blocked). Progress lasts for this session only.';return;}
 if(!raw)return;
 try{
  const s=JSON.parse(raw);
  if(!s||typeof s!=='object')throw 0;
  if(fromV1?s.v!==1:![2,3].includes(s.v))throw 0;
  hadSave=true;loadedSave=s;
  if(Number.isFinite(s.seed))seed=s.seed;
  if(s.edits&&typeof s.edits==='object')edits=s.edits;
  if(fromV1&&s.cap)for(const k in edits)for(const i in edits[k])edits[k][i]=REMAP[edits[k][i]]??edits[k][i];
  if(validPos(s.p))[pos,yaw,pitch]=[s.p.slice(0,3),s.p[3],s.p[4]];
  const found=Array.isArray(s.found)?s.found.filter(k=>typeof k==='string'):[];
  if(fromV1){
   // v1 stored mined ruin cells; map each to the fragment its ruin type yields.
   for(const k of found){const [a,b]=k.split(',').map(Number);if(Number.isFinite(a)&&Number.isFinite(b)){cells[k]=cells[k]||RELICS[relicFor(a,b)].id;}}
   notice='Your earlier save was upgraded. Previously mined ruins are now Codex entries.';
  }else{
   if(s.cells&&typeof s.cells==='object')for(const k in s.cells)if(BY_ID.has(s.cells[k]))cells[k]=s.cells[k];
   if(Array.isArray(s.codex))for(const id of s.codex)if(BY_ID.has(id))codex.add(id);
   if(Number.isFinite(s.quizBest))quizBest=s.quizBest;
  }
  for(const k in cells)codex.add(cells[k]);
  for(const k of found)if(!(k in cells)){const [a,b]=k.split(',').map(Number);if(Number.isFinite(a)&&Number.isFinite(b)){cells[k]=RELICS[relicFor(a,b)].id;codex.add(cells[k]);}}
 }catch(e){
  hadSave=false;loadedSave=null;seed=1337;edits={};cells={};codex=new Set();pos=null;yaw=0;pitch=0;
  notice='The saved game could not be read, so a fresh world was started. Your next progress will be saved normally.';
  try{localStorage.setItem(SAVE+'-unreadable-backup',raw);}catch(_){}
 }
}
function saveSnapshot(){const s={v:3,seed,edits,cells,codex:[...codex],quizBest,p:[...(pos||[0,0,0]),yaw,pitch]};for(const h of saveExtras)Object.assign(s,h.save());return s;}
function save(){if(!canSave)return;try{localStorage.setItem(SAVE,JSON.stringify(saveSnapshot()));}catch(e){canSave=false;}}
