// The glove determines the element and the base recovery. The school
// determines the limb, timing, route and payoff of a connected strike.
function strike(label,delay,duration,stay,lift=0,fist=false){
  return {label,delay,duration,stay,lift,fist};
}
const schools=[
 {attacks:[strike("Elbow",.059,.194,.48),strike("Roundhouse",.085,.223,.52),strike("Flying knee",.077,.247,.57,9),strike("Spin kick",.095,.268,.53,12)],
  paths:[["JKJ","Thunder knee",2,"+16 damage and 6 Rage"],["KJK","Whirlwind kick",3,"Kick the whole group away"]],
  title:"Eight-Limb Storm",cool:6,desc:"Rush in with a knee and an elbow, then finish with a flying kick."},
 {attacks:[strike("Drunken fist",.052,.202,.47,0,true),strike("Sweep",.071,.233,.53),strike("Drunken palm",.079,.236,.49,5,true)],
  paths:[["JKK","Leg sweep",1,"Sweep nearby enemies off their feet"],["KJJ","Moonrise",2,"Launch and reset your dash"]],
  title:"Immortal Wine",cool:8,desc:"Lean back to dodge, drink to heal 8 HP, repel projectiles and empower your next hit."},
 {attacks:[strike("Driving punch",.115,.24,.5,0,true),strike("Shoulder bash",.133,.256,.55),strike("Stomp",.15,.27,.56)],
  paths:[["JJK","Mountain Quake",2,"Stomp to stun a wide area"],["KKJ","Gatebreaker",1,"Knock enemies back and crush guard"]],
  title:"Twin palms",cool:7,desc:"Send a shockwave forward, cracking armor in a line and dealing 60 guard damage."},
 {attacks:[strike("Knife hand",.048,.179,.46,0,true),strike("Back kick",.068,.211,.52),strike("Flying Kick",.067,.222,.56,8)],
  paths:[["JKJ","Shadow raid",2,"Axe kick with a shadow follow-up"],["JJK","Afterimage",1,"Shadows strike from both flanks"]],
  title:"Triple Shadow",cool:7,desc:"Summon three clones to rush the target from different directions."},
 {attacks:[strike("Demon claw",.062,.215,.47,0,true),strike("Demon hammer",.09,.235,.58),strike("Sky ripper",.08,.226,.58,3,true)],
  paths:[["KJK","Blood seal",1,"Slam the ground for a blood blast"],["KKJ","Reaver",2,"Uppercut and drain 7 extra HP"]],
  title:"Blood Moon",cool:8,desc:"Spend 8 HP to pull enemies into a blast. Heal 4 HP per target, up to 16."},
 {attacks:[strike("Rising fist",.059,.192,.51,0,true),strike("Air combo",.054,.181,.5),strike("Axe kick",.069,.225,.49)],
  paths:[["JKJ","Cloudbreaker",2,"Slam for 28 area damage"],["JKK","Flowing Wind",1,"Kick enemies back and extend the air combo"]],
  title:"Cyclone",cool:7,desc:"Summon a whirlwind to launch the group. Press K then J to pursue and slam."}
];
function routeMove(id,sequence,key){
  // Repeated inputs link different techniques on the second beat.
  const links=[{}, {JK:2}, {JJ:1,KK:2}, {JJ:2}, {KK:0}, {}];
  return links[id][sequence+key]??(key==="J"?0:1);
}
function nextRoute(f,side){
  const id=player.hero,school=schools[id],key=side==="left"?"J":"K";
  const inputs=(f.sequence||"")+key;
  const path=school.paths.find(p=>inputs.endsWith(p[0]));
  let next="";
  if(!path){
    for(const n of [2,1]){
      const suffix=inputs.slice(-n);
      if(school.paths.some(p=>p[0].startsWith(suffix))){next=suffix;break}
    }
  }
  const move=path?path[2]:routeMove(id,f.sequence,key);
  return {path,next,move,profile:school.attacks[move]};
}
function attackReach(id,move,span,dx,dy){
  const tip=strikeFrames[id][move*3+1].contact;
  return clamp(span-tip.x*Math.abs(dx)-4,0,Math.abs(dy)>.65?6:10);
}
function requestStrike(side,follow=null){
  const f=player.form;
  if(ultimate||player.active||player.pursuit||f.wind||player.attackCooldown>0||player.dashTime>0||duetFighting.busy())return;
  duetFighting.clear();
  const plan=nextRoute(f,side),{profile}=plan;
  const delay=profile.delay*(player.blessing.haste>0?.79:1);
  const reach=gloves[player[side]].reach;
  // A tiny step after a successful attack lets short gloves connect after
  // knockback. No movement through scenery and no free hits across a wall.
  const prior=f.previous;
  const chasing=!!(follow&&follow.hp);
  const t=follow||acquire(reach)||(f.sequence&&prior?.hp&&!prior.pendingDefeat&&
    distance(player,prior)<reach+17&&freeRun(player,prior)?prior:null);
  const [dx,dy]=t?norm(t.x-player.x||.0001,t.y-player.y):[player.fx,player.fy];
  const span=t?distance(t,player):0;
  const travel=t&&freeRun(player,t)?Math.min(f.sequence?14:6,Math.max(0,span-(t.radius+11))):0;
  const sign=Math.abs(dx)<.15?player.facing:Math.sign(dx);
  f.wind={...plan,moving:player.moving,side,dx,dy,sign,delay,time:delay,age:0,duration:profile.duration,
          target:t,travel,chasing,drive:attackReach(player.hero,plan.move,t?span-travel:25,dx,dy)};
  duetFighting.prepare(f.wind);
  player.fx=dx;player.fy=dy;
  f.anim=null;player.anim=0;
  if(player.hero===2)sound(65,.136,.043,"sine",169);
}
function advanceStrike(dt){
  const f=player.form,a=f.anim;
  if(a&&(a.age+=dt)>=a.duration)f.anim=null;
  if(f.sequence&&((f.window-=dt)<=0||!player.chainTime)&&!f.wind)clearRoute();
  const w=f.wind;
  if(!w)return;
  const start=unit(1-w.time/w.delay),end=unit(1-(w.time-dt)/w.delay);
  const step=w.travel*(smooth(end)-smooth(start));
  if(w.duet)duetFighting.enter(w,end,dt);
  else if(step>0)position(player,player.x+w.dx*step,player.y+w.dy*step);
  // Follow a launched victim through the windup of an accepted pursuit.
  // Stop at normal striking distance. The contact check below is unchanged.
  const mark=gloveLinks.primed;
  if(w.chasing&&mark?.target===w.target&&mark.side!==w.side&&w.target.hp&&!w.target.pendingDefeat){
    const gap=distance(player,w.target)-gloves[player[w.side]].reach;
    if(gap>0&&freeRun(player,w.target)){
      const [x,y]=norm(w.target.x-player.x,w.target.y-player.y);
      const drift=Math.min(gap,Math.min(w.time,dt)*166);
      position(player,player.x+x*drift,player.y+y*drift);
    }
  }
  if((w.time-=dt)>1e-6)return;
  const prior=w.target;
  const reach=gloves[player[w.side]].reach;
  const valid=prior?.hp&&!prior.pendingDefeat&&distance(player,prior)<=reach+prior.radius+4&&clearLine(room,player.x,player.y,prior.x,prior.y);
  const t=valid?prior:acquire(reach);
  f.wind=null;
  if(t)[w.dx,w.dy]=norm(t.x-player.x||.001,t.y-player.y);
  if(Math.abs(w.dx)>.22)w.sign=Math.sign(w.dx);
  player.facing=w.sign;player.axis=false;
  const span=t?distance(t,player):25;
  w.drive=attackReach(player.hero,w.move,span,w.dx,w.dy);
  f.anim=w;
  resolveStrike(w,t);
  shatterWard(w.dx,w.dy,Math.min(reach+6,44));
}
function clearRoute(){
  const f=player.form;
  f.sequence="";f.window=0;f.previous=null;
}
function impactRoute(w,t){
  if(!t){clearRoute();return}
  const id=player.hero,f=player.form;
  f.finish=null;
  f.sequence=w.next;f.window=1.35;f.previous=t;
  if(!w.path){
    // A launcher can also be followed with the same glove if the next
    // button belongs to this school combo, including the second chase.
    if(f.sequence&&t.hp&&!t.pendingDefeat&&t.kind!=="boss"){
      const options=routeOptions(f);
      if(player.chase?.target!==t&&(t.bowling>0||t.air||oneOf(player[w.side],"launch rocket phoenix quake"))){
        player.chase={target:t,side:options[0]==="J"?"left":"right",time:.68};
      }
      if(player.chase?.target===t)player.chase.buttons=options;
    }
    return;
  }
  const color=fighters[id].color;
  const first=w.path===schools[id].paths[0];
  const {dx,dy}=w;
  const bonus=amount=>{if(t.hp&&!t.pendingDefeat)hurtEnemy(t,amount,color)};
  const splash=(radius,damage,push,stun,lift)=>{
    for(const e of around(t,radius)){
      const [x,y]=e===t?[dx,dy]:norm(e.x-t.x,e.y-t.y);
      if(!e.pendingDefeat)hurtEnemy(e,damage,color);
      stunEnemy(e,stun);
      if(push&&e.hp&&!e.frozen){
        e.reel=null;
        if(lift)toss(e,lift,.42,color);
        throwEnemy(e,x,y,push,.42);
      }
    }
  };
  switch(id){
    case 0:
      if(first){bonus(16);addRage(6);breakGuard(t,12)}
      else{splash(40,14,205,.4,16);breakGuard(t,16)}
      break;
    case 1:
      if(first){splash(56,11,56,.92,0);breakGuard(t,23)}
      else{bonus(14);toss(t,31,.56,color);player.dashCooldown=0;offerPursuit(t,w.side)}
      break;
    case 2:
      if(first){splash(61,18,52,.72,0);breakGuard(t,16)}
      else{bonus(22);breakGuard(t,36);if(t.hp){t.reel=null;throwEnemy(t,dx,dy,318,.66)}}
      break;
    case 3:
      if(first){
        const s=f.shade={x:player.x,y:player.y,sign:w.sign,life:2.6,charges:1};
        s.act={target:t,side:w.side,age:0,landed:false};
      }else for(const [i,offset] of [-1,1].entries())summonShadow(t,offset,i*.102,10);
      break;
    case 4:
      if(first)splash(55,20,102,.3,7);
      else{bonus(11);player.hp=Math.min(player.maxHp,player.hp+7);toss(t,23,.52,color)}
      break;
    case 5:
      if(!first){
        f.air=player.chase=null;
        bonus(16);breakGuard(t,18);
        if(t.hp&&!t.pendingDefeat){
          t.reel=null;throwEnemy(t,dx,dy,121,.38);toss(t,33,.72,color);
          offerPursuit(t,w.side,.72);
        }
      }
      break;
  }
  raiseStyle(1);
  formCall(w.path[1]);
  f.finish={time:.79,name:w.path[1],x:t.x,y:t.y};
  const kind=[2,2,2,3,0,1][id];
  bloomAt(t.x,t.y-elevation(t),kind,id===2?102:73,color,1);
  hitStop=Math.max(hitStop,motionReduced?.044:.083);
  heavySound(true,.88);
}
function routeOptions(f){
  const paths=schools[player.hero].paths.filter(p=>p[0].startsWith(f.sequence));
  return [...new Set(paths.map(p=>p[0][f.sequence.length]))];
}
function chainHint(){
  const f=player.form;
  if(player.active)return schools[player.hero].title;
  if(f.finish)return f.finish.name;
  if(!f.sequence)return "";
  const keys=routeOptions(f);
  return [...f.sequence].join(" ")+"  →  "+keys.join(" / ");
}
