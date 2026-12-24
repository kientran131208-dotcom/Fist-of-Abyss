// Combat time is suspended only after a confirmed contact. The UI, Escape
// and the input buffer still run on the wall clock during those frames.
const curios={
  fuse:{name:"Fuse Bomb",color:"#ff9944",reach:41,cool:.42,desc:"Plants a bomb that explodes after 1.15s. Switch hands to trigger a stronger blast."},
  maw:{name:"Hungry Maw",color:"#ff5268",reach:38,cool:.47,desc:"Bites harder at 35% HP or less. Kills restore 5 HP."},
  slime:{name:"Slime",color:"#30f9c4",reach:52,cool:.46,desc:"Bounces off two nearby enemies and returns to the first."},
  voodoo:{name:"Voodoo Doll",color:"#ffb5be",reach:45,cool:.4,desc:"Stitches a curse. Strike with the other hand to hurt the whole group."},
  hourglass:{name:"Hourglass",color:"#ffd273",reach:48,cool:.46,desc:"After 0.9s, rewinds the enemy to the mark and repeats the hit."},
  dice:{name:"Lucky Die",color:"#ff8884",reach:40,cool:.44,desc:"Roll to boost damage. Switching to this glove always rolls a six."},
  thorn:{name:"Flytrap",color:"#b6ef4a",reach:53,cool:.49,desc:"Roots and poisons for three ticks. The other hand detonates the bud."},
  mirror:{name:"Broken Mirror",color:"#94edff",reach:43,cool:.46,desc:"Reflects nearby shots for 0.6s. Each one hits back."},
  magnet:{name:"Magnet",color:"#ff6355",reach:50,cool:.48,desc:"Pulls enemies together. Switch hands to reverse polarity and scatter them."},
  kraken:{name:"Tentacle",color:"#e28aff",reach:68,cool:.52,desc:"Pulls enemies close and pins them for a launcher."},
  saw:{name:"Steel Saw",color:"#ffca40",reach:40,cool:.5,desc:"Deals three hits of guard damage. Dash in to add two hits."},
  wraith:{name:"Wraith",color:"#73ffab",reach:47,cool:.43,desc:"Summons a delayed spirit punch. Switch hands for an extra shadow."}
};
const specialGear={
  phoenix:{name:"Phoenix",color:"#ff7592",reach:39,cool:.47,desc:"A rising uppercut burns and launches enemies."},
  gravity:{name:"Black Hole",color:"#df86ff",reach:53,cool:.57,desc:"Pulls enemies into the center, then explodes."},
  tiger:{name:"White Tiger",color:"#65ffdd",reach:58,cool:.4,desc:"Pounces and claws three times."},
  rocket:{name:"Rocket",color:"#ff8751",reach:39,cool:.5,desc:"Sends enemies flying. They explode on impact."},
  solar:{name:"Solar",color:"#ffdb64",reach:39,cool:.37,desc:"Every third hit calls a beam and restores 6 HP."},
  shark:{name:"Shark",color:"#53cdff",reach:56,cool:.48,desc:"Summons a shark that tears through a line of enemies."},
  ...curios
};
const spiritTypes=Object.keys(specialGear);
const fxTracks=[],timedMoves=[];
let hitStop=0,camKick=null;
let training=false,practiceWave=0;
function clearBattle() {
  gloveLinks.reset();
  resetTempo();
  resetPatronRoom();
  stopUltimate();
  hitStop=0;camKick=null;shake=0;
  timedMoves.length=fxTracks.length=0;
  player.air=null;player.flight=null;player.suns=0;player.reflect=0;
}
function visual(kind,x,y,duration,params={}) {
  const event={kind,x,y,total:duration,life:duration,...params};
  fxTracks.push(event);
  return event;
}
function schedule(delay,run) {timedMoves.push({delay,run})}
function advanceMoves(dt) {
  for(let i=timedMoves.length-1;i>=0;i--){
    const task=timedMoves[i];
    task.delay-=dt;
    if (task.delay<=0) {
      timedMoves.splice(i,1);
      task.run();
    }
  }
  if (player.air) fall(player,dt);
  if (player.flight) {
    const f=player.flight;
    const d=Math.min(dt,f.time)*f.speed;
    f.time-=dt;
    if (!motionReduced) ghosts.push({x:player.x,y:player.y-elevation(player),kind:"player",state:movingPose(player),left:player.left,right:player.right,anim:player.anim,punchSide:player.punchSide,life:.11});
    if (position(player,player.x+f.dx*d,player.y+f.dy*d) || f.time<=0) player.flight=null;
  }
}
function elevation(a) {
  if(a.kick)return a.kick.z;
  if(a===player && ultimate)return ultimate.lift;
  if(a===player&&duetFighting.get())return duetFighting.get().lift;
  if (!a.air) return 0;
  const p=clamp(a.air.time/a.air.total,0,1);
  return 4*a.air.height*p*(1-p);
}
function toss(a,height,duration,color) {
  if (a.kind==="boss" || a.hp<=0) return;
  a.air={height:Math.min(height,Math.max(6,a.y-39)),total:duration,time:duration,color};
  if (a!==player) {
    stunEnemy(a,duration);
    a.reel=null;
  }
}
function fall(a,dt) {
  const f=a.air;
  f.time-=dt;
  if(f.time<=0) {
    a.air=null;
    if(a!==player)a.landing=.129;
    ripples.push({x:a.x,y:a.y,life:.19,total:.19,radius:14,color:f.color});
    burst(a.x,a.y,f.color,6,31);
    if(a!==player && f.height>=24) sound(97,.11,.06,"triangle",44);
  }
}
function recoil(a,dx,dy,speed,lift=0,hang=.31) {
  if(a.hp<=0) return;
  if(!a.stagger||a.stagger.age>.033)enemyHit(a,dx,dy,speed>109||lift>10);
  else if(speed>109||lift>10)a.stagger.heavy=true;
  a.hitX=dx;a.hitY=dy;
  if(a.kind==="boss")return;
  a.reel=null;
  const mass=a.kind==="brute"?.72:1;
  throwEnemy(a,dx,dy,speed*mass,0);
  if(lift && !a.frozen)toss(a,lift*mass,hang,"#ffdc8c");
}
function heavySound(heavy,force) {
  sound(heavy?163:203,heavy?.205:.115,force*.17,"sine",heavy?31:48);
  sound(heavy?86:126,.073,.053*force,"triangle",42);
  if(!soundOn || !audio)return;
  try{
    const n=Math.ceil(audio.sampleRate*(heavy?.112:.064));
    const noise=audio.createBuffer(1,n,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<n;i++) samples[i]=(Math.random()*2-1)*(1-i/n)**3;
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=noise;filter.type="lowpass";
    filter.frequency.setValueAtTime(heavy?4100:6300,audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(270,audio.currentTime+n/audio.sampleRate);
    gain.gain.value=.27*force;
    src.connect(filter).connect(gain).connect(audio.destination);
    src.start();
  } catch {}
}
function contact(target,dx,dy,type,heavy,extra=false) {
  if(!extra) {
    addRage((player.chainTime>0 && player.lastHand && player.lastHand!==player.punchSide ? 20:16)+(learned("rage")?5:0));
    player.lastHand=player.punchSide;
  } else addRage(3);
  const color=gloves[type].color;
  const x=target.x,y=target.y-16-elevation(target);
  const duration=extra?.022:heavy?.078:.048;
  hitStop=Math.max(hitStop,motionReduced?duration*.55:duration);
  camKick={life:.135,dx,dy,power:extra?1.1:heavy?3.8:2};
  visual("hit",x,y,heavy?.29:.21,{dx,dy,color,heavy});
  if(!extra && !player.counterTime && grade()<4) bloomAt(target.x,target.y,affinity(type),heavy?51:36,color,0);
  burst(x,y,color,heavy?6:3,heavy?82:55);
  heavySound(heavy,extra?.52:1);
  enemyHit(target,dx,dy,heavy);
  target.hitX=dx;target.hitY=dy;
}
function endBlow(a,color) {
  if(ultimate)return;
  bloomAt(a.x,a.y,affinity(player[player.punchSide]),a.kind==="boss"?153:71,color,2);
  const [dx,dy]=norm(a.x-player.x,a.y-player.y);
  const boss=a.kind==="boss";
  visual("ko",a.x,a.y,boss?.63:.32,{dx,dy,alt:elevation(a),base:frameOf(a),color,boss});
}
function blowUp(enemy) {
  const blast=enemy.rocket;
  if (!blast)return;
  enemy.rocket=null;
  const {x,y}=enemy;
  impact(x,y,"ember",44,.45);
  visual("hit",x,y-14,.24,{dx:enemy.hitX||1,dy:enemy.hitY||0,color:"#ff6e24",heavy:true});
  for(const t of around(enemy,42)) {
    hurtEnemy(t,t===enemy?blast:Math.round(blast*.85),"#ffba5f");
    if(t!==enemy) {
      const [dx,dy]=norm(t.x-x,t.y-y);
      recoil(t,dx,dy,124,13);
    }
  }
  heavySound(true,1);shake=.22;
}
function spiritAttack(type,enemy,dx,dy,scaled,side) {
  const x=enemy.x,y=enemy.y;
  const ox=player.x,oy=player.y;
  const color=gloves[type].color;
  const hit=(t,base)=>hurtEnemy(t,scaled(base),color);
  const spirit=(duration,extra={})=>visual(type,x,y,duration,{dx,dy,color,ox,oy,...extra});
  if(type==="phoenix") {
    spirit(.56);
    toss(player,26,.39,color);
    player.invulnerable=Math.max(player.invulnerable,.19);
    player.flight={dx,dy,speed:Math.max(0,Math.min(distance(player,enemy)-14,13))/.12,time:.12};
    for(const t of around(enemy,31)){
      hit(t,t===enemy?27:15);
      ignite(t,scaled(3));
      recoil(t,dx,dy,50,39,.63);
    }
    impact(x,y,"ember",32,.41);
    sound(197,.34,.075,"sawtooth",864);
    status("Phoenix · Switch hands while the enemy is airborne!");
  } else if (type==="gravity") {
    spirit(.59);
    hit(enemy,17);
    const well={x,y};
    for(const t of around(well,76)){
      if(t.kind==="boss")continue;
      t.reel={x,y,time:.34,stop:6};
      t.vx=t.vy=t.bowling=0;
      stunEnemy(t,.41);
    }
    schedule(.37,()=>{
      for(const t of around(well,48)){
        const [u,v]=norm(t.x-x || dx*.01,t.y-y || dy*.01);
        hit(t,24);recoil(t,u,v,104,20,.37);
      }
      impact(x,y,"void",47,.41);heavySound(true,.9);shake=.16;
    });
    sound(521,.4,.08,"triangle",44);
    status("Black Hole · Pull enemies into the blast");
  } else if(type==="tiger"){
    spirit(.42);
    player.flight={dx,dy,time:.107,speed:Math.max(0,distance(player,enemy)-13)/.107};
    player.invulnerable=Math.max(player.invulnerable,.12);
    hit(enemy,12);
    stunEnemy(enemy,.29);
    for (const k of [1,2]) schedule(.083*k,()=>{
      if(enemy.hp<=0 || distance(player,enemy)>66 || !clearLine(room,player.x,player.y,enemy.x,enemy.y))return;
      contact(enemy,dx,dy,type,false,true);
      player.punchSide=side;player.anim=.156;
      hit(enemy,k===1?9:15);
      if(k===2)recoil(enemy,dx,dy,136,12,.24);
    });
    sound(540,.16,.055,"sawtooth",119);
    status("White Tiger · Triple claw");
  } else if(type==="rocket"){
    spirit(.47);
    const power=scaled(32+shatter(enemy));
    const bonus=scaled(17);
    if(enemy.kind==="boss") {
      hit(enemy,39);impact(x,y,"ember",42,.43);
    } else {
      if(enemy.hp<=power)enemy.pendingDefeat=true;
      if(enemy.hp>1)hurtEnemy(enemy,Math.min(enemy.hp-1,power),color);
      enemy.rocket=bonus;
      toss(enemy,20,.46,color);
      throwEnemy(enemy,dx,dy,316,.61);
      schedule(.49,()=>{if(enemy.rocket===bonus)blowUp(enemy)});
    }
    sound(280,.21,.084,"sawtooth",51);
    status("Rocket · Smash enemies into walls to detonate!");
  } else if(type==="solar"){
    player.suns=(player.suns+1)%3;
    const nova=player.suns===0;
    spirit(nova?.62:.27,{nova});
    if(nova) {
      player.hp=Math.min(player.maxHp,player.hp+6);
      for(const t of around(enemy,60)){
        hit(t,t===enemy?53:31);
        const [u,v]=t===enemy?[dx,dy]:norm(t.x-x,t.y-y);
        recoil(t,u,v,172,19,.37);
      }
      impact(x,y,"spark",55,.52);
      sound(275,.4,.07,"triangle",1180);
      status("Eclipse · Solar burst · +6 HP");
    } else {
      hit(enemy,20);recoil(enemy,dx,dy,45);
      sound(320+player.suns*80,.185,.078,"triangle",910);
      status("Solar · Gathering light "+player.suns+" / 3");
    }
  } else if(type==="shark") {
    let len=0;
    for(let i=2;i<=128;i+=2){
      const u=ox+i*dx,v=oy+i*dy;
      if(inObstacle(room,u,v) || u<bounds.left || u>bounds.right || v<bounds.top || v>bounds.bottom)break;
      len=i;
    }
    spirit(.54,{len});
    const bite=t=>{
      const bonus=t.chill?shatter(t):0;
      hit(t,(t===enemy?30:23)+bonus);
      recoil(t,dx,dy,117,17,.32);
      burst(t.x,t.y-5,"#8cfaff",13,84);
    };
    bite(enemy);
    const bitten=new Set([enemy]);
    for(let n=1;n<=10;n++)schedule(n*.036,()=>{
      const distanceAlong=len*n/10;
      for(const t of activeEnemies()){
        const u=t.x-ox,v=t.y-oy;
        if(bitten.has(t)||Math.abs(u*dy-v*dx)>18+t.radius || Math.abs(u*dx+v*dy-distanceAlong)>14 ||
           !clearLine(room,ox,oy,t.x,t.y))continue;
        bitten.add(t);bite(t);
      }
    });
    sound(121,.29,.074,"triangle",440);
    status("Shark · Pierces lines and shatters ice");
  }
}
