/* Societies and NPCs: ten societies seated at the ten great places, named residents carried over from
   the Godot edition's citizen roster, a small daily sim (population, projects) and standing with the player. */
var SOCIETIES=[
 {id:'ancestral',name:'The Round Council',place:'Ancestral Capital',lineage:'Ancestral Republics',color:'#4dfbe8',hall:'The Council Ring',seat:[CAP[0]+170,CAP[1]-50],radius:22,channel:'ancestral',
  values:'Seats rise in circles so that no voice stands above another. Every record is kept twice.',
  lore:'The Round Council says the Ancestral Capital was never built for kings. Four towers face the four roads by which the territories sent their speakers, and the last council left a single line of decree: seal the north. Of the eighth seat in the archive, they will only say that the stone was struck so hard it split.',
  specialties:['cacao beans','cochineal dye','obsidian chisels'],
  greeting:'Sit where the circle finds you. The record is open.',
  topics:[['the tower','The great tower wakes when its five relics are brought home. We have waited a long time to see it light.'],
   ['the eighth seat','Seven territories sent speakers here. An eighth mark was scratched from the archive stone — the keepers argue whether that was erasure or a warning.'],
   ['the road south','The Southern Gate carries guardian birds on its lintel. Travellers still touch the gatepost for luck before crossing the terraces.']],
  roster:[['Mateo Quintero','Cacao & Dye Broker'],['Citlali Herrera','Meridian Keeper'],['Izel Navarro','Ceremonial Stone Steward']],
  folk:['Xochi','Amaru','Itzel','Tupak'],
  projects:[['Relight the ring of lamps','The ring walk is lit lamp by lamp each evening.'],['Recut the eighth seat','A blank seat is being carved for whoever comes next.'],['Copy the split stone','A second copy of the archive map is being made for the library.']]},
 {id:'stone',name:'The Stonewright Guild',place:'Great Stone City',lineage:'Terraced Kingdoms',color:'#9bd17a',hall:'The Smiths’ Hall',seat:[-3350,900],radius:30,channel:'terraced',
  values:'Measure twice, cut once, and sign your stone. A wall that outlives its builder is the only monument that counts.',
  lore:'The Stonewright Guild raised the dry-stone enclosures of the capital and the terraces of the Great Stone City. Their ledger-books go back further than any other guild’s — and stop, for nineteen pages, somewhere the guild calls only the Quiet Years.',
  specialties:['iron tools','millet grain','carved stoneware'],
  greeting:'Mind the chisels. What are you building?',
  topics:[['the Quiet Years','Nineteen pages in our ledger are blank. The guild voted to keep them bound in the book rather than cut them out. Make of that what you like.'],
   ['dry stone','No mortar in the great walls. Every block holds the next one down. That is why they still stand.'],
   ['the kilns','Our potters fire at dusk, when the wind comes off the terraces. You can smell the clay from a mile out.']],
  roster:[['Thandiwe Moyo','Public Herald'],['Tendai Ncube','Master Blacksmith'],['Rudo Ncube','Kiln Potter'],['Bongani Sithole','Granary Quartermaster']],
  folk:['Kwame','Sefu','Zuri','Ayo'],
  projects:[['Rebuild the east terrace wall','A collapsed terrace is being relaid with dry stone.'],['Fire the granary jars','New storage jars for the harvest are in the kiln.'],['Hang the guild bell','An old bronze bell is being hung over the hall.']]},
 {id:'river',name:'The Waterworks League',place:'River Republic',lineage:'Sacred Territories',color:'#6fc3ff',hall:'The Stepwell Court',seat:[-1700,1850],radius:30,channel:'maritime',
  values:'Water is the city’s memory. Count it honestly and share it freely.',
  lore:'The League keeps the channels, stepwells and sluices of the River Republic. They will tell you that the places worth studying are the ones where water changed the plan: a bend redirected, a channel deepened, a whole quarter moved uphill.',
  specialties:['indigo dye','cotton cloth','herbal tonics'],
  greeting:'The channel is low today. Speak quickly, or help me carry a bucket.',
  topics:[['the channels','We measure the river twice a day at the marker stones. The marks are older than the league itself.'],
   ['indigo','The dye vats behind the court are four days old. Do not stand downwind unless you want blue boots.'],
   ['the old sluice','There is a sluice gate upstream that nobody claims to have built. We maintain it anyway. It has never once failed.']],
  roster:[['Ananya Deshmukh','Sandstone Carver'],['Soraia Rostami','Master Hydrologist'],['Kenji Sato','Pavilion Botanist']],
  folk:['Nadi','Ravi','Meera','Dev'],
  projects:[['Clear the north channel','Silt is being dug out of the channel above the court.'],['Plant the river pavilion','Botanists are setting cutting-beds by the water.'],['Chalk the water marks','The daily gauge marks are being repainted on the stones.']]},
 {id:'highland',name:'The Spire Academy',place:'Highland Citadel',lineage:'Imperial Cities',color:'#f2a65a',hall:'The Observatory Hall',seat:[-2800,2400],radius:28,channel:'imperial',
  values:'A claim is a lantern, not a verdict. Light it, then carry it where the ground can be checked.',
  lore:'The Spire Academy measures shadows, draws horizons and argues about both. Its scholars keep the spires in repair not out of superstition but because a tall straight line is the cheapest instrument ever built for reading the sky.',
  specialties:['olive oil','vellum folios','brass scales'],
  greeting:'Come in out of the wind. Are you here for the shadows or the spires?',
  topics:[['the spires','A spire gives you a straight edge against the sky. Every shadow it throws can be measured at noon and compared across the citadel.'],
   ['the glass','Our lens-finishers polish volcanic glass as fine as any workshop in the capital. The grinding wheels came from the Great Exchange.'],
   ['the star tables','We keep three copies of the tables: one here, one in the library, and one that has never been found.']],
  roster:[['Vikram Rao','Lens & Glass Finisher'],['Brother Anselm Doria','Comparative Historian'],['Omar Al-Mansoor','Retired Caravan Guide']],
  folk:['Tomas','Elena','Petra','Ivan'],
  projects:[['Regild the spire cap','The gold on the highest cap is being renewed.'],['Tune the star tables','New tables are being copied for the spring observations.'],['Build the wind ladder','A sheltered ladder is going up the observatory tower.']]},
 {id:'terrace',name:'The Terrace Commons',place:'Terraced Capital',lineage:'Terraced Kingdoms',color:'#b8d46a',hall:'The Commons Granary',seat:[-2700,-2600],radius:30,channel:'terraced',
  values:'Bread first, arguments after. The terraces belong to those who tend them.',
  lore:'The Commons holds the highland terraces: grain, tea, and a granary that never quite fills to the top. Its stewards like to point out that the terraces were cut into the hillside long before anyone wrote down who owned them.',
  specialties:['millet grain','terrace tea','wild honey'],
  greeting:'You look like you’ve walked a long way. There’s tea in the pot.',
  topics:[['the terraces','Each terrace holds the rain that falls above it. Cut the hillside wrong and the whole slope slides. Cut it right and it feeds a town.'],
   ['the tea crates','Our tea goes down to the Round Council every season. They say the council sits longer when the tea is good.'],
   ['the granary','The granary is measured at every new moon. If the tally is short, the commons eats from the common pot.']],
  roster:[['Damaris Osei','Senior Civic Steward'],['Karim Benali','Rooftop Gardener & Baker'],['Mei-Ling Zhou','Tea Steward & Herbalist'],['Zanele Sithole','Wayfarer Innkeeper']],
  folk:['Imani','Amani','Jabari','Zawadi'],
  projects:[['Repair the upper terrace','A retaining wall above the grain terraces is being relaid.'],['Bake for the commons','The bread ovens by the granary are running day and night.'],['Plant the tea rows','New tea bushes are going in along the west slope.']]},
 {id:'imperial',name:'The Forum Assembly',place:'Imperial Capital',lineage:'Imperial Cities',color:'#e2b95a',hall:'The Charter Hall',seat:[2400,-1000],radius:32,channel:'imperial',
  values:'Points of order, public ledgers, and a colonnade where anyone may be heard.',
  lore:'The Forum Assembly likes charters. It has a charter for the fish market, one for the aqueduct and one for the right to complain about both. Its members will happily explain that a city is a long argument that has agreed not to stop.',
  specialties:['olive oil','charter vellum','brass weights'],
  greeting:'State your business and your district, and I’ll see it minuted.',
  topics:[['the charter hall','Every charter in the hall is read out once a year so that nobody can say they did not hear it.'],
   ['the mosaic court','Conservators are relaying a floor in the court. They number every stone before they lift it — and again after.'],
   ['the forum mosaics','Half a mile of colonnades, and every pillar has a different mason’s mark. The assembly is proud of that.']],
  roster:[['Marcus Valen','Charter Clerk'],['Layla Benali','Apprentice Scribe'],['Elias Petros','Mosaic Conservator'],['Amina Yusuf','Scale Assayer']],
  folk:['Livia','Marco','Sofia','Adriana'],
  projects:[['Relay the mosaic court','The court floor is being lifted and reset stone by stone.'],['Seal the charter rolls','This year’s charters are going into their cases.'],['Open the colonnade','A closed bay of the colonnade is being swept for the summer session.']]},
 {id:'exchange',name:'The Caravan Compact',place:'Great Exchange',lineage:'Great Exchange',color:'#f08f6b',hall:'The Four-Iwan Court',seat:[200,-200],radius:28,channel:'exchange',
  values:'A fair weight, a clear road and a story for the road home.',
  lore:'The Compact runs the caravan courts: silk, pigment, astrolabes and news. Its merchants say the old world was not lost so much as over-traded, and that the quickest way to find a thing is to ask who carried it last.',
  specialties:['silk bolts','lapis pigment','brass astrolabes'],
  greeting:'From which road do you come? Everything has a price and most things have a story.',
  topics:[['the astrolabes','A good brass astrolabe can find a star in a fog. Our smiths copy the old tables and argue about the corrections.'],
   ['the lapis roads','The pigment comes over the pass in sealed jars. Break a jar and you owe the caravan a week’s wages.'],
   ['the empty court','One iwan of the court has been empty for as long as anyone remembers. The compact keeps it swept anyway — a court is not a court without a missing piece.']],
  roster:[['Parisa Shirazi','Silk & Pigment Trader'],['Farhad Karimi','Astronomer-Mathematician'],['Dr. Zainab Haddad','Chief Archivist']],
  folk:['Yasmin','Rostam','Darya','Kaveh'],
  projects:[['Restock the court','New caravan bales are being stacked in the four-iwan court.'],['Recopy the star list','The astronomers are recopying a damaged star list.'],['Light the caravanserai','Lanterns are being hung along the night road.']]},
 {id:'sacred',name:'The Stepwell Order',place:'Sacred Capital',lineage:'Sacred Territories',color:'#c9a0ff',hall:'The Reading Court',seat:[300,2700],radius:28,channel:'sacred',
  values:'Read widely, carry little, and leave the wells cleaner than you found them.',
  lore:'The Stepwell Order keeps the temples, the courtyard libraries and the long stone wells of the Sacred Capital. Its keepers say the Reset was not a single event but a habit — of forgetting, then rebuilding over the forgotten without looking down.',
  specialties:['indigo dye','cotton cloth','herbal tonics'],
  greeting:'You may read anything here. Put it back exactly where it was.',
  topics:[['the well stairs','The great well is 120 steps down. On the hottest day the air at the bottom is ten degrees cooler than the court.'],
   ['the pharmacopoeia','Every herb in the garden is drawn, named and pressed in the books. Three plants are marked: do not use.'],
   ['the reading court','The court opens at first light. Scholars sit under the pillars until the heat makes ink run.']],
  roster:[['Kofi Mensah','Bookbinder & Paper Maker'],['Hana Takahashi','Survey Drafter'],['Priya Nair','Perfume & Medicinal Distiller']],
  folk:['Devi','Arjun','Tara','Nikhil'],
  projects:[['Rebind the reading books','The library’s worn volumes are being rebound by hand.'],['Sweep the great well','The stairwell of the great well is being cleaned stone by stone.'],['Press the herb sheets','This season’s medicinal plants are being pressed and catalogued.']]},
 {id:'maritime',name:'The Tide Assembly',place:'Maritime Capital',lineage:'Maritime Republics',color:'#56d6c9',hall:'The Tide Court',seat:[2700,1300],radius:30,channel:'maritime',
  values:'Count the tide, log the cargo, and never argue with a harbormaster twice.',
  lore:'The Tide Assembly keeps the harbour court, the tide charts and the sea-going guilds. Its pilots claim the charts are older than the fleet, and that some of the oldest soundings have never needed correcting.',
  specialties:['sea salt','cardamom','glass beads'],
  greeting:'Tide’s coming in. What are you carrying?',
  topics:[['the tide charts','We log the tide at every watch. Every ship that leaves takes a copy of the chart and every ship that returns corrects it.'],
   ['the sea salt','The salt pans west of the harbour dry in three days if the wind stays up. If it does not, you eat unsalted bread like everyone else.'],
   ['the glass beads','Our beads go out as far as the Great Exchange and come back as lapis. A small trade, but it keeps the harbour in lantern glass.']],
  roster:[['Salim Al-Harithi','Harbour Factor'],['Nadia Benali','Master Weaver'],['Amina Yusuf','Scale Assayer']],
  folk:['Zahra','Idris','Nura','Bilal'],
  projects:[['Careen the harbour boats','Two boats are hauled up for repairs on the slipway.'],['Repaint the tide marks','The tide staff at the quay is being cleaned and remarked.'],['Dry the salt pans','The salt pans west of the harbour are being raked for the season.']]},
 {id:'sealed',name:'The Seven-Null Survey',place:'Sealed Capital',lineage:'Sealed Territories',color:'#b9c4cf',hall:'Station Seven-Null',seat:[-3300,-3500],radius:26,channel:'sealed',
  values:'Mark it, seal it, and leave a copy for whoever comes next.',
  lore:'The Survey keeps the sealed station on the salt flats: wrapped survey marks, wax cylinders, and a ledger of places that are closed. They will tell you they were not asked to guard a secret — only to measure how far it has been allowed to drift.',
  specialties:['brass survey marks','sealed wax cylinders','salt crystals'],
  greeting:'You are outside the sealed line. State your business before I write it down.',
  topics:[['the sealed line','The markers run in a long survey line across the flats. Some are older than the station. We check them every season and move none.'],
   ['the wax cylinders','Each cylinder holds one reading and one voice. We have not listened to all of them. The ledger says some are not for us.'],
   ['the salt flats','Nothing grows out here but salt crystals. The flats are quiet enough to hear the survey line ticking in the cold.']],
  roster:[['Hana Takahashi','Survey Drafter'],['Tala Morales','Muleteer & Field Mechanic']],
  folk:['Signa','Orrin','Vela','Tarn'],
  projects:[['Walk the survey line','The brass markers are being checked along the sealed line.'],['Seal the winter cylinders','New readings are being sealed into wax cylinders.'],['Weatherproof the station','The station roof is being lashed down for the salt wind.']]}
];
SOCIETIES.forEach(s=>{
 const base=s.place==='Ancestral Capital'?null:PLACES.find(p=>p[0]===s.place);
 s.home=base?[base[1],base[2]]:[CAP[0],CAP[1]];
 s.colorHex=parseInt(s.color.slice(1),16);
 const roles=['Archivist','Mason','Grower','Singer','Boatwright','Cartographer','Keeper','Apprentice','Herbalist','Weaver','Lamplighter','Ferryhand'];
 s.people=s.roster.map(([name,role])=>({name,role}));
 s.folk.forEach((name,i)=>s.people.push({name,role:roles[(i*5+s.id.length)%roles.length]}));
});
// Make sure every society sits on dry, reasonably flat ground (the capital keeps its Council Ring seat).
function seatOk(x,z){const h=height(x,z);if(h<21||riverDist(x,z)<30)return false;for(let k=0;k<8;k++){const a=k/8*6.283;if(height(Math.round(x+Math.cos(a)*12),Math.round(z+Math.sin(a)*12))<21)return false;}return Math.abs(height(x+3,z)-h)<4&&Math.abs(height(x,z+3)-h)<4;}
for(const soc of SOCIETIES){
 if(soc.id==='ancestral'||seatOk(soc.seat[0],soc.seat[1]))continue;
 let best=null,bd=1e9;
 for(let r=8;r<=150;r+=7)for(let k=0;k<16;k++){const a=k/16*6.283;const x=Math.round(soc.seat[0]+Math.cos(a)*r),z=Math.round(soc.seat[1]+Math.sin(a)*r);if(!seatOk(x,z))continue;const d=Math.hypot(x-soc.seat[0],z-soc.seat[1]);if(d<bd){bd=d;best=[x,z];}}
 if(best)soc.seat=best;
}

/* ---------- runtime state ---------- */
const Society=(()=>{
 const st={};
 SOCIETIES.forEach((s,i)=>{st[s.id]={rep:0,met:{},shares:{},proj:0,built:0,active:false,group:null,agents:[],hub:null};});
 let lastHour=-1,lastDay=-1,metCount=0,promptNpc=null,panelOpen=false,dlg=null;
 const colorOf=(hex)=>new THREE.Color(hex);
 const labelCache=new Map();
 const RANK=(r)=>r>=12?'Keeper’s Ally':r>=6?'Friend of the Society':r>=3?'Welcomed Guest':r>=1?'Greeted':'Stranger';

 // ---------- save ----------
 function loadState(s){
  if(!s||!s.soc||typeof s.soc!=='object')return;
  for(const id in st){const d=s.soc[id];if(!d)continue;
   st[id].rep=Number.isFinite(d.rep)?d.rep:0;st[id].proj=Number.isFinite(d.proj)?d.proj:0;st[id].built=Number.isFinite(d.built)?d.built:0;
   if(d.met&&typeof d.met==='object')st[id].met=d.met;if(d.shares&&typeof d.shares==='object')st[id].shares=d.shares;}
 }
 saveExtras.push({save:()=>{const o={};for(const id in st)o[id]={rep:st[id].rep,proj:st[id].proj,built:st[id].built,met:st[id].met,shares:st[id].shares};return {soc:o};}});

 // ---------- 3D: small humanoid, shared with online peers ----------
 function makeHumanoid(hex,{hat=false}={}){
  const g=new THREE.Group();
  const cloth=new THREE.MeshLambertMaterial({color:hex}),skin=new THREE.MeshLambertMaterial({color:0xd8a77c}),dark=new THREE.MeshLambertMaterial({color:0x2a2522});
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;};
  const legL=add(new THREE.BoxGeometry(.2,.62,.24),dark,-.15,.31,0),legR=add(new THREE.BoxGeometry(.2,.62,.24),dark,.15,.31,0);
  add(new THREE.BoxGeometry(.56,.66,.34),cloth,0,1.0,0);
  const armL=add(new THREE.BoxGeometry(.15,.56,.2),cloth,-.37,1.0,0),armR=add(new THREE.BoxGeometry(.15,.56,.2),cloth,.37,1.0,0);
  add(new THREE.BoxGeometry(.36,.36,.34),skin,0,1.5,0);
  if(hat)add(new THREE.BoxGeometry(.5,.12,.5),cloth,0,1.72,0);
  g.userData={legL,legR,armL,armR};
  return g;
 }
 function nameSprite(text,hex){
  const key=text+'|'+hex;if(labelCache.has(key))return labelCache.get(key);
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.font='600 24px system-ui,sans-serif';const w=Math.min(c.width-8,x.measureText(text).width+32);
  x.fillStyle='rgba(6,20,26,.78)';x.beginPath();x.roundRect((c.width-w)/2,8,w,46,12);x.fill();
  x.fillStyle=hex;x.beginPath();x.arc((c.width-w)/2+18,31,7,0,7);x.fill();
  x.fillStyle='#e9e2cf';x.textBaseline='middle';x.fillText(text,(c.width-w)/2+30,32);
  const tex=new THREE.CanvasTexture(c);const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false}));
  spr.scale.set(1.75,.36,1);labelCache.set(key,spr);return spr;
 }

 // ---------- spawn / despawn ----------
 function groundY(soc,x,z){return soc.id==='ancestral'?topY(Math.round(x),Math.round(z)):height(Math.round(x),Math.round(z))+1;}
 function agentDefs(soc){
  const S=st[soc.id],n=soc.people.length;
  return soc.people.map((p,i)=>{
   const h1=rand(i+1,soc.id.length,51)/4294967295,h2=rand(i+2,soc.id.length,52)/4294967295,h3=rand(i+3,soc.id.length,53)/4294967295;
   const a=h1*Math.PI*2;let r=6+h2*Math.min(14,soc.radius*.55),x=Math.round(soc.seat[0]+Math.cos(a)*r),z=Math.round(soc.seat[1]+Math.sin(a)*r),tries=0;
   while(soc.id!=='ancestral'&&height(x,z)<20&&tries++<4){r*=.55;x=Math.round(soc.seat[0]+Math.cos(a)*r);z=Math.round(soc.seat[1]+Math.sin(a)*r);}
   return {soc,name:p.name,role:p.role,id:soc.id+'-'+i,x,z,homeAngle:a,homeR:r,phase:h3*6.28,speed:1.1+h3*.5,hat:i===0||i===2};
  });
 }
 function spawn(soc){
  const S=st[soc.id];if(S.active)return;S.active=true;
  const defs=agentDefs(soc);S.agents=[];
  for(const d of defs){
   const g=makeHumanoid(soc.colorHex,{hat:d.hat});scene.add(g);
   const y=groundY(soc,d.x,d.z);
   const spr=nameSprite(d.name,soc.color).clone();spr.position.y=2.2;g.add(spr);
   const ag={src:d,def:d,soc,mesh:g,label:spr,x:d.x,y,z:d.z,tx:d.x,tz:d.z,idle:.5+Math.random()*2.5,walking:false,yaw:0,met:!!S.met[d.name]};
   S.agents.push(ag);
  }
 }
 function despawn(soc){const S=st[soc.id];if(!S.active)return;S.active=false;for(const a of S.agents){scene.remove(a.mesh);}S.agents=[];if(S.hub){scene.remove(S.hub);S.hub=null;}}
 function buildHub(soc){
  const S=st[soc.id],g=new THREE.Group(),c=colorOf(soc.color);
  const wood=new THREE.MeshLambertMaterial({color:0x6b4a2f}),cloth=new THREE.MeshLambertMaterial({color:soc.colorHex,side:THREE.DoubleSide});
  const glow=new THREE.MeshLambertMaterial({color:0xffb36b,emissive:0xc06a20,emissiveIntensity:.9});
  const cx=soc.seat[0]+.5,cz=soc.seat[1]+.5;
  const fl=groundY(soc,cx,cz);
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;};
  // fire ring
  for(let i=0;i<7;i++){const a=i/7*6.283;add(new THREE.BoxGeometry(.45,.28,.45),new THREE.MeshLambertMaterial({color:0x80858c}),Math.cos(a)*.95,.14,Math.sin(a)*.95);}
  add(new THREE.BoxGeometry(.5,.4,.5),glow,0,.45,0);
  // two banners on poles
  for(const [bx,bz] of [[2.6,-1.4],[-2.6,1.6]]){
   const yy=groundY(soc,cx+bx,cz+bz);
   const py=Math.max(0,yy-fl);
   const pole=add(new THREE.CylinderGeometry(.06,.07,4.2,6),wood,bx,py+2.1,bz);
   const banner=add(new THREE.PlaneGeometry(.85,1.5),cloth,bx+(bx>0?.5:-.5),py+3.2,bz);banner.rotation.y=bx>0?0:Math.PI;
  }
  // a stone marker where the hall name is written
  const stone=new THREE.MeshLambertMaterial({color:0x80858c});
  add(new THREE.BoxGeometry(1.3,1.6,.5),stone,0,.8,-3.2);
  add(new THREE.BoxGeometry(1.5,.2,.7),stone,0,1.7,-3.2);
  // extra monument for each finished project
  for(let k=0;k<S.built;k++){const a=k/3*6.283+1;const px=Math.cos(a)*7.5,pz=Math.sin(a)*7.5;const yy=Math.max(0,groundY(soc,cx+px,cz+pz)-fl);
   add(new THREE.CylinderGeometry(.24,.34,1.5+k*.15,6),new THREE.MeshLambertMaterial({color:0xd9bd86}),px,yy+.75,pz);}
  g.position.set(cx,fl,cz);
  scene.add(g);S.hub=g;
 }
 function nearSeat(soc,d){const p=distToPoint(soc.seat[0],soc.seat[1]);return p<d;}
 function distToPoint(x,z){return Math.hypot(x-pos[0],z-pos[2]);}

 // ---------- sim tick (once per in-game hour) ----------
 function projectOf(soc){const S=st[soc.id];return soc.projects[S.proj%soc.projects.length];}
 function tickHour(hour,dayN){
  if(hour===lastHour)return;lastHour=hour;
  for(const soc of SOCIETIES){
   const S=st[soc.id];const prj=projectOf(soc);
   const need=Math.max(10,soc.people.length*5);
   if(S.projDone){S.projDone=false;S.proj++;S.built++;S.projCount=0;
    if(S.metCount||S.rep>0){toast(soc.name+' finished: '+prj[0],4200);}
    if(S.hub){scene.remove(S.hub);S.hub=null;if(S.active)buildHub(soc);}
    save();continue;}
   S.projCount=(S.projCount||0)+1+(S.rep>=6?1:0);
   if(S.projCount>=need){S.projDone=true;S.projCount=0;}
  }
 }
 function population(soc){const S=st[soc.id];return Math.round(120+ (soc.roster.length+soc.folk.length)*40 + S.built*35 + S.rep*8);}

 // ---------- interaction ----------
 function nearestNPC(maxD){
  if(!playing)return null;let b=null,bd=maxD||6;
  for(const soc of SOCIETIES){const S=st[soc.id];if(!S.active)continue;
   for(const a of S.agents){const d=Math.hypot(a.x-pos[0],a.z-pos[2]);if(d<bd&&Math.abs(a.y-pos[1])<4){bd=d;b=a;}}}
  return b;
 }
 function guidanceText(){
  // nearest uncollected relic: capital relics first, then ruins within 6 cells
  const inCity=Math.hypot(pos[0]-CAP[0],pos[2]-CAP[1])<420;
  let best=null;
  if(inCity){CAP_RELICS.forEach(([a,y,c],i)=>{if(!cells['cap'+i]){const d=Math.hypot(a-pos[0],c-pos[2]);if(!best||d<best.d)best={d,a,c,y,name:'the Ancestral Capital'};}});}
  if(!best){const hx=Math.floor(pos[0]/CELL),hz=Math.floor(pos[2]/CELL);
   for(let z=-4;z<=4;z++)for(let x=-4;x<=4;x++){const cx=hx+x,cz=hz+z;if(cells[cx+','+cz]||!hasRuin(cx,cz))continue;const [a,c]=center(cx,cz);const d=Math.hypot(a-pos[0],c-pos[2]);if(!best||d<best.d)best={d,a,c,y:height(a,c)+2,name:RUINS[ruinKind(cx,cz)].name};}}
  if(!best)return 'I know of no relic still waiting within reach. Try the map, or wake the great tower.';
  const ang=Math.atan2(-(best.a-pos[0]),-(best.c-pos[2]))-yaw;const r=Math.atan2(Math.sin(ang),Math.cos(ang));
  const dir=Math.abs(r)<.4?'straight ahead':Math.abs(r)>2.4?'behind you':r>0?'to your left':'to your right';
  return 'Walk '+Math.round(best.d)+' m '+dir+' — there is a relic waiting in '+best.name+'. Look for the cyan beam.';
 }
 function dialogueRoot(ag){
  const soc=ag.soc,first=st[soc.id].rep;
  return {text:soc.greeting,choices:[
   ['Ask about the Old World','lore'],['Ask about this society','society'],['Ask for guidance to a relic','guide'],['Share news from the road','share'],['Farewell',null]]};
 }
 function openDialogue(ag){
  dlg={ag,node:'root'};const S=st[ag.soc.id];
  if(!S.met[ag.def.name]){S.met[ag.def.name]={day:Math.floor(day||0)};ag.met=true;save();}
  renderDialogue();openPanel('dialogue');
 }
 function renderDialogue(){
  if(!dlg)return;const {ag,node}=dlg,soc=ag.soc,S=st[soc.id];
  let text='',choices=[];
  const root=dialogueRoot(ag);
  if(node==='root'){text=root.text;choices=root.choices;}
  else if(node==='lore'){text=soc.lore+'\n\nTopics: '+soc.topics.map(t=>'“'+t[0]+'”').join(' · ');choices=[...soc.topics.map((t,i)=>['“'+t[0]+'”','topic'+i]),['Ask something else','root'],['Farewell',null]];}
  else if(node.startsWith('topic')){const t=soc.topics[+node.slice(5)];text=t?ag.def.role+' says: “'+t[1]+'”':soc.lore;choices=[['Ask something else','root'],['Ask about this society','society'],['Farewell',null]];}
  else if(node==='society'){const prj=projectOf(soc);text=soc.values+' Their trades: '+soc.specialties.join(', ')+'. Population about '+population(soc)+'. Current work: '+prj[0].toLowerCase()+' — '+(S.projDone?'just finished.':Math.min(99,Math.round(100*(S.projCount||0)/Math.max(10,soc.people.length*5)))+'% done.');choices=[['Ask about the Old World','lore'],['Ask for guidance to a relic','guide'],['Farewell',null]];}
  else if(node==='guide'){text=guidanceText();choices=[['Thank you','root'],['Farewell',null]];}
  else if(node==='share'){const d=Math.floor(day||0);const sharedToday=S.shares[ag.def.name]===d;
   if(!sharedToday){S.shares[ag.def.name]=d;S.rep+=1;save();}
   const r=S.rep;text=sharedToday?'You have already told me your news today. ':'You tell them what you have seen on the road. '+(r>=3?'Word of you has travelled ahead — the '+soc.name+' counts you as a friend.':'They listen carefully and mark your words in the record.');
   choices=[['Ask something else','root'],['Farewell',null]];}
  const socEl=$('dlgText');if(!socEl)return;
  $('dlgWho').innerHTML='<span class="tdot" style="background:'+soc.color+'"></span><b>'+esc(ag.def.name)+'</b><span class="pill">'+esc(ag.def.role)+'</span><span class="pill">'+esc(soc.name)+'</span>';
  socEl.textContent=text;
  const box=$('dlgChoices');box.innerHTML='';
  choices.forEach(([label,go],i)=>{const b=document.createElement('button');b.className='choice';b.textContent=(i+1)+'. '+label;b.onclick=()=>{if(go){dlg.node=go;renderDialogue();}else{dlg=null;closePanels();}};box.appendChild(b);});
 }
 function talkTo(ag){openDialogue(ag);}

 // ---------- panel ----------
 function renderPanel(){
  const body=$('societyBody');if(!body)return;
  const ys=Math.floor(day||0);
  let h='<div class="kick">Peoples of the world</div><h2>Societies</h2><p class="note">Ten societies keep the ten great places. Talk to residents, share news and the standing of each society rises. Completed projects appear around their hall as monuments.</p><div class="soclist">';
  for(const soc of SOCIETIES){
   const S=st[soc.id],prj=projectOf(soc),need=Math.max(10,soc.people.length*5),pct=Math.round(100*Math.min(1,(S.projCount||0)/need));
   const metCount=Object.keys(S.met).length,m=Math.round(distToPoint(soc.seat[0],soc.seat[1]));
   h+='<article class="soccard" style="--soc:'+soc.color+'"><header><span class="tdot" style="background:'+soc.color+'"></span><div><b>'+esc(soc.name)+'</b><span class="pill">'+esc(soc.place)+'</span></div><span class="pill rep">'+RANK(S.rep)+'</span></header>'+
    '<p>'+esc(soc.lore)+'</p>'+
    '<div class="socmeta"><span>Lineage: '+esc(soc.lineage)+'</span><span>Trades: '+esc(soc.specialties.join(', '))+'</span><span>Population ≈ '+population(soc)+'</span><span>Met '+metCount+' / '+soc.people.length+' residents</span><span>'+m+' m away</span></div>'+
    '<div class="proj"><div class="projrow"><span class="kick">Project · '+esc(prj[0])+'</span><span class="pill">'+(S.projDone?'finished':'+'+pct+'%')+'</span></div><div class="bar"><i style="width:'+(S.projDone?100:pct)+'%;background:'+soc.color+'"></i></div><div class="note">'+esc(prj[1])+' · '+S.built+' monument'+(S.built===1?'':'s')+' raised</div></div>'+
    '<details class="socentry"><summary>Residents &amp; lore</summary><div class="in"><p><b>Values:</b> '+esc(soc.values)+'</p><p>'+soc.topics.map(t=>'<b>'+esc(t[0])+':</b> '+esc(t[1])).join('<br>')+'</p><p class="note">Residents: '+soc.people.map(p=>esc(p.name)+' ('+esc(p.role)+')').join(', ')+'</p></div></details></article>';
  }
  h+='</div>';
  body.innerHTML=h;
 }

 function codexHTML(){
  let h='<p class="note">What the societies of the world told you. Standing grows when you speak with residents and share news from the road.</p>';
  for(const soc of SOCIETIES){const S=st[soc.id];
   h+='<details class="entry"><summary><span class="tdot" style="background:'+soc.color+'"></span><b>'+esc(soc.name)+'</b><span class="pill">'+esc(soc.place)+'</span><span class="pill">'+RANK(S.rep)+'</span></summary><div class="in"><p>'+esc(soc.lore)+'</p><p><b>Values:</b> '+esc(soc.values)+'</p><p><b>Trades:</b> '+esc(soc.specialties.join(', '))+'</p><p class="note">'+Object.keys(S.met).length+' of '+soc.people.length+' residents met · '+S.built+' project'+(S.built===1?'':'s')+' completed</p></div></details>';}
  return h;
 }

 // ---------- per-frame update ----------
 function update(dt,now){
  if(!playing)return;
  const dayFrac=typeof day==='number'?day:.15,hour=Math.floor(dayFrac*24),dayN=Math.floor(dayFrac);
  if(hour!==lastHour)tickHour(hour,dayN);
  for(const soc of SOCIETIES){
   const S=st[soc.id],d=distToPoint(soc.seat[0],soc.seat[1]);
   if(d<175&&!S.active){spawn(soc);if(!S.hub)buildHub(soc);}
   else if(d>235&&S.active)despawn(soc);
   if(!S.active)continue;
   if(S.hub)S.hub.visible=d<160;
   const animate=!paused();
   for(const a of S.agents){
    const near=Math.hypot(a.x-pos[0],a.z-pos[2])<120;
    a.mesh.visible=d<170;
    const nd=Math.hypot(a.x-pos[0],a.z-pos[2]);a.label.visible=near&&nd<19;if(a.label.visible){const ls=Math.max(.85,Math.min(1.75,nd*.12));a.label.scale.set(ls,ls*.36/1.75,1);}
    if(!near||!animate){continue;}
    if(a.walking){
     const dx=a.tx-a.x,dz=a.tz-a.z,dd=Math.hypot(dx,dz);
     if(dd<.35){a.walking=false;a.idle=1.6+(rand(Math.round(a.x),Math.round(a.z),61)%40)/10;}
     else{const sp=a.def.speed*dt,nx=a.x+dx/dd*sp,nz=a.z+dz/dd*sp;
      if(soc.id!=='ancestral'&&height(Math.round(nx),Math.round(nz))<20){a.walking=false;a.idle=.9;}
      else{a.x=nx;a.z=nz;const ny=groundY(soc,a.x,a.z);a.y+=(ny-a.y)*Math.min(1,dt*8);a.yaw=Math.atan2(dx,dz);
      const t=now/1000*7+a.def.phase;a.mesh.userData.legL.rotation.x=Math.sin(t)*.55;a.mesh.userData.legR.rotation.x=-Math.sin(t)*.55;a.mesh.userData.armL.rotation.x=-Math.sin(t)*.4;a.mesh.userData.armR.rotation.x=Math.sin(t)*.4;a.mesh.position.y=a.y+Math.abs(Math.sin(t))*.04;}}
    }else{
     a.idle-=dt;a.mesh.userData.legL.rotation.x*=.8;a.mesh.userData.legR.rotation.x*=.8;a.mesh.userData.armL.rotation.x*=.8;a.mesh.userData.armR.rotation.x*=.8;
     if(a.idle<=0){
      const ang=(rand(Math.round(a.x*7),Math.round(a.z*3),62)%628)/100,rad=3+(rand(Math.round(a.z),Math.round(a.x),63)%Math.max(4,Math.floor(soc.radius-4)));
      const tx=Math.round(soc.seat[0]+Math.cos(ang)*rad),tz=Math.round(soc.seat[1]+Math.sin(ang)*rad);
      const ny=groundY(soc,tx,tz);if(soc.id==='ancestral'?Math.abs(ny-a.y)<=1.6&&!get(tx,Math.floor(ny),tz):height(tx,tz)>=20&&Math.abs(ny-a.y)<=3){a.tx=tx;a.tz=tz;a.walking=true;}else a.idle=.6;
     }
    }
    a.mesh.position.set(a.x,a.y,a.z);a.mesh.rotation.y=a.yaw;
   }
  }
 }

 function onRelic(x,z,r){
  // Relics pulled from ground near a society's place earn their goodwill (once per relic id).
  if(r&&r.ruin==='capital'){const S=st.ancestral;S.rep+=1;S.relics=(S.relics||0)+1;return;}
  let best=null,bd=900;for(const soc of SOCIETIES){const d=Math.hypot(soc.seat[0]-x,soc.seat[1]-z);if(d<bd){bd=d;best=soc;}}
  if(best){st[best.id].rep+=1;st[best.id].relics=(st[best.id].relics||0)+1;toast(best.name+' will hear of this: standing rises.',3000);}
  save();
 }
 function onSeedChange(){for(const soc of SOCIETIES)despawn(soc);}
 function init(){
  loadState(loadedSave);
  const b=$('societyBtn');if(b)b.onclick=()=>{renderPanel();openPanel('society');};
  addEventListener('keydown',e=>{
   if(!playing||e.repeat)return;
   if(e.code==='KeyK'&&!paused()){renderPanel();openPanel('society');}
   if($('dialogue').classList.contains('on')&&/^Digit[1-9]$/.test(e.code)){const bs=$('dlgChoices').querySelectorAll('button');const i=+e.code[5]-1;if(bs[i])bs[i].click();}
  });
  for(const soc of SOCIETIES)if(distToPoint(soc.seat[0],soc.seat[1])<175){spawn(soc);}
  const d=$('dialogue');if(d){const x=d.querySelector('[data-close]');if(x)x.onclick=()=>{dlg=null;closePanels();};}
  return true;
 }
 return {init,update,nearestNPC,talkTo,onRelic,onSeedChange,renderPanel,codexHTML,makeHumanoid,guidanceText,
  SOCIETIES,st,RANK,population,projectOf,get active(){return SOCIETIES.filter(s=>st[s.id].active).length;},_test:{st,talkTo}};
})();
