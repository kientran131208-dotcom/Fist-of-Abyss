// Lock the point of impact once. The throw, claw and ray previews share the
// release coordinates, and an interrupted windup cannot leave a delayed hit.
function mobAim(a){
  const dx=a.fx,dy=a.fy,x=player.x,y=player.y;
  const far=(u,v,n)=>{
    let r=0;
    while(r+2<=n){
      const X=a.x+u*(r+2),Y=a.y+v*(r+2);
      if(X<bounds.left+a.radius||X>bounds.right-a.radius||Y<bounds.top+a.radius/2||Y>bounds.bottom-a.radius/2||inObstacle(room,X,Y,a.radius))break;
      r+=2;
    }
    return {x:a.x+u*r,y:a.y+v*r};
  };
  a.strikeX=x;a.strikeY=y;a.strikeRadius=20;
  a.windup=a.fullWindup=a.wind;a.pattern++;
  a.hunt={x,y,dx,dy,ox:a.x,oy:a.y,height:0,
    end:far(dx,dy,a.kind==="watcher"?239:distance(player,a)+25)};
  if(wildMobKinds[a.kind]!=null)wildAim(a);
}
function mobArc(a,t){
  if(wildMobKinds[a.kind]!=null)return wildMotion(a,t);
  const q=a.hunt;
  if(a.kind==="boar"||a.kind==="jackal"){
    const jump=a.kind==="jackal";
    const f=ramp(t,jump?.46:.64,1);
    q.height=jump?23*Math.sin(Math.PI*f):0;
    position(a,lerp(q.ox,q.end.x,f),lerp(q.oy,q.end.y,f));
    if(jump&&t>.85)a.face=q.dx>0?-1:1;
    if(!jump&&f>0&&f<1&&!motionReduced)burst(a.x,a.y,"#ff9630",2,22);
  }else if(a.kind==="bomber")q.height=0;
}
function mobStrike(a){
  if(wildMobKinds[a.kind]!=null)return wildStrike(a);
  const {x,y,ox,oy,dx,dy,end}=a.hunt;
  a.anim=a.swingTime=.28;
  a.recovering=({owl:1.16,crab:1.16,boar:.88,bomber:1.32,watcher:1.22,jackal:.91})[a.kind]*(voyage?.asura?.8:1);
  const hit=(inside,u,v)=>{
    if(inside&&clearLine(room,u,v,player.x,player.y))damagePlayer(a.damage,u,v);
  };
  attackAccent(a);
  if(a.kind==="owl"){
    for(const [j,angles] of [[0,[-.36,0,.36]],[1,[-.19,.19]]]){
      for(const turn of angles){
        const theta=Math.atan2(dy,dx)+turn;
        shots.push({x:ox,y:oy,side:a.face,vx:157*Math.cos(theta),vy:157*Math.sin(theta),
          life:2.4,muzzle:.16,type:"frost",damage:a.damage,delay:j*.23});
      }
    }
    sound(672,.22,.05,"triangle",228);
  }else if(a.kind==="crab"){
    for(const k of [-1,1]){
      const u=x+k*dy*16,v=y-k*dx*16;
      if(!inObstacle(room,u,v,1)){
        impact(u,v,"frost",19,.35);
        hit(Math.hypot(player.x-u,(player.y-v)/.76)<20,u,v);
      }
    }
    circleDanger(x,y,24,.57,"frost",10);
  }else if(a.kind==="boar"){
    hit(segmentDistance(player,ox,oy,end.x,end.y)<13,ox,oy);
    for(const p of [.22,.58,.94])circleDanger(lerp(ox,end.x,p),lerp(oy,end.y,p),14,.54+.17*p,"ember",10);
    impact(end.x,end.y,"ember",22);heavySound(true,.5);
  }else if(a.kind==="bomber"){
    impact(x,y,"ember",25);hit(Math.hypot(player.x-x,(player.y-y)/.76)<26,x,y);
    for(let i=0;i<3;i++){
      const t=Math.atan2(dy,dx)+TAU*i/3,u=x+37*Math.cos(t),v=y+30*Math.sin(t);
      if(openLane(u,v)&&clearLine(room,x,y,u,v))circleDanger(u,v,16,.61,"ember",10);
    }
    heavySound(true,.6);
  }else if(a.kind==="watcher"){
    hit(segmentDistance(player,ox,oy,end.x,end.y)<9,ox,oy);
    sound(902,.19,.054,"triangle",135);
  }else{
    hit(Math.hypot(player.x-x,(player.y-y)/.76)<23,x,y);
    visual("slash",x,y-13,.27,{dx:-dx,dy:-dy,turn:-1,color:"#ff4ea2"});
    sound(440,.15,.051,"sawtooth",53);
  }
}
function updateRivalMob(a,dt){
  if(a.windup>0){
    a.windup=Math.max(0,a.windup-dt);
    mobArc(a,1-a.windup/a.fullWindup);
    if(a.windup<=0)mobStrike(a);
    return;
  }
  if(a.anim>0||a.landing>.06||a.stagger?.age<.09)return;
  a.hunt=null;
  [a.fx,a.fy]=norm(player.x-a.x,player.y-a.y);
  if(Math.abs(a.fx)>.1)a.face=Math.sign(a.fx);
  const roomToAim=clearLine(room,a.x,a.y,player.x,player.y,a.kind==="boar"||a.kind==="jackal"?a.radius:0);
  const gap=distance(a,player);
  if(roomToAim&&gap<=a.reach&&!a.recovering){mobAim(a);return}
  if(a.reach>100&&roomToAim&&gap<64)moveEnemy(a,dt,true);
  else if(!roomToAim||gap>a.reach-5)moveEnemy(a,dt,false);
  else if(a.kind==="jackal"||a.kind==="owl"||wildMobKinds[a.kind]%3===0){
    const {fx,fy}=a;
    a.fx=-fy*a.detour;a.fy=fx*a.detour;
    moveEnemy(a,dt,false);a.fx=fx;a.fy=fy;
  }
}
function warnRivalMob(a){
  if(wildMobKinds[a.kind]!=null)return wildWarning(a);
  const q=a.hunt;if(!q)return;
  const {x,y,ox,oy,dx,dy,end}=q,p=unit(1-a.windup/a.fullWindup);
  const ink=p>.78?"#ffe996":"#ff5858";
  const mark=(u,v,r)=>{
    pixelOval(u,v,r,r*.76,"#df18384a",true);pixelOval(u,v,r,r*.76,ink);
    pixelOval(u,v,r*p,r*.76*p,"#ffce7d");
  };
  if(a.kind==="watcher"||a.kind==="boar"){
    const r=a.kind==="watcher"?9:13;
    for(const k of [-1,1]){
      const U=k*dy*r,V=-k*dx*r;
      pixelLine([[ox+U,oy+V],[end.x+U,end.y+V]],ink);
    }
    pixelLine([[ox,oy],[lerp(ox,end.x,p),lerp(oy,end.y,p)]],ink,2);
  }else if(a.kind==="owl"){
    for(const n of [-.36,-.19,0,.19,.36]){
      const t=Math.atan2(dy,dx)+n,len=distance(a,q)+12;
      for(let i=8;i<=len;i+=7){
        const X=ox+Math.cos(t)*i,Y=oy+Math.sin(t)*i;
        if(inObstacle(room,X,Y))break;
        box(ctx,X,Y,Math.abs(n)===.19?1:3,1,i/len<p?"#fff7b3":ink);
      }
    }
  }else if(a.kind==="crab"){
    for(const k of [-1,1])mark(x+k*dy*16,y-k*dx*16,20);
  }else if(a.kind==="bomber"){
    mark(x,y,26);
    const u=lerp(ox,x,p),v=lerp(oy-16,y,p)-Math.sin(Math.PI*p)*44;
    pixelOval(u,v,5,5,"#23162f",true);pixelOval(u,v,5,5,"#ff9b48");gleam(u+2,v-5,3,"#ffffb0");
  }else mark(x,y,23);
}
function watcherRay(a){
  if(!a.hunt||a.anim<=.07)return;
  const {ox,oy,end}=a.hunt,q=unit(a.anim/a.swingTime);
  const points=[[ox,oy-8],[end.x,end.y]];
  pixelLine(points,"#840d77",14*q);pixelLine(points,"#fc45b5",9*q);
  pixelLine(points,"#fffad2",3*q);gleam(end.x,end.y,q*9,"#fff2bb");
}
