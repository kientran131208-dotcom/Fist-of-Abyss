// Joint locations use the same 128-unit coordinate space for each atlas tile.
// Sample each rigid part once. Combat keeps the original, complete poses.
const petSkeletons=[];
function petPiece(frame,outline,dark=false){
  const tile=document.createElement("canvas");
  tile.width=tile.height=224;
  const g=tile.getContext("2d");
  g.scale(224/128,224/128);
  g.beginPath();
  for(let j=0;j<outline.length;j+=2)g.lineTo(outline[j],outline[j+1]);
  g.closePath();g.clip();
  g.drawImage(frame,0,0,128,128);
  if(dark){
    g.globalCompositeOperation="source-atop";
    g.fillStyle="#0c0f405e";g.fillRect(0,0,128,128);
  }
  return tile;
}
function petPart(part,atX,atY,originX=atX,originY=atY,angle=0){
  ctx.save();ctx.translate(atX,atY);
  if(angle)ctx.rotate(angle);
  ctx.drawImage(part,-originX,-originY,128,128);ctx.restore();
}
function petLeg(frame,joints,rest,bend,top,shin,foot){
  const [x,y,kx,ky,ax,ay,bottom]=joints;
  const segment=(fromX,fromY,toX,toY,mask)=>({
    length:Math.hypot(toX-fromX,toY-fromY),
    angle:Math.atan2(toY-fromY,toX-fromX),
    sprite:[petPiece(frame,mask),petPiece(frame,mask,true)]});
  return {x,y,kx,ky,ax,ay,depth:bottom-ay,rest,bend,
    thigh:segment(x,y,kx,ky,top),calf:segment(kx,ky,ax,ay,shin),
    paw:[petPiece(frame,foot),petPiece(frame,foot,true)]};
}
function preparePetSkeletons(){
  function animal(i,pose,floor,body,tail,head,hind,front){
    const frame=guardianSprites[i][pose];
    const extra=a=>a&&{x:a[0],y:a[1],sprite:petPiece(frame,a.slice(2))};
    petSkeletons[i]={floor,body:petPiece(frame,body),tail:extra(tail),head:extra(head),
      legs:[petLeg(frame,...hind),petLeg(frame,...front)]};
  }
  // Xuanwu. Foreclaws and hind feet sit under the rim of the shell.
  animal(2,4,116,
    [0,0,128,0,128,96,113,108,93,111,76,101,51,100,33,104,16,97,0,96],
    null,null,
    [[28,92,22,101,25,109,115],26,-1,
      [12,92,38,92,39,106,24,108,10,106],
      [14,99,35,98,38,110,12,110],
      [13,106,35,105,43,116,12,116]],
    [[64,94,60,103,74,108,116],72,1,
      [47,97,64,89,77,94,72,108,49,108],
      [51,98,67,94,86,105,79,113,59,112],
      [64,105,76,101,91,106,91,118,64,118]]);
  // Thunder tiger
  animal(3,1,120,
    [34,87,50,72,48,50,69,33,88,33,98,65,111,67,108,86,97,94,80,97,62,99,49,103,34,109,29,100],
    [36,86, 0,51,43,51,43,77,38,94,16,109,0,103],
    [95,62, 76,25,127,25,127,75,108,84,96,81,83,66],
    [[42,92,34,105,24,116,125],31,1,
      [26,91,48,81,57,95,44,113,24,112],
      [21,101,42,101,34,118,16,120],
      [14,113,29,110,39,119,39,128,10,128]],
    [[78,79,71,96,72,110,121],83,1,
      [60,71,81,66,90,82,80,98,64,102,57,95],
      [62,90,78,90,80,111,64,113],
      [63,104,78,103,85,123,59,123]]);
  // Nine-tailed fox
  animal(4,1,116,
    [49,80,73,66,88,66,100,52,119,62,120,86,109,95,95,94,79,94,65,98,54,95],
    [64,80, 0,0,91,0,86,46,80,63,69,77,61,86,57,95,50,115,39,116,45,96,38,97,39,118,0,118],
    [98,69, 78,35,128,35,128,82,115,92,99,82,91,71],
    [[65,83,50,97,44,111,118],53,-1,
      [54,83,68,72,78,78,65,97,47,102,45,95],
      [45,94,53,94,55,105,47,114,41,112],
      [41,108,48,108,56,118,53,121,39,120]],
    [[90,84,104,96,108,108,116],95,1,
      [84,77,96,75,111,94,105,100,91,95,83,88],
      [100,91,108,91,111,112,104,112],
      [103,105,110,104,116,119,104,119]]);
  // Ice wolf
  animal(5,1,118,
    [22,82,56,77,47,66,61,54,50,45,80,38,96,55,113,67,105,95,91,101,59,93,37,101,23,98],
    [32,88, 0,33,50,33,50,71,45,81,31,88,22,95,0,94],
    [89,65, 70,35,128,35,128,68,105,79,99,92,83,80],
    [[43,88,30,101,19,113,120],32,-1,
      [26,87,45,79,57,86,45,103,30,106,23,98],
      [23,97,36,99,25,114,14,115],
      [13,110,22,108,30,123,8,123]],
    [[74,84,69,96,84,112,120],84,1,
      [59,83,78,75,83,86,77,101,66,102,59,96],
      [63,92,73,90,88,108,85,116,76,112],
      [77,108,87,108,98,122,75,123]]);
  // Obsidian ape. Broad knuckles support the weight on a longer forelimb.
  animal(6,0,121,
    [24,79,31,51,48,28,104,27,107,64,113,86,99,92,84,85,65,97,39,95,23,93],
    null,[95,66, 75,37,116,40,115,74,103,83,91,84,82,73],
    [[33,82,26,96,21,113,122],24,-1,
      [16,83,35,71,43,84,36,101,20,105,12,99],
      [13,92,34,93,30,115,6,116],
      [5,110,28,109,37,125,3,126]],
    [[54,70,53,93,67,111,122],73,1,
      [39,59,62,47,79,63,65,94,53,105,40,94],
      [42,85,61,84,77,102,76,116,57,116],
      [52,108,64,103,78,105,84,124,51,125]]);
  // Kirin
  animal(8,1,116,
    [28,83,45,71,47,57,74,52,89,44,103,61,108,84,96,91,78,94,75,101,67,101,65,92,52,89,40,94,29,91],
    [40,76, 0,40,46,40,51,60,48,73,38,81,29,86,22,105,0,105],
    [93,65, 46,10,126,10,126,60,105,66,100,75,87,68,71,56],
    [[49,80,33,93,29,110,116],37,-1,
      [36,79,57,69,65,80,53,93,30,99,29,91],
      [29,88,39,89,33,112,23,112],
      [24,106,33,105,40,118,23,119]],
    [[85,82,84,97,94,111,118],88,1,
      [78,79,91,75,94,93,89,101,80,98],
      [79,94,87,92,97,109,91,114],
      [86,105,95,105,105,118,92,119]]);
  prepareFlightParts();
}
// On stance, advancing the body by d moves the paw back by exactly d.
// The other diagonal pair folds at the knee and brings its feet forward.
function petStep(t,duty){
  t-=Math.floor(t);
  if(t<=duty)return [.5-t/duty,0];
  const swing=(t-duty)/(1-duty);
  const rise=Math.sin(Math.PI*swing);
  return [smooth(swing)-.5,rise*rise];
}
function petBone(part,far,x,y,u,v,sx,sy){
  const angle=Math.atan2(v-y,u-x)-part.angle;
  const extra=Math.max(0,Math.hypot(u-x,v-y)-part.length);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  // Retain overlap at the joint when a long stride straightens the leg.
  for(let j=0;j<=Math.ceil(extra/5);j++){
    const advance=Math.min(extra,5*j);
    ctx.drawImage(part.sprite[far],advance*Math.cos(part.angle)-sx,advance*Math.sin(part.angle)-sy,128,128);
  }
  ctx.restore();
}
function petFoot(leg,far,swing,step,bodyY,ankleShift,raised){
  const {x,y,kx,ky,ax,ay}=leg,hipY=y+bodyY-far*2;
  const hipX=x+ankleShift*.83;
  const tx=leg.rest+step+ankleShift,ty=raised-leg.depth;
  const dx=tx-hipX,dy=ty-hipY,span=Math.max(.01,Math.hypot(dx,dy));
  const l=leg.thigh.length,r=leg.calf.length;
  const along=clamp((span*span+l*l-r*r)/(2*span),0,l);
  const offset=leg.bend*Math.sqrt(Math.max(0,l*l-along*along));
  const jx=hipX+(dx*along-dy*offset)/span,jy=hipY+(dy*along+dx*offset)/span;
  petBone(leg.thigh,far,hipX,hipY,jx,jy,x,y);
  petBone(leg.calf,far,jx,jy,tx,ty,kx,ky);
  petPart(leg.paw[far],tx,ty,ax,ay,swing*.29);
}
function drawWalker(i,p,amount){
  const rig=petSkeletons[i],gait=petGaits[i],a=TAU*p.phase;
  const fast=p.run,move=amount,still=1-amount;
  const breath=motionReduced?0:Math.sin(p.time*2.75+i);
  const rise=move*(1.9+fast*1.7)*Math.cos(a*2+.46);
  const bodyY=rise+still*breath*1.03;
  const duty=lerp(.57,.30,fast);
  const reach=p.stride*duty*128/gait.size;
  const stepDir=Math.abs(p.stepX);
  const half=p.phase%.5;
  const airTime=.5-duty;
  const air=airTime>0?unit((half-duty)/airTime):0;
  const flight=move*4*air*(1-air)*airTime*gait.lift*3.4;
  const floor=rig.floor;
  const layer=(far)=>{
    for(let fore=0;fore<2;fore++){
      const leg=rig.legs[fore];
      const delay=fore?0:(i===6?.43:.5);
      const [push,swing]=petStep(p.phase+far*.5+delay,duty);
      const stride=move*push*Math.min(reach,gait.reach);
      const step=stride*(.34+.66*stepDir);
      const height=(i===2?5:i===6?7:10)+fast*3;
      const lifted=move*swing*height;
      const away=far?(i===6?(fore?32:15):i===2?16:8):0;
      const ground=floor-3*far-lifted+stride*p.stepY*.38;
      petFoot(leg,far,swing*move,step,bodyY,away,ground);
    }
  };
  ctx.save();
  ctx.translate(-64,-floor-flight);
  layer(1);
  if(rig.tail){
    const tail=rig.tail;
    const wag=move*(.095*Math.cos(a-.4)+.048)+still*breath*.044;
    petPart(tail.sprite,tail.x,tail.y+bodyY,tail.x,tail.y,wag);
  }
  petPart(rig.body,0,bodyY,0,0);
  if(rig.head){
    const h=rig.head;
    const nod=move*(.095+Math.sin(a*2-.6)*.042)+still*breath*.024;
    petPart(h.sprite,h.x,h.y+bodyY*.62,h.x,h.y,nod);
  }
  layer(0);ctx.restore();
}
function prepareFlightParts(){
  const long=guardianSprites[0][1];
  petSkeletons[0]={
    body:petPiece(long,[4,44,50,24,94,31,63,51,100,60,107,95,63,106,8,91]),
    tail:petPiece(long,[0,66,41,67,44,79,79,82,128,77,128,128,0,128]),
    head:petPiece(long,[0,0,128,0,128,56,82,56,52,47,51,61,34,70,0,57])
  };
  const phoenix=guardianSprites[1][2],raven=guardianSprites[7][1],wing=guardianSprites[7][3];
  petSkeletons[1]={
    body:petPiece(phoenix,[52,24,104,20,102,73,96,90,80,96,61,109,50,101,67,78,68,55]),
    tail:petPiece(phoenix,[0,85,32,76,68,78,76,91,59,100,47,128,0,128]),
    near:petPiece(phoenix,[24,14,49,12,62,38,70,51,87,60,77,74,61,83,35,76,26,51]),
    feathers:petPiece(phoenix,[0,0,45,0,39,28,47,64,32,75,0,72]),
    far:petPiece(phoenix,[0,0,49,0,62,38,70,51,87,60,77,74,61,83,0,70],true),
    arm:[78,66],wrist:[35,44],sweep:-.41,amplitude:.69
  };
  petSkeletons[7]={
    body:petPiece(raven,[40,76,72,62,97,49,128,35,128,86,104,105,80,99,63,92,46,99]),
    tail:petPiece(raven,[0,103,56,81,81,77,65,96,39,127,0,127]),
    near:petPiece(wing,[26,10,70,10,67,50,76,62,68,74,50,67,39,76,31,59]),
    feathers:petPiece(wing,[0,0,32,0,45,26,38,54,22,64,0,54]),
    far:petPiece(wing,[0,0,70,0,67,50,76,62,68,74,50,67,39,76,31,59,0,54],true),
    arm:[70,65],wrist:[34,45],sweep:-.17,amplitude:.76
  };
}
function drawFlier(i,p,amount){
  const rig=petSkeletons[i],a=p.wing*TAU;
  ctx.save();ctx.translate(-64,i===0?-105:-96);
  if(i===0){
    // The head leads the vertical motion. The lower coil settles last.
    const wave=motionReduced?0:Math.sin(a);
    petPart(rig.tail,58-wave*2,86,58,86,-wave*.082-amount*.09);
    petPart(rig.body,58,75,58,75,wave*.04);
    petPart(rig.head,53,44,53,44,-wave*.048+amount*.12);
  }else{
    const [ax,ay]=rig.arm,[wx,wy]=rig.wrist;
    const beat=Math.cos(a)-.13*Math.sin(a*2);
    // The recovery stroke trails the leading wing, with the far wing turned away.
    petPart(rig.far,ax+12,ay-4,ax,ay,rig.sweep+rig.amplitude*beat+.21);
    petPart(rig.tail,62,87,62,87,.18*amount+.084*Math.sin(a-.85));
    petPart(rig.body,78,72,78,72,.12*amount+.05*Math.sin(a));
    ctx.translate(ax,ay);ctx.rotate(rig.sweep+rig.amplitude*beat);ctx.translate(-ax,-ay);
    petPart(rig.feathers,wx,wy,wx,wy,.24*Math.sin(a-.3));
    petPart(rig.near,0,0);
  }
  ctx.restore();
}
