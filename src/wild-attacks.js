// An enemy queues a small set of shapes during windup. Moving strikes
// and damage share the same clipped end point. A stagger cancels release.
function wildAim(a){
  const q=a.hunt,i=wildMobKinds[a.kind],{x,y,dx,dy,ox,oy,end}=q;
  const angle=Math.atan2(dy,dx);
  q.shapes=[];
  function spot(x,y,r,delay=0){
    if(openLane(x,y))q.shapes.push({x,y,r,delay});
  }
  function stroke(x,y,theta,len,r){
    const u=Math.cos(theta),v=Math.sin(theta);
    let l=0;
    while(l<len&&openLane(x+(l+2)*u,y+(l+2)*v))l+=2;
    q.shapes.push({line:true,x,y,u:x+u*l,v:y+v*l,r});
  }
  const volley=(n,spread,speed,delay=0,offset=0)=>{
    for(let k=0;k<n;k++){
      const t=angle+offset+spread*(k-(n-1)/2);
      q.shapes.push({shot:true,x:ox,y:oy,dx:Math.cos(t),dy:Math.sin(t),speed,delay});
    }
  };
  switch(i){
    case 0:spot(x,y,20);spot(x+dy*14,y-dx*14,19,.43);break;
    case 1:volley(5,.27,117);break;
    case 2:q.leap=20;spot(x,y,27);for(const n of [-1,1])spot(x+dy*34*n,y-dx*34*n,17,.47);break;
    case 3:stroke(ox,oy,angle,103,11);break;
    case 4:volley(3,.42,114);volley(2,.39,152,.32);break;
    case 5:for(const k of [-1,1])spot(x+dy*14*k,y-dx*14*k,18);spot(x,y,30,.5);break;
    case 6:spot(x,y,17);spot(x,y,25,.66);break;
    case 7:for(const n of [-1,0,1])stroke(ox,oy,angle+.37*n,181,6);break;
    case 8:spot(ox,oy,48);break;
    case 9:case 11:
      q.rush=true;q.shapes.push({line:true,x:ox,y:oy,u:end.x,v:end.y,r:i===9?12:16});
      if(i===11)for(const k of [-1,1])spot(x+dy*25*k,y-dx*25*k,20,.41);
      break;
    case 10:for(let j=0;j<4;j++)volley(1,0,181,.13*j,(j-1.5)*.069);break;
    case 12:q.leap=24;spot(x,y,23);break;
    case 13:spot(x,y,24);spot(x+dx*35,y+dy*35,22,.51);break;
    case 14:for(let j=0;j<3;j++)spot(x+j*27*dx,y+j*27*dy,22,j*.33);break;
    case 15:q.leap=16;spot(x,y,21);spot((x+ox)/2,(y+oy)/2,20,.47);break;
    case 16:volley(8,TAU/8,131,0,Math.PI/8);break;
    case 17:q.shapes.push({x:ox,y:oy,r:95,inner:40});break;
  }
}
function wildMotion(a,p){
  const q=a.hunt;
  if(a.kind==="mummy"&&p>.09&&p<.87&&!player.dashTime&&distance(a,player)<88){
    const pull=53*(p-(q.pullAt??p))*a.fullWindup;
    position(player,player.x-pull*q.dx,player.y-pull*q.dy);
  }
  q.pullAt=p;
  if(!q.leap&&!q.rush)return;
  const f=ramp(p,q.rush?.59:.43,1);
  if(!f)return;
  const dest=q.leap&&a.kind!=="tengu"?q:q.end;
  position(a,lerp(q.ox,dest.x,f),lerp(q.oy,dest.y,f));
  if(q.leap)q.height=Math.sin(Math.PI*f)*q.leap;
  if(a.kind==="tengu"&&f>.8)a.face=q.dx>0?-1:1;
  if(q.rush&&!motionReduced)burst(a.x,a.y-7,dungeon.world.color,1,29);
}
function wildStrike(a){
  const q=a.hunt,i=wildMobKinds[a.kind],color=dungeon.world.color;
  a.anim=a.swingTime=.31;a.recovering=[.84,1.38,1.21][i%3];
  const type=regions[room.biome].element;
  for(const s of q.shapes){
    if(s.shot){
      shots.push({x:s.x,y:s.y,vx:s.dx*s.speed,vy:s.dy*s.speed,delay:s.delay,side:a.face,muzzle:.17,damage:a.damage,type,life:2.6});
      continue;
    }
    if(s.delay){circleDanger(s.x,s.y,s.r,s.delay,type,a.damage);continue}
    const r=Math.hypot(player.x-s.x,(player.y-s.y)/.76);
    if((s.line?segmentDistance(player,s.x,s.y,s.u,s.v)<s.r:r<=s.r&&r>=(s.inner||0))&&
        clearLine(room,s.x,s.y,player.x,player.y)){
      const was=player.hp;
      damagePlayer(a.damage,a.x,a.y);
      if(was>player.hp&&(i===3||i===17)){
        const [dx,dy]=norm(player.x-s.x,player.y-s.y);
        for(let k=0;k<11;k++)if(position(player,player.x+dx*3,player.y+dy*3))break;
      }
    }
    if(!s.line){
      if(i===0||i===12||i===15)visual("slash",s.x,s.y-14,.3,{dx:q.dx,dy:q.dy,turn:i===12?-1:1,color});
      burst(s.x,s.y-4,color,9,58);
      ripples.push({x:s.x,y:s.y,life:.21,total:.21,radius:s.r,color});
    }
  }
  if(i%3===2)heavySound(true,.53);
  else sound(i%3?537:248,.17,.053,"triangle",67);
}
function wildWarning(a){
  const q=a.hunt,p=unit(1-a.windup/a.fullWindup);
  if(!q)return;
  const hot=a.windup<=0,tint=hot?dungeon.world.color:p>.73?"#ffed89":"#ff6665";
  for(const s of q.shapes){
    if(s.delay)continue;
    if(s.shot){
      if(hot)continue;
      for(let n=14;n<Math.min(a.reach+8,144);n+=8){
        const x=s.x+s.dx*n,y=s.y+s.dy*n;
        if(!openLane(x,y))break;
        box(ctx,x,y,2,2,n<p*a.reach?"#fff7ad":tint);
      }
    }else if(s.line){
      const [u,v]=norm(s.u-s.x,s.v-s.y);
      for(const f of [-1,1]){
        const dx=f*v*s.r,dy=-f*u*s.r;
        pixelLine([[s.x+dx,s.y+dy],[s.u+dx,s.v+dy]],tint);
      }
      pixelLine([[s.x,s.y],[lerp(s.x,s.u,p),lerp(s.y,s.v,p)]],hot?"#fffdd9":tint,hot?5:1);
    }else{
      if(!s.inner)pixelOval(s.x,s.y,s.r,s.r*.76,hot?tint+"5a":"#ff24453c",true);
      else pixelOval(s.x,s.y,s.inner,s.inner*.76,"#80ffbf");
      pixelOval(s.x,s.y,s.r,s.r*.76,tint);
      const r=lerp(s.inner||0,s.r,p);
      pixelOval(s.x,s.y,r,r*.76,"#fff39c");
      if(hot)wildGlyph(room.biome,s.x,s.y-9,13,ambient);
    }
  }
}

