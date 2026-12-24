// A school is fixed for a dungeon. All six use the same two independently
// equipped gloves. Only confirmed, player-initiated blows advance a form.
const fighters=[
 {name:"Kiet",school:"Muay Thai",color:"#69dcff",speed:1,move:"Eight Limbs",keys:"Elbow  ·  Roundhouse",
  desc:"Press J for an elbow and K for a roundhouse. Alternate hands to finish with a flying knee or spin kick.",hint:"J elbow  ·  K kick"},
 {name:"Lao Tuy",school:"Drunken Fist",color:"#6bf6aa",speed:1.11,move:"Drunken Step",keys:"Dash → J or K",
  desc:"Dash in a curve, switching sides each time. For 1.6s after a dash, hits deal 35% more damage. Perfect dodges reset your dash.",hint:"Dodge and counter"},
 {name:"Thiet Son",school:"Bajiquan",color:"#ffb54e",speed:.88,move:"Shoulder check",keys:"J or K  ·  Dash to cancel windup",
  desc:"Wind up for 65% more damage. Armor breaks make enemies take 20% more damage for 2s. Break boss guard twice as fast.",hint:"Heavy hits · Armor break"},
 {name:"Tu Yen",school:"Shadow Fist",color:"#cf92ff",speed:1.08,move:"Twin Shadows",keys:"Dash → Land 2 hits",
  desc:"Blink in your dash direction, leaving a clone for 2.6s. It adds a 12-damage strike to each follow-up hit.",hint:"Dash to create a clone"},
 {name:"Xich Sat",school:"Demon Fist",color:"#ff697c",speed:1,move:"Blood Pact",keys:"K sacrifice  ·  J drain",
  desc:"Your right hand spends 4 HP for 80% extra damage. Your left hand drains 2 HP. You only pay on a hit and only above 4 HP.",hint:"J heal 2 · K spend 4"},
 {name:"Van Ly",school:"Sky Fist",color:"#8afff5",speed:1.04,move:"Cloudbreaker",keys:"J launch → K chase → J slam",
  desc:"J launches enemies. K delivers an aerial kick. Against bosses, leap up and break guard from above.",hint:"J → K → J · Air combo"}
];
let selectedHero=0;
try{
  const last=Number(localStorage.getItem("qstd-fighter"));
  if(Number.isInteger(last)&&fighters[last])selectedHero=last;
}catch{}
function newForm(){
  return {arc:-1,bonus:0,sequence:"",window:0,previous:null,anim:null,finish:null,clones:[],wind:null,shade:null,air:null,strike:null,call:null};
}
function formCall(text){
  player.form.call={text,life:.84};
}
function styleStep(dt){
  const f=player.form;
  if(f.call&&(f.call.life-=dt)<=0)f.call=null;
  f.bonus=Math.max(0,f.bonus-dt);
  if(f.air&&((f.air.time-=dt)<=0||!f.air.t.hp)){
    if(player.chase?.sky)player.chase=null;
    f.air=null;
  }
  if(f.shade){
    const s=f.shade;
    s.life-=dt;
    if(s.act){
      const k=s.act;
      k.age+=dt;
      const t=k.target;
      if(!k.landed&&k.age>=.115){
        k.landed=true;
        if(t.hp&&clearLine(room,s.x,s.y,t.x,t.y)){
          hurtEnemy(t,12,fighters[3].color);
          breakGuard(t,8);hitStop=Math.max(hitStop,.026);
          bloomAt(t.x,t.y-elevation(t),3,52,fighters[3].color,1);
          heavySound(false,.62);
        }
      }
      if(k.age>.29)s.act=null;
    }
    if(!s.act&&(!s.charges||s.life<=0))f.shade=null;
  }
  if(f.finish&&(f.finish.time-=dt)<=0)f.finish=null;
  advanceStrike(dt);
  stepSpecial(dt);
}
function schoolDodge(){
  duetFighting.clear();
  const f=player.form;
  f.wind=f.anim=null;
  player.anim=0;bufferedAttack=null;
  if(f.air){f.air=null;player.chase=null}
  if(player.hero===1){
    f.arc*=-1;
    player.dashCooldown*=.66;
    f.bonus=1.82;
    burst(player.x,player.y-10,fighters[1].color,9,50);
  }
  if(player.hero!==3)return;
  const {x,y,dx,dy}=player;
  const shadow=f.shade={x,y,sign:dx<0?-1:1,life:2.6,charges:2};
  // Find the furthest legal point on the ray. A pillar stops a blink.
  for(let step=2;step<=64;step+=2){
    const to={x:x+step*dx,y:y+step*dy};
    if(!freeRun(shadow,to))break;
    player.x=to.x;player.y=to.y;
  }
  player.dashTime=.135;
  player.dashCooldown*=1.24;
  for(const o of [shadow,player]){
    burst(o.x,o.y-14,"#d384ff",14,60);
    bloomAt(o.x,o.y,3,54,"#b980ff",1);
  }
  sound(816,.17,.07,"triangle",85);
  const foe=foesInSight()[0];
  if(foe&&distance(foe,player)<=43){
    [player.fx,player.fy]=norm(foe.x-player.x||.001,foe.y-player.y);
  }
  formCall("Twin Shadows");
}
function schoolDashStep(dt){
  if(player.hero===3)return;
  const t=Math.min(dt,player.dashTime),{dx,dy,form}=player;
  let lateral=0;
  if(player.hero===1){
    const arc=s=>Math.sin(Math.PI*s/.22)*form.arc*18;
    lateral=arc(player.dashTime-t)-arc(player.dashTime);
  }
  position(player,player.x+dx*t*246-dy*lateral,player.y+dy*t*246+dx*lateral);
}
function beginForm(side,t,path){
  const f=player.form,id=player.hero;
  f.strike=null;
  if(!t)return 1;
  switch(id){
    case 1:
      if(f.bonus>0){
        f.bonus=0;f.strike=8;
        formCall("Drunken Step");bloomAt(t.x,t.y,2,58,fighters[1].color,1);
        return 1.35;
      }
      break;
    case 2:
      f.strike=4;
      return 1.65;
    case 3:
      if(f.shade?.charges&&f.shade.life>0){
        const s=f.shade;
        if(clearLine(room,s.x,s.y,t.x,t.y)){
          s.charges--;s.act={target:t,side,age:0,landed:false};
        }
      }
      break;
    case 4:
      if(side==="left"){
        if(player.hp<player.maxHp){
          player.hp=Math.min(player.maxHp,player.hp+2);
          burst(player.x,player.y-17,"#ff4a69",8,40);
          formCall("Life drain");
        }
      }else if(player.hp>4){
        player.hp-=4;
        bloomAt(t.x,t.y,0,66,"#ff174d",1);
        burst(player.x,player.y-17,"#ff3051",9,63);
        formCall("Blood Pact");return 1.8;
      }
      break;
    case 5:{
      if(path===schools[5].paths[0]){f.strike=9;return 1.2}
      const stage=f.air?.t===t?f.air.stage:0;
      if((stage===1&&side==="right")||(stage===2&&side==="left")){
        f.strike=stage===1?4:9;
        return stage===1?1.12:1.2;
      }
      if(side==="left")f.strike=8;
    }
  }
  return 1;
}
function endForm(t,side,dx,dy){
  const id=player.hero,f=player.form,color=fighters[id].color;
  if(id===2){
    f.strike=4;
    if(t.hp){
      t.crack=2;stunEnemy(t,.42);
      if(!t.reel&&!t.frozen&&t.kind!=="boss"){
        const speed=Math.max(166,Math.hypot(t.vx,t.vy));
        throwEnemy(t,dx,dy,speed,Math.max(t.bowling,.34));
      }
    }
    formCall("Armor break");
    bloomAt(t.x,t.y,2,88,color,2);
    hitStop=Math.max(hitStop,motionReduced?.046:.098);
    heavySound(true,1.18);
  }else if(id===5&&f.strike!==null){
    airCombo(t,side,dx,dy);
  }
}
function airCombo(t,side,dx,dy){
  const f=player.form,color=fighters[5].color;
  const stage=f.strike===8?1:f.strike===4?2:3;
  const boss=t.kind==="boss";
  f.air=player.chase=null;
  if(stage===3){
    player.flight=null;
    const z=elevation(player);
    if(z>1)player.air={height:z,total:.25,time:.125,color};
    if(t.hp&&!boss){
      t.reel=t.air=null;
      stunEnemy(t,.56);throwEnemy(t,dx,dy,139,.36);
    }
    const at={x:t.x,y:t.y};
    if(boss)breakGuard(t,30);
    schedule(.10,()=>{
      artSplash(at,28,49,1,color);
      impact(at.x,at.y,"frost",42,.34);
      hitStop=Math.max(hitStop,motionReduced?.02:.071);heavySound(true,1);
    });
    formCall("Cloudbreaker");return;
  }
  if(t.hp<=0||t.pendingDefeat)return;
  const z=Math.min(32,Math.max(7,Math.min(player.y,t.y)-38));
  if(!boss){
    // Keep the target close enough for the opposite fist to follow.
    t.vx=dx*34;t.vy=dy*34;t.reel=null;t.bowling=0;
    toss(t,z+5,.81,color);
    if(stage===2)t.air.time=.55;
  }else breakGuard(t,12);
  toss(player,z,.75,color);
  if(stage===2)player.air.time=.51;
  player.flight=null;
  player.invulnerable=Math.max(.22,player.invulnerable);
  player.attackCooldown=Math.min(player.attackCooldown,.24);
  f.air={t,stage,time:.74};
  player.chase={target:t,side:side==="left"?"right":"left",time:.74,sky:true};
  formCall(stage===1?"Rising fist":"Air combo");
  sound(stage===1?294:440,.18,.065,"triangle",880);
  bloomAt(t.x,t.y,1,61,color,1);
}
function schoolCue(){
  const f=player.form;
  const cue=chainHint();
  if(cue)return cue;
  if(f.call)return f.call.text;
  switch(player.hero){
    case 1:if(f.bonus>0)return "+35%  ·  "+f.bonus.toFixed(1)+"s";break;
    case 2:if(f.wind)return "Winding up";break;
    case 3:if(f.shade)return "Clone ×"+f.shade.charges+"  ·  "+Math.max(0,f.shade.life).toFixed(1)+"s";break;
    case 4:if(player.hp<=4)return "J to heal";break;
    case 5:if(f.air)return f.air.stage===1?"K to pursue":"J to slam";break;
  }
  return fighters[player.hero].hint;
}
function drawForm(){
  duetFighting.draw();
  drawSpecial();
  const f=player.form;
  if(f.wind||f.bonus>0){
    const c=fighters[player.hero].color;
    glow(player.x,player.y-15,27,c,f.wind?.61:.25);
    pixelOval(player.x,player.y,22,8,c);
  }
  const s=f.shade;
  if(!s)return;
  const k=s.act,p=k?unit(k.age/.115):0;
  const sign=k?(s.x>k.target.x?-1:1):s.sign;
  const t=k?.target;
  const x=k?lerp(s.x,t.x-sign*18,fanOut(p)):s.x;
  const y=k?lerp(s.y,t.y-elevation(t),fanOut(p)):s.y;
  ctx.save();
  ctx.globalAlpha=k?.80*(1-ramp(k.age,.19,.29)):.54*unit(s.life*5);
  glow(x,y-18,30,"#bd5cff",.64);
  const pose=!k?guardFrame(3,ambient):strikeFrames[3][p<.86?0:k.age<.19?1:2];
  drawHero({x,y,left:player.left,right:player.right,anim:.13,punchSide:k?.side},
    {pose,mirror:sign<0,reachHand:!!k,punch:!!k&&p>=.86&&k.age<.19,dx:sign,dy:0,side:k?.side,shade:true},true);
  ctx.restore();
}
