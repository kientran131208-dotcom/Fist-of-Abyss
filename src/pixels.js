// Render combat effects on the 450 x 270 game grid, including the borders.
function pixelOval(cx,cy,rx,ry,color,fill=false,surface=ctx) {
  cx=Math.round(cx); cy=Math.round(cy);
  rx=Math.round(rx); ry=Math.round(ry);
  if (rx<1 || ry<1) return;
  surface.fillStyle=color;
  let prev=-1;
  for(let j=ry;j>=0;j--) {
    const half=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
    const span=Math.max(1,half-prev);
    const row=y=>{
      if(fill || !half) surface.fillRect(cx-half,y,2*half+1,1);
      else {
        surface.fillRect(cx-half,y,span,1);
        surface.fillRect(cx+half-span+1,y,span,1);
      }
    };
    row(cy+j);
    if(j) row(cy-j);
    prev=half;
  }
}

function pixelLine(points,color,size=1,surface=ctx) {
  surface.fillStyle=color;
  const shift=size>>1;
  for(let i=1;i<points.length;i++) {
    const [x0,y0]=points[i-1], [x1,y1]=points[i];
    const dx=x1-x0,dy=y1-y0;
    const length=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
    for(let j=0;j<=length;j++) {
      surface.fillRect(Math.round(x0+dx*j/length)-shift,Math.round(y0+dy*j/length)-shift,size,size);
    }
  }
}

const hitsheet=[];
function loadEffects() {
  const x=[0,282,618,952,1254], y=[0,312,618,939,1254];
  for(let i=0;i<4;i++){
    const row=[];
    for(let j=0;j<4;j++){
      const texture=document.createElement("canvas");
      texture.width=texture.height=52;
      const p=texture.getContext("2d");
      p.imageSmoothingQuality="high";
      p.drawImage($("#fxSheet"),x[j],y[i],x[j+1]-x[j],y[i+1]-y[i],0,0,52,52);
      row.push(texture);
    }
    hitsheet.push(row);
  }
}

function drawHit(row,frame,x,y,size) {
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(hitsheet[row][frame],Math.round(x-size/2),Math.round(y-size*.78),Math.round(size),Math.round(size));
  ctx.restore();
}

function gleam(x,y,n,color,surface=ctx) {
  n=Math.max(1,Math.round(n));
  box(surface,x-n,y,2*n+1,1,color);
  box(surface,x,y-n,1,2*n+1,color);
  box(surface,x-1,y-1,3,3,"#fffee6");
}

function flame(x,y,size,t) {
  const tick=Math.floor(t*12);
  const sway=Math.round(Math.sin(tick*1.34)*2);
  const height=Math.round(size);
  glow(x,y-6,size+3,"#ff4c08",.4);
  for(let i=0;i<height;i+=2) {
    const k=i/height;
    const width=Math.ceil((1-k)*4);
    const cx=x+Math.round(sway*k+Math.sin(i*.5+tick));
    box(ctx,cx-width,y-i,width*2+1,2,i>height*.7?"#ff7930":"#fd4013");
    if (width>=2) box(ctx,cx-width+1,y-i,width*2-1,2,i>height*.3?"#ffab15":"#fff396");
  }
  box(ctx,x+sway,y-height-3,2,2,"#fff480");
}

// Fire rises along the outside of the feet, leaving the hit pose visible.
function burnAtFeet(x,y,boss){
  const span=boss?20:11;
  glow(x,y-4,span+8,"#ff571c",.46);
  for(const side of [-1,1]){
    const phase=ambient*12+side*2.2,h=(boss?14:10)+Math.sin(phase)*2;
    const ox=x+side*span;
    for(let j=0;j<h;j++){
      const q=j/h,w=Math.round((1-q)*3);
      const u=ox+side*(q+2*Math.sin(phase*.75-5*q));
      box(ctx,u-w,y-j,2*w+1,1,q>.6?"#ff5726":"#ff7920");
      if(w)box(ctx,u-w+1,y-j,2*w-1,1,q>.32?"#ffba36":"#fff4a8");
    }
    box(ctx,ox+side*3,y-h-2,1,2,"#ffac2e");
  }
}
function drawFreeze(x,y,height,boss,solid) {
  const h=solid?height+2:9;
  const w=boss?26:16;
  glow(x,y-h/2,h+3,"#67d8ff",.16);
  if (solid) {
    for(let j=0;j<h;j++){
      const a=Math.ceil(w*Math.min(1,(h-j)/h*3,.65+.035*j));
      box(ctx,x-a,y-j,2*a+1,1,"#49caff35");
      box(ctx,x-a,y-j,2,1,"#b9ffff");
      box(ctx,x+a-1,y-j,2,1,"#2184ce");
    }
    pixelLine([[x-w*.55,y],[x-w*.7,y-h*.3],[x-w*.49,y-h*.44]],"#ecffff",1);
    gleam(x-9,y-h*.67,4,"#d8ffff");
  }
  drawHit(1,0,x,y+3,solid?(boss?41:28):21);
}

function bolt(x,y,u,v,color) {
  const points=[[x,y]];
  const phase=Math.floor(ambient*20);
  const angle=Math.atan2(v-y,u-x);
  for(let i=1;i<8;i++) {
    const f=i/8;
    const jitter=Math.sin(phase+i*1.89)*4;
    points.push([x+(u-x)*f-Math.sin(angle)*jitter,y+(v-y)*f+Math.cos(angle)*jitter]);
  }
  points.push([u,v]);
  pixelLine(points,color,3);
  pixelLine(points,"#ffffca");
}

function paintSwipe(effect) {
  const {x,y,angle,reach,color,type,life}=effect;
  const p=unit(1-life/.25);
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const point=(d,w=0)=>[x+dx*d-dy*w,y+dy*d+dx*w];
  const [tx,ty]=point(reach);
  ctx.save();
  ctx.globalAlpha=unit(life*7);
  if(type==="hook"){
    const q=phase(p,.04,.54);
    const end=reach*(1-q)+Math.min(6,reach)*q;
    const [hx,hy]=point(end);
    chainLink(x,y,hx,hy,.82+.18*q,"#5effc7");
    for(const sign of [-1,1]){
      const width=sign*(14-8*fanOut(p*2));
      const jaw=[point(end-7),point(end+1,width*.83),point(end+8,width*.63),point(end+10,width*.13)];
      pixelLine(jaw,"#08374b",5);pixelLine(jaw,"#10c4a4",3);
      pixelLine(jaw.slice(1),"#faffe2");
      const spin=p*6+(sign<0?Math.PI:0);
      curl(hx,hy,spin,spin+2.7,12,25-10*q,color,3,.58,angle);
    }
    glow(hx,hy,16,color,.38);
  }else if(type==="launch"){
    const dist=reach*(1-phase(p,.16,.64))+.8;
    const spring=[];
    for(let i=0;i<=48;i++){
      const a=i*TAU/12-p*8;
      spring.push(point(dist*i/48+Math.cos(a)*3,Math.sin(a)*(5+2*p)));
    }
    if(p<.6){
      pixelLine(spring,"#932a29",4);pixelLine(spring,"#ffb324",2);
      for(let k=0;k<4;k++) pixelLine(spring.slice(k*12,k*12+6),"#fff4c2");
    }
  }else if(type==="spark"){
    bolt(x,y,tx,ty,"#ffa30c");
    for(let i=0;i<4;i++){
      const d=(i%2===0?1:-1)*(11+i*3);
      const branch=point(reach*.78+17*p,d*fanOut(p+.18));
      bolt(...point(reach*.39),...branch,"#ffc325");
      const tip=point(reach+12+14*p,d*(.5+.5*p));
      pixelLine([branch,tip],"#fff8ac");
      gleam(...tip,3*(1-p),"#ffe254");
    }
  }else if(type==="ember"){
    for(let i=-2;i<=2;i++){
      const curve=[];
      const bend=4*Math.sin(p*9+i*3);
      for(let j=0;j<=14;j++){
        const f=j/14;
        const d=reach*f+f*(22-5*Math.abs(i))*fanOut(p+.17);
        const [bx,by]=point(d,i*f*7+bend*Math.sin(f*TAU));
        curve.push([bx,by-f*f*(5+24*p)]);
      }
      ribbon(curve,i%2?"#ff4218":"#ff941b",i===0?6:4,"#fff4a0");
    }
    jets(tx,ty,p,33,"#ffae25","#fb4920",12);
  }else if(type==="frost"){
    for(let j=-2;j<=2;j++){
      const q=phase(p,-.19+Math.abs(j)*.095,.99);
      if(q<=0)continue;
      const [u,v]=point(reach+j*7);
      const top=[u+j*4,v-9-(21-Math.abs(j)*5)*Math.sin(q*Math.PI)];
      const edge=[[u-5,v+4],top,[u+4,v+3],[u-5,v+4]];
      shape(ctx,edge,"#2168e6b2");
      pixelLine(edge,"#6adfff",2);
      pixelLine([[u+1,v],top,[u-4,v-4]],"#eaffff");
      if(q>.32)gleam(top[0]+j*2,top[1]-q*14,3*(1-q),"#bcffff");
    }
    curl(tx,ty,p*5,p*5+4.9,12+p*23,16+14*p,color,3,.42);
  }else if(type==="quake"){
    fissures(tx,ty+12,p,53,"#cb65ff",8,angle);
    for(let j=0;j<9;j++){
      const a=j*2.4,d=fanOut(p)*38;
      const bx=tx+Math.cos(a)*d,by=ty+Math.sin(a)*d*.6+8-Math.sin(p*Math.PI)*(13+j%3*7);
      const s=1+j%3;
      box(ctx,bx-s,by-s,s*2,s*2,"#562b7c");
      box(ctx,bx-s,by-s,s*2,1,"#f1b8ff");
    }
  }
  glow(tx,ty,19,color,life*1.58);
  ctx.restore();
}

function paintImpact(fx) {
  const {x,y,type,life,radius,total}=fx;
  const p=clamp(1-life/total,0,1);
  const r=radius*(1-(1-p)**3);
  const frame=p<.14?0:p<.38?1:p<.64?2:3;
  const row={ember:0,frost:1,spark:2,void:3,quake:3}[type];
  const color=gloves[type]?.color || (type==="void"?"#d585ff":"#caffff");
  ctx.save();
  ctx.globalAlpha=Math.min(1,(1-p)*4);
  if(type==="steam"||type==="void") pixelOval(x,y,r,r*.59,color);
  glow(x,y-6,r*.9+4,color,.43*(1-p));
  if (row!==undefined) {
    drawHit(row,frame,x,y+3,Math.min(99,radius*(1.42+.88*p)));
  } else if(type==="steam"){
    drawHit(0,frame,x-6,y,65);
    drawHit(1,frame,x+7,y,62);
    for(let i=0;i<8;i++){
      const a=i*Math.PI*.25;
      const u=x+Math.cos(a)*r*.76;
      const v=y+Math.sin(a)*r*.49-17*p;
      pixelOval(u,v,4+p*7,4+p*5,"#e4ffff94",true);
      pixelOval(u,v,4+p*7,4+p*5,"#deffff");
    }
  } else {
    if(type==="hook"){
      for(const sign of [-1,1]){
        const a=sign*1.57+p*4;
        curl(x,y-4,a,a+2.42,8+r*.7,5,color,2,.74);
      }
    }
  }
  if(p<.25) gleam(x,y-5,7*(1-4*p),"#fffecc");
  ctx.restore();
}
