// Native pixel bounds of the five hand-aligned poses for each spirit.
const spiritSheets=[
  ["celestials",[
    [0,277,0,268,547,837,1110,1402],
    [280,545,0,272,548,840,1119,1402],
    [550,821,0,266,537,813,1120,1402],
    [825,1110,0,253,526,796,1118,1402]
  ]],
  ["wildGuardians",[
    [0,268,0,267,545,833,1120,1402],
    [280,561,0,284,552,822,1118,1402],
    [562,804,0,268,537,840,1124,1402],
    [810,1122,0,267,541,825,1115,1402]
  ]]
];
function loadGuardianPoses(){
  guardianSprites.push(burstFrames[4]);
  for(const [id,rows] of spiritSheets){
    const sheet=$("#"+id);
    for(const [top,bottom,...edges] of rows){
      const seq=[];
      for(let n=0;n<5;n++){
        const tile=document.createElement("canvas");
        tile.width=tile.height=224;
        const g=tile.getContext("2d"),w=edges[n+1]-edges[n],h=bottom-top;
        const k=224/Math.max(w,h);
        g.imageSmoothingQuality="high";
        g.drawImage(sheet,edges[n],top,w,h,(224-k*w)/2,(224-k*h)/2,k*w,k*h);
        const pixels=g.getImageData(0,0,224,224);
        for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]<48)pixels.data[i]=0;
        g.putImageData(pixels,0,0);seq.push(tile);
      }
      guardianSprites.push(seq);
    }
  }
}
function drawBlessing(){
  const s=player.blessing;
  if(!s.def&&!s.haste)return;
  const f=s.cast,c=s.def?.color||"#ff83ac";
  if(s.shield){
    ctx.save();
    const x=player.x,y=player.y-elevation(player)-14;
    glow(x,y,29,c,.25);
    pixelOval(x,y,17,20,c);
    for(let i=0;i<3;i++){
      const a=ambient*3+i*TAU/3;
      box(ctx,x+17*Math.cos(a)-1,y+20*Math.sin(a)-1,3,3,"#f1faff");
    }
    ctx.restore();
  }
  if(s.haste){
    for(let j=0;j<8;j++){
      const a=j*2.4+ambient*3,r=(ambient*1.4+j*.63)%1;
      const x=player.x+Math.cos(a)*19,y=player.y-36*r;
      glow(x,y,7,c,.48);box(ctx,x,y,2,2,j%2?c:"#93ffca");
    }
  }
  if(!f)return;
  const p=s.pet;
  if(!p)return;
  const id=s.def.id,a=f.age;
  const target=f.target?.hp?f.target:f;
  const x=target.x,y=target.y;
  const ally=id==="light"||id==="shell";
  const fade=ramp(a,0,.08)*(1-ramp(a,.54,.86));
  ctx.save();
  ctx.globalAlpha=fade*(motionReduced?.55:1);
  if(ally)sigil(player.x,player.y+1,28+22*fanOut(a*2),a*2,.55);
  if(id==="bolt"&&!motionReduced){
    let from={x:p.x,y:p.y-18};
    for(const m of f.marks){
      if(a-m.t<.27)bolt(from.x,from.y,m.x,m.y,c);
      from=m;
    }
  }
  if(id==="flame"&&p.attack&&f.beat<3){
    const end=f.events[f.beat],tx=x+[-22,21,0][f.beat]*f.sign;
    for(let j=5;j>=0;j--){
      const q=unit(1-(end-a+j*.014)/.15);
      if(!q)continue;
      const u=lerp(p.x+p.face*13,tx,q),v=lerp(p.y-p.attack.z-14,y-7,q)-9*Math.sin(q*Math.PI);
      glow(u,v,13,c,.68);
      ellipse(u,v,6-j*.67,5-j*.62,j<2?"#ffeb80":j<4?"#ff993d":"#ff4922");
    }
  }
  if(id==="fox"){
    for(let i=0;i<f.marks.length;i++){
      const mark=f.marks[i],q=(a-mark.t)/.25;
      if(q>=1)continue;
      const dir=i===1?-f.sign:f.sign,h=petGaits[s.index].size;
      ctx.save();ctx.globalAlpha*=.5*(1-q);
      ctx.translate(mark.x+dir*(39*q-12),mark.y-12*q);
      ctx.scale(dir,1);ctx.drawImage(followerFrames[s.index][3].tile,-h/2,-h*.6,h,h);
      ctx.restore();
    }
  }
  if(id==="ice"&&f.beat)crown(f.x,f.y,(a-f.events[0])/.4,41,c,true);
  if(p.attack&&!motionReduced){
    for(let i=0;i<10;i++){
      const q=(a*2+i*.17)%1;
      const u=p.x-p.face*q*23+Math.cos(i*12.41+a*7)*8;
      const v=p.y-9-p.attack.z-17*q+Math.sin(i*2.7)*5;
      box(ctx,u,v,i%3?1.5:2,2,i%3?c:"#fff1ce");
    }
  }
  ctx.restore();
}
