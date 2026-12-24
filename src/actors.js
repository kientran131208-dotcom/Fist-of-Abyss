// Each row in foeAtlas has a six-key stride (0–5), load, rise and
// extension (6–8), flinch, flight and landing (9–11), plus the original
// guard, alternate wind-up, reach and recovery (12–15).
const foeAtlas=$("#foeAtlas");
function prepareActors(){
  const icons={};
  for(const [i,name] of spiritTypes.slice(0,6).entries())icons[name]=cellsBySheet.arsenal[Math.floor(i/3)][i%3];
  Object.assign(itemFrames,icons);
  cacheFrames($("#arsenal"),icons);
}
function foeSheet(base,cell){
  if(wildTextures.has(cell))return wildTextures.get(cell);
  if(rivalHeights[base])return strideTextures.has(cell)?strideAtlas:rivalAtlas;
  return enemyActions[base]?foeAtlas:evolvedArt;
}
// The same flinch or launch drawing can be visible for many frames. Apply
// the hit tint once at the sprite's native resolution, away from the arena.
const litFoes=[new WeakMap(),new WeakMap()];
function litFoe(src,cell,strong){
  const cache=litFoes[Number(strong)];
  if(cache.has(cell))return cache.get(cell);
  const [u,v,w,h]=cell,c=document.createElement("canvas");
  c.width=w;c.height=h;
  const g=c.getContext("2d");
  g.filter=strong?"brightness(1.72) saturate(.66)":"brightness(1.21)";
  g.drawImage(src,u,v,w,h,0,0,w,h);cache.set(cell,c);
  return c;
}
function paintFoe(base,key,x,y,sign,flash=0,edge=false,surface=ctx){
  const [u,v,w,h,anchor]=foeCells[base][key];
  surface.save();
  surface.translate(Math.round(x*2)/2,Math.round(y*2)/2);
  if(sign<0)surface.scale(-1,1);
  const src=foeSheet(base,foeCells[base][key]);
  surface.imageSmoothingEnabled=false;
  if(edge)paintEdge(foeCells[base][key],src,u,v,w,h,anchor/2,-h/2);
  if(flash>0)surface.drawImage(litFoe(src,foeCells[base][key],flash>.086),anchor/2,-h/2,w/2,h/2);
  else surface.drawImage(src,u,v,w,h,anchor/2,-h/2,w/2,h/2);
  surface.restore();
}

// Step length, vertical displacement for each drawing, contact phases,
// resistance to impact. Light beasts bound, heavy monsters plant and push.
function gait(span,rise,feet,weight,hover=0){
  return {span,rise,feet,weight,hover};
}
const enemyGaits={
  brawler0:gait(22,[0,0,2,1,0,2],[0,4],1),
  brawler1:gait(24,[1,0,2,1,0,2],[1,4],1.14),
  brawler2:gait(21,[0,0,2,2,0,1],[1,4],.95),
  runner0:gait(33,[0,0,3,5,1,0],[0,4],.74),
  runner1:gait(31,[0,0,3,6,1,1],[1,4],.84),
  runner2:gait(35,[0,1,3,6,3,0],[0,5],.72),
  spitter0:gait(21,[0,1,3,1,0,2],[0,4],.88),
  spitter1:gait(23,[0,0,2,3,0,1],[1,4],.95),
  spitter2:gait(25,[0,1,2,3,1,0],[],.85,3),
  brute0:gait(30,[0,1,2,0,0,1],[0,3],1.65),
  brute1:gait(31,[0,0,3,1,0,2],[0,4],1.83),
  brute2:gait(29,[0,1,3,0,0,2],[0,3],1.61),
  shardling0:gait(24,[0,2,4,2,0,1],[],.68,4),
  cinder1:gait(24,[0,0,3,8,4,0],[1,5],.64),
  harpy2:gait(25,[0,1,3,2,1,0],[],.72,5),
  king:gait(39,[0,0,2,2,0,2],[1,4],2.18),
  bull:gait(37,[0,1,3,0,0,3],[0,3],2.42),
  queen:gait(36,[0,1,3,4,2,1],[],1.48,6)
};
// Timed anticipation and release. Each entry switches the silhouette at
// a fraction of the actual warning or recovery, independent of frame rate.
function action(wind,finish,load,drive,arc=0){
  return {wind,finish,load,drive,arc};
}
const enemyActions={
  brawler0:action([6,.27,13,.6,7,.92,14],[8,.37,14,.63,6,.9,12],3,5),
  brawler1:action([0,.17,6,.43,13,.69,7],[8,.43,14,.72,6,.92,12],4,6,4),
  brawler2:action([6,.25,7,.53,13,.89,14],[8,.31,14,.59,3,.81,6],3,6),
  runner0:action([0,.18,6,.47,13,.68,7,.86,2],[8,.27,14,.54,4,.76,6],3,3,6),
  runner1:action([6,.2,7,.52,13,.8,2,.94,3],[14,.32,8,.55,4,.79,6],4,4,7),
  runner2:action([0,.21,6,.5,13,.75,2,.9,3],[8,.38,14,.61,5,.88,6],4,4,5),
  spitter0:action([6,.22,12,.45,7,.72,13],[14,.28,8,.55,6,.82,12],2,3),
  spitter1:action([0,.18,6,.38,13,.76,7],[8,.37,14,.57,7,.82,6],3,4),
  spitter2:action([6,.3,7,.59,13,.9,7],[14,.39,8,.69,6,.86,12],2,4),
  brute0:action([6,.22,12,.45,7,.74,13],[14,.34,8,.63,6,.88,12],4,6),
  brute1:action([4,.2,6,.42,13,.71,7],[8,.22,14,.57,11,.79,6],5,7,6),
  brute2:action([6,.29,7,.58,13,.84,7],[14,.31,8,.64,6,.83,4],4,6,3),
  shardling0:action([0,.22,6,.44,13,.72,7],[8,.26,14,.52,6,.8,0],2,4,5),
  cinder1:action([6,.22,13,.44,7,.68,2,.87,8],[11,.27,14,.49,6,.75,12],3,0,19),
  harpy2:action([3,.22,6,.48,7,.72,13],[14,.31,8,.56,6,.79,0],3,5,9),
  king:[
    action([6,.21,12,.42,7,.71,13,.91,7],[8,.28,14,.58,6,.82,12],6,8),
    action([6,.2,7,.44,13,.87,7],[15,.38,11,.64,6,.88,12],3,1,7),
    action([6,.27,12,.48,7,.78,13],[13,.25,7,.52,14,.75,6],3,3,5)
  ],
  bull:[
    action([12,.17,6,.4,7,.61,6,.83,14],[14,.36,8,.63,6,.86,12],6,4),
    action([6,.18,12,.45,7,.69,13],[7,.18,8,.54,14,.79,6],5,6,4),
    action([6,.19,7,.48,13,.9,7],[15,.39,11,.65,6,.88,12],3,1,14)
  ],
  queen:[
    action([16,.19,6,.41,7,.64,13,.89,7],[14,.25,8,.6,6,.8,17],3,7,5),
    action([18,.18,17,.32,16,.55,7,.77,13],[7,.25,13,.48,16,.8,17],3,2,8),
    action([17,.22,16,.39,6,.68,7,.86,8],[15,.24,11,.47,14,.73,6],5,0,13)
  ]
};
function sampleEnemy(keys,q){
  let i=0;
  while(i<keys.length-1&&q>=keys[i+1])i+=2;
  return keys[i];
}
function actorStep(a,travel,backwards=false){
  const base=frameOf(a),m=enemyGaits[base];
  a.lastStep=a.clock;
  const seq=foeMotion.sequences[base];
  const steps=seq?.steps??(a.phase===2&&!a.lord&&!wildZone(room.biome)?5:6);
  const past=Math.floor(a.stride*steps/m.span);
  // Reverse through the current foot plant when backing away from the hero.
  // Keep a positive phase on retreat so frame indices are always valid.
  if(seq&&backwards)a.stride=(a.stride-travel)%m.span;
  else a.stride+=travel;
  if(a.stride<0)a.stride+=m.span;
  const next=Math.floor(a.stride*steps/m.span),phase=next%steps;
  if(next===past||motionReduced||!m.feet.length)return;
  if(seq?phase!==0&&phase!==steps/2:!m.feet.includes(phase))return;
  const heavy=m.weight>1.35;
  const x=a.x+(phase<steps/2?-.58:.58)*a.radius*(a.face||1);
  burst(x,a.y,dungeon.world.light,heavy?4:1,heavy?23:12);
  if(heavy)ripples.push({x,y:a.y,life:.14,total:.14,radius:a.radius*.76,color:dungeon.world.color+"8a"});
}
function enemyHit(a,dx,dy,heavy=false){
  const mass=enemyGaits[frameOf(a)].weight;
  const duration=(heavy?.282:.202)*Math.min(1.15,mass**.21);
  const sign=Math.abs(dx)>.14?-Math.sign(dx):(a.face||1);
  if(!(a.windup>0||a.charge||a.spellCast))a.face=sign;
  a.stagger={age:0,duration,dx,dy,heavy,sign};
}
function tickReaction(a,dt){
  if(a.stagger&&(a.stagger.age+=dt)>=a.stagger.duration)a.stagger=null;
  a.landing=Math.max(0,(a.landing||0)-dt);
}
function combatFrame(a){
  const base=frameOf(a),m=enemyGaits[base],boss=a.kind==="boss",cycle=enemyActions[base];
  const seq=foeMotion.sequences[base];
  const move=boss?cycle?.[a.cast?.spell||0]:cycle;
  const wind=a.windup>0,stagger=a.stagger;
  const q=wind?unit(1-a.windup/a.fullWindup):unit(1-a.anim/(a.swingTime||.24));
  const t=(a.clock||0)+a.id*.337;
  const sign=a.face||(a.fx<-.08?-1:1);
  const state={base,sign,key:6,x:a.x,y:a.y-elevation(a)};
  let lift=m.hover,drive=0;
  const settling=unit(1-(a.clock-(a.lastStep??-1))/.108);
  if(a.charge){
    const stride=a.stride/34;
    state.key=seq?seq.walk[Math.floor(stride*seq.walk.length)%seq.walk.length]:[14,3,4,8,0,2][Math.floor(stride*6)%6];
    lift+=2*Math.sin(stride*TAU)**2;
  }else if(stagger&&(!wind||q<.81)&&(!boss||!wind||stagger.age<.093)){
    const p=unit(stagger.age/stagger.duration);
    const air=a.air||a.bowling>0;
    if(!wind&&!a.spellCast)state.sign=stagger.sign;
    // Follow actual flight time, even if hit-stun ends mid-flight.
    if(seq)state.key=foeMotion.hit(a,seq,p);
    else if(p<.21)state.key=9;
    else if(a.air)state.key=a.air.time/a.air.total>.44?10:15;
    else if(a.bowling>0)state.key=p<.63?10:15;
    else if(a.broken>0||a.landing>.064)state.key=11;
    else if(rivalHeights[base]){
      state.key=p<.51?10:stagger.heavy&&p<.74?11:p<.86?17:6;
    }
    else if(m.hover)state.key=p<.49?10:p<.82?9:6;
    else if(m.weight>1.35)state.key=p<.48?9:p<.77&&stagger.heavy?11:p<.88?6:12;
    else if(a.kind==="runner")state.key=p<.43?9:p<.72?11:p<.88?6:0;
    else state.key=p<.56?(stagger.heavy?10:9):p<.8?(stagger.heavy?11:6):12;
    if(air||a.landing>.064||a.broken>0)lift=0;
    if(!motionReduced){
      const recoil=(stagger.heavy?5:3.25)/m.weight*(.46+.54*ramp(p,0,.23))*(1-ramp(p,.23,.92));
      state.x+=recoil*stagger.dx;state.y+=recoil*stagger.dy;
      if(!air&&stagger.heavy&&m.weight<1.25)lift+=Math.sin(Math.PI*unit(p/.64))*4/m.weight;
    }
  }else if(a.broken>0){
    state.key=a.broken>.27?(seq?.land??11):a.broken>.12?(seq?.fold??9):6;
    lift=0;
  }else if(a.air){
    state.key=a.air.time/a.air.total>.44?10:(seq?.airborne??15);
    lift=0;
  }else if(a.landing>0){
    state.key=a.landing>.064?(seq?.land??11):seq&&a.landing>.025?seq.fold:6;
  }else if(a.bowling>0&&Math.hypot(a.vx,a.vy)>60){
    state.key=a.bowling>.12?(seq?.airborne??15):(seq?.land??11);
  }else if(a.stun>0){
    state.key=a.stun>.17?(seq?.fold??9):6;
  }else if(a.spellCast?.signature){
    bossDuels.pose(a,state);lift=0;
  }else if(a.phase===2&&!a.lord&&!wildZone(room.biome)&&(!seq||a.spellCast||wind||a.anim>0)){
    evolvedPose(a,state,m);
    lift=0;
  }else if(wind||a.anim>0){
    state.key=sampleEnemy(wind?move.wind:move.finish,q);
    if(seq)state.key=foeMotion.strike(a,seq,state.key,q,wind);
    if(wind){
      const release=a.kind==="runner"?.72:a.kind==="brute"?.84:.78;
      drive=-move.load*Math.sin(q*Math.PI)+move.drive*ramp(q,release,1);
      // Settle from the last foot plant as the body shifts back to guard.
      if(!m.hover&&a.lastStep!=null&&a.clock-a.lastStep<.115){
        const step=a.stride/m.span*6,k=Math.floor(step)%6;
        const height=seq?foeMotion.height(seq,step/6%1):lerp(m.rise[k],m.rise[(k+1)%6],smooth(step%1));
        lift+=height*smooth(settling);
      }
      const timing=a.kind==="runner"?.55:a.kind==="cinder"?.7:.43;
      lift+=move.arc*Math.sin(Math.PI*phase(q,timing,1));
    }else{
      // Follow through past contact, then put weight back on the rear foot.
      drive=move.drive*(1+.12*Math.sin(Math.PI*unit(q/.31))-ramp(q,.17,.88));
      drive-=Math.min(1.4,move.load*.28)*Math.sin(Math.PI*ramp(q,.6,1));
      if(boss&&a.cast?.spell===2&&base==="queen")lift*=ramp(q,.28,.94);
    }
  }else if(seq&&(a.moving||m.hover)){
    lift+=foeMotion.stride(a,m,seq,t,state);
  }else if(a.moving||m.hover){
    const p=m.hover?t*(a.champion?.form===13?3.4:1.85-.22*m.weight):a.stride/m.span;
    const k=Math.floor(p*6)%6;
    state.key=k;
    const z=m.rise[k],next=m.rise[(k+1)%6];
    lift+=lerp(z,next,smooth(p*6%1));
    // Weight shifts as each foot takes the load, without moving the hitbox.
    state.x+=motionReduced?0:sign*Math.sin(p*TAU*2)*Math.min(1.45,.63*m.weight);
  }else if(seq&&settling>0&&!motionReduced){
    lift+=foeMotion.startStop(a,m,seq,state,settling);
  }else if(settling>0&&!motionReduced){
    const p=a.stride/m.span*6,k=Math.floor(p)%6;
    state.key=settling>.45?k:rivalHeights[base]?17:6;
    lift+=lerp(m.rise[k],m.rise[(k+1)%6],smooth(p%1))*smooth(settling);
  }else{
    const breath=t*(.9-.115*m.weight)%1;
    state.key=motionReduced||breath<.57?6:base==="cinder1"?0:12;
    if(!a.frozen&&!motionReduced){
      const inhale=Math.sin(breath*Math.PI)**2;
      lift+=inhale*(boss?1.25:.7);
      state.x+=sign*(inhale-.5)*(boss?1.5:.85);
    }
  }
  if(a.spellCast?.routine){
    const s=a.spellCast;
    if(s.air>0)lift+=s.air;
    if(s.pose!=null&&(!stagger||stagger.age>.078||s.air>0)){
      state.key=s.pose;
      // Carry the loaded body into the contact pose and plant it before recovery.
      const blend=ramp(s.age-s.charge,0,.085),land=ramp(s.end-s.age,0,.115);
      drive=lerp(move.drive,s.reach,blend)*land;
      lift=m.hover+s.air+s.rise*land*blend;
    }
  }
  if(a.champion?.cast&&!stagger&&!a.air){
    state.x=a.x;[drive,lift]=championPose(a,state);
  }
  if(a.hunt?.height)lift+=a.hunt.height;
  if(a.frozen>0&&!stagger&&!a.air&&!a.broken){
    state.key=a.icePose??9;
    if(a.iceOffset&&!motionReduced){state.x=a.x+a.iceOffset.x;state.y=a.y+a.iceOffset.y;lift=drive=0}
  }
  if(!motionReduced){
    state.x+=a.fx*drive;
    state.y+=a.fy*drive-lift;
  }
  // Only the masked poses can leave the hand empty during a hammer throw.
  if(a.spellCast?.unarmed&&!a.spellCast.won&&![6,7,8,13,14].includes(state.key))state.key=6;
  if(a.phase===2){
    const h=foeHeight(base);
    state.y=Math.max(h+3,state.y);
    state.x=clamp(state.x,46,404);
  }
  return state;
}
function attackAccent(a) {
  const {x,y,kind,fx:dx,fy:dy}=a;
  const color=dungeon.world.color;
  if(kind==="boss"){
    visual("slash",x+dx*12,y-13+dy*10,.29,{dx,dy,turn:-1,color});
    impact(x,y-12,regions[room.biome].element,27,.33);
    burst(x,y-16,color,17,96);
  } else if (kind==="runner" || kind==="brawler") {
    visual("slash",x+dx*5,y+dy*6,.2,{dx,dy,turn:kind==="runner"?1:-1,color});
    sound(kind==="runner"?312:242,.12,.048,"sawtooth",73);
  } else if(kind==="brute"){
    impact(a.strikeX,a.strikeY,regions[room.biome].element,24,.38);
    burst(a.strikeX,a.strikeY,color,12,64);
    sound(135,.21,.1,"sine",36);
  } else {
    burst(x+dx*10,y-13,color,9,59);
  }
}
function animatedBody(a,t){
  const boss=a.kind==="boss",base=frameOf(a);
  const {key,x:cx,y:cy,sign}=combatFrame(a);
  const height=foeHeight(base);
  const h=foeCells[base][key][3]/2;
  const progress=a.windup>0?1-a.windup/a.fullWindup:0;
  const size=a.radius*(boss?1.8:1.55)/(1+elevation(a)*.009);
  ellipse(a.x,a.y,size,4+size*.1,"#060318aa");
  if(boss){
    glow(cx,cy-23,54,dungeon.world.color,.42);
    if(a.phase===2){
      const d=lordOf(a);
      pixelOval(a.x,a.y,29,8,d.ink);
      if(!motionReduced)for(let i=0;i<7;i++){
        const angle=i*TAU/7+a.clock*1.55;
        const q=(i*.3+a.clock*.7)%1;
        box(ctx,cx+Math.cos(angle)*31,cy+Math.sin(angle)*7-q*22,2,2,i%2?d.rim:d.ink);
      }
    }
  }
  if(progress>.17&&!a.frozen){
    const color=dungeon.world.color;
    const sx=cx+sign*h*.28,sy=cy-h*.69;
    glow(sx,sy,8+progress*14,color,progress*.67);
    if(!motionReduced)for(let i=0;i<(boss?10:4);i++){
      const angle=i*2.4+progress*3.8;
      const r=(1-progress)*height*.67+3;
      box(ctx,sx+Math.cos(angle)*r,sy+Math.sin(angle)*r,2,2,i%2?color:"#fffade");
    }
  }
  if(a.burnTicks)burnAtFeet(cx,cy,boss);
  const cast=boss&&a.spellCast;
  const masked=cast?.unarmed&&!cast.won&&bossJoints.maskHammer(base,key,cx,cy,sign);
  paintFoe(base,key,cx,cy,sign,a.flash,spotlight()||boss&&bossVfx.active());
  if(masked)ctx.restore();
  if(base==="shardling0"&&(key<9||key===foeMotion.sequences[base]?.pass||key===foeMotion.sequences[base]?.extend)&&!a.frozen){
    for(let i=0;i<3;i++){
      const theta=i*TAU/3+(motionReduced?0:t*3);
      const x=cx+Math.cos(theta)*16,y=cy-16+Math.sin(theta)*9;
      pixelLine([[x-2,y+2],[x+1,y-3]],"#57c4ff",3);
      pixelLine([[x-2,y+2],[x+1,y-3]],"#ddffff",1);
    }
  }
  if(a.crack>0){
    const sx=cx-14,sy=Math.max(10,cy-height-4);
    pixelLine([[sx-4,sy-4],[sx+3,sy-4],[sx+3,sy],[sx,sy+4],[sx-4,sy]],"#ffbb57",1.7);
    pixelLine([[sx+1,sy-5],[sx-1,sy],[sx+1,sy-1],[sx-1,sy+4]],"#fff8ba",1);
  }
  if(a.broken>0)for(let i=0;i<3;i++){
    const angle=ambient*5+TAU*i/3;
    gleam(cx+Math.cos(angle)*17,cy-h+Math.sin(angle)*5,4,"#ffe390");
  }
  if(a.chill)drawFreeze(cx,cy,height,boss,a.frozen>0);
  if(a.champion)championBar(a,cx,cy,height);
  else if(!boss){
    const top=Math.max(2,a.y-elevation(a)-height-10);
    box(ctx,cx-11,top,22,4,"#100819");
    box(ctx,cx-10,top+1,Math.ceil(20*a.hp/a.maxHp),2,a.chill?"#63e9ff":"#ff5361");
    if(a.kind===regions[room.biome].elite) {
      box(ctx,cx-15,top-1,2,6,"#ffe082");box(ctx,cx-17,top+1,6,2,"#ffe082");
    }
  }
}
