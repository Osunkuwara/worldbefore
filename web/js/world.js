/* Deterministic world generation, capital, ruins and chunk storage. */
// ---------- deterministic generation ----------
function rand(a,b,c){let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(seed+c*1013,1274126177);h=Math.imul(h^(h>>>13),1103515245);return(h^(h>>>16))>>>0;}
function noise(x,z,s){const ix=Math.floor(x),iz=Math.floor(z);let fx=x-ix,fz=z-iz;fx*=fx*(3-2*fx);fz*=fz*(3-2*fz);const v=(a,b)=>rand(a,b,s)/4294967295;
 const top=v(ix,iz)+(v(ix+1,iz)-v(ix,iz))*fx,bot=v(ix,iz+1)+(v(ix+1,iz+1)-v(ix,iz+1))*fx;return(top+(bot-top)*fz)*2-1;}

const center=(cx,cz)=>[cx*CELL+12+rand(cx,cz,11)%24,cz*CELL+12+rand(cx,cz,12)%24];
// ---- planet (blueprint V1.0) ----
const CAP=[-2600,1400],G=30;
const PLACES=[['Ancestral Capital',-2600,1400],['Great Stone City',-3350,900],['River Republic',-1700,1850],['Highland Citadel',-2800,2400],['Terraced Capital',-2700,-2600],['Imperial Capital',2400,-1000],['Great Exchange',200,-200],['Sacred Capital',300,2700],['Maritime Capital',2700,1300],['Sealed Capital',-3300,-3500]];
const RIVER=[[-3000,-2200],[-3100,-1200],[-2900,200],[-2900,1400],[-2750,2300],[-2700,4100]];
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const near=(x,z,a,b,r)=>smooth(1-Math.hypot(x-a,z-b)/r);
function riverDist(x,z){const bx=x+noise(z/70,0,8)*18;let best=1e9;for(let i=1;i<RIVER.length;i++){const [ax,az]=RIVER[i-1],[cx,cz]=RIVER[i],ux=cx-ax,uz=cz-az,t=Math.max(0,Math.min(1,((bx-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz)));best=Math.min(best,Math.hypot(bx-ax-ux*t,z-az-uz*t));}return best;}
function height(x,z){const land=noise(x/90,z/90,1),hill=noise(x/24,z/24,2),detail=noise(x/9,z/9,3);
 let h=Math.min(52,24+land*11+hill*5+detail*1.5+Math.max(land-.3,0)*30);
 const peaks=near(x,z,-2600,-2900,900)+near(x,z,3100,-1000,800)+near(x,z,300,2950,500);h+=peaks*(26+hill*14);
 h-=near(x,z,0,-300,240)*22+near(x,z,2800,1600,900)*(9-land*12);
 const rv=riverDist(x,z);if(rv<30)h=Math.min(h,16+Math.max(0,rv-7)*.6);
 const city=Math.hypot(x-CAP[0],z-CAP[1]);if(city<340){const k=smooth((city-240)/100);const flat=rv<22?h:G;h=flat+(h-flat)*k;}
 h-=smooth((Math.max(Math.abs(x),Math.abs(z))-3900)/200)*30;
 return Math.max(4,Math.min(SY-14,Math.floor(h)));}
const hasRuin=(cx,cz)=>{const [x,z]=center(cx,cz);return Math.hypot(x-CAP[0],z-CAP[1])>360&&riverDist(x,z)>30;};
const CAP_RELICS=[[0,G-8,0],[170,G+4,-50],[-160,G+4,-156],[-250,G+3,30],[0,G+3,-66]].map(([x,y,z])=>[x+CAP[0],y,z+CAP[1]]);

// ---- Ancestral Capital: dx,dz are offsets from the centre ----
function capital(dx,dz,set,fill){
 const r=Math.hypot(dx,dz),ang=Math.atan2(dz,dx),R=90+4*Math.sin(3*ang)+2*Math.sin(7*ang),ax=Math.abs(dx),az=Math.abs(dz);
 // avenues
 const avenue=(ax<=7&&r>R&&dz>-280&&dz<320)||(az<=4&&r>R&&dx>-220&&dx<125);
 if(avenue){set(G,12);if((ax===7&&dz%10===0)||(az===4&&dx%10===0)){fill(G+1,G+4,7);fill(G+5,G+6,8);}}
 // Great Enclosure: granite dry-stone wall with chevron band and four gates
 const gate=(ax<5||az<5);
 if(Math.abs(r-R)<2.6){const top=G+15+Math.round(2*Math.sin(2*ang));fill(gate?G+9:G+1,top,5);if(!gate){const zig=Math.abs((Math.floor(ang*R)%6+6)%6-3);set(top-3+Math.floor(zig/2),12);set(top,(Math.floor(ang*R)&1)?5:0);}}
 if(Math.abs(r-(R-8))<1.2&&ang>.25&&ang<1.35)fill(G+1,G+10,5); // hidden passage
 if(r<R-3)set(G,2);
 // ceremonial terraces and monoliths
 const pd=Math.hypot(dx,dz+28);if(pd<15)fill(G+1,G+(pd<6?3:pd<10?2:1),12);
 if(az===28&&dz<0&&ax===4)fill(G+4,G+13,5);
 // granite boulders
 for(const [bx,bz,br,bh] of [[-52,-42,11,17],[-66,-18,8,11],[-38,-62,7,9],[55,-48,12,21],[66,-22,7,12]]){const q=((dx-bx)**2+(dz-bz)**2)/(br*br);if(q<1)fill(G,G+Math.round(bh*Math.sqrt(1-q)+noise(dx/3,dz/3,9)),3);}
 // conical tower
 if(r<9){fill(G+1,G+Math.min(30,Math.floor((9-r)*5)),5);if(r<1.5)set(G+31,9);}
 // underground archive and its stair
 if(ax<=12&&az<=12){fill(G-9,G-4,0);set(G-10,5);if(ax===12||az===12){if(!(dz===12&&ax<2))fill(G-9,G-4,5);}if(ax%6===3&&az%6===3){fill(G-9,G-4,12);set(G-6,10);}}
 if(ax<2&&dz>=13&&dz<=22){const floor=G-9+(dz-13);fill(floor+1,floor+5,0);set(floor,12);}
 // Royal Compound
 if(ax<=17&&dz>=-77&&dz<=-55){set(G,12);const edge=ax===17||dz===-77||dz===-55;if(edge&&!(dz===-55&&ax<3))fill(G+1,G+8,12);if(ax%6===3&&(dz+77)%6===3)fill(G+1,G+8,5);const in_=Math.min(17-ax,dz+77,-55-dz);fill(G+9,G+9+Math.min(3,in_>>2),5);if(dz===-66&&ax<14)set(G+13,9);}
 // Council Ring
 const cx=dx-170,cz=dz+50,c=Math.hypot(cx,cz);
 if(c<52){set(G,12);if(c>24&&c<42&&!(cx<0&&Math.abs(cz)<4))fill(G+1,G+1+Math.floor((c-24)/4),5);if(c<8)fill(G+1,G+2,12);
  const step=Math.atan2(cz,cx)/(Math.PI/12);if(c>46&&c<48.5&&Math.abs(step-Math.round(step))<.14&&!(cx<0&&Math.abs(cz)<5))fill(G+1,G+10,12);
  for(const [tx,tz] of [[47,0],[-47,9],[0,47],[0,-47]]){const d=Math.hypot(cx-tx,cz-tz);if(d<4){fill(G+1,G+18,d>2.5?5:0);if(d<=2.5)set(G+17,10);}}}
 // Great Library: stepped plinth, colonnade, tiered roof
 const lx=Math.abs(dx+160),lz=dz+150;
 if(lx<=26&&lz>=-20&&lz<=24){const out=Math.max(lx-20,-14-lz,lz-14);const base=G+Math.max(0,Math.min(3,Math.ceil((8-out)/3)));fill(G,base,12);
  if(lx<=18&&lz>=-12&&lz<=8&&(lx===18||lz===-12||lz===8)&&!(lz===8&&lx<3))fill(G+4,G+13,5);
  if(lz===12&&lx<=18&&lx%4===2)fill(G+4,G+12,12);
  const in_=Math.min(20-lx,lz+14,14-lz);if(in_>=0){fill(G+14,G+14+Math.min(9,Math.floor(in_/2)*2),in_%4<2?5:12);if(!lx&&lz===0)fill(G+24,G+26,9);}}
 // observatory
 const o=Math.hypot(dx+205,dz+140);if(o<9){set(G,12);if(o>7&&!(dz+140>0&&Math.abs(dx+205)<2))fill(G+1,G+20,5);fill(G+21,G+21+Math.floor(Math.sqrt(81-o*o)),10);if(o<8)fill(G+21,G+19+Math.floor(Math.sqrt(81-o*o)),0);}
 // Sacred Waterworks: ringed reservoir, tower and aqueduct
 const w=Math.hypot(dx+250,dz-30);
 if(w<36){const bridge=Math.abs(dz-30)<2;set(G,(w>6&&w<30&&!bridge)?14:12);if((w>30&&w<33&&!bridge)||(w>17&&w<18.5&&!bridge))fill(G+1,G+(w>30?5:2),12);if(w>4&&w<6&&!bridge)fill(G+1,G+20,12);if(w<6){set(G+21,10);}}
 if(dx>-216&&dx<-96&&Math.abs(dz-30)<=2){const arch=((dx%9)+9)%9;fill(G+(arch<2?1:7),G+8,5);if(az&&Math.abs(dz-30)<2){set(G+9,14);}else set(G+9,5);}
 // Sacred Gardens
 if(ax<60&&Math.abs(dz+300)<40&&ax>8){set(G,Math.hypot(ax-30,dz+300)<12?14:1);if(dx%9===0&&dz%9===0&&Math.hypot(ax-30,dz+300)>15){fill(G+1,G+4,7);fill(G+5,G+7,rand(dx,dz,41)%3?8:13);}}
 // residential, merchant and artisan quarters: round houses
 for(const [qx,qz,roof] of [[-150,170,13],[180,130,12],[80,230,7]]){if(Math.hypot(dx-qx,dz-qz)>65)continue;const gx=Math.floor(dx/13),gz=Math.floor(dz/13),hx=dx-gx*13-6,hz=dz-gz*13-6,d=Math.hypot(hx,hz),s=3+rand(gx,gz,42)%3;
  if(rand(gx,gz,43)%5){if(d<=s){set(G,12);if(d>s-1.2&&!(hz>0&&!hx))fill(G+1,G+4,rand(gx,gz,44)%2?5:12);}if(d<=s+1)set(G+5+Math.floor((s+1-d)*.9),roof);}}
 // Southern Gate: twin towers, lintel and guardian birds
 if(Math.abs(dz-310)<6){if(ax>7&&ax<18)fill(G+1,G+22-(ax>15?3:0),5);if(ax<=7)fill(G+14,G+17,5);if(ax<=17&&az%2===0)set(G+23,12);}
 if(dz>=327&&dz<=329&&ax>=11&&ax<=13)fill(G+1,G+12,12);
 if(dz>=326&&dz<=331&&ax===12)fill(G+13,G+14+(dz<328?3:0),5);
 if(dz===328&&ax>=9&&ax<=15)set(G+14,5);
 const gx=ax-25,gz=dz-338;
 if(Math.abs(gx)<=6&&Math.abs(gz)<=4){fill(G+1,G+3,12);
  if((Math.abs(gx-2)<=1||Math.abs(gx+2)<=1)&&Math.abs(gz)<=1)fill(G+4,G+13,5);
  if(Math.abs(gx)<=4&&Math.abs(gz)<=2){fill(G+14,G+24,12);set(G+19,9);set(G+23,10);}
  if(Math.abs(gx)<=2&&Math.abs(gz)<=2){fill(G+25,G+29,5);fill(G+30,G+31,9);}
  if(gx===(dx>0?-6:6)&&!gz){fill(G+4,G+33,15);fill(G+34,G+36,9);}}
}

const VARIANT_RELIC={oddfellows:'sf-odd-fellows-temple',ferry:'sf-ferry-building',hibernia:'sf-hibernia-bank',palace:'sf-palace-fine-arts',sutro:'sf-sutro-baths',richmond:'richmond-1865-ruins',atlanta:'atlanta-1864',charleston:'charleston-civil-war',columbia:'columbia-1865'};
const SPAWN_RING=['ferry','oddfellows','palace','richmond','hibernia','star','sutro','charleston'];
function ruinKind(cx,cz){if(!cx&&!cz)return 'fair';
 if(Math.max(Math.abs(cx),Math.abs(cz))===1){const ring=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];const i=ring.findIndex(p=>p[0]===cx&&p[1]===cz);return SPAWN_RING[i];}
 return RUIN_KEYS[rand(cx,cz,21)%RUIN_KEYS.length];}
function relicFor(cx,cz){const k=ruinKind(cx,cz);if(VARIANT_RELIC[k])return BY_ID.get(VARIANT_RELIC[k]);const p=POOLS[k]||POOLS.burned;return p[rand(cx,cz,22)%p.length];}

// ruin shapes: return [height-above-base, block] or null. dx,dz relative to ruin centre; relic sits at (0,0).
function shape(kind,dx,dz,wx,wz){
 const ax=Math.abs(dx),az=Math.abs(dz),d=Math.hypot(dx,dz),h=rand(wx,wz,14);
 if(kind==='fair'){ // white hall, gold ridge, colonnade porch on the south side
  if(dz===6&&(ax===2||ax===4||ax===6))return[4,7];
  if(dz===7&&ax<=6)return[1,7];
  const wall=(ax===6&&az<=4)||(az===4&&ax<=6);
  if(wall&&!(dz===4&&ax<=1))return[4,7];
  if(ax<=6&&az<=4&&!(ax<=1&&az<=1))return[5,az===0&&ax>1?9:7];
  if((ax===6&&az===4))return[5,9];
  return null;}
 if(kind==='dome'){ // marble rotunda, copper dome, gold finial, four outer columns
  if(((ax===7&&az===0)||(az===7&&ax===0)||(ax===5&&az===5)))return[3,7];
  if(d>4.2&&d<5.5){if(dz>=4&&ax<=1)return null;return[4,7];}
  if(d<=4.4){const t=4+Math.round(3*Math.sqrt(Math.max(0,1-(d/4.4)**2)));return[t,d<1?9:8];}
  return null;}
 if(kind==='star'){ // nine-pointed bastion outline in stone with brick tips
  const a=Math.atan2(dz,dx),w=Math.pow(Math.abs(Math.cos(a*4.5)),.55),edge=3.2+3.6*w;
  if(d>1.8&&Math.abs(d-edge)<.8)return[w>.8?3:2,w>.8?5:3];
  if(d>7.6&&d<8.4&&Math.abs(Math.sin(a*4.5))<.25)return[1,3];
  return null;}
 if(kind==='burned'){ // broken square of charred and brick walls
  if((ax===6||az===6)&&ax<=6&&az<=6){if(h%5===0)return null;const n=1+h%4;return[n,h%3?10:5];}
  if((ax===3&&az===3)&&h%2)return[1+h%2,10];
  if(d>6.5&&d<7.6&&h%4===0)return[1,10];
  return null;}
 if(kind==='map'){ // parchment terrace, stone rim, gold compass rose
  if(d>6.3&&d<7.3)return[(ax<1||az<1)?2:1,3];
  if(d<=6.3&&d>1.5){const a=Math.atan2(dz,dx);const ray=(ax===0||az===0)||Math.abs(ax-az)<.8;
   if(ray&&d<5.2)return[1,9];return[1,11];}
  return null;}
 if(kind==='colonnade'){ // ring of marble columns with gold capitals, gaps
  if(d>5.4&&d<6.6){const a=Math.atan2(dz,dx),k=Math.round(a/(Math.PI/6));const ca=k*Math.PI/6;if(Math.hypot(dx-6*Math.cos(ca),dz-6*Math.sin(ca))<.75&&k%4!==2)return[h%3?4:2,7];}
  if(d>5.4&&d<6.6&&h%7===0)return[5,9];
  return null;}
 if(kind==='tower'){ // spire offset from the relic, gold cap, low stone ring
  const tx=dx-4;if(Math.abs(tx)<=1&&az<=1){return[8,7];}
  if(tx===0&&dz===0)return[10,9];
  if(d>6.2&&d<7.2&&h%3)return[1,3];
  return null;}

 if(kind==='oddfellows'){ // tall masonry hall, broken roofline, corner towers, charred top
  const wall=(ax===6&&az<=4)||(az===4&&ax<=6);
  if(ax===6&&az===4)return[9-(h%3),h%2?10:5];
  if(wall){if(dz===4&&ax<=1)return null;const n=6-(h%3===0?2:0);return[n,h%4===0?10:5];}
  if(ax<6&&az<4&&h%6===0)return[1,10];
  if(dz===6&&(ax===3||ax===5))return[5,7];
  return null;}
 if(kind==='ferry'){ // long arcaded hall along x, central clock tower with gold clock faces
  if(ax<=1&&az<=1){if(!dx&&!dz)return null;const face=(ax===1&&!dz)||(az===1&&!dx);return[face?13:14,face?9:7];}
  if(az<=3&&ax<=9){
   if(az===3||ax===9){if(dz===3&&ax<=2)return[6,7];return[(dx%2===0)?6:4,7];}
   if(az===0&&ax>1)return[7,9];
   return[6,7];}
  if(dz===5&&ax<=9&&ax%3===0)return[4,7];
  return null;}
 if(kind==='hibernia'){ // classical bank block, columned front, domed corner rotunda
  const cx0=dx-5,cz0=dz+3,cd=Math.hypot(cx0,cz0);
  if(cd<2.6){const t=6+Math.round(2*Math.sqrt(Math.max(0,1-(cd/2.6)**2)));return[t,cd<1?9:8];}
  if(cd<3.4)return[6,7];
  if(ax<=6&&az<=3){
   if(dx>2&&dz<-1)return null;
   const wall=ax===6||az===3;
   if(wall){if(dz===3&&(dx%2===0))return[5,7];return[5,7];}
   return[6,7];}
  if(dz===5&&ax<=6&&dx%2===0)return[4,7];
  if(dz===4&&ax<=6)return[1,7];
  return null;}
 if(kind==='palace'){ // rotunda with copper dome, curved colonnade arc behind, lagoon in front
  if(d<3.2&&!(dz>=2&&ax<=1)){if(d>2.3)return[6,7];}
  if(d<=3.4){const t=6+Math.round(2.6*Math.sqrt(Math.max(0,1-(d/3.4)**2)));return[t,d<.9?9:8];}
  if(d>6.2&&d<7.4&&dz<=1){const a=Math.atan2(dz,dx),k=Math.round(a/(Math.PI/8)),ca=k*Math.PI/8;if(Math.hypot(dx-6.8*Math.cos(ca),dz-6.8*Math.sin(ca))<.7)return[5,7];}
  if(d>6.2&&d<7.4&&dz<=1&&h%2)return[6,7];
  return null;}
 if(kind==='sutro'){ // glass-roofed halls on marble piers over pools
  const pier=(ax===7||ax===3||dx===0)&&(az===5||az===0)||(az===5&&(ax===7||ax===3));
  if((ax===7&&az<=5)||(az===5&&ax<=7)){if(dz===5&&ax<=1)return null;if(pier)return[5,7];return[5,12];}
  if(ax<=7&&az<=5)return[6,12];
  return null;}
 if(kind==='richmond'||kind==='atlanta'||kind==='charleston'||kind==='columbia'){ // burned masonry shells and chimneys
  const shells=kind==='columbia'?[[-6,-3,3,3],[-1,2,4,3],[4,-4,3,3]]:kind==='atlanta'?[[-6,-4,4,3],[1,-1,5,4],[-4,3,3,2]]:kind==='charleston'?[[-3,-5,6,4],[4,2,3,3]]:[[-7,-3,4,4],[-1,-4,4,3],[4,0,3,5],[-3,3,3,3]];
  for(let i=0;i<shells.length;i++){const [x0,z0,w,l]=shells[i];
   const inX=dx>=x0&&dx<=x0+w,inZ=dz>=z0&&dz<=z0+l;
   if(!inX||!inZ)continue;
   const edge=dx===x0||dx===x0+w||dz===z0||dz===z0+l;
   const corner=(dx===x0||dx===x0+w)&&(dz===z0||dz===z0+l);
   if(kind==='charleston'&&i===0&&dx===x0&&dz===z0+2)return[8,5];
   if(corner)return[5+((h+i)%3),h%3?5:10];
   if(edge){if(h%7===0)return null;const n=2+((h>>3)%4)-(kind==='atlanta'&&h%3===0?1:0);return[Math.max(1,n),(h+i)%3===0?10:5];}
   if(h%9===0)return[1,10];
   return null;}
  if(d>8&&d<9.2&&h%5===0)return[1,10];
  return null;}
 return null;}
function column(data,x,z,wx,wz){const h=height(wx,wz),at=y=>x+z*16+y*256;
 const set=(y,id)=>{if(y>0&&y<SY)data[at(y)]=id;},fill=(a,b,id)=>{for(let y=a;y<=b;y++)set(y,id);};
 const cold=Math.hypot(wx+3300,wz+3500)<900,dry=Math.hypot(wx-1200,wz-1400)<750,top=cold?18:h<=20||dry?4:h>58?18:h>46?3:1;
 data[at(0)]=3;fill(1,h,3);fill(h-3,h-1,top===4?4:2);set(h,top);
 const dx=wx-CAP[0],dz=wz-CAP[1];
 if(Math.hypot(dx,dz)<360){const s=(y,id)=>set(y,REMAP[id]??id),f=(a,b,id)=>fill(a,b,REMAP[id]??id);capital(dx,dz,s,f);
  CAP_RELICS.forEach(([a,b,c],i)=>{if(wx===a&&wz===c){set(b-1,9);set(b,cells['cap'+i]?0:6);}});return;}
 if(!dry&&!cold)for(let gx=Math.floor((wx-4)/7);gx<=Math.floor((wx+2)/7);gx++)for(let gz=Math.floor((wz-4)/7);gz<=Math.floor((wz+2)/7);gz++){
  if(rand(gx,gz,31)%100>45)continue;const tx=gx*7+2+rand(gx,gz,32)%3,tz=gz*7+2+rand(gx,gz,33)%3,ox=Math.abs(wx-tx),oz=Math.abs(wz-tz);
  if(ox>2||oz>2)continue;const [rx,rz]=center(Math.floor(tx/CELL),Math.floor(tz/CELL));if((tx-rx)**2+(tz-rz)**2<190)continue;
  const g=height(tx,tz);if(g<=21||g>44)continue;const crown=g+4+rand(gx,gz,34)%3,leaf=noise(tx/130,tz/130,5)>.15?20:16;
  for(let y=crown-2;y<=crown+1;y++)if(ox+oz<=(y>crown-1?1:3)&&!data[at(y)])set(y,leaf);
  if(!ox&&!oz)fill(g+1,crown,15);}
 const rcx=Math.floor(wx/CELL),rcz=Math.floor(wz/CELL),[cx,cz]=center(rcx,rcz),ex=wx-cx,ez=wz-cz;
 if(ex*ex+ez*ez>100||!hasRuin(rcx,rcz))return;const base=height(cx,cz);
 fill(Math.min(h,base)+1,base,5);for(let y=base+1;y<SY;y++)data[at(y)]=0;
 const kind=ruinKind(rcx,rcz);data[at(base)]=kind==='map'&&ex*ex+ez*ez<=40?11:5;
 const sh=shape(kind,ex,ez,wx,wz);if(sh)fill(base+1,base+sh[0],sh[1]);
 if(kind==='sutro'&&Math.abs(ex)<=6&&Math.abs(ez)<=4&&ex*ex+ez*ez>2)data[at(base)]=13;
 if(kind==='palace'&&ez>=4&&ex*ex+(ez-6)*(ez-6)<12)data[at(base)]=13;
 if(!ex&&!ez){for(let y=base+3;y<SY;y++)data[at(y)]=0;set(base+1,5);if(!cells[rcx+','+rcz])set(base+2,6);}}
const store=new Map();const remoteEdits={};
function chunkData(cx,cz){const k=cx+','+cz;let d=store.get(k);if(d)return d;d=new Uint8Array(256*SY);
 for(let z=0;z<16;z++)for(let x=0;x<16;x++)column(d,x,z,cx*16+x,cz*16+z);
 const e=edits[k];if(e)for(const i in e){const v=e[i];if(v>=0&&v<COL.length)d[i]=v;}
 for(const i in remoteEdits[k]||{})d[i]=remoteEdits[k][i];
 store.set(k,d);return d;}
function get(x,y,z){if(y<0)return 3;if(y>=SY)return 0;return chunkData(x>>4,z>>4)[(x&15)+(z&15)*16+y*256];}
// Highest non-air block + 1 in a column: the safe standing/clearance height for NPCs and the tour.
function topY(x,z){x=Math.floor(x);z=Math.floor(z);for(let y=SY-1;y>0;y--)if(get(x,y,z))return y+1;return 1;}
loadSave();
