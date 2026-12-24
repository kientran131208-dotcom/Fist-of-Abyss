// The camera travels from the live dungeon into a five-pose animated
// transformation. The emblem, clouds and debris all use the paused game clock.
function renderAscension(b){
  const r=b.rite,t=r.age,i=room.biome,d=lordOf(b);
  const intro=ramp(t,0,.42),returning=ramp(t,1.76,2.18),focus=intro*(1-returning);
  const heat=ramp(t,.12,1.12),burstTime=t-1.12,explosion=unit(burstTime/.76);
  const flash=motionReduced?0:Math.max(0,1-Math.abs(burstTime)*8.5);
  const h=motionReduced?0:Math.sin(Math.PI*phase(t,.53,1.79))*[5,2,11,5,9,6,2,8,11][i];
  const z=1+focus*(motionReduced?.42:.75+.09*heat+.036*flash);
  const sign=r.face;
  const cx=lerp(b.x,225,focus),cy=lerp(b.y,193,focus);
  const jiggle=!motionReduced&&burstTime>0?3*Math.cos(74*t)*(1-ramp(burstTime,0,.31)):0;
  ctx.save();
  ctx.fillStyle="#080716";ctx.fillRect(0,0,450,270);
  ctx.save();
  ctx.translate(cx+jiggle,cy);ctx.scale(z,z);ctx.translate(-b.x,-b.y);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(backdrop,0,0,450,270);
  if(focus<1){ctx.globalAlpha=1-focus;drawPlayer()}
  ctx.restore();
  ctx.fillStyle="rgba(5,4,24,"+focus*.83+")";ctx.fillRect(0,0,450,270);
  // Pixel clouds and ripples are behind the silhouette.
  ctx.save();ctx.globalAlpha=focus;
  const ox=cx,oy=cy-83;
  glow(ox,oy,178,d.dark,.84);
  glow(ox,oy,107,d.ink,.48+flash*.3);
  for(let n=0;n<3;n++){
    const rad=58+n*22+10*heat+explosion*65;
    pixelOval(ox,cy-6,rad,rad*.27,n===1?d.ink:d.dark);
    for(let k=0;k<12;k++){
      const a=k*TAU/12+(n===1?1:-1)*t;
      const x=ox+Math.cos(a)*rad,y=cy-6+Math.sin(a)*rad*.27;
      box(ctx,x-2,y-1,5,2,d.rim);
    }
  }
  if(d.frontier){
    const radius=44+heat*34+explosion*80;
    const angle=motionReduced?0:t*(.46+.29*heat);
    for(let j=0;j<8;j++){
      const a=angle+j*TAU/8;
      const x=ox+Math.cos(a)*radius,y=oy+Math.sin(a)*radius;
      const x2=ox+Math.cos(a+TAU*3/8)*radius,y2=oy+Math.sin(a+TAU*3/8)*radius;
      pixelLine([[x,y],[x2,y2]],d.ink+"aa");
      lordGlyph(d,x,y,8+heat*6,t);
    }
    pixelOval(ox,oy,radius+8,radius+8,d.rim);
    pixelOval(ox,oy,radius+12,radius+12,d.ink);
  }else if(["yuki","ronin","weaver"].includes(d.key)){
    rivalSeal(d,ox,oy,t,heat,explosion);
  }else if(i===0){
    // A shell of frost grows from the floor, then cleaves into facets.
    for(let j=-8;j<=8;j++){
      const k=Math.abs(j),side=Math.sign(j);
      const size=(38+(j*27+550)%74)*ramp(t,.14+k*.03,.54+k*.042);
      const x=ox+j*14+explosion*side*74,y=cy-9+Math.cos(j)*6+explosion*54;
      const dx=j*6+side*explosion*33;
      const tip=y-size-heat*38;
      shape(ctx,[[x-16,y],[x+dx,tip],[x+18,y],[x+5,y+5]],d.dark);
      shape(ctx,[[x+dx,tip],[x+2,y-8],[x+18,y]],d.ink);
      pixelLine([[x-16,y],[x+dx,tip],[x+9,y-23]],d.rim,2);
      if(j%2===0)gleam(x+dx,tip,3,d.ink);
    }
  }else if(i===1){
    // Molten seams, two stone chains pulled apart and a volcanic updraft.
    for(let j=0;j<18;j++){
      const a=j*2.4,R=45+heat*80+explosion*137;
      const dx=R*Math.cos(a),dy=R*Math.sin(a)*.46;
      const crack=[[ox,cy],[ox+dx*.46+7,cy+dy*.35],[ox+dx*.59-4,cy+dy*.66],[ox+dx,cy+dy]];
      pixelLine(crack,d.dark,5);pixelLine(crack,d.rim,1);
    }
    for(const side of [-1,1])for(let j=0;j<13;j++){
      const x=ox+side*(j*11+31+explosion*53),y=cy+Math.cos(j)*7;
      const H=(44+heat*53)*(1+.32*Math.sin(j*2+t*11));
      flame(x,y,H*.72,t+j);
      pixelLine([[x-2,y],[x+side*4,y-H*.54],[x,y-H*.72]],d.ink,3);
    }
    for(let k=0;k<2;k++)for(let j=-13;j<=13;j++){
      const x=ox+j*17+Math.sign(j)*explosion*146,y=oy+j*(k?6:-6)+explosion*130;
      pixelOval(x,y,10,j%2?3:7,"#ff872e");pixelOval(x,y,9,j%2?2:6,"#ffdf7b");
    }
  }else{
    // A crimson sun eclipses its corona. Wings and feathers break the seal.
    const R=48+heat*34+explosion*50;
    glow(ox,oy,R+66,d.ink,.84);ellipse(ox,oy,R,R,"#140620");
    for(let n=0;n<3;n++)pixelOval(ox,oy,R+n*3,R+n*3,n===1?d.rim:d.ink);
    for(let j=0;j<28;j++){
      const a=j*TAU/28+t*.46,X=Math.cos(a),Y=Math.sin(a);
      const L=j%2?13:28;
      shape(ctx,[[ox+R*X+3*Y,oy+R*Y-3*X],[ox+(R+L)*X,oy+(R+L)*Y],[ox+R*X-3*Y,oy+R*Y+3*X]],j%2?d.rim:d.ink);
    }
  }
  ctx.restore();
  const key=sampleEnemy([0,.17,1,.48,2,.89,3,1.12,4,1.48,12,1.7,11,1.92,10],t);
  ctx.save();ctx.translate(cx+jiggle,cy);ctx.scale(z,z);
  pixelOval(0,0,30,6,"#070620b0",true);
  if(b.lord||d.frontier){
    const ready=t<1.1;
    const frame=sampleEnemy([6,.17,9,.35,21,.72,19,.91,7,1.1,20,1.28,8,1.5,20,1.71,7,1.9,17,2.05,6],t);
    paintFoe(ready?d.key:d.id,frame,0,-h,sign,flash*.15);
  }else paintFoe(d.id,16+key,0,-h,sign,flash*.15);
  ctx.restore();
  ctx.save();ctx.globalAlpha=focus;
  const n=motionReduced?15:64;
  for(let j=0;j<n;j++){
    const a=2.39996*j+(motionReduced?0:t*.24);
    const reach=burstTime<0?35+((j*149+380-heat*129)%164):29+(72+j%11*19)*(1-(1-explosion)**2);
    const x=ox+reach*Math.cos(a),y=oy+reach*.79*Math.sin(a)+explosion**2*47;
    const L=j%7+3;
    if(i===0){
      shape(ctx,[[x,y-L],[x+3,y],[x,y+L],[x-3,y]],j%2?d.ink:d.rim);
      box(ctx,x-1,y-L*.6,1,L,"#ffffff");
    }else if(i===1){
      box(ctx,x-2,y-3,4,L,d.dark);box(ctx,x-1,y-4,3,L-1,d.ink);box(ctx,x,y-1,2,3,d.rim);
    }else{
      shape(ctx,[[x+L*.7,y-L],[x+2,y+2],[x-L,y+L],[x-2,y-3]],j%3?d.ink:"#9937ed");
      pixelLine([[x-L,y+L],[x+2,y-2]],d.rim);
    }
    if(j%9===1)gleam(x,y,L*.54,d.rim);
  }
  if(flash>0){
    ctx.globalAlpha=flash*.51;box(ctx,0,0,450,270,d.rim);
    ctx.globalAlpha=flash;box(ctx,0,oy,450,2,"#fff9ee");
  }
  ctx.restore();
  // Letterbox and name reveal remain outside the moving camera.
  const bars=Math.round(focus*14);
  box(ctx,0,0,450,bars,"#080718");box(ctx,0,270-bars,450,bars,"#080718");
  ctx.globalAlpha=focus;
  for(const dir of [-1,1])pixelLine([[225+dir*64,24],[225+dir*114,24]],d.ink);
  comicText("P H A S E   I I",225,28,12,d.rim,"center",3);
  const shown=ramp(t,.91,1.22)*(1-returning);
  if(shown>0){
    ctx.globalAlpha=shown;
    box(ctx,0,203,450,53,"#080518da");
    const width=110*shown;
    box(ctx,225-width,203,width*2,1,d.ink);
    comicText(d.name.toUpperCase(),225,231,25,"#fff5da","center",3);
    comicText(d.spells.join("    ◆    "),225,248,10,d.ink);
  }else comicText("AWAKENED",225,235,17,d.rim,"center",3);
  ctx.restore();
}

// Each new awakening breaks a distinct seal behind the live sprite.
function rivalSeal(d,x,y,t,heat,burst){
  const a=motionReduced?0:t,reach=48+58*heat+burst*44;
  const at=(angle,r)=>[x+Math.cos(angle)*r,y+Math.sin(angle)*r];
  if(d.key==="weaver"){
    for(let n=0;n<10;n++){
      const angle=n*TAU/10+a*.16;
      pixelLine([[x,y],at(angle,reach*1.5)],d.ink,2);
      for(let k=1;k<=5;k++){
        const r=reach*k*.25;
        pixelLine([at(angle,r),at(angle+TAU/20,r*.79),at(angle+TAU/10,r)],k%2?d.rim:d.ink);
      }
      const [u,v]=at(angle,reach);gleam(u,v,5,d.rim);
    }
  }else if(d.key==="ronin"){
    for(let i=0;i<6;i++){
      const angle=i*TAU/6+a*.72;
      const blade=[at(angle-.21,reach*.62),at(angle-.15,reach*1.14),
        at(angle+.24,reach*1.49),at(angle,reach),at(angle+.08,reach*.54)];
      shape(ctx,blade,d.dark);pixelLine(blade.slice(0,3),d.rim,4);pixelLine(blade.slice(2),d.ink,4);
      pixelLine([at(angle-.36,reach*.65),at(angle+.19,reach*.65)],"#ffad2b",6);
      const [u,v]=blade[2];gleam(u,v,6,"#fff9c7");
    }
  }else if(d.key==="yuki"){
    for(let j=0;j<20;j++){
      const step=(Math.PI+.74)*heat/20,z=1.5*Math.PI+step*(j-10);
      const v=(r,q)=>[x+Math.cos(z+q)*r,y+58+Math.sin(z+q)*r];
      const fold=[v(18,0),v(reach*1.54,0),v(reach*1.54,step),v(18,step)];
      shape(ctx,fold,j%2?"#267ab8":"#124374");pixelLine(fold.slice(0,3),d.ink,2);
      pixelLine([v(reach*1.3,0),v(reach*1.36,step/2),v(reach*1.3,step)],d.rim,2);
    }
  }
}
