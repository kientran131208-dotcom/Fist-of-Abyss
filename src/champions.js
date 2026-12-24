// Pairs follow the biome IDs. Each technique specifies how it commits,
// warning time, reach, body travel, jump height and its pose sequence.
// A and D are the loaded poses, B and E the two reach drawings, F the
// return to guard. C lets a caster pull in its arms before releasing.
const eliteKeys={A:7,D:25,B:26,E:8,F:27,C:24};
function technique(name,style,wind,range,drive,lift,poses){
  return {name,style,wind,range,drive,lift,poses:[...poses].map(k=>eliteKeys[k])};
}
function sentinel(name,type,ink,h,mass,hover,first,second){
  return {name,type,ink,h,mass,hover,rim:"#fff1ad",moves:[technique(...first),technique(...second)]};
}
const champions=[
 sentinel("Snowfang","frost","#80ebff",39,1.7,0,
  ["Ice Lance","rush",.84,142,4,3,"ADBF"],["Quake Tusks","slam",.94,46,6,10,"DAEF"]),
 sentinel("Winter Wraith","frost","#acfaff",47,.75,5,
  ["Chilling Cry","fan",.78,168,7,6,"ADBF"],["Briar Mist","mark",.91,154,2,15,"ADCF"]),
 sentinel("Magma Shell","ember","#ff9d38",37,1.65,0,
  ["Lava Roll","rush",.91,162,2,6,"ADBF"],["Fault Splitter","slam",.82,50,3,16,"DAEF"]),
 sentinel("Fire Drake","ember","#ff673e",36,.95,0,
  ["Lava Spit","fan",.72,161,6,2,"ADBF"],["Ember Pool","mark",.86,130,-5,8,"DAEF"]),
 sentinel("Hell Butcher","void","#ff6145",48,1.8,0,
  ["Soul Cleaver","slam",.93,51,9,13,"ADBF"],["Hunting Blade","rush",.75,109,6,4,"DABF"]),
 sentinel("Cyclops Bat","void","#d38aff",37,.7,7,
  ["Death Ray","fan",.85,181,-7,8,"ADBF"],["Abyssal Eye","mark",.89,143,2,17,"DAEF"]),
 sentinel("Bamboo Giant","frost","#b1ed68",49,1.7,0,
  ["Twin Hammers","slam",.94,47,5,9,"DABF"],["Bamboo Spikes","mark",.82,144,7,3,"ADBF"]),
 sentinel("Crane Dancer","frost","#ffebcd",46,.82,0,
  ["Flying Kick","rush",.69,126,7,17,"ADBF"],["Spirit Feathers","fan",.77,155,-6,15,"DABF"]),
 sentinel("Shark Boxer","frost","#6edfef",45,1.35,0,
  ["Wave Splitter","rush",.73,110,9,5,"ADBF"],["Tidal Hook","slam",.8,44,7,8,"DAEF"]),
 sentinel("Inkfiend","void","#d785ff",41,1,3,
  ["Ink Vortex","mark",.84,145,3,11,"ADBF"],["Tentacle Barrage","fan",.8,162,-4,6,"DAEF"]),
 sentinel("Sandworm","ember","#ffca64",43,1.42,0,
  ["Sand Bite","rush",.9,122,5,14,"ADBF"],["Bursting Dunes","mark",.83,138,6,11,"DABF"]),
 sentinel("Jackal Priest","void","#ffd966",47,.93,0,
  ["Tomb Triangle","mark",.94,152,4,7,"ADBF"],["Eclipse","fan",.81,169,6,3,"DAEF"]),
 sentinel("Iron Hand","ember","#ffc06c",47,1.8,0,
  ["Pile Driver","slam",.96,54,10,6,"ADBF"],["Piston Punch","rush",.78,99,9,1,"DABF"]),
 sentinel("Clockwork Wasp","ember","#ffcf46",34,.68,8,
  ["Piercing Sting","rush",.65,144,6,10,"ADBF"],["Hour Hand","fan",.79,150,-8,9,"DAEF"]),
 sentinel("Red Ronin","void","#ff8294",47,1.04,0,
  ["Flash Cut","rush",.74,155,7,2,"ADBF"],["Petal Slash","slam",.82,52,6,9,"DAEF"]),
 sentinel("Umbrella Fiend","void","#ff8fd1",43,.76,2,
  ["Soul Lick","rush",.78,96,10,12,"ADBF"],["Petal Rain","mark",.89,163,-2,17,"DAEF"]),
 sentinel("Nebula Stag","frost","#84dfff",46,1.25,0,
  ["Meteor Antlers","rush",.8,162,6,9,"ADBF"],["Stardust Trail","fan",.84,153,4,12,"DABF"]),
 sentinel("Star Mage","void","#cd9aff",47,.78,6,
  ["Five Stars","mark",.97,170,2,14,"ADBF"],["Twin Orbit","fan",.83,175,-5,10,"DAEF"])
];
function prepareSentinels(){
  const atlas=$("#sentinels"),rects=/* ELITE_RECTS */[];
  champions.forEach((d,i)=>{
    const id=d.key="sentinel"+i;
    const cells=rects[i].map(c=>{wildTextures.set(c,atlas);return c});
    // Left contact, passing, opposite contact. Flyers beat their wings
    // on their own clock rather than accumulating ground distance.
    const steps=i===13?[6,7,1,8,2,0]:i===5?[6,0,2,8,1,7]:
      d.hover?[6,1,7,2,8,0]:[1,8,0,7,2,6];
    foeCells[id]=[...steps,0,3,4,5,5,3,0,3,4,5,1,0,2,3,4,5,6,7,8,9,10,11].map(k=>cells[k]);
    rivalHeights[id]=d.h;
    enemyGaits[id]=gait(18+6*d.mass,d.hover?[0,1,3,4,3,1]:[0,1,2,0,1,2],d.hover?[]:[0,3],d.mass,d.hover);
    enemyActions[id]=action([6,.4,7],[8,.66,6],4,5,2);
    mobBook[id]={name:d.name,hp:Math.round(94+44*d.mass),damage:Math.round(10+3*d.mass),
      speed:62-14*d.mass,radius:Math.round(8+2*d.mass),wind:.8,reach:d.moves[0].range};
  });
}
function rollChampion(cell,c,asura){
  const rng=randomizer(cell.seed^0x3dc90b27);
  if(rng()*100>=c.elite+(asura?10:0))return;
  const form=cell.biome*2+Math.floor(rng()*2);
  const slot=form%2?cell.nextWave.length-1:1;
  const loot=randomizer(cell.seed^0x51ab2381);
  let reward=null;
  if(loot()<.55){
    const pool=spiritTypes.filter(k=>k!==cell.reward);
    const type=pool[Math.floor(loot()*pool.length)];
    const rank=Math.max(1,Math.min(3,1+lootTier(c,loot(),"fight")));
    reward={kind:"glove",type,rank,fromChampion:true};
  }
  cell.champion={form,slot,reward};
}
function awakenChampion(a,roll){
  a.champion={...champions[roll.form],form:roll.form,move:0,cast:null,reward:roll.reward};
  a.kind=a.champion.key;
  Object.assign(a,training?mobBook[a.kind]:stageStats(a.kind,mobBook[a.kind],dungeon.curve));
  a.maxHp=a.hp;a.recovering=.72;
}
function championDefeat(a){
  const d=a.champion,item=d.reward;
  d.cast=null;
  burst(a.x,a.y-12,d.rim,18,58);
  if(!item)return;
  d.reward=null;
  const drop={...item,x:clamp(a.x,52,398),y:clamp(a.y,74,215)};
  placeDrop(room,drop);room.drops.push(drop);
  burst(drop.x,drop.y-6,ranks[drop.rank].color,18,54);
  status("Elite dropped a glove "+ranks[drop.rank].name);
}
function championAim(a,d){
  const m=d.moves[d.move],angle=Math.atan2(a.fy,a.fx);
  const s=d.cast={...m,age:0,angle,side:1,x:player.x,y:player.y,move:d.move};
  if(m.style==="rush"){
    s.x=a.x;s.y=a.y;
    for(let k=3;k<m.range+14;k+=3){
      const x=a.x+k*a.fx,y=a.y+k*a.fy;
      if(x<41||x>409||y<60||y>229||inObstacle(room,x,y,a.radius+1))break;
      s.x=x;s.y=y;
    }
  }
  if(m.style==="slam"){s.x=a.x;s.y=a.y}
  d.move=1-d.move;
  status(d.name+" · "+s.name);
}
function releaseChampion(a,d,s){
  const shot=(count,span,delay=0,offset=0,speed=139)=>{
    for(let i=0;i<count;i++){
      const r=s.angle+offset+span*(i/Math.max(1,count-1)-.5);
      shots.push({x:a.x,y:a.y,vx:speed*Math.cos(r),vy:speed*Math.sin(r),life:2.55,
        damage:a.damage,type:d.type,delay,muzzle:.13,elite:d.form,heading:r});
    }
  };
  // Local offsets follow the direction locked at the start of the tell.
  const mark=(forward,side,r,t,element=d.type)=>{
    const x=s.x+forward*Math.cos(s.angle)-side*Math.sin(s.angle);
    const y=s.y+forward*Math.sin(s.angle)+side*Math.cos(s.angle);
    if(openLane(x,y))circleDanger(x,y,r,t,element,a.damage,d.form);
  };
  const ring=(n,dist,r,delay,step=0)=>{
    for(let j=0;j<n;j++)mark(dist*Math.cos(j*TAU/n),dist*Math.sin(j*TAU/n),r,delay+j*step,"frost");
  };
  if(s.style==="slam"){
    sentinelFX.pop(d.form,a.x,a.y,s.range,s.angle);
    if(Math.hypot(a.x-player.x,(a.y-player.y)/.76)<s.range+3&&clearLine(room,a.x,a.y,player.x,player.y))
      damagePlayer(a.damage,a.x,a.y);
  }
  switch(d.form){
    case 0:if(s.move)for(const j of [-1,1])mark(48,j*22,21,.48);break;
    case 1:if(!s.move){shot(5,1.44);shot(4,1.08,.23)}
      else for(let j=-2;j<=2;j++)mark(0,30*j,18,.32+.14*Math.abs(j));break;
    case 2:if(s.move)for(let j=0;j<5;j++)mark(61*Math.cos(j*TAU/5),50*Math.sin(j*TAU/5),21,.62);break;
    case 3:if(!s.move)for(let j=-2;j<=2;j++)shot(1,0,.085*(j+2),j*.18,155);
      else {mark(0,0,32,.38);mark(-39,0,25,.69);mark(-78,0,20,.96)}break;
    case 4:if(!s.move){mark(60,0,25,.42,"ember");mark(98,0,23,.62,"ember")}break;
    case 5:if(!s.move)for(let j=0;j<4;j++)shot(1,0,.13*j,0,193);
      else mark(0,0,38,.86);break;
    case 6:if(!s.move){mark(32,30,23,.49);mark(32,-30,23,.69)}
      else for(let j=-2;j<=2;j++)mark(31*j,11*(j%2),20,.3+.13*(j+2));break;
    case 7:if(s.move){shot(3,.84);shot(2,.42,.21,0,188)}break;
    case 8:if(s.move){shot(5,2.3);mark(49,0,24,.55)}break;
    case 9:if(!s.move){mark(0,0,27,.78);ring(4,42,17,.35,.09)}
      else for(let j=0;j<3;j++)shot(2,1.25-.45*j,j*.18);break;
    case 10:if(s.move)for(let j=-1;j<=1;j++)mark(j*32,j*23,26,.38+.22*(j+1));break;
    case 11:if(!s.move){ring(3,36,24,.44);mark(0,0,26,.85)}
      else {shot(9,TAU*8/9);shot(1,0,.31,0,175)}break;
    case 12:if(!s.move){mark(0,0,54,.68);shot(2,Math.PI)}break;
    case 13:if(s.move)for(let j=0;j<3;j++)shot(3,TAU*2/3,.15*j,.42*j,167);break;
    case 14:if(s.move){shot(4,1.6);shot(4,1.6,.26,Math.PI)}break;
    case 15:if(s.move)for(let j=0;j<5;j++)mark(18*(j%2),29*(j-2),20,.37+.12*j,"ember");break;
    case 16:if(s.move){shot(4,1.86);shot(3,1.24,.18,0,182)}break;
    case 17:if(!s.move){ring(5,46,19,.37,.07);mark(0,0,27,.89)}
      else {shot(6,TAU*5/6);shot(6,TAU*5/6,.24,Math.PI/6,111)}break;
  }
  burst(a.x,a.y-15,d.ink,9,36);
}
function updateChampion(a,dt){
  const d=a.champion,s=d.cast;
  if(a.air||a.bowling>0){d.cast=null;return}
  if(!s){
    [a.fx,a.fy]=norm(player.x-a.x,player.y-a.y);
    if(Math.abs(a.fx)>.1)a.face=Math.sign(a.fx);
    const range=d.moves[d.move].range;
    const gap=distance(a,player),clear=clearLine(room,a.x,a.y,player.x,player.y);
    if(!a.recovering&&clear&&gap<=range)championAim(a,d);
    else if(!clear||gap>range*.87)moveEnemy(a,dt,false);
    else if(range>130&&gap<60)moveEnemy(a,dt,true);
    return;
  }
  const prev=s.age;
  s.age+=dt;
  if(s.age<s.wind)return;
  if(prev<s.wind)releaseChampion(a,d,s);
  const t=s.age-s.wind;
  if(s.style==="rush"&&t<.31){
    const duration=d.form===14?.155:.22+.05*d.mass;
    // Integrate the eased path over this frame, including the fraction
    // of the first frame after windup completes.
    const prevP=smooth(unit((t-dt)/duration)),p=smooth(unit(t/duration));
    const k=prevP<1?(p-prevP)/(1-prevP):0;
    position(a,a.x+(s.x-a.x)*k,a.y+(s.y-a.y)*k);
    sentinelFX.trail(a,s);
    if(!s.landed&&p>=1){s.landed=true;sentinelFX.pop(d.form,a.x,a.y,23,s.angle,.32)}
    if(!s.hit&&distance(a,player)<22&&clearLine(room,a.x,a.y,player.x,player.y)){
      s.hit=true;damagePlayer(a.damage,a.x,a.y);
    }
    if(d.form===2&&t>(s.nextCoal||0)){circleDanger(a.x,a.y,16,.58,d.type,a.damage,d.form);s.nextCoal=t+.095}
  }
  if(t>.45){d.cast=null;a.recovering=.94+.17*d.mass}
}
function championPose(a,state){
  const s=a.champion.cast,p=Math.min(1,s.age/s.wind),t=unit((s.age-s.wind)/.45);
  const rush=s.style==="rush",slam=s.style==="slam",fan=s.style==="fan";
  const [load,coil,swing,back]=s.poses;
  const end=rush&&a.champion.form!==14?.63:fan?.48:.32;
  // Stay planted while winding up. Transfer weight over the last 95ms,
  // then brake into the recovery instead of snapping straight to idle.
  if(p<1){
    state.key=p<.12?6:p<.26?24:p<.54?load:p<.87?coil:swing;
  }else if(t<end){
    state.key=t<end*.53?8:26;
    if(a.champion.form===5)state.key=8;
    if(a.champion.form===2)state.key=Math.floor(t*11)%2?8:26;
    if(a.champion.form===14&&t<end*.6)state.key=26;
  }else{
    const q=(t-end)/(1-end);
    state.key=q<.56?back:q<.82?24:6;
  }
  const arc=rush?Math.sin(Math.PI*unit((s.age-s.wind+.13)/.47)):
    slam?Math.sin(Math.PI*unit((p-.28)/.72)):smooth(p)*(1-smooth(t));
  const plant=-a.champion.mass*3*smooth(unit(p/.81));
  const strike=ramp(s.age-s.wind,-.103,.046);
  const drive=lerp(plant,s.drive,strike)*(1-ramp(t,.19,1));
  return [drive,a.champion.hover+s.lift*arc];
}
function drawChampionAim(a){
  const d=a.champion,s=d.cast;
  if(!s||s.age>=s.wind||a.frozen||a.stun>0)return;
  const k=s.age/s.wind,c=k>.75?"#ffed98":d.ink;
  sentinelFX.prime(a,s,k);
  if(s.style==="slam"||s.style==="mark"){
    const {x,y}=s,r=s.style==="slam"?s.range:24;
    pixelOval(x,y,r,r*.76,d.ink+"37",true);
    pixelOval(x,y,r,r*.76,c);pixelOval(x,y,r*k,r*.76*k,c);
  }else if(s.style==="rush"){
    const x=Math.sin(s.angle)*19,y=-Math.cos(s.angle)*19;
    shape(ctx,[[a.x+x,a.y+y],[a.x-x,a.y-y],[s.x-x,s.y-y],[s.x+x,s.y+y]],d.ink+"48");
    for(const b of [-1,1])pixelLine([[a.x+x*b,a.y+y*b],[s.x+x*b,s.y+y*b]],c);
    pixelOval(s.x,s.y,19,14,c);
  }
}
function championBar(a,x,y,height){
  const top=Math.max(5,y-height-7);
  box(ctx,x-16,top-1,32,5,"#28102a");
  box(ctx,x-15,top,30,3,"#65323e");
  box(ctx,x-15,top,Math.ceil(30*a.hp/a.maxHp),3,"#ffcb51");
}
