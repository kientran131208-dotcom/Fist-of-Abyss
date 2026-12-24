// On the room's combat clock, alternate lane traps with pursuit patterns.
// Each pulse locks once, with the same projected shape for aim and damage.
const deathtrapTypes=[
  {name:"Twin Saws",hint:"Dodge sideways, then turn",warm:.61,damage:16},
  {name:"Fire Trail",hint:"Keep moving",warm:.68,damage:14},
  {name:"Soul Snare",hint:"Dash through the spikes",warm:.79,damage:18}
];
function trapInterval(){
  const boss=room.kind==="boss"&&enemies[0];
  const gap=boss?(boss.phase===2?1.22:1.96):room.id===0?2.08:1.67;
  return (training?gap:dungeon.curve.rest*(boss?.86:room.id===0?1.15:1))*(voyage?.asura?.76:1);
}
function queueReprisal(){
  const a=room.ambush,b=enemies[0];
  if(!a||training||room.kind!=="boss"||!b?.hp)return;
  // Do not allow a fresh floor strike to be concealed under the cut-in.
  // Retarget on release, even if R carried the boss over the 50% gate.
  a.pulses=null;
  a.art=a.wave=null;
  a.counter=true;a.wait=dungeon.curve.reprisal;
}
function armDeathtrap(a){
  const id=room.biome,d=deathtrapTypes[id];
  const count=id===2?1:id===0?2:voyage?.asura?4:3;
  const art=a.art={id,age:0,counter:a.counter,steps:[],count,bottom:player.y<104,
    spacing:id===0?.69:.43,axis:(room.seed+Math.floor(a.cycles/2))%2};
  a.counter=false;
  lockPulse(art);
  status((art.counter?"Retaliation · ":"")+d.name+" · "+d.hint);
}
function lockPulse(art){
  const {id,steps}=art,def=deathtrapTypes[id];
  const x=player.x,y=player.y;
  const at=steps.length*art.spacing;
  const warm=def.warm-(voyage?.asura?.07:0);
  const f={x,y,at,warm,spent:false,age:0};
  if(id===0){
    const vertical=(art.axis+steps.length)%2,dir=(room.seed+steps.length)%2?1:-1;
    f.dx=vertical?0:dir;f.dy=vertical?dir:0;
    const span=side=>{
      let gap=0;
      for(let i=4;i<=110;i+=4){
        const u=x+f.dx*i*side,v=y+f.dy*i*side;
        if(!openLane(u,v)||inObstacle(room,u,v,8))break;
        gap=i;
      }
      return gap;
    };
    f.from=span(-1);f.to=span(1);
    f.speed=voyage?.asura?289:252;
    f.end=warm+(f.from+f.to)/f.speed+.09;
  }else if(id===1){
    f.end=warm+.71;
  }else{
    f.end=warm+1.13;
  }
  steps.push(f);
  sound([674,325,485][id],.13,.043,"triangle",[1010,105,130][id]);
}
function sawProgress(f){
  return clamp((f.age-f.warm)*f.speed-f.from,-f.from,f.to);
}
function ringRadius(f){
  return 88-72*unit((f.age-f.warm)/.76);
}
function inDeathtrap(id,f,warn){
  const dx=player.x-f.x,dy=player.y-f.y;
  const t=f.age-f.warm;
  if(f.spent||f.age>=f.end||(!warn&&t<0))return false;
  if(id===0){
    const dot=dx*f.dx+dy*f.dy;
    const s=warn?clamp(dot,sawProgress(f),f.to):sawProgress(f);
    return Math.hypot(dx-f.dx*s,dy-f.dy*s)<=14&&clearLine(room,f.x,f.y,player.x,player.y);
  }
  const r=Math.hypot(dx,dy/.74);
  if(id===1)return r<=24;
  if(t>=.87)return r<=26;
  const radius=ringRadius(f);
  return warn?r<=radius+7:t<.76&&Math.abs(radius-r)<=7;
}
function deathtrapWarning(){
  const art=room.ambush?.art;
  return art&&art.steps.some(f=>inDeathtrap(art.id,f,true));
}
function stepDeathtrap(a,dt){
  const art=a.art,id=art.id;
  art.age+=dt;
  if(art.steps.length<art.count&&art.age>=art.steps.length*art.spacing)lockPulse(art);
  for(const f of art.steps){
    const prev=f.age;f.age=art.age-f.at;
    if(f.age>=f.end)continue;
    if(prev<f.warm&&f.age>=f.warm){
      sound([590,140,210][id],.2,.073,"triangle",id===0?1150:45);
      if(id===1)burst(f.x,f.y,"#ff9c27",8,46);
    }
    if(id===2&&prev<f.warm+.87&&f.age>=f.warm+.87){
      heavySound(true,.7);burst(f.x,f.y,"#ef93ff",12,74);
    }
    if(!inDeathtrap(id,f,false)||(player.invulnerable>0&&player.dashTime<=0))continue;
    f.spent=true;
    const hp=player.hp;
    damagePlayer(deathtrapTypes[id].damage+(art.counter?3:0),f.x,f.y);
    if(hp>player.hp){
      if(id===0)player.slow=.67;
      status(deathtrapTypes[id].name+" · "+deathtrapTypes[id].hint);
    }
  }
  if(art.steps.length===art.count&&art.steps.every(f=>f.age>=f.end)){
    a.art=null;a.wait=trapInterval();
  }
}
function drawIceWheel(f){
  const {x,y,dx,dy}=f,q=unit(f.age/f.warm),s=sawProgress(f);
  const px=x+dx*s,py=y+dy*s,tx=x+dx*f.to,ty=y+dy*f.to;
  const firing=f.age>=f.warm;
  const warn=q>.76?"#ffea91":"#ff535c";
  const wx=dy*14,wy=dx*14;
  shape(ctx,[[px-wx,py-wy],[px+wx,py+wy],[tx+wx,ty+wy],[tx-wx,ty-wy]],"#dc173447");
  for(const i of [-1,1]){
    pixelLine([[px+wx*i,py+wy*i],[tx+wx*i,ty+wy*i]],warn);
  }
  for(let k=20;k<f.to-s;k+=18){
    const u=px+k*dx,v=py+k*dy;
    pixelLine([[u-4*dx+4*dy,v-4*dy+4*dx],[u,v],[u-4*dx-4*dy,v-4*dy-4*dx]],warn);
  }
  if(firing&&!motionReduced){
    for(const l of [-1,0,1]){
      const tail=Math.min(s+f.from,l===0?30:20),a=px+dy*l*7,b=py+dx*l*7;
      pixelLine([[a-dx*tail,b-dy*tail],[a,b]],l===0?"#d3ffff":"#4ebcff",2);
    }
  }
  pixelOval(px,py,14,14,"#112047",true);
  pixelOval(px,py,14,14,warn);
  const spin=motionReduced?0:f.age*5+Math.max(0,f.age-f.warm)*6;
  const point=(a,r)=>[px+Math.cos(a)*r,py+Math.sin(a)*r];
  for(let i=0;i<8;i++){
    const a=i*TAU/8+spin;
    const tip=point(a+.47,14);
    shape(ctx,[point(a,5),tip,point(a+.78,8),point(a+.78,5)],"#3289da");
    shape(ctx,[point(a,6),tip,point(a+.43,8)],"#89dfff");
    pixelLine([point(a,6),tip],firing?"#edffff":"#6adfff",2);
  }
  pixelOval(px,py,6,6,"#112543",true);
  pixelOval(px,py,6,6,"#8feeff");
  pixelOval(px,py,1+q*3,1+q*3,warn,true);
}
function drawCinderMine(f){
  const {x,y}=f,p=unit(f.age/f.warm),t=f.age-f.warm;
  pixelOval(x,y,24,18,"#3e0e23dd",true);
  pixelOval(x,y,24,18,p>.76?"#ffe082":"#ff535c");
  if(t<0){
    pixelOval(x,y,p*23,p*17,"#d02e32a1",true);
    pixelOval(x,y,p*23,p*17,"#ff953a");
    for(const i of [-1,1]){
      box(ctx,x+i*16-5,y,11,1,"#ffc771");box(ctx,x,y+i*12-4,1,9,"#ffc771");
    }
    pixelOval(x,y,4,3,"#ffe380");
    return;
  }
  const h=motionReduced?8:5+15*(1-t/.71);
  glow(x,y,32,"#ff410b",.49);
  pixelOval(x,y,22,16,"#c52f1b",true);
  for(let i=0;i<7;i++){
    const a=i*TAU/7;
    flame(x+Math.cos(a)*17,y+Math.sin(a)*11,h*(.6+i%3*.16),f.age+i);
  }
  pixelOval(x,y,10,7,"#ffcf52",true);
}
function drawSoulLock(f){
  const {x,y}=f,r=ringRadius(f),t=f.age-f.warm;
  const hot=t>=0;
  const ink=hot?"#ff70df":"#ff535c";
  if(t<.76){
    for(const d of [-7,7])pixelOval(x,y,r+d,(r+d)*.74,ink);
    const turn=motionReduced?0:f.age*.62;
    for(let i=0;i<28;i++){
      const a=i*TAU/28+turn;
      const point=(v,s)=>[x+v*Math.cos(a+s),y+.74*v*Math.sin(a+s)];
      const tooth=[point(r+3,-.11),point(r-6,0),point(r+3,.11)];
      if(hot)shape(ctx,tooth,"#a42bba");
      pixelLine(tooth,hot?"#fff2bd":i/28<f.age/f.warm?"#ffb356":"#994c88",hot?2:1);
    }
  }
  const power=unit(f.age/(f.warm+.87));
  pixelOval(x,y,26,19,"#2e0b41c9",true);
  pixelOval(x,y,26,19,"#ff5067");
  pixelOval(x,y,25*power,18*power,"#ab2693",true);
  pixelOval(x,y,24*power,18*power,"#ffc195");
  pixelOval(x,y,10,7,"#0a051a",true);
  if(t>=.87){
    const p=unit((t-.87)/.26);
    glow(x,y,41,"#ff3bac",.85);
    pixelOval(x,y,25,18,"#d1369c",true);
    pixelOval(x,y,23-8*p,17-6*p,"#ffd0fb",true);
    pixelOval(x,y,20-10*p,15-8*p,"#520842",true);
    gleam(x,y,17,"#fff9c2");
  }
}
function drawDeathtrap(){
  const art=room.ambush?.art;
  if(!art||room.cleared)return;
  ctx.save();ctx.beginPath();
  ctx.rect(bounds.left-1,bounds.top-1,bounds.right-bounds.left+2,bounds.bottom-bounds.top+2);ctx.clip();
  if(ultimate)ctx.globalAlpha=.24;
  const draw=[drawIceWheel,drawCinderMine,drawSoulLock][art.id];
  for(const f of art.steps)if(f.age<f.end)draw(f);
  ctx.restore();
}
