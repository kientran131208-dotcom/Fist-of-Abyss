// Pixel VFX combine drawn keyframes and time-dependent geometry.
// Cast widths are stable in world space. Motion inside the frame comes from
// changing silhouettes, emission, curling trails, and delayed impacts.
const energyStrip={};
function initKinetics(){
  const tables=[
    ["ultraBeasts",["phoenix","tiger","shark"],[0,353,628,971],[
      [0,328,657,939,1317,1619],[0,279,608,932,1321,1619],[0,277,582,927,1274,1619]]],
    ["ultraBursts",["blast","gravity","solar"],[0,316,638,971],[
      [0,306,640,975,1300,1619],[0,316,638,970,1302,1619],[0,306,636,966,1305,1619]]]
  ];
  for(const [sheet,types,ys,rows] of tables){
    types.forEach((id,row)=>{
      const xs=rows[row];
      energyStrip[id]=Array.from({length:5},(_,col)=>{
        const cell=document.createElement("canvas");
        const factor=100/325,sw=xs[col+1]-xs[col],sh=ys[row+1]-ys[row];
        cell.width=Math.round(factor*sw);cell.height=Math.round(factor*sh);
        const g=cell.getContext("2d");
        g.imageSmoothingQuality="high";
        g.drawImage($("#"+sheet),xs[col],ys[row],sw,sh,0,0,cell.width,cell.height);
        return cell;
      });
    });
  }
}
const TAU=Math.PI*2;
const unit=v=>Math.min(1,Math.max(0,v));
function phase(p,from,to){return unit((p-from)/(to-from))}
function fanOut(p){return 1-(1-unit(p))**3}
function flipbook(type,x,y,size,p,dir=1,alpha=1){
  if(p<0||p>=1)return;
  const frame=p<.12?0:p<.28?1:p<.52?2:p<.76?3:4;
  const s=energyStrip[type][frame];
  const w=Math.round(size*s.width/100),h=Math.round(size*s.height/100);
  ctx.save();
  ctx.globalAlpha*=alpha*Math.min(1,(1-p)*6);
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(dir,1);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(s,-Math.round(w/2),-Math.round(h/2),w,h);
  ctx.restore();
}
function ribbon(nodes,color,w=3,lit="#fffbdc"){
  if(nodes.length<2)return;
  for(let i=1;i<nodes.length;i++){
    const t=(i-.5)/(nodes.length-1);
    const n=Math.max(1,Math.round(w*Math.sin(t*Math.PI)**.7));
    pixelLine([nodes[i-1],nodes[i]],color,n);
  }
  const crop=Math.floor(nodes.length*.19);
  pixelLine(nodes.slice(crop,nodes.length-crop),lit,Math.max(1,Math.round(w*.28)));
}
function curl(x,y,start,end,r0,r1,c,width=3,squash=.64,angle=0) {
  const points=[];
  for(let j=0;j<=32;j++) {
    const q=j/32,rad=r0+(r1-r0)*q,a=start+(end-start)*q;
    const b=Math.cos(a)*rad,d=Math.sin(a)*rad*squash;
    points.push([x+b*Math.cos(angle)-d*Math.sin(angle),y+b*Math.sin(angle)+d*Math.cos(angle)]);
  }
  ribbon(points,c,width);
}
// Embers and chips have curved ballistic paths. No radial streaks.
function jets(x,y,p,r,c,accent,n=18,bias=0) {
  if(p<0||p>=1)return;
  const limit=motionReduced?3:Math.ceil(n*.68);
  for(let i=0;i<limit;i++){
    const q=unit((p-(i%4)*.061)*1.24);
    if(!q||q>=1)continue;
    const a=i*2.4+bias;
    const d=r*(.4+((i*19)%37)/72);
    const u=x+Math.cos(a)*d*q*(2-q);
    const v=y+Math.sin(a)*d*.6*q-4*q*(1-q)*d*.67+q*q*d*.35;
    const w=(q>.72?1:2)+(i%3?0:1);
    box(ctx,u,v,w,w,i%2?c:accent);
    if(w>1)box(ctx,u,v,w-1,1,"#fffee1");
  }
}
function fissures(x,y,p,r,c,n=9,rot=0) {
  const fade=unit((1-p)*4);
  ctx.save();ctx.globalAlpha*=fade;
  for(let i=0;i<n;i++){
    const angle=i*TAU/n+rot;
    const points=[[x,y]];
    for(let j=1;j<=6;j++){
      const d=r*(j/6)*fanOut(p*1.7)*(.65+(i*33%8)*.05);
      const a=angle+Math.cos(i*3.6+j*2.1)*.17;
      points.push([x+Math.cos(a)*d,y+Math.sin(a)*d*.58]);
    }
    pixelLine(points,"#0c061a",4);pixelLine(points,c,2);
    if(p<.46)pixelLine(points.slice(0,4),"#fff8cd");
  }
  ctx.restore();
}
function beam(from,to,w,c,accent,p) {
  if(p<0||p>=1)return;
  const [x,y]=from,[u,v]=to,[dx,dy]=norm(u-x,v-y);
  const s=fanOut(p*3),width=Math.max(1,Math.round(w*Math.sin(p*Math.PI)**.52));
  const path=[from,[x+(u-x)*s,y+(v-y)*s]];
  ctx.save();ctx.globalAlpha*=.24;pixelLine(path,c,width*2);ctx.restore();
  pixelLine(path,c,width);pixelLine(path,accent,Math.max(1,Math.round(width*.56)));
  pixelLine(path,"#fffeef",Math.max(1,Math.round(width*.26)));
  for(let i=0;i<8;i++){
    const prog=(p*2.15+i*.381)%1;
    const h=(i%2?1:-1)*(width*.7+2+i%4);
    const offset=(q)=>[x+(u-x)*q*s-dy*h,y+(v-y)*q*s+dx*h];
    pixelLine([offset(prog),offset(Math.min(1,prog+.18))],i%3?accent:"#fffdd7",i%2+1);
  }
}
function chainLink(x,y,u,v,p,c) {
  const n=Math.max(3,Math.ceil(Math.hypot(u-x,v-y)/5));
  const path=[];
  for(let i=0;i<=n;i++){
    const q=i/n;
    path.push([x+(u-x)*q,y+(v-y)*q+Math.sin(q*Math.PI)*(1-p)*13]);
  }
  pixelLine(path,"#0c2831",3);
  for(let i=0;i<=n;i++)pixelOval(...path[i],i%2?1:3,i%2?2:1,(i+Math.floor(p*16))%4?c:"#fffdef");
  gleam(u,v,3,"#ffdb60");
}
function tear(x,y,size,p,angle,c) {
  if(p<0||p>=1)return;
  const o=fanOut(p);
  const a=angle+.24*o;
  for(let i=-1;i<=1;i++){
    const nodes=[];
    for(let j=0;j<=10;j++){
      const t=j*.1;
      const b=(t*2-1)*size*o;
      const d=Math.sin(t*Math.PI)*size*.24+i*size*.28;
      nodes.push([x+b*Math.cos(a)-d*Math.sin(a),y+b*Math.sin(a)+d*Math.cos(a)]);
    }
    ribbon(nodes,c,Math.max(1,Math.round(size*.18*(1-p))));
  }
}
function crown(x,y,p,size,color,ice){
  if(p<0||p>=1)return;
  for(let i=-3;i<=3;i++){
    const local=unit((p-Math.abs(i)*.058)*1.19);
    const h=size*(1-Math.abs(i)*.14)*Math.min(1,fanOut(local*2.2))*unit((1-local)*4);
    if(h<1)continue;
    const base=x+i*size*.29,foot=y+(i%2?3:0);
    const lean=i*h*.17;
    for(let j=0;j<h;j++){
      const w=Math.ceil((1-j/h)*size*.18+1);
      const u=base+lean*j/h;
      box(ctx,u-w,foot-j,w*2,1,ice?"#315acc":"#4d215e");
      box(ctx,u-w,foot-j,Math.ceil(w*1.2),1,color);
      box(ctx,u-w+1,foot-j,ice?2:1,1,"#f3ffff");
    }
    if(local<.68)gleam(base+lean,foot-h,ice?3:2,color);
  }
}
function energyMove(kind,x,y,ox,oy,dir,p,size,c,b,boost=false) {
  if(p>=1 || p<0)return;
  const r=size*.48,v=y-14;
  const pulse=Math.sin(p*Math.PI);
  const sx=dir<0?-1:1;
  const theta=Math.atan2(y-oy,x-ox);
  const u=fanOut(p);
  const fx=size*(boost?1.07:1);
  ctx.save();
  ctx.globalAlpha*=unit((1-p)*4);
  glow(x,v,r*1.25,c,.33*pulse);
  if(kind==="phoenix"){
    for(const s of [-1,1]){
      const q=p*3.6;
      curl(x,v-p*r*.5,q,q+2.8,5,r*(1.18+p*.29),"#ff452c",5,.8,s*.68);
      const pts=[];
      for(let j=0;j<14;j++){
        const t=j/13;
        pts.push([x+s*(Math.sin(t*4+p*6)*8+r*t*t),y-r*t*(.6+u)-5]);
      }
      ribbon(pts,"#ffa51e",3);
    }
    flipbook(kind,x,y-r*.82,fx,p,sx);
    jets(x,v,p,r*1.36,"#ff7b1f","#fff992",18);
  } else if(kind==="gravity"){
    const d=unit(1-p*1.45);
    for(let i=0;i<5;i++){
      const t=p*6+i*TAU/5;
      curl(x,v,t,t+1.8,r*(.8+d),r*.38,i%2?b:c,3,.63,-.37);
    }
    for(let i=0;i<28;i++){
      const a=i*2.4+p*5;
      const rad=r*(1.7-((p*1.78+i*.141)%1)*1.6);
      box(ctx,x+Math.cos(a)*rad,v+Math.sin(a)*rad*.7,2,2,i%2?c:"#ffd8ff");
    }
    flipbook(kind,x,v,fx,p);
    if(p>.54)jets(x,v,(p-.54)/.46,r*1.8,b,c,24);
  } else if(kind==="tiger"){
    for(const s of [-1,1])curl(x,v,s*2+p*2,s*2+3+p*2,r,r*.52,c,3,.65,theta);
    flipbook(kind,x+sx*(u-.65)*r*.34,v-6,fx,p,sx);
    if(p>.42)tear(x+sx*8,v,r*.88,phase(p,.42,1),-.9*sx,c);
    jets(x,v,p,1.4*r,c,"#dcfff7",14);
  } else if(kind==="rocket"){
    for(let j=0;j<3;j++){
      const q=unit(p*1.8-j*.17);
      if(q<=0||q>=1)continue;
      const cx=ox+(x-ox)*q,cy=oy-15+(y-oy)*q;
      curl(cx,cy,0,TAU,(7+q*17),(8+q*17),"#ffbd41",2,.37,theta+1.57);
    }
    flipbook("blast",x,y-r*.68,fx,phase(p,.13,1));
    jets(x,v,p,r*1.62,c,b,21);
  } else if(kind==="solar"){
    for(let i=0;i<3;i++){
      const a=i*TAU/3+p*3;
      curl(x,v,a,a+1.7,r*.4,r*1.24,"#ffa41e",3,.84);
    }
    if(boost)beam([x,-4],[x,y],23,"#ff9227","#ffe880",phase(p,.05,.93));
    flipbook("solar",x,v-8,fx,p);
    jets(x,v,p,1.46*r,"#ff9d33","#fff984",22);
  } else if(kind==="shark"){
    const reach=Math.hypot(x-ox,y-oy);
    for(let i=0;i<3;i++){
      const path=[];
      for(let j=0;j<23;j++){
        const q=j/22,d=reach*q*fanOut(p*2);
        const w=(i-1)*9+Math.sin(q*12-p*11+i)*6;
        path.push([ox+Math.cos(theta)*d-Math.sin(theta)*w,oy+Math.sin(theta)*d+Math.cos(theta)*w-6]);
      }
      ribbon(path,i%2?"#0055da":"#049eff",i%2?6:4,"#adffff");
    }
    for (const s of [-1,1])curl(x+s*r*.63,v-4,p*3,p*3+4,6,r*.72,"#268fff",5,.83,s*.51);
    flipbook(kind,x,y-r*.68,fx,p,sx);
    jets(x,v,p,1.36*r,"#4cdbff","#e4ffff",19);
  }
  ctx.restore();
}

// The base ignites first. Each tongue rises and burns off on its own clock.
function firePlume(x,y,p,h,seed) {
  if(p<=0 || p>=1)return;
  const power=Math.sin(Math.PI*p);
  glow(x,y-h*.34,h*.74,"#ff4f19",power*.38);
  for(let i=-2;i<=2;i++){
    const delay=Math.abs(i)*.064+(i<0?.04:0);
    const t=phase(p,delay,1);
    if(!t||t>=1)continue;
    const len=h*(1-.23*Math.abs(i))*(1+.14*Math.cos(i+seed))*fanOut(t*1.6);
    const begin=Math.max(0,t-.57)*2.14;
    const wave=seed*7.92+i*2.57+t*7.55;
    const nodes=[];
    for(let k=0;k<16;k++){
      const f=begin+k/15*(1-begin);
      const bend=Math.sin(wave-f*7.9)*(2+5*f)+Math.sin(wave*2-f*14)*2;
      nodes.push([x+i*4+f*i*3+bend,y-f*len]);
    }
    const width=(i===0?15:9)*Math.sin(Math.PI*t)**.7;
    ribbon(nodes,"#e42c20",width+3,"#ff7815");
    ribbon(nodes.slice(0,13),"#ff8313",width*.8,"#ffe54d");
    if(i===0)ribbon(nodes.slice(0,10),"#ffdf26",width*.56,"#ffffdb");
    const [tx,ty]=nodes[15];
    box(ctx,tx-1,ty-5-t*10,2,3,i===0?"#ffef73":"#ff8523");
  }
}

