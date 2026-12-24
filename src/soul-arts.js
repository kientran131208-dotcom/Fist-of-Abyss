// A confirmed blow, an accepted skill or a dodge can release a soul.
// Secondary damage only goes through hurtEnemy, never back through these hooks.
const soulArts=[
  {name:"Dragon Breath",cue:"Switch hands 3 times in a combo",desc:"An ice dragon breathes mist along your punch, freezing a line of enemies and dealing 34 damage.",limit:3},
  {name:"Triple Flame Fist",event:"skill",cue:"Use your school skill",desc:"Three magma fists slam down in turn. Each deals 23 area damage and burns enemies."},
  {name:"Eclipse",event:"evade",cue:"Perfect dodge",desc:"Open a black hole that pulls enemies in and explodes for 56 damage. Gain 18 Rage."},
  {name:"Ice Armor",cue:"First hit taken in each room",desc:"Block all damage from that hit and freeze nearby enemies."},
  {name:"Bull Demon Stomp",cue:"Land 5 hits",desc:"A stomp deals 48 area damage, launches enemies and deals 42 boss guard damage.",limit:5},
  {name:"Bloodfeathers",cue:"Land 4 hits",desc:"Four feathers hunt the weakest visible enemy. Each deals 10 damage and drains 2 HP.",limit:4},
  {name:"Snow Fan",event:"skill",cue:"Use your school skill",desc:"Hit a wide cone in front of you for 39 damage and freeze the group.",times:[.22]},
  {name:"Twin Slash",limit:3,cue:"Land 3 hits",desc:"Two crossing slashes track your target. Each deals 18 area damage and 9 guard damage.",times:[.14,.34]},
  {name:"Moon Scythe",event:"evade",cue:"Perfect dodge",desc:"Sweep around your dodge point for 52 damage. Heal 4 HP per target, up to 12 HP.",times:[.32]},
  {name:"Fox Spirit",event:"evade",cue:"Perfect dodge",desc:"A fox rushes the weakest visible enemy for 61 damage and freezes it. Gain at least 0.65s of invulnerability.",times:[.31]},
  {name:"Fire Wheel",event:"skill",cue:"Use your school skill",desc:"Throw three homing darts at visible enemies. Each deals 21 damage and burns.",times:[.24,.43,.62]},
  {name:"Soul Taker",limit:4,cue:"Land 4 hits",desc:"Drain 40 HP from the weakest enemy. Execute regular enemies at 25% HP or less. Deal 64 damage to bosses. Heal 5 HP on hit.",times:[.33]},
  {name:"Twin Tusks",limit:5,cue:"Land 5 hits",desc:"Ice tusks erupt for 47 damage, launch enemies and deal 38 boss guard damage.",times:[.29]},
  {name:"Twin Dragons",limit:4,cue:"Land 4 hits",desc:"Two streams of flame close in one after the other. Each deals 22 area damage and burns.",times:[.2,.44]},
  {name:"Venom Fang",limit:3,cue:"Land 3 hits",desc:"Bite for 11 damage per tick over 4 ticks. Venom slows movement by 40%.",times:[.12,.51,.9,1.29]},
  {name:"Ice Mace",event:"skill",cue:"Use your school skill",desc:"Slam the target area for 56 damage, stun enemies and deal 55 boss guard damage.",times:[.37]},
  {name:"Fire Star",event:"evade",cue:"Perfect dodge",desc:"A meteor hits the nearest enemy for 66 area damage, knockback and burn.",times:[.48]},
  {name:"Silk Snare",event:"skill",cue:"Use your school skill",desc:"A web pulls enemies in, clears shots, then roots them for 43 damage.",times:[.57]}
];
const sealPair=(i,k=0)=>wildZone(i)?[12+2*i+12*k,13+2*i+12*k]:[6*k+i,6*k+i+3];
const sealRegion=id=>id>=18?3+Math.floor((id-18)%12/2):id%3;
const sealLord=id=>lords[sealRegion(id)][id>=18?Math.floor((id-18)/12):Math.floor(id/6)];
const soulCasts=[];
const sealBadges=[];
let sealNotice=null;
const trialPool={marks:[],charge:Array(soulArts.length).fill(0)};
const soulPool=()=>training?trialPool:voyage;
const hasSoul=id=>soulPool()?.marks.includes(id);
function soulEvent(event,t){
  const pool=soulPool();
  if(!pool)return;
  for(const id of pool.marks)if(soulArts[id].event===event)invokeSoul(id,t);
}
function resetSoulArts(){
  soulCasts.length=0;sealNotice=null;
  player.iceWard=!!hasSoul(3)&&!room.cleared;
  if(training)trialPool.charge.fill(0);
  else if(voyage)voyage.charge[0]=0;
  paintVoyageHud();
}
function wardSoul(){
  if(!player.iceWard)return false;
  player.iceWard=false;
  player.invulnerable=.75;
  invokeSoul(3,player);
  paintVoyageHud();
  return true;
}
function soulBlow(t,swap,dx,dy){
  let dirty=false;
  const pool=soulPool();
  for(const id of pool.marks){
    const limit=soulArts[id].limit;
    if(!limit)continue;
    if(id===0&&!swap){
      if(!player.chainTime)pool.charge[id]=0;
    }else if(++pool.charge[id]>=limit){
      pool.charge[id]=0;
      invokeSoul(id,t,dx,dy);
    }
    dirty=true;
  }
  if(dirty)paintVoyageHud();
}
function soulPrey(){
  return foesInSight().filter(t=>!t.pendingDefeat).sort((a,b)=>a.hp-b.hp)[0];
}
function invokeSoul(id,t,dx=player.fx,dy=player.fy){
  const cast={id,t,x:t.x,y:t.y,sx:player.x,sy:player.y,dx,dy,age:0,beat:0,
    times:soulArts[id].times||[[.26],[.24,.48,.72],[.58],[.1],[.32],[.28,.39,.50,.61]][id]};
  if(id===5||id===9||id===11)cast.t=soulPrey();
  if(id===9)player.invulnerable=Math.max(player.invulnerable,.65);
  if(id===16)cast.t=foesInSight()[0];
  if(id>=30)prepareInheritance(cast);else if(id>=18)prepareWildSeal(cast);else if(id>=6)prepareSealCast(cast);
  if(id===2)addRage(18);
  soulCasts.push(cast);
  if(!sealNotice||sealNotice.age>.13)sealNotice={age:0,ids:[id]};
  else if(!sealNotice.ids.includes(id))sealNotice.ids.push(id);
  const def=sealLord(id);
  burst(player.x,player.y-12,def.ink,9,64);
  sound([337,124,497][id%3],.29,.054,"triangle",id%3===1?47:988);
  status("Soul Seal · "+soulArts[id].name);
}
function releaseSoul(c){
  const {id,x,y,sx,sy,dx,dy}=c,def=sealLord(id),ink=def.ink;
  const targets=(r)=>around(c,r).filter(t=>!t.pendingDefeat);
  if(id>=30)releaseInheritance(c,def,targets);else if(id>=18)releaseWildSeal(c,def,targets);
  else if(id>=6){
    releaseSeal(c,def,targets);
  }else if(id===0){
    for(let i=0;i<6;i++){
      const a=sx+dx*(18+i*16),b=sy+dy*(18+i*16);
      if(!clearLine(room,sx,sy,a,b))break;
      bloomAt(a,b,1,34+i*7,ink,0,.022*i);
    }
    for(const t of around({x:sx,y:sy},116)){
      const u=t.x-sx,v=t.y-sy,d=u*dx+v*dy;
      if(t.pendingDefeat||d<0||Math.abs(u*dy-v*dx)>14+d*.32)continue;
      hurtEnemy(t,34,ink);
      if(t.hp&&!t.rite)freeze(t);
    }
  }else if(id===1){
    for(const t of targets(36)){
      hurtEnemy(t,23,ink);
      if(!t.rite)ignite(t,3);
    }
    bloomAt(x,y,0,86,ink,1);impact(x,y,"ember",35,.32);
  }else if(id===2){
    for(const t of targets(88))hurtEnemy(t,56,ink);
    bloomAt(x,y,3,140,ink,2);
  }else if(id===3){
    for(const t of targets(82))freeze(t);
    impact(x,y,"frost",80,.48);
    bloomAt(x,y,1,119,ink,2);
  }else if(id===4){
    for(const t of targets(62)){
      const [u,v]=norm(t.x-x||dx,t.y-y||dy);
      hurtEnemy(t,48,ink);
      if(!t.rite){recoil(t,u,v,237,24);breakGuard(t,42)}
    }
    bloomAt(x,y,0,135,ink,2);impact(x,y,"quake",62,.38);
  }else{
    if(!c.t?.hp||c.t.pendingDefeat)return;
    hurtEnemy(c.t,10,ink);
    player.hp=Math.min(player.maxHp,player.hp+2);
    bloomAt(x,y-9,3,52,ink,0);
  }
  burst(x,y-7,def.rim,id===5?4:13,78);
  if(id===4||id===2||id===12||id===15||id===16){
    heavySound(true,1.07);
    if(!motionReduced){hitStop=Math.max(hitStop,.048);shake=Math.max(shake,.19)}
  }else sound(id===1?135:912,.14,.044,"triangle",id===1?35:410);
}
function tickSoulArts(dt){
  const pool=soulPool();
  if(!pool)return;
  if(sealNotice&&(sealNotice.age+=dt)>1.04)sealNotice=null;
  if(!player.chainTime&&pool.charge[0]){
    pool.charge[0]=0;paintVoyageHud();
  }
  for(let i=soulCasts.length-1;i>=0;i--){
    const c=soulCasts[i];
    c.age+=dt;
    if(c.age>c.times.at(-1)+.22){soulCasts.splice(i,1);continue}
    if(c.beat===c.times.length)continue;
    if(c.id>=6)trackSeal(c,dt);
    if(c.id===2){
      for(const t of around(c,88)){
        if(t.kind==="boss"||t.pendingDefeat)continue;
        t.vx=clamp((c.x-t.x)*7,-216,216);t.vy=clamp((c.y-t.y)*7,-216,216);
        stunEnemy(t,.09);
      }
    }
    if(c.id===1||c.id===4||c.id===5){
      if(c.id===5)c.t=soulPrey();
      if(c.id===1&&!c.t?.hp)c.t=foesInSight()[0];
      if(c.t?.hp){c.x=c.t.x;c.y=c.t.y}
    }
    if(c.age<c.times[c.beat])continue;
    releaseSoul(c);
    c.beat++;
    if(c.id===1)c.t=foesInSight()[0];
    if(currentRite())return;
  }
}
function drawSoulArts(){
  if(player.iceWard){
    const {x,y}=player;
    pixelOval(x,y,13,5,"#78f6ffaa");
    for(let i=0;i<3;i++){
      const a=ambient*2+i*2.0944;
      gleam(x+14*Math.cos(a),y-7+6*Math.sin(a),2,"#bdffff");
    }
  }
  for(const c of soulCasts){
    const {id,sx,sy,x,y,dx,times,age}=c,def=sealLord(id),ink=def.ink;
    const end=times.at(-1),fade=Math.min(1,age*10,Math.max(0,(end+.22-age)/.22));
    if(id>=30){drawInheritance(c,def,fade);continue}
    if(id>=18){drawWildSeal(c,def,fade);continue}
    if(id>=6){drawSealCast(c,def,fade);continue}
    const sign=dx<0?-1:1,slam=id===1||id===4;
    const k=slam?Math.min(1,(age-(times[c.beat-1]||0))/.24):Math.min(1,age/end);
    ctx.save();
    ctx.globalAlpha=fade;
    const ox=slam?x:sx-sign*15,oy=(slam?y:sy)-10;
    glow(ox,oy-20,46,ink,.34);
    if(!motionReduced){
      ctx.save();
      ctx.globalAlpha*=.68;
      ctx.translate(ox,oy-6*Math.sin(Math.PI*k));
      ctx.scale(.82,.82);
      paintFoe(def.id,16+(slam?15:10)+Math.min(4,Math.floor(k*5)),0,0,sign);
      ctx.restore();
    }
    if(id===2&&age<end){
      const r=84*(1-k)+7;
      pixelOval(x,y,23,11,def.dark+"aa",true);
      pixelOval(x,y,r,r*.56,ink);
      for(let i=0;i<10;i++){
        const a=i*.628+age*8;
        gleam(x+Math.cos(a)*r,y+Math.sin(a)*r*.56,2,def.rim);
      }
    }else if(slam&&age<end){
      pixelOval(x,y,13+k*20,6+k*10,def.rim);
      for(let i=-1;i<=1;i++){
        const v=y-75*(1-k)-6,u=x+i*13;
        pixelLine([[u+i*6,v-19],[u,v]],ink,4);
        pixelLine([[u+i*6,v-13],[u,v]],def.rim,2);
      }
    }else if(id===5&&age<end){
      times.forEach((t,i)=>{
        const p=1-(t-age)/.28;
        if(p<0||p>=1)return;
        const ux=sx+(x-sx)*p+(i%2?1:-1)*22*Math.sin(p*Math.PI);
        const uy=sy+(y-sy)*p-13-42*Math.sin(p*Math.PI);
        const u=(i%2?1:-1)*6;
        pixelLine([[ux+u,uy-9],[ux,uy],[ux,uy+3]],ink,4);
        pixelLine([[ux+u,uy-9],[ux,uy+4]],"#ffefde",1);
      });
    }else if(id===0&&age<end){
      for(let j=-1;j<=1;j++){
        const d=12+73*k;
        gleam(sx+dx*d-j*c.dy*d*.26,sy+c.dy*d+j*dx*d*.26-8,4,def.rim);
      }
    }
    ctx.restore();
  }
}
