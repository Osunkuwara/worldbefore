/* Guided auto-explore tour (fixed): terrain-aware flight, safe altitude, no teleporting into the ground,
   can be taken over at any time, and steps through capital landmarks, the eight ring ruins and every regional capital. */
var auto=false;
function setAuto(on){Tour.set(on);}
const Tour=(()=>{
 const MOVE_KEYS=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
 const RING_CELLS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 const CAP_LANDMARKS=[[0,0,64,'The Great Enclosure'],[170,-50,36,'The Council Ring'],[-160,-150,40,'The Great Library'],
  [-250,30,42,'The Sacred Waterworks'],[0,-300,48,'The Sacred Gardens'],[0,325,36,'The Southern Gate']];
 let wps=null,idx=0,phase='approach',orbitT=0,theta=0,hudText='',wasTeleport=false;
 const OrbitTime=12.5;
 const altAt=(x,z,clear)=>{x=Math.round(x);z=Math.round(z);return topY(x,z)+clear;};
 function build(){
  const list=[];
  for(const [dx,dz,r,name] of CAP_LANDMARKS)list.push({name,x:CAP[0]+dx,z:CAP[1]+dz,r,clear:14,kind:'capital'});
  RING_CELLS.forEach(([cx,cz],i)=>{const [x,z]=center(cx,cz),k=ruinKind(cx,cz);list.push({name:RUINS[k]?RUINS[k].name:'Ruined field',x,z,r:26,clear:15,kind:k});});
  PLACES.slice(1).forEach(([name,x,z])=>list.push({name,x,z,r:52,clear:26,kind:'capital'}));
  return list;
 }
 function resync(){wps=null;}
 function waypoints(){return wps||(wps=build());}
 function safeAlt(wp){
  let h=0;const N=10;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;h=Math.max(h,topY(Math.round(wp.x+Math.cos(a)*wp.r),Math.round(wp.z+Math.sin(a)*wp.r)));}
  h=Math.max(h,topY(Math.round(wp.x),Math.round(wp.z)));
  return Math.max(40,Math.min(SY-2,h+wp.clear));
 }
 function nearest(){let b=0,bd=1e18;const w=waypoints();for(let i=0;i<w.length;i++){const d=Math.hypot(w[i].x-pos[0],w[i].z-pos[2]);if(d<bd){bd=d;b=i;}}return b;}
 function refreshButton(){const b=$('auto'),n=$('tourNext');if(b)b.textContent=auto?'Stop tour':'Auto';if(n)n.style.display=auto?'inline-block':'none';}
 function announce(){const w=waypoints()[idx];toast('Touring: '+w.name+'. Press T or move to take over, N for the next stop.',4500);}
 function start(on){
  if(auto===on){refreshButton();return;}
  auto=on;refreshButton();
  if(!on){hudText='';const t=$('tourText');if(t)t.textContent='';return;}
  flying=true;vy=0;jumping=false;descending=false;stick=[0,0];for(const k in keys)keys[k]=false;
  idx=nearest();phase='approach';orbitT=0;theta=0;wasTeleport=false;announce();
 }
 function next(announceNext=true){
  if(!auto)return;
  idx=(idx+1)%waypoints().length;phase='approach';orbitT=0;theta=0;wasTeleport=false;
  if(announceNext){const w=waypoints()[idx];toast('Touring: '+w.name,3000);}
 }
 function turnTo(des,t,pitchDes,dt){const d=Math.atan2(Math.sin(des-yaw),Math.cos(des-yaw));yaw+=d*Math.min(1,dt*t);pitch+=(pitchDes-pitch)*Math.min(1,dt*t);}
 function pilot(dt){
  if(stick[0]||stick[1]||jumping||descending||MOVE_KEYS.some(k=>keys[k])){setAuto(false);toast('You have the controls. Press T to resume the tour.',3000);return;}
  const w=waypoints()[idx],alt=safeAlt(w),cx=w.x,cz=w.z,dx=cx-pos[0],dz=cz-pos[2],d=Math.hypot(dx,dz)||1;
  flying=true;
  // Long legs across the planet: arrive high above the next capital instead of flying through mountains.
  if(d>1100&&phase==='approach'){
   const a=idx*0.9+0.6;
   pos=[cx+Math.cos(a)*(w.r+4),alt,cz+Math.sin(a)*(w.r+4)];vy=0;theta=a;phase='orbit';orbitT=0;wasTeleport=true;
   toast('Travelling to '+w.name,2500);
  }
  if(phase==='approach'){
   // Look ahead so rising ground is cleared before we reach it.
   const ax=pos[0]+dx/d*Math.min(d,28),az=pos[2]+dz/d*Math.min(d,28);
   const need=Math.min(SY-3,Math.max(alt,topY(Math.round(ax),Math.round(az))+12));
   if(pos[1]<need-0.5){pos[1]=Math.min(need,pos[1]+30*dt);}
   else if(pos[1]>need+4){pos[1]-=Math.min(pos[1]-need-4,14*dt);}
   const climbing=pos[1]<Math.min(need,alt)-2.5;
   if(!climbing){
    const speed=Math.min(48,Math.max(18,d*0.5));
    const step=Math.min(d-Math.max(0,w.r-4),speed*dt);
    pos[0]+=dx/d*step;pos[2]+=dz/d*step;
   }
   turnTo(Math.atan2(-dx,-dz),2.4,-0.22,dt);
   if(Math.hypot(cx-pos[0],cz-pos[2])<=w.r+3){phase='orbit';orbitT=0;theta=Math.atan2(pos[2]-cz,pos[0]-cx);}
  }else{
   orbitT+=dt;theta+=dt*0.3;
   const tx=cx+Math.cos(theta)*w.r,tz=cz+Math.sin(theta)*w.r;
   pos[0]+=(tx-pos[0])*Math.min(1,dt*3);pos[2]+=(tz-pos[2])*Math.min(1,dt*3);
   pos[1]+=(alt-pos[1])*Math.min(1,dt*2);
   const lookY=topY(Math.round(cx),Math.round(cz))+5;
   turnTo(Math.atan2(-(cx-pos[0]),-(cz-pos[2])),2.6,Math.max(-1.05,Math.min(0.35,Math.atan2(lookY-(pos[1]+1.6),w.r))),dt);
   if(orbitT>OrbitTime)next(false);
  }
  vy=0;ground=false;
  const t='Touring '+(idx+1)+' / '+waypoints().length+' · '+w.name+' · T stop · N next';
  if(t!==hudText){hudText=t;const el=$('tourText');if(el)el.textContent=t;}
 }
 function teleported(){const v=wasTeleport;wasTeleport=false;return v;}
 $('auto').onclick=()=>{if(playing)Tour.toggle();};
 $('tourNext').onclick=()=>{if(playing&&auto)Tour.next();};
 addEventListener('keydown',e=>{if(!playing||e.repeat)return;if(e.code==='KeyT'&&!paused())Tour.toggle();else if(e.code==='KeyN'&&auto&&!e.repeat)Tour.next();});
 addEventListener('keydown',e=>{if(!playing||e.repeat||!auto||paused())return;if(MOVE_KEYS.includes(e.code)){setAuto(false);toast('You have the controls. Press T to resume the tour.',3000);}});
 return {
  get active(){return auto;},get idx(){return idx;},get phase(){return phase;},get orbitT(){return orbitT;},
  set:start,toggle:()=>start(!auto),next,nearest,waypoints:()=>waypoints().map(w=>({...w,alt:safeAlt(w)})),
  pilot,teleported,resync
 };
})();
