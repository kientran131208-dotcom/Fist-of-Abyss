// Both the stationary plates and a room's periodic ambush use the same
// clock, outline and collision test. Dodging a pulse consumes its contact.
function wildGlyph(i,x,y,r,t,surface=ctx){
  const d=worlds[i],z=i-3,ang=motionReduced?0:t*(i===6?6:1.5);
  const lineAt=(points,c,w=1)=>pixelLine(points,c,w,surface);
  const pt=(a,l)=>[x+Math.cos(a)*l,y+Math.sin(a)*l];
  if(z===0){
    for(const k of [-1,1]){
      const path=[[x-k*r*.7,y+r*.5],[x+k*r*.26,y],[x+k*r*.43,y-r*.67]];
      lineAt(path,d.ink,4);lineAt(path,d.color,2);
      lineAt([path[1],[x+k*r*.83,y-r*.24]],d.light,2);
    }
  }else if(z===1){
    for(let k=-1;k<2;k++){
      const wave=Array.from({length:11},(_,j)=>[x+r*(j-5)/6,y+r*(k*.46+.14*Math.sin(j*.72+ang))]);
      lineAt(wave,k?d.color:d.light,2);
    }
  }else if(z===2||z===3){
    const n=z===2?8:12;
    for(let k=0;k<n;k++){
      const a=k*TAU/n+ang;
      const tooth=[pt(a,r*.54),pt(a+.28,r),pt(a+.43,r*.54)];
      shape(surface,tooth,k%2?d.light:d.color);
    }
    pixelOval(x,y,r*.57,r*.57,d.color,true,surface);
    pixelOval(x,y,r*.33,r*.33,z===3?d.ink:d.light,true,surface);
  }else if(z===4){
    for(let k=0;k<5;k++){
      const a=k*TAU/5+ang;
      shape(surface,[[x,y],pt(a-.46,r*.61),pt(a,r),pt(a+.46,r*.61)],k%2?d.light:d.color);
    }
    pixelOval(x,y,2,2,"#ffde88",true,surface);
  }else{
    for(let k=0;k<4;k++){
      const a=k*TAU/4+ang;
      shape(surface,[pt(a,r),pt(a+1.57,r*.24),pt(a+3.14,r*.31),pt(a-1.57,r*.24)],k%2?d.light:d.color);
    }
  }
}
const wildDurations=[.52,.78,.46,.84,.95,1.05];
function wildState(p){
  const i=room.biome,z=i-3,t=p.clock-1.05,len=wildDurations[z],progress=unit(t/len);
  const charge=unit(p.clock/1.05);
  let {x,y}=p,r=regions[i].radius,inner=0,hit=t>=0&&t<len,beat=0;
  if(i===6){
    p.track??=wildRail(p);
    x=lerp(p.track[0],p.track[1],progress);
  }
  if(i===7){
    beat=t>=.64?1:0;
    hit=hit&&(t<.22||beat===1);
    if(t>=.22)r=34;
  }
  if(i===8){
    r=17+progress*42;inner=r-12;
  }
  return {i,z,x,y,r,inner,t,hit,beat,len,charge,progress};
}
function wildRail(p){
  return [-1,1].map(sign=>{
    let x=p.x;
    for(let k=1;k<=26;k++){
      if(!openLane(x+2*sign,p.y)||inObstacle(room,x+2*sign,p.y,13))break;
      x+=2*sign;
    }
    return x;
  });
}
function nearPlate(p,s,a){
  const r=Math.hypot(a.x-s.x,(a.y-s.y)/.72);
  return r<=s.r&&r>=s.inner&&clearLine(room,p.x,p.y,a.x,a.y);
}
function wildWarningAtPlayer(){
  for(const p of [...room.traps||[],...room.ambush?.pulses||[]]){
    if(p.clock<0)continue;
    const s=wildState(p);
    if(s.hit||s.t>=s.len)continue;
    if(s.i===6?segmentDistance(player,p.track[0],p.y,p.track[1],p.y)<15:
      s.i===8?Math.hypot(player.x-p.x,(player.y-p.y)/.72)<59&&Math.hypot(player.x-p.x,(player.y-p.y)/.72)>=5:
      nearPlate(p,s,player))return true;
  }
  return false;
}
function pulseContact(p,dt){
  const s=wildState(p),d=regions[s.i];
  if(p.clock<=0)return;
  if(s.i===5&&s.t<0&&player.dashTime<=0&&distance(player,p)<65&&clearLine(room,p.x,p.y,player.x,player.y)){
    const [dx,dy]=norm(p.x-player.x,p.y-player.y);
    position(player,player.x+dx*41*dt,player.y+dy*41*dt);
  }
  if(!s.hit)return;
  if(p.flash!==s.beat){
    p.flash=s.beat;p.victims.clear();
    sound(166+41*s.z,.24,.035,"triangle",94);
    burst(s.x,s.y,dungeon.world.color,9,56);
  }
  for(const actor of [player,...activeEnemies()]){
    if(actor.kind==="boss"||p.victims.has(actor)||!nearPlate(p,s,actor)||elevation(actor)>10)continue;
    p.victims.add(actor);
    if(actor!==player){hurtEnemy(actor,24,dungeon.world.color);stunEnemy(actor,.39);continue}
    const hp=player.hp;
    damagePlayer(d.damage+(p.ambush?3:0),s.x,s.y);
    if(player.hp>=hp)continue;
    if(s.i===3)player.rooted=.52;
    if(s.i===4){
      const [dx,dy]=norm(player.x-s.x||.1,player.y-s.y);
      player.tide={dx,dy,left:.23};
    }
    if(s.i===5)player.slow=.81;
    status(d.trap+" · "+d.hint);
  }
}
function stepWildPlates(dt){
  const period=regions[room.biome].period;
  for(const p of room.traps){
    p.clock+=dt;
    if(p.clock>=period){p.clock-=period;p.flash=null;p.victims.clear()}
    pulseContact(p,dt);
  }
}
// The ambient wave chases the fighter's previous location, never a
// moving target. It leaves clear seams and stops during transformations.
function stepWildAmbush(a,dt){
  const z=room.biome-3;
  if(!a.pulses){
    if(room.kind==="boss"&&enemies[0].broken>0)return;
    a.wait-=dt;
    if(a.wait>0)return;
    const theta=(room.seed+a.cycles)%4*Math.PI/4;
    const n=a.counter?3:z===3||z===5?1:2;
    a.pulses=[];
    for(let j=0;j<n;j++){
      const o=offsetPoint(player,theta+(j===2?Math.PI:0),j?58:0);
      if(j&&(!openLane(o.x,o.y)||!clearLine(room,o.x,o.y,player.x,player.y)))continue;
      a.pulses.push({...o,clock:-j*.33,ambush:true,victims:new Set()});
    }
    a.counter=false;a.cycles++;
  }
  for(const p of a.pulses){p.clock+=dt;pulseContact(p,dt)}
  if(a.pulses.at(-1).clock>1.05+wildDurations[z]){
    a.pulses=null;a.wait=trapInterval();
  }
}
function drawWildPlate(p){
  if(p.ambush&&p.clock<0)return;
  const s=wildState(p),{x,y,r,t,i,hit,charge,progress,len}=s;
  const d=dungeon.world,active=p.clock>=0&&t<len;
  if(p.ambush&&!active)return;
  const ink=hit?d.light:charge>.72?"#ffdb74":"#ff5c62";
  ctx.save();if(ultimate)ctx.globalAlpha*=.24;
  if(!p.ambush){
    pixelOval(p.x,p.y,14,9,"#0d0d20cc",true);
    pixelOval(p.x,p.y,14,9,d.ink);
    pixelOval(p.x,p.y,11,7,d.color+"97");
    wildGlyph(i,p.x,p.y,7,ambient);
  }
  if(!active){ctx.restore();return}
  if(i===6){
    const [left,right]=p.track;
    for(const k of [-1,1])pixelLine([[left,y+k*11],[right,y+k*11]],ink);
    pixelLine([[left,y],[lerp(left,right,charge),y]],d.color,2);
  }
  if(i===8){
    const max=hit?r:59;
    pixelOval(x,y,max,.72*max,ink);
    pixelOval(x,y,s.inner,.72*s.inner,"#60ffcf");
    if(hit)for(let j=0;j<12;j++){
      const a=j*TAU/12+progress*2;
      wildGlyph(i,x+Math.cos(a)*(r-6),y+.72*Math.sin(a)*(r-6),6,ambient);
    }
  }else{
    pixelOval(x,y,r,r*.72,hit?d.color+"66":"#af23355d",true);
    pixelOval(x,y,r,r*.72,ink);
    if(i===7&&t>=.22&&t<.64)pixelOval(x,y,26,19,d.light+"77");
  }
  if(!hit){
    const prep=t<0?r*charge:r*unit((t-.22)/.42);
    pixelOval(x,y,prep,prep*.72,"#ffdc9b");
    if(p.ambush||i===6)wildGlyph(i,x,y,8,ambient);
    if(i===5)for(let k=0;k<19;k++){
      const a=k*2.4+charge*3,dist=63-((k*11+charge*52)%48);
      box(ctx,x+Math.cos(a)*dist,y+Math.sin(a)*dist*.7,2,2,d.color);
    }
  }else if(i!==8){
    const h=Math.sin(progress*Math.PI);
    glow(x,y,r*1.65,d.color,.32);
    wildGlyph(i,x,y-(i===6?0:9*h),r*(i===6?1:.48+h*.38),ambient);
    for(let j=0;j<6;j++){
      const a=j*TAU/6+progress*1.7;
      const u=x+Math.cos(a)*r*.83,v=y+Math.sin(a)*r*.59;
      if(i===3)pixelLine([[u,v],[u+4,v-h*11],[u-2,v-h*26]],d.color,3);
      else if(i===4)pixelOval(u,v-j*h*5,3,3,d.light);
      else if(i===7)wildGlyph(i,u,v,5,ambient);
      else box(ctx,u,v-12*h,2,3,d.light);
    }
  }
  ctx.restore();
}
