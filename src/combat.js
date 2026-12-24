// Combat opportunities are local to a single room. Neither a paused game
// nor a hit-stop consumes the next input window.
const rankTiers=["D","C","B","A","S","SS","SSS"];
const tierColors=["#d4dbff","#61deff","#61fcd0","#ffcc52","#ff9d39","#ff678d","#ffef7a"];
function resetTempo(){
  player.style=player.heat=player.slowWorld=player.flare=0;
  player.chase=player.pursuit=player.echo=null;
  explosions.length=0;
}
function raiseStyle(n){
  player.style=Math.min(18,player.style+n);
  player.heat=2.65;player.flare=.23;
}
const grade=()=>Math.min(6,Math.floor(player.style/3));
function breakGuard(t,amount){
  if(t.kind!=="boss"||!t.hp||t.broken>0)return;
  if(t.braced>0)amount*=.25;
  t.pressure=Math.min(100,(t.pressure||0)+amount*(learned("breaker")?1.5:1)*(hasFavor("pressure")?1.25:1));
  if(t.pressure<100)return;
  listenBlessing("break",t);
  t.breakTime=training?1.68:voyage?.asura?.8:1.03;
  t.broken=t.breakTime;t.windup=t.anim=0;t.pressure=0;t.charge=t.cast=t.spellCast=t.follow=null;
  t.braced=training?0:2.5;
  t.recovering=training?1.92:t.breakTime+.12;t.moving=false;
  if(learned("blood"))player.hp=Math.min(player.maxHp,player.hp+8);
  raiseStyle(3);
  bloomAt(t.x,t.y,1,124,"#87efff",2);
  sound(130,.36,.13,"sawtooth",26);
  status("Guard break · Boss stunned · Damage ×1.35");
}
function perfectStep(){
  listenBlessing("evade");
  if(player.hero===1)player.dashCooldown=0;
  player.slowWorld=.51;
  player.attackCooldown=0;
  addRage(learned("swift")?36:14);raiseStyle(3);
  soulEvent("evade",player);
  bloomAt(player.x,player.y,3,73,"#66f9ff",1);
  sound(1090,.43,.076,"sine",276);
  status("Perfect dodge · Time slowed · Strike to summon a clone");
}
function shadowCounter(t,side,dx,dy){
  const ink=gloves[player[side]].color;
  const f=player.echo={side,dx,dy,ink,t,left:.37,x:player.x,y:player.y};
  schedule(.14,()=>{
    if(!t.hp||player.echo!==f||distance(player,t)>118||!clearLine(room,player.x,player.y,t.x,t.y))return;
    hurtEnemy(t,17,ink);
    breakGuard(t,22);
    bloomAt(t.x,t.y,3,74,ink,1);
    hitStop=Math.max(hitStop,.041);
    heavySound(false,.81);
  });
}
function offerPursuit(t,side,time=.63){
  if(!t.hp||t.kind==="boss"||t.pendingDefeat)return;
  player.chase={target:t,side:side==="left"?"right":"left",time};
}
function tryPursuit(side){
  const q=player.chase;
  if(!q||q.target.hp<=0||q.target.pendingDefeat||player.pursuit||player.dashTime>0)return false;
  if(q.side!==side&&!q.buttons?.includes(side==="left"?"J":"K"))return false;
  const t=q.target,d=distance(t,player);
  if(d>139||!freeRun(player,t,Math.min(player.radius,t.radius)))return false;
  const inFlight=player.hero===5&&player.air&&gloveLinks.primed?.side!==side&&gloveLinks.primed?.target===t;
  player.pursuit={side,t,age:0,x:player.x,y:player.y,inFlight};
  player.chase=player.flight=bufferedAttack=null;
  player.attackCooldown=player.anim=0;
  player.invulnerable=Math.max(.21,player.invulnerable);
  if(!inFlight)player.air=null;
  burst(player.x,player.y-7,gloves[player[side]].color,8,73);
  sound(516,.16,.055,"triangle",58);
  return true;
}
function pursuitStep(dt){
  const f=player.pursuit,{t,side}=f;
  f.age+=dt;
  if(!t.hp||f.age>.275||!clearLine(room,player.x,player.y,t.x,t.y,3)){
    player.pursuit=null;player.air=null;return;
  }
  const [dx,dy]=norm(t.x-player.x,t.y-player.y);
  player.fx=dx;player.fy=dy;
  if(!motionReduced)ghosts.push({kind:"player",state:movingPose(player),x:player.x,y:player.y-elevation(player),left:player.left,right:player.right,life:.16});
  const start=distance(t,player);
  const amount=Math.min(Math.max(0,start-17),dt*776);
  position(player,player.x+dx*amount,player.y+dy*amount);
  player.stride+=amount;player.moving=true;
  const d=distance(player,t);
  if(d>23||f.age<.052)return;
  player.pursuit=null;
  player.moving=false;
  player.attackCooldown=0;
  const z=elevation(t);
  if(z>6&&(!f.inFlight||!player.air))player.air={height:z*.79,total:.32,time:.16,color:gloves[player[side]].color};
  attack(side,t);
}
function tempoStep(dt){
  for(const a of ["heat","flare","slowWorld"])player[a]=Math.max(0,player[a]-dt);
  if(!player.heat)player.style=0;
  if(player.echo&&(player.echo.left-=dt)<=0)player.echo=null;
  if(player.chase&&((player.chase.time-=dt)<=0||!player.chase.target.hp))player.chase=null;
}
function handleBlow(t,type,side,dx,dy,juggle,chasing){
  if(hasFavor("spirit"))addRage(3);
  listenBlessing("punch",t,side);
  if(chasing)listenBlessing("pursuit",t);
  const swap=!!(player.chainTime>0&&player.lastHand&&player.lastHand!==side);
  const counter=player.counterTime>0;
  raiseStyle(1+Number(swap)+Number(juggle)+2*Number(chasing||counter));
  if(grade()>=4){
    player.attackCooldown*=.8;
    if(player.style===12)sound(392,.29,.064,"triangle",1175);
  }
  if(counter)shadowCounter(t,side,dx,dy);
  breakGuard(t,(counter?32:swap?20:12)*(player.hero===2?2:1));
  const color=gloves[type].color;
  if(counter||juggle||chasing||grade()>=4){
    bloomAt(t.x,t.y,affinity(type),chasing?91:counter?82:60,color,1);
  }
  if(learned("thunder")||learned("echo"))schedule(.075,()=>triggerArt(t,swap));
  if(soulPool())soulBlow(t,swap,dx,dy);
  return swap;
}
function wallBreak(t){
  listenBlessing("wall",t);
  const side=t.launchSide||player.lastHand||"left";
  const ink=gloves[player[side]].color;
  bloomAt(t.x,t.y,affinity(player[side]),99,ink,2);
  if(learned("meteor"))artSplash(t,24,52,0,"#ffa748");
  raiseStyle(2);
  if(t.hp&&!t.pendingDefeat){stunEnemy(t,.62);offerPursuit(t,side,.68)}
  hitStop=Math.max(hitStop,motionReduced?.018:.063);
  heavySound(true,1.06);
}
