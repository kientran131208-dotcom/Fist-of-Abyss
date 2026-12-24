// Each of the three glove effects can cover more than one physical strike.
// The last hit in a phase releases its element and settles its damage.
function formHit(name,phase,move,style,pace,carry,height,options={}){
  return {name,phase,move,style,pace,carry,height,...options};
}
const schoolSupers=[
 {title:"Eight Limbs",summary:"Flying knee → Elbow → Roundhouse → Spin kick",beats:[
   formHit("Flying knee",0,2,1,.235,23,18,{jump:12,lift:8}),
   formHit("Elbow",1,0,0,.157,20,5,{lean:3}),
   formHit("Roundhouse",2,1,0,.155,26,11),
   formHit("Whirlwind kick",2,3,0,.276,149,34,{jump:24,lift:8,flip:true})
 ]},
 {title:"Drunken Moon",summary:"Slip → Sweep → Drunken fist → Backflip",beats:[
   formHit("Leg sweep",0,1,2,.297,36,7,{arc:17}),
   formHit("Drunken fist",1,0,0,.23,16,5,{flip:true,arc:-22,lean:3}),
   formHit("Moonrise",2,2,1,.31,81,69,{arc:14,jump:5})
 ]},
 {title:"Mountain Splitter",summary:"Stomp → Shoulder check → Twin palm break",beats:[
   formHit("Earthshaker",0,2,2,.29,13,9,{jump:8,plant:true}),
   formHit("Shoulder check",1,1,0,.265,48,8,{lean:5}),
   formHit("Twin palms",2,3,0,.34,141,14,{lean:4})
 ]},
 {title:"Five Shadows",summary:"Knife hand → Switch sides → Triple axe kick",beats:[
   formHit("Knife hand",0,0,0,.19,24,9),
   formHit("Back kick",1,1,0,.132,22,12,{flip:true}),
   formHit("Shadow slash",1,0,0,.128,21,8,{flip:true}),
   formHit("Shadow thrust",2,1,1,.15,23,23,{flip:true}),
   formHit("Triple descent",2,2,2,.273,80,17,{jump:37,flip:true})
 ]},
 {title:"Blood Harvest",summary:"Claw pull → Uppercut → Life-draining slam",beats:[
   formHit("Demon claw",0,0,0,.235,8,8,{lean:4}),
   formHit("Sky ripper",1,2,1,.225,27,38,{hold:34}),
   formHit("Blood hammer",2,1,2,.334,70,14,{jump:22,drop:true})
 ]},
 {title:"Heaven’s Heel",summary:"Launch → Air combo → Dive kick",beats:[
   formHit("Rising fist",0,0,1,.24,29,51,{hold:50}),
   formHit("Air combo",1,1,0,.159,24,61,{hold:61}),
   formHit("Cloud chase",1,0,1,.164,21,74,{hold:73,flip:true}),
   formHit("Flying Kick",2,1,0,.175,24,75,{hold:76}),
   formHit("Skyfall",2,2,2,.345,37,9,{jump:22,drop:true})
 ]}
];
function ultimateLimb(hero,beat){
  const p=strikeFrames[hero][beat.move*3+1].contact;
  return {x:p.x+(beat.lean||0),h:-p.y};
}
function surgeBeat(u,b,type,act,tempo,cue){
  const limb=ultimateLimb(u.hero,b);
  const flip=b.flip||(!u.index&&oneOf(act,"sling orbit swing ambush vault carousel pack invert shadow duel cross vortex spiral"));
  const route=footwork(u.focus,b.style,flip,limb,b);
  if(!route)return null;
  const fast=oneOf(act,"flash rail cross rocket drill pack shutter spear");
  const scale=b.pace+tempo*.055+cue*.025-(fast?.026:0);
  const contact=clamp(scale+route.span/(u.hero===3?1280:946),.148,.74);
  const fin=u.index===u.form.beats.length-1;
  const link=!fin&&u.form.beats[u.index+1].phase===b.phase;
  const follow=fin?.65:link?.112:[.151,.21,.226,.116,.19,.145][u.hero];
  const wind=Math.min(contact*.84,u.hero===2?.204:link?.092:b.drop?.18:.133);
  const sign=route.goal.sign;
  // An arcing drunken step may only deviate from a clear straight path.
  const arc=b.arc&&route.track.length===2?b.arc*sign:0;
  const hand=player.left===player.right?(u.index%2?"right":"left"):player.left===type?"left":"right";
  return {b,limb,link,fin,act,hand,style:b.style,contact,wind,follow,route,sign,
    beginZ:u.lift,arc,travel:0,cursor:1,landed:false,
    source:{x:player.x,y:player.y},ink:gloves[type].color,
    accent:gloves[type===u.pair.a?u.pair.b:u.pair.a].color};
}
function driveFist(u,k){
  const {b,route,limb}=k,p=unit(u.timer/k.contact),goal=route.goal;
  let run=.19*p+.81*smooth(p);
  if(u.hero===2)run=ramp(p,.19,1);
  if(u.hero===3)run=ramp(p,.12,.81);
  if(u.hero===0&&!u.index)run=.25*p+.75*smooth(p);
  if(k.arc){
    const x=lerp(k.source.x,goal.x,run),y=lerp(k.source.y,goal.y,run);
    const point={x,y:y+k.arc*Math.sin(Math.PI*run)};
    const prev={x:player.x,y:player.y};
    if(!freeRun(prev,point)||!freeRun(point,goal)){
      k.arc=0;
      // Rejoin the previously verified straight segment from here.
      route.span=distance(prev,goal);k.travel=0;
      k.resume=run;
    }else{
      position(player,point.x,point.y);
      if(distance(prev,player)>.001)[player.fx,player.fy]=norm(player.x-prev.x,player.y-prev.y);
      k.travel+=distance(prev,player);
    }
  }
  if(!k.arc){
    const progress=k.resume?phase(run,k.resume,1):run;
    followRoute(k,route.span*(p>=1?1:progress)-k.travel);
  }
  const targetZ=elevation(u.focus);
  const h=contactHeight(u.focus,b.style)+goal.y-u.focus.y+targetZ;
  const arrive=b.plant?0:Math.max(0,h-limb.h);
  const jump=b.jump??(route.sideSwitch&&u.hero!==3?17:0);
  const weight=ramp(p,.05,.93);
  const lift=lerp(k.beginZ,arrive,weight)+jump*Math.sin(Math.PI*p)**2;
  u.lift=Math.max(0,lift);
  if(!k.cued&&k.contact-u.timer<k.wind){
    k.cued=true;
    sound(u.hero===2?137:243+.1*k.travel,.121,.042,"triangle",47);
  }
  if(p>=1)landStage(u,k);
}
function finishFist(u,k){
  k.after=u.timer-k.contact;
  const p=unit(k.after/(k.fin?.34:k.follow));
  if(k.b.drop){
    // Keep the foot or hammer on the victim all the way to the floor.
    const d=unit(k.after/k.dropTime);
    u.lift=lerp(k.baseLift,Math.max(0,k.baseLift-k.z),d*d)*(1-ramp(p,.5,1));
    if(d>=1&&!k.crashed)groundBurst(u,k);
  }else if(k.b.hold){
    u.lift=lerp(k.baseLift,Math.max(0,elevation(u.focus)-6),ramp(p,.01,.99));
  }else{
    const exit=k.style===1?(k.fin?21:7):k.style===2?0:3;
    u.lift=k.baseLift*(1-p*p)+exit*4*p*(1-p);
  }
  if(k.after>=k.follow)ultimateStage(u);
}
function groundBurst(u,k){
  k.crashed=true;
  const x=u.focus.x,y=u.focus.y;
  // The fall, shockwave, cracks, sound and camera recoil share one instant.
  const ground={...k,x,y,touchX:x,touchY:y-7,z:0};
  resolvePhase(u,ground);
  shots.length=0;breakGuard(u.focus,22);
  strikeChord(k.act,true,u.reel);
  if(u.hero===4){
    player.hp=Math.min(player.maxHp,player.hp+6);
    burst(player.x,player.y-21,"#ff6683",12,47);
  }
  u.impacts.push({k:ground,time:u.age});
  detonateStage(u,ground);
  ripples.push({x,y,life:.33,total:.33,radius:89,color:k.accent});
  heavySound(true,1.34);
  hitStop=motionReduced?.028:.106;
  camKick={life:.156,dx:0,dy:1,power:6.8};
  updateHud();
}
function schoolRelease(u,k){
  if(k.link){
    bloomAt(k.touchX,k.touchY+12,affinity(k.type),37,k.ink,0);
    return;
  }
  if(u.hero===2){
    breakGuard(u.focus,k.fin?17:8);
    if(!u.step)for(const t of k.targets)stunEnemy(t,.92);
  }
  if(!k.b.drop){
    u.impacts.push({k,time:u.age});
    detonateStage(u,k);
  }else{
    bloomAt(k.touchX,k.touchY+14,affinity(k.type),50,k.ink,1);
  }
}
// Show the current beat in screen space, clear of the two combatants.
function showFormBeat(u){
  const k=u.action;
  if(!k)return;
  const n=u.form.beats.length,idx=u.index;
  if(!u.labelSide)u.labelSide=u.focus.x>225?1:-1;
  const x=u.labelSide===1?13:318,y=235;
  const fade=k.fin&&k.landed?1-ramp(k.after,.32,.63):1;
  ctx.save();
  ctx.globalAlpha=fade;
  box(ctx,x,y,119,26,"#0a081dce");
  box(ctx,x,y,2,26,fighters[u.hero].color);
  comicText((idx+1)+"/"+n,x+15,y+14,11,k.ink,"center",2);
  comicText(k.b.name.toUpperCase(),x+29,y+14,12,"#fff3d2","left",2);
  const w=104/n;
  for(let j=0;j<n;j++)box(ctx,x+8+j*w,y+19,w-2,2,j<idx?k.accent:j===idx?(k.landed?"#fffbe5":k.ink):"#524a6a");
  ctx.restore();
}
