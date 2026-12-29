/* Contextual interaction: E / Use speaks with residents or opens a Memory Vault or Media Player.
   While an object placement is pending, the same action (or Place / right-click) sets it. */
var promptText='';
function Interact(){
 if(!playing||paused())return;
 if(Media.pending()){
  const t=aim();
  if(Media.tryPlaceAim(t))return;
  Media.cancelPending();return;
 }
 const npc=Society.nearestNPC(6);
 if(npc){Society.talkTo(npc);return;}
 const obj=Media.aimedObject();
 if(obj){
  const d=Media.distTo(pos,obj);
  if(d>7){toast('Walk closer to that '+(obj.type==='vault'?'Memory Vault':'Media Player')+' ('+Math.round(d)+' m away).');return;}
  Media.openObject(obj);return;
 }
 const near=Media.nearestObject(3.2);
 if(near){Media.openObject(near);return;}
 toast('Nothing to use here. Face a resident or a Memory Vault / Media Player.',2400);
}
function updatePrompt(){
 const el=$('prompt');if(!el)return;
 let text='';
 if(!playing||paused())text='';
 else if(Media.pending())text=(touch?'Press Place':'Right-click')+' to set your '+(Media.pending()==='vault'?'Memory Vault':'Media Player')+' · Esc cancels';
 else{
  const npc=Society.nearestNPC(6);
  if(npc)text=(touch?'Use':'E')+' · Speak with '+npc.def.name+' · '+npc.def.role;
  else{const obj=Media.aimedObject();if(obj&&Media.distTo(pos,obj)<=7)text=(touch?'Use':'E')+' · Open '+obj.title;}
 }
 if(text!==promptText){promptText=text;el.textContent=text;el.classList.toggle('on',!!text);}
}

// E speaks to a nearby resident or opens the object in front of you (ignored while typing or in a panel).
addEventListener('keydown',e=>{
 if(e.code!=='KeyE'||e.repeat||!playing||paused())return;
 const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
 e.preventDefault();Interact();
});
