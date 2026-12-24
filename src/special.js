// School skills run on the room combat clock. The recharge belongs to
// the fighter, so changing rooms or using a gauntlet ultimate can't reset it.
const skillBeats=[
  [.19,.39,.63,.85], [.32,.50,.74], [.31,.82],
  [.15,.86], [.48,.79], [.34,.67]
];
function skillCooldown(id,withArts=true){
  return Math.round(schools[id].cool*(withArts&&learned("flow")?.8:1)*(withArts&&hasFavor("focus")?.85:1)*10)/10;
}
function useSkill(){
  if(mode!=="fight"||dojo.open||shrine.open||ultimate||currentRite()||player.blessing.queued||
     player.active||player.hp<=0||player.dashTime>0||player.pursuit)return;
  const id=player.hero,skill=schools[id],color=fighters[id].color;
  if(player.skillCd>0){status(skill.title+" · Ready in "+player.skillCd.toFixed(1)+"s");return}
  if(id===4&&player.hp<=8){status("Requires more than 8 HP");return}
  const range=[136,86,150,146,105,88][id];
  const t=foesInSight().find(e=>!e.pendingDefeat&&distance(e,player)<=range&&
    (id!==0||distance(e,player)<30||freeRun(player,e)));
  if(!t&&id!==1){status("Move closer to a target in sight "+skill.title);return}
  if(id===1&&!activeEnemies().length){status("You can only drink in combat");return}
  const [dx,dy]=t?norm(t.x-player.x||.001,t.y-player.y):[player.fx,player.fy];
  duetFighting.clear();
  const f=player.form;
  clearRoute();
  f.wind=f.air=f.anim=f.finish=null;
  player.flight=player.chase=player.air=bufferedAttack=null;
  player.moving=false;player.anim=player.attackCooldown=0;
  player.fx=dx;player.fy=dy;
  const a=player.active={id,t,age:0,beat:0,dx,dy,sign:dx<0?-1:1,
    x:player.x,y:player.y,color,targets:new Set(),reach:150};
  if(id===2){
    for(let r=4;r<=150;r+=2)if(!clearLine(room,a.x,a.y,a.x+dx*r,a.y+dy*r,1)){a.reach=r-2;break}
  }
  if(id===4)player.hp-=8;
  player.skillCd=skillCooldown(id);
  soulEvent("skill",t||player);
  player.invulnerable=Math.max(player.invulnerable,skillBeats[id].at(-1));
  burst(player.x,player.y-9,color,9,46);
  sound([175,361,86,692,154,450][id],.27,.08,"triangle",id===4?40:824);
  status(skill.title+" · "+fighters[id].school);
  updateHud();
}
function schoolImpact(id,t,damage,pressure,dx,dy,heavy){
  if(!t.hp||t.pendingDefeat)return;
  const c=fighters[id].color;
  hurtEnemy(t,damage,c);breakGuard(t,pressure);
  stunEnemy(t,heavy?.56:.33);
  enemyHit(t,dx,dy,heavy);t.hitX=dx;t.hitY=dy;
  const y=t.y-elevation(t);
  visual("hit",t.x,y-14,heavy?.27:.19,{dx,dy,color:c,heavy});
  bloomAt(t.x,y,[2,2,2,3,0,1][id],heavy?74:46,c,1);
  if(hitStop<.02)heavySound(heavy,heavy?1.05:.76);
  hitStop=Math.max(hitStop,(heavy?.068:.034)*(motionReduced?.54:1));
  if(heavy)camKick={life:.13,dx,dy,power:3.2};
  raiseStyle(1);
}
function summonShadow(t,offset,delay,damage){
  if(!t.hp||t.pendingDefeat)return;
  const dir=offset||Math.sign(player.x-t.x)||-1;
  let x=t.x,y=t.y;
  for(let d=48;d>=6;d-=6){
    const p={x:t.x+dir*d,y:t.y+(offset?-.24:.78)*d};
    if(!legalFoot(p.x,p.y,4)||!freeRun(p,t,4))continue;
    x=p.x;y=p.y;break;
  }
  player.form.clones.push({x,y,dir,t,age:-delay,damage,landed:false,move:offset<0?0:offset>0?1:2});
}
function stepShadows(dt){
  const list=player.form.clones;
  for(let i=list.length-1;i>=0;i--){
    const s=list[i],t=s.t;
    s.age+=dt;
    if(s.age>.355||(!t.hp&&!s.landed)){list.splice(i,1);continue}
    if(s.age<0||s.landed)continue;
    const p=fanOut(s.age/.145);
    s.px=lerp(s.x,t.x+s.dir*18,p);s.py=lerp(s.y,t.y-elevation(t),p);
    if(s.age<.145)continue;
    s.landed=true;
    if(!clearLine(room,s.x,s.y,t.x,t.y)||distance(s,t)>92)continue;
    schoolImpact(3,t,s.damage,10,-s.dir,0,s.move===2);
    recoil(t,-s.dir,0,s.move===2?166:32,s.move===2?22:0);
  }
}
function muayStep(a,dt){
  let t=a.t;
  if(!t?.hp||t.pendingDefeat||!clearLine(room,player.x,player.y,t.x,t.y))
    a.t=t=foesInSight().find(e=>!e.pendingDefeat&&distance(e,player)<58&&freeRun(player,e));
  if(!t||a.beat===3)return;
  const [dx,dy]=norm(t.x-player.x||.01,t.y-player.y);
  a.dx=dx;a.dy=dy;a.sign=dx<0?-1:1;
  const gap=Math.max(0,distance(player,t)-t.radius-(a.beat===2?13:9));
  const travel=Math.min(gap,dt*(a.beat===0?715:248));
  if(travel>4&&!motionReduced)ghosts.push({kind:"player",state:specialPose(a),x:player.x,y:player.y,left:player.left,right:player.right,life:.112});
  position(player,player.x+dx*travel,player.y+dy*travel);
}
function palmWave(a){
  const r=a.reach*ramp(a.age,.31,.695);
  a.r=r;
  for(const t of around(a,175)){
    const x=t.x-a.x,y=t.y-a.y,d=x*a.dx+y*a.dy;
    if(d<0||d>r+t.radius||Math.abs(x*a.dy-y*a.dx)>28+t.radius||a.targets.has(t))continue;
    a.targets.add(t);
    schoolImpact(2,t,48,60,a.dx,a.dy,true);
    t.crack=2;recoil(t,a.dx,a.dy,250,7);
  }
}
function specialEvent(a,n){
  const {id,t,dx,dy,color}=a;
  if(id===0){
    if(!t?.hp||distance(t,player)>t.radius+32)return;
    schoolImpact(id,t,[17,18,34][n],[9,10,18][n],dx,dy,n===2);
    recoil(t,dx,dy,[49,72,275][n],[9,0,29][n],n===2?.51:.24);
    if(n===2)for(const e of around(t,42))if(e!==t){
      schoolImpact(id,e,16,8,dx,dy,false);recoil(e,dx,dy,168,14);
    }
  }else if(id===1){
    if(n===0){
      player.hp=Math.min(player.maxHp,player.hp+8);
      burst(a.x,a.y-23,color,17,45);
      sound(477,.19,.08,"sine",1020);
    }else{
      player.form.bonus=2.35;
      for(let i=shots.length-1;i>=0;i--)if(distance(shots[i],a)<=104)shots.splice(i,1);
      for(const e of around(a,80)){
        const [x,y]=norm(e.x-a.x,e.y-a.y);
        schoolImpact(id,e,21,15,x,y,false);recoil(e,x,y,136,13);stunEnemy(e,.72);
      }
      bloomAt(a.x,a.y,2,104,color,2);
    }
  }else if(id===2){
    bloomAt(a.x+dx*20,a.y+dy*20,2,94,color,2);
    heavySound(true,1);
  }else if(id===3){
    for(const [i,dir] of [-1,1,0].entries())summonShadow(t,dir,i*.145,[19,19,27][i]);
  }else if(id===4){
    let count=0;
    for(const e of around(a,75)){
      if(e.pendingDefeat)continue;
      const [x,y]=norm(e.x-a.x,e.y-a.y);
      count++;
      schoolImpact(id,e,52,26,x,y,true);recoil(e,x,y,224,19,.44);
    }
    player.hp=Math.min(player.maxHp,player.hp+4*Math.min(4,count));
    bloomAt(a.x,a.y,0,132,color,2);
  }else{
    const group=around(a,100).filter(e=>!e.pendingDefeat);
    const target=group.includes(t)?t:group[0];
    for(const e of group){
      schoolImpact(id,e,26,17,dx,dy,false);
      if(e!==target)toss(e,39,.82,color);
    }
    const enemy=target?.hp?target:group.find(e=>e.hp);
    if(!enemy)return;
    const f=player.form;
    f.strike=8;airCombo(enemy,"left",dx,dy);
    f.sequence="J";f.previous=enemy;f.window=player.chainTime=1.35;
    // Make the entire pursuit window available after landing the cast.
    f.air.time=player.chase.time=1.07;
  }
}
function stepSpecial(dt){
  player.skillCd=Math.max(0,player.skillCd-dt);
  const a=player.active;
  if(a){
    const beats=skillBeats[a.id];
    a.age+=dt;
    if(a.id===0)muayStep(a,dt);
    if(a.id===2&&a.age>=.31)palmWave(a);
    if(a.id===4&&!a.beat){
      for(const t of around(a,105)){
        if(t.kind==="boss"||t.frozen)continue;
        const d=distance(t,a),p=Math.min(Math.max(0,d-23),dt*235);
        if(p)position(t,t.x+(a.x-t.x)*p/d,t.y+(a.y-t.y)*p/d);
        stunEnemy(t,.12);t.vx=t.vy=0;t.reel=null;
      }
    }
    while(a.beat<beats.length-1&&a.age>=beats[a.beat])specialEvent(a,a.beat++);
    if(a.age>=beats.at(-1))player.active=null;
  }
  stepShadows(dt);
}
function specialPose(a){
  const t=a.age,i=a.id;
  if(i===0){
    const k=t<.315?0:t<.522?1:2;
    const d=t-skillBeats[i][k],f=[6,0,9][k]+(d<0?0:d<.088?1:2);
    const p=unit((d+.115)/.31);
    const s=techniquePose(0,f,a.sign,k===1?"left":"right",6*Math.sin(p*Math.PI),[10,0,14][k]*4*p*(1-p));
    s.dx=a.dx;s.dy=a.dy;
    return s;
  }
  const f=t<([0,.14,.31,.15,.48,.34][i])?9:t<([0,.5,.62,.66,.635,.52][i])?10:11;
  const p=t/skillBeats[i].at(-1);
  return techniquePose(i,f,a.sign,"left",i===2&&f===10?5:0,
    i===4?Math.sin(p*Math.PI)*12:0,i===1?Math.sin(p*Math.PI)*-.12:0);
}
function drawSpecial(){
  for(const s of player.form.clones){
    if(s.age<0||s.px==null)continue;
    const p=techniquePose(3,3*s.move+(s.age<.145?0:s.age<.242?1:2),-s.dir,"left");
    p.shade=true;
    ctx.save();ctx.globalAlpha=.82*(1-ramp(s.age,.239,.355));
    glow(s.px,s.py-17,25,"#b040ff",.8);
    drawHero({x:s.px,y:s.py,left:player.left,right:player.right},p,true);
    ctx.restore();
  }
  const a=player.active;
  if(!a)return;
  const {age:t,color:c,id,x,y}=a,p=unit(t/skillBeats[id].at(-1));
  ctx.save();
  ctx.globalAlpha=1-ramp(p,.81,1);
  glow(player.x,player.y-18,39,c,.4);
  if(id===2&&a.r!=null){
    const cx=x+a.dx*a.r,cy=y+a.dy*a.r-9;
    for(let j=0;j<3;j++){
      const pts=[];
      for(let m=-10;m<=10;m++){
        const h=m*3.3,q=10-.016*h*h-j*5;
        pts.push([cx+a.dx*q-a.dy*h,cy+a.dy*q+a.dx*h]);
      }
      pixelLine(pts,["#fffad4","#ffc136","#ff711e"][j],3-j);
    }
    glow(cx,cy,41,c,.83);
  }else if(id===5){
    for(let j=0;j<6;j++){
      const pts=[],q=(j/6+p*1.8)%1,r=14+q*57;
      for(let k=0;k<18;k++){
        const h=p*14+k*.19+j*2.4;
        pts.push([x+Math.cos(h)*r,y-q*63+Math.sin(h)*r*.36]);
      }
      pixelLine(pts,j%2?"#e7fffb":"#43e7ff",2);
    }
  }else if(id===4||id===1){
    const r=id===4?(t<.48?105-83*ramp(t,0,.48):20+68*ramp(t,.48,.7)):12+76*ramp(t,.41,.73);
    pixelOval(x,y,r,r*.67,c);
    for(let j=0;j<13;j++){
      const h=j*2.4+t*7;
      const px=x+Math.cos(h)*r,py=y+Math.sin(h)*r*.67;
      glow(px,py,9,c,.64);pixelOval(px,py,2,3,j%2?c:"#fffada",true);
    }
  }
  ctx.restore();
}
