// Constant world sizes for idle, locomotion and combat.
const petGaits=[
  {size:46,hover:9,period:1.45},
  {size:44,hover:14,period:.62},
  {size:39,stride:15,lift:.85,reach:22},
  {size:42,stride:21,lift:2.7,reach:40},
  {size:39,stride:20,lift:2.1,reach:36},
  {size:40,stride:21,lift:2.5,reach:40},
  {size:37,stride:18,lift:1.5,reach:36},
  {size:43,hover:14,period:.50},
  {size:41,stride:21,lift:2.3,reach:36}
];
const followerFrames=[];
function prepareFollowers(){
  preparePetSkeletons();
  for(const [index,frames] of guardianSprites.entries()){
    const size=petGaits[index].size*2;
    followerFrames.push(frames.map(frame=>{
      // Sample once at screen resolution to keep fine scales and feather edges.
      const tile=document.createElement("canvas");
      tile.width=tile.height=size;
      const g=tile.getContext("2d");
      g.imageSmoothingQuality="high";g.drawImage(frame,0,0,size,size);
      const pixels=g.getImageData(0,0,size,size);
      let foot=0;
      for(let y=0;y<size;y++){
        let solid=0;
        for(let x=0;x<size;x++){
          const a=(y*size+x)*4+3;
          if(pixels.data[a]<40)pixels.data[a]=0;
          if(pixels.data[a]>145)solid++;
        }
        if(solid>=3)foot=y+1;
      }
      g.putImageData(pixels,0,0);
      return {tile,foot:foot/2};
    }));
  }
}
const followerRadius=6;
// Pick a point behind the actual direction of travel. If it falls inside
// masonry, search the two flanks before trying the far side of the fighter.
function petSlot(p){
  const [u,v]=norm(p.dx,p.dy);
  const x=-u*39-v*16,y=-v*32+u*8;
  for(const a of [0,.65,-.65,1.28,-1.28,2,-2,Math.PI]){
    const c=Math.cos(a),s=Math.sin(a);
    const dest={x:player.x+x*c-y*s,y:player.y+x*s+y*c};
    if(freeRun(player,dest,followerRadius))return dest;
  }
  return {x:player.x,y:player.y};
}
function placePet(arrival=false){
  const s=player.blessing;
  if(!s.def)return;
  const p=s.pet={dx:player.fx<0?-1:1,dy:0,face:1,pace:0,prevX:player.x,prevY:player.y,
    time:0,speed:0,rest:0,stepX:1,stepY:0,run:0,amount:0,phase:0,wing:0,turn:0,recover:0,
    stride:petGaits[s.index].stride||0,arrival:arrival?.41:0};
  Object.assign(p,petSlot(p));
  p.face=p.x>player.x?-1:1;
  if(arrival){
    burst(p.x,p.y-12,s.def.color,16,46);
    ripples.push({x:p.x,y:p.y,life:.33,total:.33,radius:26,color:s.def.color});
  }
}
function petWaypoint(p,goal){
  if(freeRun(p,goal,followerRadius))return goal;
  let best=null,cost=Infinity;
  for(const n of approachRoutes(p,followerRadius)){
    const score=n.cost+distance(n,goal);
    if(score<cost&&freeRun(n,goal,followerRadius)){best=n;cost=score}
  }
  while(best?.via?.via)best=best.via;
  return best||p;
}
function petDestination(p,vx,vy){
  // A loose leash leaves the pet's feet alone during taps and short reversals.
  // Step aside only if the fighter is about to walk through the companion.
  const r=followerRadius;
  if(!freeRun(p,player,r)){
    p.yieldTo=null;
    return petWaypoint(p,player);
  }
  const dist=distance(p,player);
  if(dist>39)p.yieldTo=null;
  if(p.yieldTo){
    if(distance(p,p.yieldTo)>1&&freeRun(p,p.yieldTo,r))return p.yieldTo;
    p.yieldTo=null;
  }
  if(dist<25){
    const [dx,dy]=norm(vx,vy);
    const walking=dx||dy;
    const angle=walking?Math.atan2(dy,dx):Math.atan2(p.y-player.y,p.x-player.x);
    const side=(p.x-player.x)*dy-(p.y-player.y)*dx>0?-1:1;
    for(const shift of (walking?[1.36,-1.36,1.96,-1.96,Math.PI]:[0,.78,-.78,1.57,-1.57,Math.PI])){
      const a=angle+shift*side;
      const candidate={x:player.x+Math.cos(a)*35,y:player.y+Math.sin(a)*33};
      if(freeRun(p,candidate,r)&&freeRun(player,candidate,r)){
        p.yieldTo=candidate;
        return candidate;
      }
    }
  }
  // A small lateral offset keeps a vertically trailing pet clear of the hero.
  const across=p.x-player.x;
  if(dist>35&&Math.abs(across)<22){
    const side=Math.abs(across)>2?Math.sign(across):-p.face;
    const offset=Math.max(18,Math.abs(across));
    const target={x:player.x+side*offset,y:player.y+Math.sign(p.y-player.y)*Math.sqrt(38*38-offset*offset)};
    if(freeRun(p,target,r)&&freeRun(player,target,r))return target;
  }
  if(dist<=37||(dist<=41&&p.speed<1))return p;
  const scale=1-37/dist;
  return {x:lerp(p.x,player.x,scale),y:lerp(p.y,player.y,scale)};
}
function advanceGait(p,gait,dx,dy,dt){
  const d=Math.hypot(dx,dy),speed=d/dt;
  if(d>.001){
    p.stepX=lerp(p.stepX,dx/d,1-Math.exp(-dt*20));
    p.stepY=lerp(p.stepY,dy/d,1-Math.exp(-dt*20));
    // A tiny lateral wobble while walking north or south must not mirror a sprite.
    const dir=Math.sign(dx);
    if(p.yieldTo||dir===p.face||Math.abs(dx)<d*.26)p.turn=0;
    else if((p.turn+=Math.abs(dx))>2.5){p.face=dir;p.turn=0}
  }
  p.rest=speed<6?p.rest+dt:0;
  if(p.rest>.24&&Math.abs(player.x-p.x)>10)p.face=Math.sign(player.x-p.x);
  const k=1-Math.exp(-dt*16);
  p.amount=lerp(p.amount,ramp(speed,1.5,34),k);
  p.run=lerp(p.run,ramp(speed,38,123),k);
  if(gait.period){
    if(!motionReduced||speed>5)p.wing=(p.wing+dt*(1+.24*p.amount)/gait.period)%1;
  }else{
    const stride=gait.stride*(1+.70*p.run);
    p.stride=Math.max(stride,speed/4.6);
    p.phase=(p.phase+d/p.stride)%1;
  }
  p.pace+=d;
}
function followPet(dt){
  const s=player.blessing;
  if(!s.def||dt<=0)return;
  if(!s.pet)placePet();
  const p=s.pet;
  p.time+=dt;
  p.arrival=Math.max(0,p.arrival-dt);
  const vx=player.x-p.prevX,vy=player.y-p.prevY;
  p.prevX=player.x;p.prevY=player.y;
  if(s.cast&&attackWithPet(s,p,dt))return;
  if(p.attack){
    p.recover=.165;
    p.lastLift=p.attack.z;p.attack=null;p.yieldTo=null;
    p.amount=p.run=p.turn=0;
    p.phase=0;
  }
  p.recover=Math.max(0,p.recover-dt);
  const goal=petDestination(p,vx,vy);
  const gap=distance(p,goal);
  const target=Math.min(248,gap*8.2);
  // Smooth the speed change using elapsed time, even on a slow frame.
  const accel=1-Math.exp(-dt*25);
  p.speed=lerp(p.speed,target,accel);
  const travel=gap<.12?0:Math.min(gap,dt*p.speed);
  let dx=0,dy=0;
  if(travel>0){
    dx=(goal.x-p.x)*travel/gap;dy=(goal.y-p.y)*travel/gap;
    p.x+=dx;p.y+=dy;
  }else p.speed=0;
  advanceGait(p,petGaits[s.index],dx,dy,dt);
}
// Reserve one approach for the whole leap. Compare projected positions so
// the pet can strike from a clear flank even when the hero is in melee.
function petApproach(p,t,id,sign){
  const high=id==="flame",lift=high?33:id==="crow"?13:id==="long"?10:0;
  const radius=t.kind==="boss"?33:24,reach=high?68:radius;
  const turns=high?[0,-.51,.51,-.92,.92]:[0,-.78,.78,-1.32,1.32,2,-2,Math.PI];
  let best=null,lowest=Infinity;
  const crowd=[player,...activeEnemies()];
  for(const a of turns){
    if(id==="long"&&Math.abs(a)>Math.PI/2)continue;
    const dx=-sign*Math.round(Math.cos(a)*reach),dy=Math.round(Math.sin(a)*(high?34:radius+6));
    const aim={x:t.x+dx,y:t.y+dy};
    if(!freeRun(t,aim,followerRadius))continue;
    const center=aim.y-lift-14;
    let score=distance(p,aim)*.16+Math.abs(a)*3;
    if(!freeRun(p,aim,followerRadius))score+=15;
    for(const actor of crowd){
      const boss=actor.kind==="boss",h=boss?32:19;
      const sep=Math.hypot(aim.x-actor.x,center-(actor.y-elevation(actor)-h));
      score+=Math.max(0,(boss?44:34)-sep)*(actor===player?4:actor===t?1:1.75);
    }
    if(score<lowest){lowest=score;best={dx,dy,face:dx>0?-1:1}}
  }
  return best;
}
// Drive the same follower to its attack mark. Only the area of effect changes
// size. Contact times come from the combat timeline, including multi-hits.
function attackWithPet(s,p,dt){
  const f=s.cast,id=s.def.id,age=f.age,last=f.events.at(-1);
  const after=age-last;
  if(after>(id==="long"?.19:.135))return false;
  const victim=f.target?.hp?f.target:f;
  const t=id==="shell"||id==="light"?player:victim;
  const n=Math.min(f.events.length-1,f.beat);
  const sign=id==="fox"&&n===1?-f.sign:f.sign;
  const start=n===0?0:f.events[n-1];
  const phase=unit((age-start)/(f.events[n]-start));
  const speedPhase=unit(age/f.events[0]);
  let x=t.x-sign*17,y=t.y+2,z=0,pose=phase<.25?0:phase<.55?1:3;
  const jump=Math.sin(Math.PI*phase);
  switch(id){
    case "long":
      pose=phase<.32?1:phase<.58?2:phase<.8?3:4;z=10+12*jump;
      if(after>0){
        const [dx,dy]=norm(f.x-f.origin.x||sign*.1,f.y-f.origin.y);
        const travel=fanOut(after/.22)*58;
        x=f.x-sign*17+dx*travel;y=f.y+dy*travel;
      }
      break;
    case "flame":
      x=t.x-sign*(40+Math.sin(age*12)*10);y=t.y-4;
      z=15+17*ramp(age,0,.2)+7*jump;pose=phase<.35?1:phase<.69?2:3;
      break;
    case "shell":
      x=t.x+sign*32;y=t.y+6;z=jump*4;
      pose=phase<.28?1:phase<.9?2:3;break;
    case "bolt":
      z=jump*24;pose=phase<.24?0:phase<.55?2:3;break;
    case "fox":
      x=t.x-sign*19;y=t.y+5;z=jump*(13+n*4);
      pose=phase<.25?1:phase<.84?3:4;
      break;
    case "ice":
      z=jump*23;pose=phase<.24?2:phase<.96?3:4;break;
    case "stone":
      y=t.y+5;z=jump*36;pose=phase<.2?1:phase<.76?2:phase<1?3:4;break;
    case "crow":
      x=t.x-sign*11;z=13+28*jump;pose=phase<.34?2:phase<.92?3:4;break;
    case "light":
      x=t.x-sign*34;y=t.y+5;z=jump*5;
      pose=phase<.4?1:2;break;
  }
  let face=sign;
  if(id!=="shell"&&id!=="light"){
    const lane=id==="fox"?n:0;
    if(f.lane!==lane||f.aim!==f.target){
      f.lane=lane;f.aim=f.target;
      f.slot=petApproach(p,t,id,sign);
    }
    if(f.slot){
      // Ease out of the flank as the dragon flies through its victim.
      const mix=id==="long"&&after>0?1-ramp(after,0,.16):1;
      face=f.slot.face;
      x=lerp(x,t.x+f.slot.dx,mix);
      y=lerp(y,t.y+f.slot.dy,mix);
    }
  }
  const desired={x,y};
  if(!legalFoot(x,y,followerRadius)||!freeRun(t,desired,followerRadius)){
    desired.x=t.x;desired.y=t.y;
  }
  const goal=petWaypoint(p,desired);
  const remain=Math.max(dt,f.events[n]-age+dt);
  const arrival=(id==="flame"||id==="shell"||id==="light")&&speedPhase>=1;
  const ratio=arrival?1-Math.exp(-dt*21):Math.min(1,dt/remain*(.55+1.6*phase));
  const travel=Math.min(distance(p,goal),ratio*(distance(p,goal)+distance(goal,desired)));
  const [dx,dy]=norm(goal.x-p.x,goal.y-p.y);
  p.x+=dx*travel;p.y+=dy*travel;
  p.face=face;p.attack={pose,z};
  p.speed=0;p.rest=0;
  return true;
}
function drawPet(){
  const s=player.blessing,p=s.pet;
  if(!p)return;
  const gait=petGaits[s.index],flying=gait.period!==undefined;
  const size=gait.size;
  let z=flying?gait.hover:0;
  if(p.attack)z=p.attack.z;
  else if(!motionReduced&&flying)z+=Math.sin(p.wing*TAU)*2.15;
  if(!p.attack&&p.recover>0)z=lerp(z,p.lastLift,ramp(p.recover,0,.165));
  const charged=!s.cd&&s.n>0&&s.n===s.def.max-1;
  const c=s.def.color;
  ctx.save();
  ctx.globalAlpha=(distance(p,player)<20?.63:1)*(ultimate?.62:1);
  ellipse(p.x,p.y+1,flying?10:12,3.2,"#080417a6");
  glow(p.x,p.y-z-11,charged?29:21,c,charged?.39:.19);
  if(charged||p.arrival>0){
    pixelOval(p.x,p.y,14,4,c);
    if(!motionReduced)for(let i=0;i<5;i++){
      const a=i*TAU/5+p.time*2.7;
      const h=(p.time*1.26+i*.31)%1;
      box(ctx,p.x+Math.cos(a)*15,p.y+Math.sin(a)*4-18*h,1.5,1.5,c);
    }
  }
  // Align to the canvas' physical pixels, preserving half-unit motion.
  ctx.translate(Math.round(p.x*2)/2,Math.round((p.y-z)*2)/2);ctx.scale(p.face,1);
  if(p.attack){
    const sprite=followerFrames[s.index][p.attack.pose];
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sprite.tile,-size/2,flying?-size*.79:-sprite.foot,size,size);
  }else{
    ctx.scale(size/128,size/128);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality="low";
    if(flying)drawFlier(s.index,p,p.amount);
    else drawWalker(s.index,p,p.amount);
  }
  ctx.restore();
}
