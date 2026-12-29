/* Main loop, HUD signalling, day/night, aim highlight, subsystem updates and automated test hooks. */
const beacon=new THREE.PointLight(0x4dfbe8,2,14);scene.add(beacon);
let sigT=0,sigText='',statText='',nearText='';
const DISTRICTS=[['The Great Enclosure',0,0,92],['The Council Ring',170,-50,55],['The Knowledge Quarter',-175,-148,55],['The Sacred Waterworks',-250,30,40],['The Southern Gate',0,325,45],['The Sacred Gardens',0,-300,65],['Residential Quarter',-150,170,65],['Merchant Quarter',180,130,65],['Artisan Quarter',80,230,65]];
let district='';
function signal(){const dx=pos[0]-CAP[0],dz=pos[2]-CAP[1],inCity=Math.hypot(dx,dz)<420,list=[];beams.forEach(b=>b.visible=false);
 if(inCity)CAP_RELICS.forEach(([a,y,c],i)=>{if(!cells['cap'+i])list.push({a,y,c,name:'Ancestral Capital'});});
 if(!list.length){const hx=Math.floor(pos[0]/CELL),hz=Math.floor(pos[2]/CELL);for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){const cx=hx+x,cz=hz+z;if(cells[cx+','+cz]||!hasRuin(cx,cz))continue;const [a,c]=center(cx,cz);list.push({a,c,y:height(a,c)+2,name:RUINS[ruinKind(cx,cz)].name});}}
 const dist=p=>Math.hypot(p.a-pos[0],p.c-pos[2]);list.sort((p,q)=>dist(p)-dist(q));
 list.slice(0,9).forEach((p,i)=>{if(dist(p)<220){beams[i].visible=true;beams[i].position.set(p.a+.5,Math.max(p.y,G)+46,p.c+.5);}});
 const best=list[0];beacon.visible=!!best;
 if(!best)sigText='No relic signal nearby';else{beacon.position.set(best.a+.5,best.y+1.5,best.c+.5);
  let r=Math.atan2(-(best.a-pos[0]),-(best.c-pos[2]))-yaw;r=Math.atan2(Math.sin(r),Math.cos(r));
  const way=Math.abs(r)<.4?'ahead':Math.abs(r)>2.4?'behind you':r>0?'to your left':'to your right';
  sigText='Relic '+Math.round(dist(best))+' m '+way+' · '+best.name+(best.y<height(best.a,best.c)?' (underground)':'');}
 const here=DISTRICTS.find(d=>Math.hypot(dx-d[1],dz-d[2])<d[3]),name=here?here[0]:'';
 if(name!==district){district=name;if(name&&playing)toast(name);}
 nearText=inCity&&capCount()<5?'Wake the great tower: '+capCount()+' of 5 capital relics':district;
 if($('near').textContent!==nearText)$('near').textContent=nearText;}

// aim highlight (block being targeted, or the empty cell where a pending object will be set)
const aimHi=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008,1.008,1.008)),new THREE.LineBasicMaterial({color:0x4dfbe8,transparent:true,opacity:.9}));
aimHi.visible=false;scene.add(aimHi);
function updateAimHighlight(){
 if(!playing||paused()||auto){aimHi.visible=false;return;}
 const t=aim();if(!t){aimHi.visible=false;return;}
 const p=Media.pending()?t[1]:t[0];if(!p){aimHi.visible=false;return;}
 aimHi.material.color.setHex(Media.pending()?0xe2b95a:0x4dfbe8);
 aimHi.position.set(p[0]+.5,p[1]+.5,p[2]+.5);aimHi.visible=true;
}

const warm=new THREE.Color(0xffa35c),night=new THREE.Color(0x0b1830),noon=new THREE.Color(0x9cc4e8);
let last=performance.now(),day=.15;
function frame(now){
 const dt=Math.min((now-last)/1000,.05);last=now;
 stream();
 const run=playing&&!paused();
 if(run){if(auto)Tour.pilot(dt);else move(dt);}
 Net.tick(now,dt);
 Society.update(dt,now);
 Media.update(dt,now);
 updateAimHighlight();
 updatePrompt();
 day=(day+dt/480)%1;const h=Math.sin(day*Math.PI*2),light=Math.max(0,Math.min(1,h+.35));scene.background.copy(night).lerp(noon,light);scene.fog.color.copy(scene.background);
 hemi.intensity=.25+light*.5;sun.intensity=light*.7;sun.position.set(Math.cos(day*6.28),Math.max(h,.1),.4);
 const dusk=Math.max(0,1-Math.abs(h)*2.2);scene.background.lerp(warm,dusk*.55);scene.fog.color.copy(scene.background);sun.color.setHex(0xfff0d0).lerp(warm,dusk);
 water.position.set(pos[0],WATER,pos[2]);stars.position.set(...pos);stars.material.opacity=1-light;debris(dt);halo.visible=capCount()===5;halo.position.set(CAP[0],90,CAP[1]);halo.rotation.z+=dt*.2;
 camera.rotation.set(pitch,yaw,0);camera.position.set(pos[0],pos[1]+1.6,pos[2]);
 if(third){const f=forward();let t=0;while(t<4.5&&!get(Math.floor(pos[0]-f.x*(t+.3)),Math.floor(pos[1]+1.6-f.y*(t+.3)),Math.floor(pos[2]-f.z*(t+.3))))t+=.1;camera.position.addScaledVector(f,-t);}
 avatar.visible=third;avatar.position.set(pos[0],pos[1]+.85,pos[2]);avatar.rotation.y=yaw;
 if(now-sigT>200){sigT=now;signal();if($('signal').textContent!==sigText)$('signal').textContent=sigText;
  const st='Codex '+codex.size+' / '+RELICS.length+' · Ruins mined '+Object.keys(cells).length+' · Holding '+NAMES[held]+(canSave?'':' · Saving is off')+(Net.online?' · Room '+Net.room:'');if(st!==statText){statText=st;$('status').textContent=st;}}
 renderer.render(scene,camera);requestAnimationFrame(frame);
}

// Boot the expanded systems once every module is loaded, then start the loop.
Media.init();
Society.init();
Net.init();
requestAnimationFrame(frame);

// Debug/testing hook (read-only helpers for automated checks).
window.WB={get relics(){return RELICS;},get codex(){return [...codex];},get cells(){return cells;},center,ruinKind,relicFor,height,topY,
 findRelic(cx,cz){const [x,z]=center(cx,cz);const b=height(x,z);for(let y=b;y<b+4;y++)if(get(x,y,z)===6)return[x,y,z];return null;},
 mineRelic(cx,cz){const p=this.findRelic(cx,cz);if(!p)return false;setBlock(p,0);return true;},
 teleportTo(cx,cz,dist=8.5,h=2,p=-.15){const [x,z]=center(cx,cz);pos=[x+.5,Math.max(height(x,z),height(x,z+dist))+h,z+dist];yaw=0;pitch=p;},
 get pos(){return pos;},get,setLook(y,p){yaw=y;pitch=p;},get playing(){return playing;},save,
 get tour(){return Tour;},get net(){return Net;},get society(){return Society;},get media(){return Media;},
 get day(){return day;},setDay(d){day=d;},setPos(x,y,z){pos=[x,y,z];},interact(){Interact();},startTour(){setAuto(true);},stopTour(){setAuto(false);},
 get prompt(){return promptText;},get auto(){return auto;},breakBlock(x,y,z,id=0){setBlock([x,y,z],id);return get(x,y,z);}};
