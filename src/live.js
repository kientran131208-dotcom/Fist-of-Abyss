// A hit has a compression pose, a launch, airborne follow-through and
// landing. Use the simulated victim's height through the descending kick.
function drawReaction(t){
  const f=t.kick,boss=t.kind==="boss",base=frameOf(t);
  const floor=f.drop||(f.slam?f.duration*.16:0);
  const landed=!f.hold&&f.t>=f.duration;
  const wall=f.wall&&f.t-f.bonk<.073;
  const slam=floor&&f.t>=floor&&f.t<floor+.074;
  let key;
  if(f.t<.046||wall)key=9;
  else if(landed)key=f.t-f.duration<.09?11:6;
  else if(slam)key=11;
  else if(f.drop&&f.t<floor)key=10;
  else if(boss)key=f.z>10||f.fin?10:9;
  else if(f.hold)key=f.t>.158?15:10;
  else key=f.t<f.duration*.58?10:15;
  key=foeMotion.kick(base,f,wall,slam,landed,key);
  const y=t.y-f.z;
  ctx.save();
  ctx.globalAlpha=t.hp>0?1:1-ramp(f.t,f.duration-.09,f.duration+.07);
  ellipse(t.x,t.y,t.radius*(boss?1.8:1.55)/(1+f.z*.009),boss?7:5,"#060318a8");
  if(boss)glow(t.x,y-22,43,dungeon.world.color,.32);
  if(t.burnTicks)burnAtFeet(t.x,y,boss);
  paintFoe(base,key,t.x,y,-f.sign,t.flash,true);
  const h=foeHeight(base);
  if(t.chill)drawFreeze(t.x,y,h,boss,t.frozen>0&&f.t>.12);
  if(!boss&&t.hp>0){
    const top=Math.max(2,y-h-7);
    box(ctx,t.x-11,top,22,4,"#100819");
    box(ctx,t.x-10,top+1,Math.ceil(20*t.hp/t.maxHp),2,t.chill?"#63e9ff":"#ff5361");
  }
  ctx.restore();
}
// Return the same hand sockets used by normal combat. For a knee or kick,
// the impact tip belongs to the attacking limb, never to a detached glove.
function fighterPose(u){
  const k=u.action,hero=u.hero;
  const x=player.x,y=player.y-u.lift;
  const side=k?.hand||"left",sign=k?.sign||(u.dx<0?-1:1);
  const frames=stepFrames[hero],cycle=strikeFrames[hero];
  let pose=guardFrame(hero,ambient),lean=0,col=0,face=sign,drive=false,reachHand=false;
  if(k){
    const {b,landed,wind}=k;
    const gap=k.contact-u.timer,after=k.after||0;
    const hold=b.drop?k.dropTime+.032:k.link?.056:k.fin?.124:Math.min(.088,k.follow*.48);
    const start=3*b.move;
    const fist=!!(schools[hero].attacks[b.move]?.fist||hero===2&&k.fin);
    if(!landed&&gap>wind){
      const progress=unit(u.timer/k.contact);
      // Airborne fighters tuck their legs. Grounded approaches use the
      // same gait as play, with a bounded cadence during long rushes.
      if(hero===5&&u.index>0){
        pose=progress<.29?cycle[5]:transitionFrames[hero][2];
      }else if(hero===1&&u.index===1){
        pose=cycle[progress<.42?9:10];
      }else if(hero===4&&b.drop){
        pose=progress<.4?cycle[9]:transitionFrames[hero][2];
      }else if(hero===3&&k.fin){
        pose=progress<.25?cycle[9]:transitionFrames[hero][4];
      }else if(hero===0&&k.fin&&b.move===3){
        pose=cycle[progress<.37?5:9];
        if(progress<.37)face=-sign;
      }else if(u.lift>4){
        pose=cycle[start];
      }else if(k.route.span>8&&k.travel>1){
        const stride=Math.min(k.travel,u.timer*142);
        const step=runFrame(hero,stride,player.fx,player.fy);
        pose=step.pose;face=step.mirror?-1:1;
      }else pose=frames[3];
    }else if(!landed){
      const q=1-unit(gap/wind);
      pose=chamber(hero,b.move,q,wind);col=2;reachHand=fist;
      // Aerial follow-ups do not go through a grounded charge or landing.
      if(hero===5&&u.index>0){
        const air=transitionFrames[hero];
        if(b.move===0)pose=q<.52?air[2]:air[1];
        if(b.drop)pose=q<.51?air[4]:air[5];
      }
      const reach=clamp(sign*(u.focus.x-k.route.goal.x)-u.focus.radius*.43-k.limb.x,-4,4);
      lean=((b.lean||0)+reach)*ramp(q,.38,1)-(hero===2?2.4:1.25)*Math.sin(q*Math.PI);
    }else{
      const contact=(b.lean||0)+k.reach;
      const end=k.fin?(b.drop?.39:.345):k.follow;
      const q=ramp(after,hold*.62,end);
      lean=contact*(1-q);
      if(after<hold){
        pose=cycle[start+1];col=3;
        if(!b.drop)lean+=.82*Math.sin(after/hold*Math.PI);
        drive=reachHand=fist;
      }else if(after<end){
        pose=withdraw(hero,b.move,phase(after,hold,end));col=4;reachHand=fist;
        if(b.drop)pose=cycle[start+2];
        else if(hero===5&&b.hold)pose=after<hold+.035?cycle[start+2]:transitionFrames[hero][2];
        else if(hero===0&&b.move===2&&u.lift>3)pose=transitionFrames[hero][4];
      }else if(k.fin&&after<end+.104){
        pose=frames[3];
      }
    }
  }else if(u.timer>.05)pose=frames[3];
  const grip=col===3?pose.contact:pose.left||pose.right||{x:7,y:-22};
  return {x,y,sign:face,side,row:k?.style??0,col,pose,grip,lean,angle:0,drive,reachHand};
}
function paintFighterPose(s,afterimage=false){
  const {x,y,sign,side,pose,angle,lean,drive}=s;
  const state={pose,dx:sign,dy:0,mirror:sign<0,tilt:angle,side,drive:0,punch:drive,reachHand:s.reachHand,shade:s.shade};
  drawHero({x:x+sign*lean,y,left:player.left,right:player.right,punchSide:side},state,afterimage);
}
function frameDuel(u){
  const k=u.action,cam=u.camera;
  const enter=ramp(u.age,u.reel.intro-.09,u.reel.intro+.26);
  const release=k?.fin&&k.landed?1-ramp(k.after,.15,k.follow):1;
  const extra=k?.fin?ramp(u.timer,0,k.contact)*(.21-(k.landed?.32*fanOut(k.after/.23):0)):0;
  const z=motionReduced?1:1+enter*release*(.19+extra);
  const x=clamp(cam.x,24,426),y=clamp(cam.y,24,246);
  // Air combat can rise above the upper wall. Extend the dark roof behind
  // the fighters instead of cutting the launch or the descending kick short.
  const scrollY=Math.min((z-1)*y,z*(cam.roof??0));
  const scrollX=clamp((z-1)*x,Math.max(0,(Math.max(player.x,u.focus.x)+29)*z-WIDTH),
                     Math.max(0,(Math.min(player.x,u.focus.x)-29)*z));
  ctx.translate(-Math.round(scrollX*2)/2,-Math.round(scrollY*2)/2);
  ctx.scale(z,z);
  if(scrollY<0){
    const sky=ctx.createLinearGradient(0,-175,0,0);
    sky.addColorStop(0,"#050415");sky.addColorStop(.75,"#16132e");sky.addColorStop(1,"#08081b");
    box(ctx,-18,-216,490,224,sky);
    for(let i=0;i<95;i++){
      const x=i*137%449,y=-2-(i*73%184);
      box(ctx,x,y,i%4?1:2,1,i%3?"#898acc66":dungeon.world.color);
    }
    for(let i=0;i<19;i++){
      const h=4+(i*43)%16;
      box(ctx,i*25,-h,21,h+1,"#080719");box(ctx,i*25,-h,21,1,"#46446a");
    }
  }
}
function martialFlourish(u,k){
  const p=unit(u.timer/k.contact),q=k.landed?k.after:0;
  const c=fighters[u.hero].color;
  const x=u.focus.x,y=u.focus.y,z=elevation(u.focus);
  const fx=player.x,fy=player.y-u.lift,t=k.landed?1:p;
  ctx.save();
  if(u.hero===0&&k.fin&&!motionReduced){
    const a=Math.PI*t*1.7;
    ctx.globalAlpha=.83*(1-ramp(q,0,.22));
    curl(fx,fy-20,a-2,a,16,39,k.accent,3,.45,.2);
    curl(fx,fy-20,a+1,a+3,12,34,k.ink,2,.45,.2);
  }else if(u.hero===1){
    ctx.globalAlpha=.75*(1-ramp(q,.02,.3));
    const a=t*5+q*6;
    for(let i=0;i<2;i++)curl(fx,fy,a+i*Math.PI-2.1,a+i*Math.PI,13,34,c,2,.4);
  }else if(u.hero===2&&k.landed){
    ctx.globalAlpha=1-ramp(q,.06,.39);
    fissures(k.x,k.y,unit(q/.4),k.fin?95:55,c,9,.35);
    pixelOval(k.x,k.y,15+fanOut(q/.32)*60,6+fanOut(q/.32)*18,k.accent);
  }else if(u.hero===3&&u.index>0){
    // The real fighter traverses the path. Shadows close from other sides.
    const alpha=ramp(p,.08,.62)*(1-ramp(q,.047,.21));
    const count=k.fin?2:1;
    for(let j=0;j<count;j++){
      const sign=j?k.sign:-k.sign,move=j?0:1;
      const slide=fanOut(phase(p,.15,1));
      const sx=lerp(k.source.x,x-sign*(23+j*3),slide);
      const sy=lerp(k.source.y,y-z+(j?-16:3),slide);
      if(!clearLine(room,sx,sy+z,x,y))continue;
      const frame=3*move+(!k.landed?0:q<.087?1:2);
      ctx.globalAlpha=alpha*.75;
      glow(sx,sy-20,26,c,.61);
      paintFighterPose({x:sx,y:sy,sign,side:k.hand,pose:strikeFrames[3][frame],
        lean:0,angle:0,drive:false,shade:true},true);
    }
  }else if(u.hero===4){
    ctx.globalAlpha=1-ramp(q,.07,.43);
    const a=t*3+u.age*3;
    for(let i=0;i<3;i++){
      const s=a+i*TAU/3;
      curl(x,y-z-12,s,s+2,14,45,"#ff3758",2,.61,i*.77);
    }
    if(k.landed&&k.fin)for(let i=0;i<10;i++){
      const j=unit(q/.33-i*.052);
      const ox=lerp(k.x,fx,j),oy=lerp(k.y-9,fy-18,j)-Math.sin(j*Math.PI)*(12+2*i);
      pixelOval(ox,oy,2,2,i%2?c:"#ff3053",true);
    }
  }else if(u.hero===5){
    ctx.globalAlpha=.78*(1-ramp(q,.085,.37));
    const h=Math.max(0,z,u.lift);
    for(let i=0;i<4;i++){
      const w=(u.age*1.9+i*.25)%1;
      const a=u.age*9+i*2.7,r=12+20*w;
      curl(x,y-(h+9)*w,a-2.8,a,r*.81,r,i%2?c:k.ink,2,.27);
    }
    if(k.b.drop&&k.landed&&!k.crashed){
      const end=y-z-7;
      for(const sign of [-1,1]){
        ribbon([[x+sign*24,k.touchY-33],[x+sign*16,end-19],[x+sign*6,end]],c,3);
      }
    }
  }
  ctx.restore();
}
function duelTrails(u){
  const {x,y}=player,k=u.action;
  ellipse(x,y,15,5,"#060419ba");
  pixelOval(x,y,15,5,fighters[u.hero].color);
  if(k)martialFlourish(u,k);
  for(const echo of u.echoes){
    const dt=u.age-echo.time;
    if(dt<.023||Math.hypot(x-echo.x,y-u.lift-echo.y)<8)continue;
    ctx.save();ctx.globalAlpha=(1-unit(dt/.092))*.26;
    paintFighterPose(echo,true);ctx.restore();
  }
  const current=fighterPose(u);
  if(k&&!motionReduced){
    const age=k.landed?k.after:0;
    const t=k.landed?1:ramp(u.timer,k.contact-.07,k.contact);
    if(t>.02&&age<.09){
      const {x,y,grip,lean,angle,sign}=current;
      const gx=x+sign*(lean+grip.x*Math.cos(angle)-grip.y*Math.sin(angle));
      const gy=y+grip.y*Math.cos(angle)+grip.x*Math.sin(angle);
      const tipX=k.landed?k.touchX:gx,tipY=k.landed?k.touchY:gy;
      if(k.b.drop&&k.landed)glow(tipX,gy,22,k.accent,.46);
      const nodes=[];
      const arc=[1,27,-45][k.style];
      for(let i=0;i<=14;i++){
        const a=i/14;
        const f=(1-a)*t;
        const curve=k.style===2?14*Math.sin(f*Math.PI):0;
        nodes.push([tipX+sign*(curve-f*26),tipY+f*arc+Math.sin(Math.PI*f)*(k.style===1?7:-4)]);
      }
      ctx.save();ctx.globalAlpha=.76*(1-age/.09);
      ribbon(nodes,k.ink,7,"#fffaea");ctx.restore();
    }
  }
}
function liveFighter(u){
  const {x,y}=player,k=u.action;
  paintFighterPose(fighterPose(u));
  if(k?.landed&&k.after<(k.b.drop?.057:.105)){
    const p=k.after/.105;
    glow(k.touchX,k.touchY,14+9*p,k.ink,.44*(1-p));
    if(!motionReduced){
      pixelOval(k.touchX,k.touchY,3.5*(1-p),3.5*(1-p),"#fff5c5",true);
      if(p>.05)pixelOval(k.touchX,k.touchY,3+14*p,5+15*p,k.accent);
    }
  }
  const markY=y-u.lift-54;
  for(let i=0;i<4;i++)box(ctx,x-3+i,markY+i,7-i*2,1,"#b9ffed");
}
// Anchor each elemental strike at contact or on a specific victim. The
// foreground is reserved for the fighter, the victim, and the two gloves.
function drawSurgeFloor(u){
  if(u.act&&u.action){paintStrange(u);return}
  for(const {k,time} of u.impacts){
    const {x,y,fin,sign,ink:c,accent:b,style,move,type}=k;
    const p=(u.age-time)/(fin?.51:.32);
    if(p>=1)continue;
    const q=fanOut(p),s=fin?1.45:1;
    const v=k.touchY;
    ctx.save();ctx.globalAlpha=unit((1-p)*4)*(fin?.78:.85);
    const r=(14+q*35)*s;
    glow(x,v,34*s,c,.29*(1-p));
    if(!fin&&(style===2||type==="quake")) fissures(x,y,p,r*1.25,b,7,sign*.21);
    if(fin||style===2)pixelOval(x,y,r,r*.42,c);
    if(curios[type]){
      paintCurio({x,y:v,dx:sign,dy:0,ox:k.source.x,oy:k.source.y-13,type,color:c,boost:s*1.27,echo:fin},p);
    }else if(type==="hook"){
      for(const t of k.targets){
        if(t!==u.focus)chainLink(x,v,t.x,t.y-elevation(t)-12,p,c);
      }
      const end=u.focus;
      for(const side of [-1,1]){
        const dx=side*Math.min(67,r);
        chainLink(x+dx,y+side*6,end.x,end.y-elevation(end)-12,p,c);
      }
    }else if(type==="spark"){
      const power=move==="storm"?3:1;
      for(let i=0;i<power;i++){
        const h=unit((p-i*.13)*1.9);
        if(h>0&&h<1)bolt(x+(i*39-32)*sign,v-122+88*h,x+10*i*sign,v,c);
      }
    }else if(type==="frost"){
      if(move!=="shatter")crown(x+sign*8,y,p,39*s,c,true);
      else {
        for(let i=0;i<12;i++){
          const j=i*2.4,d=q*(31+i%4*13),px=x+Math.cos(j)*d,py=v+Math.sin(j)*d*.7+28*p*p;
          shape(ctx,[[px-3,py-4],[px+3,py-9],[px+2,py+5]],i%2?"#52c9ff":"#e6ffff");
        }
      }
    }else if(type==="quake"){
      if(move!=="rift")crown(x+sign*16,y,p,33*s,c,false);
    }else if(type==="ember"){
      for(let i=0;i<(fin?3:1);i++)firePlume(x+sign*i*26,y,p-i*.1,55*s-i*7,i);
      if(move==="blast")flipbook("blast",x,v,63*s,p,sign);
    }else if(type==="launch"||type==="rocket"){
      if(type==="rocket")firePlume(x,y,p,38*s,2);
      flipbook("blast",x+sign*9,v,53*s,p,sign);
    }else{
      const isBeast=oneOf(type,"tiger shark phoenix");
      const center=isBeast?x-sign*11:x;
      flipbook(type,center,v-(isBeast?16:3),s*(isBeast?76:64),p,sign,.94);
      if(type==="phoenix")firePlume(x+sign*9,y,p,45*s,5);
      if(type==="gravity"||type==="solar"){
        for(let j=0;j<2;j++)curl(x,v,p*6+j*Math.PI,p*6+j*Math.PI+2.6,10,r,c,2,.56,j*.66);
      }
    }
    if(fin&&p<.78){
      const other=type===u.pair.a?u.pair.b:u.pair.a;
      if(curios[other]&&other!==type&&p>.12)paintCurio({x:x-sign*21,y:v,dx:-sign,dy:.2,type:other,color:b,boost:.92},(p-.12)*1.45);
      if(other==="frost")crown(x-sign*20,y,p*1.3,28,b,true);
      if(other==="ember")firePlume(x-sign*20,y,p*1.3,53,3);
      if(other==="spark"&&p<.5)bolt(x-sign*r,v-45,x,v,b);
      if(other==="quake")fissures(x,y,p*1.3,66,b,5);
      if(other==="hook")chainLink(x-sign*r,y,x,v,p,b);
      if(other==="shark"||other==="gravity"||other==="solar"){
        curl(x,y,.2+p*4,5+p*5,r*.6,r,b,3,.39,.1);
      }
      if(other==="phoenix"||other==="tiger")flipbook(other,x-sign*21,v-29,78,p*1.28,sign,.72);
    }
    ctx.restore();
  }
}
