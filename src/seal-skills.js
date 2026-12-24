// New seals share the battle clock and the same line-of-sight tests as punches.
// Lock areas at cast time. Only pursuit skills and poison follow a victim.
function sealTarget(c,t){
  c.t=t;
  if(t){c.x=t.x;c.y=t.y}
}
function prepareSealCast(c){
  if(c.id===6){c.x=c.sx;c.y=c.sy;return}
  if(c.id===8)return;
  if(c.id===10){
    c.volley=foesInSight().filter(t=>!t.pendingDefeat);
    c.t=c.volley[0];
  }
  sealTarget(c,c.t||foesInSight()[0]);
}
function trackSeal(c,dt){
  if(c.id>=30){followInheritance(c,dt);return}
  const {id}=c;
  if(id===28){
    for(const t of around(c,98))if(t.kind!=="boss"&&!t.pendingDefeat){
      const q=1-Math.exp(-dt*4);
      position(t,lerp(t.x,c.x,q),lerp(t.y,c.y,q));stunEnemy(t,.09);
    }
    return;
  }
  if([23,24,26,29].includes(id)&&c.t?.hp)sealTarget(c,c.t);
  if(id===17){
    for(let i=shots.length-1;i>=0;i--){
      const t=shots[i];
      if(distance(t,c)<80&&clearLine(room,c.x,c.y,t.x,t.y)){
        shots.splice(i,1);burst(t.x,t.y,"#8effcc",3,22);
      }
    }
    for(const t of around(c,80)){
      if(t.pendingDefeat||t.kind==="boss")continue;
      const p=1-Math.exp(-dt*4);
      position(t,lerp(t.x,c.x,p),lerp(t.y,c.y,p));
      stunEnemy(t,.11);
    }
    return;
  }
  if(id===7||id===9||id===10||id===11||id===12||id===13||id===14){
    if(id===10&&c.volley.length)c.t=c.volley[c.beat%c.volley.length];
    if(!c.t?.hp||c.t.pendingDefeat){
      if(id===9||id===11)c.t=soulPrey();
      if(id===10)c.t=foesInSight().find(t=>!t.pendingDefeat);
    }
    if(c.t?.hp)sealTarget(c,c.t);
  }
}
function releaseSeal(c,def,targets){
  const {id,x,y,sx,sy,dx,dy,beat}=c,{ink,rim}=def;
  const heal=n=>player.hp=Math.min(player.maxHp,player.hp+n);
  const direct=c.t?.hp&&!c.t.pendingDefeat&&!c.t.rite&&c.t!==player?c.t:null;
  const hit=(t,n)=>{
    hurtEnemy(t,n,ink);
    return t.hp>0&&!t.rite;
  };
  switch(id){
    case 6:
      for(const t of targets(134)){
        const u=t.x-sx,v=t.y-sy;
        if(u*dx+v*dy<.59*Math.hypot(u,v))continue;
        if(hit(t,39))freeze(t);
      }
      bloomAt(x+dx*32,y+dy*32,1,77,ink,0);break;
    case 7:
      for(const t of targets(43))if(hit(t,18))breakGuard(t,9);
      visual("slash",x,y-9,.21,{dx:.8,dy:beat?-.6:.6,turn:beat?-1:1,color:ink});break;
    case 8:{
      const list=targets(92);
      for(const t of list)hit(t,52);
      heal(Math.min(12,list.length*4));bloomAt(x,y,3,116,ink,2);break;
    }
    case 9:
      if(direct&&hit(direct,61))freeze(direct);
      bloomAt(x,y-8,1,72,ink,1);break;
    case 10:
      if(direct&&hit(direct,21))ignite(direct,3);
      bloomAt(x,y-8,0,47,rim,0);break;
    case 11:
      if(direct){
        const t=direct;
        hit(t,t.kind==="boss"?64:t.hp<=t.maxHp*.25?t.hp:40);
        heal(5);bloomAt(x,y-12,3,67,ink,1);
      }
      break;
    case 12:
      for(const t of targets(54))if(hit(t,47)){
        recoil(t,dx,dy,74,39,.54);breakGuard(t,38);
      }
      impact(x,y,"frost",55,.33);break;
    case 13:
      for(const t of targets(51))if(hit(t,22))ignite(t,4);
      bloomAt(x,y-6,0,81,ink,1);break;
    case 14:
      if(direct&&hit(direct,11))direct.venom=.64;
      break;
    case 15:
      for(const t of targets(64))if(hit(t,56)){
        stunEnemy(t,1.15);breakGuard(t,55);
      }
      impact(x,y,"quake",60,.42);bloomAt(x,y,1,110,ink,1);break;
    case 16:
      for(const t of targets(63))if(hit(t,66)){
        const [u,v]=norm(t.x-x||dx,t.y-y||dy);
        recoil(t,u,v,188,11);ignite(t,4);
      }
      impact(x,y,"ember",58,.44);bloomAt(x,y,0,120,ink,2);break;
    case 17:
      for(const t of targets(80))if(hit(t,43))stunEnemy(t,1.05);
      bloomAt(x,y,3,90,ink,1);break;
  }
}

// Draw below combatants. Keep the middle of every area clear for warnings.
function drawSealCast(c,d,fade){
  const {id,x,y,sx,sy,dx,dy,times,age,beat}=c,{ink,rim,dark}=d;
  const n=Math.min(beat,times.length-1),last=times[n-1]||0;
  const u=unit((age-last)/(times[n]-last)),p=unit(age/times.at(-1));
  const sign=x===sx?(dx<0?-1:1):Math.sign(x-sx);
  const arc=Math.sin(u*Math.PI),hand=sign*(n%2?-1:1);
  ctx.save();
  ctx.globalAlpha=fade*(player.blessing.cast ? .5 : 1);
  if(!motionReduced&&age<times[0]+.14){
    const f=unit(age/times[0]),rush=id===9?ramp(f,.18,.94):0;
    const ox=lerp(sx-sign*(24-13*f),x-sign*8,rush),oy=lerp(sy,y,rush)-3;
    ctx.save();ctx.globalAlpha*=.58*(1-ramp(age,times[0],times[0]+.14));
    ctx.translate(ox,oy-8*Math.sin(f*Math.PI));ctx.scale(.7,.7);
    paintFoe(d.id,sampleEnemy([19,.21,7,.58,20,.84,8],f),0,0,sign);ctx.restore();
  }
  const pulse=(r,q=1)=>pixelOval(x,y,r*q,r*q*.6,ink+"b8");
  const star=(a,b,r=3)=>gleam(a,b,r,rim);
  const edge=(a,b,dir,r,w)=>{
    const u=Math.cos(dir),v=Math.sin(dir);
    shape(ctx,[[a-v*w,b+u*w],[a+u*r,b+v*r],[a+v*w,b-u*w],[a-u*w,b-v*w]],ink);
    pixelLine([[a,b],[a+u*r,b+v*r]],rim);
  };
  if(id===6){
    const theta=Math.atan2(dy,dx);
    for(let k=-4;k<=4;k++){
      const a=theta+k*.22,r=(95+18*Math.cos(k))*p;
      edge(x+r*Math.cos(a),y-6+r*Math.sin(a),a,14,4);
    }
  }else if(id===7){
    for(const side of [-1,1])edge(x+side*hand*35*(1-u),y-10+side*27*(1-u),Math.atan2(-side,-hand*side),22,4);
  }else if(id===8){
    const ring=[];
    for(let j=0;j<19;j++){
      const a=TAU*p-j*.133,r=80-j*1.4;
      ring.push([x+r*Math.cos(a),y+r*.66*Math.sin(a)-6]);
    }
    pixelLine(ring,ink,5);pixelLine(ring.slice(0,12),rim,2);star(...ring[0],5);
  }else if(id===9||id===11){
    const r=32*(1-p)+9;
    for(let k=0;k<6;k++){
      const a=TAU*k/6+p*2;
      edge(x+r*Math.cos(a),y-10+r*.7*Math.sin(a),a+Math.PI,8,3);
    }
    if(id===11){
      const f=ramp(age,.29,.54);
      star(lerp(x,sx,f),lerp(y,sy,f)-Math.sin(f*Math.PI)*30-10,5);
    }
  }else if(id===10||id===13){
    const a=lerp(sx,x,u)+hand*arc*(id===13?49:15),b=lerp(sy,y,u)-10-arc*(id===13?42:25);
    glow(a,b,21,ink,.5);
    if(id===10){
      for(let k=0;k<5;k++)edge(a,b,TAU*k/5+u*5,10,3);
      star(a,b);
    }else{
      flame(a,b,15,age);
      for(let j=1;j<5;j++){
        const v=Math.max(0,u-j*.06),z=Math.sin(v*Math.PI);
        pixelOval(lerp(sx,x,v)+hand*z*49,lerp(sy,y,v)-10-z*42,6-j,6-j,j<3?rim:ink,true);
      }
    }
  }else if(id===12){
    pulse(54,p);
    for(const s of [-1,1]){
      const a=x+s*20,b=y-51*ramp(p,.48,1);
      shape(ctx,[[a-8,y],[a,b+12],[a-s*12,b-6],[a+8,y]],ink);
      pixelLine([[a+s*5,y],[a,b+12],[a-s*12,b-6]],rim,2);
    }
  }else if(id===14){
    for(let j=0;j<6;j++){
      const a=TAU*j/6+1.9*age;
      pixelOval(x+18*Math.cos(a),y-5+6*Math.sin(a)-12*((p*4+j*.27)%1),2,2,ink,true);
    }
    if(!beat)for(const s of [-1,1])edge(x+7*s,y-26,Math.PI/2,18,4);
  }else if(id===15||id===16){
    pulse(id===15?64:63,1-p*.6);
    const r=12,a=x+sign*(id===16?60:12)*(1-p),b=y-r-91*(1-p*p);
    if(id===16)flame(a,b,36,age);
    else for(let j=1;j<=6;j++)pixelOval(a+j*2,b-j*5,3,4,rim);
    pixelOval(a,b,r,r,dark,true);
    pixelOval(a,b,r,r,ink);
    for(let j=0;j<7;j++){
      const angle=TAU*j/7+p*2.2;
      edge(a+8*Math.cos(angle),b+8*Math.sin(angle),angle,id===16?4:10,3);
    }
    star(a,b,4);
  }else if(id===17){
    const r=80-37*p;
    for(let k=0;k<8;k++){
      const a=k*TAU/8;
      const pt=(angle,f)=>[x+r*f*Math.cos(angle),y+r*f*.68*Math.sin(angle)];
      pixelLine([pt(a,.23),pt(a,1)],ink+"ad");
      for(const f of [.55,.88])pixelLine([pt(a,f),pt(a+.393,f*.81),pt(a+.785,f)],rim+"99");
      star(...pt(a,1),2);
    }
  }
  ctx.restore();
}

// A compact confirmation outside the fight. Simultaneous releases share
// one slot and do not obscure the pet banner, combo meter or trap name.
