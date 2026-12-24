// A lane is committed to the floor at the first warning. Its nodes are
// both the graphics and the hit boxes, including the gaps behind pillars.
const ambushes=[
  {name:"Ice Rift",r:13,warm:.91,active:.31,damage:11},
  {name:"Fire Tide",r:16,warm:.99,active:.55,damage:13},
  {name:"Void Cross",r:12,warm:1.04,active:.23,damage:12}
];
function armAmbush(){
  room.ambush=null;
  if((training&&!room.drill)||room.cleared||!(room.kind==="fight"||room.kind==="boss"))return;
  const curve=dungeon.curve;
  if(!training&&room.kind==="fight"&&(!curve.ambushWave||room.wave<curve.ambushWave))return;
  if(!training&&room.kind==="boss"&&!curve.rest)return;
  const grace=training?0:Math.max(0,(5-curve.index)*.8);
  room.ambush={wait:(room.kind==="boss"?1.85:room.id===0?1.45:1.1)+grace,
    serial:0,cycles:0,wave:null,art:null,counter:false};
}
function openLane(x,y){
  return x>bounds.left+4&&x<bounds.right-4&&y>bounds.top+4&&y<bounds.bottom-4&&!inObstacle(room,x,y,5);
}
function layAmbush(a){
  const {biome,seed}=room,trap=ambushes[biome],r=trap.r;
  const x=player.x,y=player.y,angle=((seed+a.serial*3)%4)*Math.PI/4;
  const direction=angle+(biome===2?Math.PI/4:0);
  const points=[];
  function lane(theta,delay){
    const dx=Math.cos(theta)*r*1.36,dy=Math.sin(theta)*r*1.36*.72;
    const reach=biome===2?5:biome===1?5:7;
    const n=biome===1?.093:.063;
    for(const sign of [-1,1]){
      for(let i=1;i<=reach;i++){
        const u=x+dx*sign*i,v=y+dy*sign*i;
        if(!openLane(u,v)||!clearLine(room,x,y,u,v,2))break;
        const offset=biome===0?i*n:biome===1?(i*sign+reach)*n:0;
        points.push({x:u,y:v,at:trap.warm+delay+offset,step:i*sign,axis:theta});
      }
    }
    points.push({x,y,at:trap.warm+delay+(biome===1?n*reach:0),step:0,axis:theta});
  }
  lane(direction,0);
  if(biome===2)lane(direction+Math.PI/2,.46);
  a.serial++;
  a.wave={age:0,points,victims:new Set(),end:Math.max(...points.map(p=>p.at))+trap.active};
  status(trap.name+" · Dash out of the red lane");
  sound([520,184,327][biome],.25,.045,"triangle",752);
}
function inSurgeNode(t,p,r){
  return Math.hypot(t.x-p.x,(t.y-p.y)/.72)<=r;
}
function stepAmbush(dt){
  const a=room.ambush;
  if(!a||room.cleared||ultimate||(training&&!room.drill)||!activeEnemies().length)return;
  const boss=room.kind==="boss"?enemies[0]:null;
  if(boss&&(!boss.hp||boss.rite))return;
  // Never start a second floor pattern during an interactive technique.
  if((boss?.spellCast?.specialty||boss?.spellCast?.window)&&!a.art&&!a.wave&&!a.pulses)return;
  if(wildZone(room.biome))return stepWildAmbush(a,dt);
  // Only one moving floor pattern at a time. Never stack a counter on a lane.
  if(a.art){stepDeathtrap(a,dt);return}
  if(!a.wave){
    if(boss?.broken>0)return;
    a.wait-=dt;
    if(a.wait<=0){
      if(a.counter||a.cycles%2===0)armDeathtrap(a);
      else layAmbush(a);
      a.cycles++;
    }
    return;
  }
  const {wave}=a,trap=ambushes[room.biome];
  const before=wave.age;
  wave.age+=dt;
  const actors=[player,...activeEnemies()];
  for(const p of wave.points){
    const t=wave.age-p.at;
    if(t<0||t>=trap.active)continue;
    if(before<p.at&&p.step===0){
      sound([303,116,510][room.biome],.18,.065,"triangle",48);
      ripples.push({x:p.x,y:p.y,life:.23,total:.23,radius:trap.r*1.8,color:dungeon.world.light});
    }
    for(const target of actors){
      if(!target.hp||wave.victims.has(target)||!inSurgeNode(target,p,trap.r))continue;
      if(elevation(target)>10||!clearLine(room,p.x,p.y,target.x,target.y))continue;
      // A well-timed dash clears the whole wave, even between adjacent nodes.
      if(target===player&&player.invulnerable>0&&!player.dashTime)continue;
      wave.victims.add(target);
      if(target===player){
        const hp=player.hp;
        damagePlayer(trap.damage,p.x,p.y);
        if(player.hp<hp&&room.biome===0)player.slow=.82;
      }else if(target.kind==="boss"){
        breakGuard(target,12);
      }else{
        hurtEnemy(target,17,dungeon.world.light);
        stunEnemy(target,.35);
        const [dx,dy]=norm(target.x-p.x||.001,target.y-p.y);
        recoil(target,dx,dy,64,5,.22);
      }
    }
  }
  if(wave.age>=wave.end){
    a.wave=null;
    a.wait=trapInterval();
  }
}
function drawAmbush(){
  if(wildZone(room.biome)){if(!room.cleared)for(const p of room.ambush?.pulses||[])drawWildPlate(p);return}
  const wave=room.ambush?.wave;
  if(!wave||room.cleared)return;
  const {biome}=room,trap=ambushes[biome],r=trap.r;
  const {color,light}=dungeon.world;
  ctx.save();
  if(ultimate)ctx.globalAlpha=.28;
  const waiting=wave.points.filter(p=>wave.age<p.at);
  // Joined outline, then inlay. Draw the live edge above the second
  // warning at a crossing so neither pulse gets hidden by the other.
  for(const pass of [0,1,2])for(const p of waiting){
    const {x,y,at,step,axis}=p,q=unit(wave.age/at);
    const hot=q>.77,stroke=hot?"#ffec95":"#ff615b";
    if(pass===0)pixelOval(x,y,r,r*.72,stroke,true);
    else if(pass===1)pixelOval(x,y,r-1,(r-1)*.72,hot?"#680e26":"#420d28",true);
    else {
      const u=biome===1?1:Math.sign(step)||1;
      const dx=Math.cos(axis)*u,dy=Math.sin(axis)*u;
      const v=(r-2)*q;
      pixelOval(x,y,v,v*.72,hot?"#dc283a":"#991135",true);
      if(step===0&&biome!==1){
        pixelOval(x,y,r*.65,r*.47,stroke);
        pixelOval(x,y,r*.31,r*.22,stroke,true);
      }else{
        const offset=(q-.5)*6;
        const atX=x+dx*offset,atY=y+dy*offset*.72;
        pixelLine([[atX-3*dx-5*dy,atY-2*dy+4*dx],[atX+2*dx,atY+2*dy],[atX-3*dx+5*dy,atY-2*dy-4*dx]],stroke,2);
      }
    }
  }
  for(const p of wave.points){
    const {x,y,at,step}=p,t=wave.age-at;
    if(t<0||t>=trap.active)continue;
    pixelOval(x,y,r,r*.72,"#270f2f",true);
    pixelOval(x,y,r,r*.72,light);
    const f=unit(t/trap.active),size=motionReduced?.7:Math.min(1,.42+f*5,1.5-f*1.48);
    const h=24*size;
    if(biome===0){
      glow(x,y-9,23,color,.39);
      for(const [shift,z] of [[-6,.61],[5,.78],[0,1.18]]){
        const H=Math.round(h*z),tilt=shift*.94+(step%3)*1.25;
        const ox=x+shift,oy=y+3;
        for(let j=0;j<H;j++){
          const k=j/H;
          const u=ox+Math.round(k*tilt);
          const s=Math.ceil((shift?4:6)*Math.min(.84+k*.44,(1-k)*1.58));
          box(ctx,u-s,oy-j,s+1,1,k>.66?"#b6faff":k<.26?"#3386f8":"#68e6ff");
          box(ctx,u+1,oy-j,s,1,k>.67?"#62d7ff":k<.3?"#2229aa":"#345ad9");
          box(ctx,u-s,oy-j,1,1,k>.33?"#ffffff":"#94ecff");
          if(k>.44)box(ctx,u,oy-j,1,1,"#f2ffff");
        }
        if(!shift)gleam(ox+tilt,oy-H,2,light);
      }
    }else if(biome===1){
      pixelOval(x,y,r-1,r*.6,"#ff4215",true);
      pixelOval(x,y,r-3,r*.42,"#ffcc57",true);
      for(const dx of [-10,9,-5,5,0]){
        const z=1.31-Math.abs(dx)/16+.12*Math.sin(dx+step);
        flame(x+dx,y+2,h*z,ambient+step+dx);
        const k=(f+.31*dx+6)%1;
        if(!motionReduced)box(ctx,x+dx*1.3,y-(12+26*k)*z,2,2,dx%2?"#ffbe3d":"#ff6537");
      }
    }else{
      const side=step%2?1:-1;
      pixelOval(x,y,r-2,r*.56,"#631ad2",true);
      pixelOval(x,y,r-5,r*.43,"#12032e",true);
      const u=side*(4+Math.sin(step*3+5*f)*4),v=h*(1+.28*Math.sin(step*4+f));
      const bolt=[[x,y+2],[x+u,y-v*.45],[x-u*.64,y-v*.38],[x+u,y-v]];
      glow(x,y-11,18,color,.44);
      pixelLine(bolt,"#7911ed",6);
      pixelLine(bolt,color,3);
      pixelLine(bolt,"#fff1ff",1);
      if(step%2===0)gleam(x+u,y-v,3,color);
    }
  }
  ctx.restore();
}
function ambushWarning(){
  const wave=room.ambush?.wave;
  if(!wave||wave.victims.has(player))return false;
  return wave.points.some(p=>wave.age<p.at&&inSurgeNode(player,p,ambushes[room.biome].r+2));
}
