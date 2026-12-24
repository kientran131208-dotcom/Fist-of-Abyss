function powerImpact(fx) {
  const {x,y,type,life,radius,total}=fx;
  const p=1-life/total;
  ctx.save();
  ctx.globalAlpha=Math.min(life*5,1);
  const color=gloves[type].color;
  const r=radius*(.2+Math.sin(p*1.57)*.8);
  pixelOval(x,y,r,r*.65,color);
  for(let k=0;k<10;k++){
    const a=k*Math.PI/5+p;
    gleam(x+r*Math.cos(a),y+r*.69*Math.sin(a)-6,3*(1-p),color);
  }
  ctx.restore();
}
function cameraImpact() {
  if(!camKick || motionReduced) return;
  const {life,dx,dy,power}=camKick;
  const p=life/.135;
  const kick=power*Math.cos((1-p)*Math.PI*2.7)*p;
  ctx.translate(Math.round(dx*kick),Math.round(dy*kick));
}
function flashHit(f,p){
  glow(f.x,f.y,f.heavy?21:15,f.color,.42*(1-p));
}
function arcCut(x,y,a,r,from,to,color,thick=2) {
  const points=[];
  for(let i=0;i<=22;i++){
    const t=from+(to-from)*i/22;
    const u=r*Math.cos(t),v=r*.64*Math.sin(t);
    points.push([x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]);
  }
  pixelLine(points,color,thick);
}
function powerTrack(f) {
  const {x,y,ox,oy,dx,dy,kind,color}=f;
  const p=1-f.life/f.total;
  const dir=dx<0?-1:1;
  const a=Math.atan2(dy,dx);
  const opacity=Math.min(1,(1-p)*3.7);
  const rise=Math.sin(Math.PI*p);
  ctx.save();
  ctx.globalAlpha=opacity;
  if(kind==="hit") flashHit(f,p);
  else if(kind==="return"){
    glow(x,y-10,32,color,(1-p)*.37);
  }
  else if(kind==="ko") {
    const weight=f.boss?.31:1;
    const fall=unit(p/.75),slide=(1-(1-fall)**2)*weight;
    const u=x+dx*24*slide,v=y+dy*19*slide-Math.sin(Math.PI*fall)*14*weight-f.alt*(1-fall);
    ctx.globalAlpha=1-ramp(p,.26,1);
    const key=p<.18?9:p<.48?10:p<.74&&!f.boss?15:11;
    paintFoe(f.base,key,u,v,-dir,p<.24?.1:0);
  } else if(kind==="curio")paintCurio(f,p);
  else if(spiritTypes.includes(kind)){
    const span={phoenix:91,gravity:89,tiger:83,rocket:79,solar:f.nova?122:51,shark:86}[kind];
    if(kind==="shark"){
      const end=Math.min(f.len,Math.max(30,Math.hypot(x-ox,y-oy)+14));
      const px=ox+dx*end,py=oy+dy*end;
      energyMove(kind,px,py,ox,oy,dir,p,span,"#53cdff","#ccfaff");
      for(let i=1;i<4;i++){
        const q=phase(p,i*.12,i*.12+.53);
        if(!q||q===1)continue;
        const d=end+(f.len-end)*i/3;
        const u=ox+dx*d,v=oy+dy*d;
        curl(u,v,q*5,q*5+5.2,7,24,"#359fff",4,.43);
        jets(u,v,q,29,color,"#cfffff",11);
      }
    }else{
      energyMove(kind,x,y,ox,oy,dir,p,span,color,kind==="gravity"?"#b058ff":"#ffe383",!!f.nova);
    }
  } else if(kind==="slash"){
    const b=a+f.turn*.65;
    arcCut(x,y-9,b,15+p*15,-1.7,1.35,color,4);
    arcCut(x,y-9,b,17+p*15,-1.7,1,"#ffffcf",2);
  }
  ctx.restore();
}
