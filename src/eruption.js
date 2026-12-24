const explosions=[];
const elements=["#ff6b2b","#60daff","#ffda5e","#c56bff"];
const affinity=type=>({slime:1,mirror:1,kraken:1,saw:2,dice:2,hourglass:2,wraith:3,magnet:3,voodoo:3,thorn:3,frost:1,shark:1,hook:2,launch:2,spark:2,solar:2,quake:3,gravity:3,tiger:3})[type]??0;
const burstFrames=[];
function initEruptions(){
  for(let row=0;row<5;row++){
    // Row 2 contains a baked-in blue lightning column. Keep the other row indices stable.
    if(row===2)continue;
    const dragon=row===4,src=dragon?$("#awaken"):$("#cataclysm");
    const step=dragon?512:256,n=dragon?3:6;
    const sheet=[];
    for(let i=0;i<6;i++){
      const tile=document.createElement("canvas");
      tile.width=tile.height=dragon?226:176;
      const g=tile.getContext("2d");
      g.imageSmoothingQuality="high";
      g.drawImage(src,i%n*step,(dragon?Math.floor(i/n):row)*step,step,step,0,0,tile.width,tile.height);
      sheet.push(tile);
    }
    burstFrames[row]=sheet;
  }
  cacheFrames($("#relics"),{mandala:relicCells[12]});
}
function bloomAt(x,y,element,size,color,level=1,delay=0,sign=1){
  const time=(level===3?.69:level===2?.51:level===1?.36:.235)+delay;
  const f={x,y,element,size,color,level,delay,sign,life:time,total:time};
  explosions.push(f);
  if(explosions.length>26)explosions.shift();
  return f;
}
function paintBloom(f){
  const {x,y,element,size,color,delay,sign,level}=f;
  const p=1-f.life/(f.total-delay);
  if(p<0||p>=1)return;
  const travel=fanOut(p),frame=p<.09?0:p<.23?1:p<.39?2:p<.58?3:p<.79?4:5;
  const crowded=spotlight();
  const scale=f.outer ? .74 : !crowded ? 1 : level===3 ? .86 : .92;
  const h=size*(motionReduced?.68:1)*scale;
  const fade=unit((1-p)*5);
  ctx.save();
  ctx.globalAlpha=fade*(level>=2?1:level===1?.91:.66);
  if(crowded)ctx.globalAlpha*=f.outer?.64:level===3?.9:.78;
  if(level>=2){
    const radius=h*(.12+travel*.53);
    glow(x,y-13,h*.62,elements[element],(1-p)*.54);
    pixelOval(x,y,radius,radius*.39,color);
  }
  if(element===2){
    // Keep shared hit feedback close to the target, below the fighters.
    const r=h*(.06+.22*travel),cy=y-h*.09;
    ctx.globalAlpha*=1-p;
    glow(x,cy,r*1.65,"#ffbb43",.58);
    pixelOval(x,cy,r,r*.46,"#ffb32b42",true);
    pixelOval(x,cy,r,r*.46,"#ffda79");
    const core=h*.17*unit(1-p*2.4);
    pixelOval(x,cy,core,core*.56,"#fff6cc",true);
    ctx.restore();return;
  }
  if(f.jet&&element===0){firePlume(x,y,p,h*1.34,x*.16);ctx.restore();return}
  if(f.jet&&element===1){crown(x,y,p,h*.68,color,true);ctx.restore();return}
  if(f.jet&&element===3){flipbook("gravity",x,y-14,h,p,sign);ctx.restore();return}
  const v=element===3?y-h*.68:y-h*.885;
  ctx.translate(Math.round(x),Math.round(v));
  ctx.scale(sign,1);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(burstFrames[element][frame],-Math.round(h/2),0,h,h);
  ctx.restore();
}
function thunderSound(power=1){
  sound(112,.53,.13*power,"sine",21);
  if(!soundOn||!audio)return;
  try{
    const n=Math.ceil(audio.sampleRate*.72),noise=audio.createBuffer(1,n,audio.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<n;i++)data[i]=Math.random()*2-1;
    for(const [delay,from,to,volume] of [[0,2600,215,.5],[.105,780,53,.48],[.215,434,71,.24]]){
      const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();
      src.buffer=noise;filter.type="lowpass";
      const when=audio.currentTime+delay;
      filter.frequency.setValueAtTime(from,when);
      filter.frequency.exponentialRampToValueAtTime(to,when+.36);
      g.gain.setValueAtTime(.001,when);
      g.gain.linearRampToValueAtTime(volume*power,when+.012);
      g.gain.exponentialRampToValueAtTime(.001,when+.69);
      src.connect(filter).connect(g).connect(audio.destination);src.start(when);
    }
  }catch{}
}
function detonateStage(u,k){
  if(u.act){bloomAt(k.touchX,k.touchY,affinity(k.type),k.fin?80:54,k.ink,1);return}
  const {x,y,fin,sign,ink,accent}=k;
  const id=affinity(k.type);
  const mate=affinity(k.type===u.pair.a?u.pair.b:u.pair.a);
  if(!fin){
    bloomAt(x+sign*7,y-k.z,id,u.step===0?64:79,ink,1,.012,sign);
    return;
  }
  const a=u.reel.finish;
  const elem=({glass:1,thunder:2,sun:2,void:3,sea:1,ink:3,melt:0,bloom:0})[a]??id;
  k.element=elem;
  const size=165;
  const scale=clamp((y+64)/176,.66,1);
  const core=bloomAt(x+sign*9,y+7,elem,size*scale,ink,3,0,sign);
  core.crater=true;
  const count=5;
  for(let i=0;i<count;i++){
    const j=i>>1,side=(i%2===0?1:-1),s=side*(j+1);
    const theta=i*TAU/count+u.reel.id*.63;
    let ox,oy;
    if(oneOf(a,"thunder punch melt")){
      ox=sign*(32+i*24);oy=side*(12+i*3)+k.dy*26;
    }else if(oneOf(a,"glass split sea")){
      ox=s*39;oy=sign*s*12;
    }else{
      ox=Math.cos(theta)*(84+j*9);oy=Math.sin(theta)*40;
    }
    const px=x+ox,py=y+oy;
    if(px<13||px>437||py<30||py>255)continue;
    const factor=[1,.74,.88,.6,.75,.5,.62][i];
    const kind=i%2?mate:id;
    const event=bloomAt(px,py,kind,Math.max(40,112*factor*scale),i%2?accent:ink,2,.05+i*.034,side);
    event.outer=true;
    if(i%2===1&&id===mate)event.jet=true;
  }
  // Animate the collapse at every secondary target, including a distant chain hit.
  for(const t of k.targets)if(t!==u.focus&&distance(t,k)>63)
    bloomAt(t.x,t.y,mate,72,accent,1,.067);
  thunderSound(.96);
}
function sigil(x,y,r,p,alpha){
  ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);
  ctx.scale(1,.45);ctx.rotate(p);ctx.globalCompositeOperation="lighter";
  drawFrame(ctx,"mandala",0,r,2*r);ctx.restore();
}
function chargeRoom(u,k){
  const p=k.landed?1:unit(u.timer/k.contact);
  const t=k.landed?k.after:0;
  const build=ramp(p,.02,.87),release=1-ramp(t,.04,.53);
  const intensity=build*release,x=k.landed?k.x:u.focus.x,y=k.landed?k.y:u.focus.y;
  const c=k.ink;
  ctx.save();
  ctx.globalAlpha*=intensity*(motionReduced?.35:1);
  const g=ctx.createRadialGradient(x,y-25,6,x,y-25,246);
  g.addColorStop(0,"#130b2566");g.addColorStop(1,"#060319ca");
  box(ctx,-16,-16,482,302,g);
  if(!k.landed){
    sigil(x,y,56+build*32,build*1.28,.65);
    glow(x,y-7,88,c,.4);
    if(!motionReduced)for(let i=0;i<27;i++){
      const d=1-(p*.99+i*.37)%1,a=i*2.4+p*1.65;
      const r=6+d*93;
      const v=y+r*.43*Math.sin(a)-30*(1-d);
      box(ctx,x+r*Math.cos(a),v,i%3?2:3,2,i%2?c:"#fffab6");
    }
  }else{
    sigil(x,y,87+fanOut(t*2)*64,1.28+t*1.2,.35);
    if(t<.17&&!motionReduced){
      const flash=1-t/.17;
      glow(k.touchX,k.touchY,107,c,flash*(k.b.drop?.31:.52));
      glow(k.touchX,k.touchY,47,"#fff4c1",flash*(k.b.drop?.21:.38));
    }
  }
  ctx.restore();
}
function surgeBackdrop(){
  const k=ultimate?.action;
  if(k?.fin&&!ultimate.act)chargeRoom(ultimate,k);
  if(player.slowWorld>0){
    ctx.save();ctx.globalAlpha=unit(player.slowWorld*3)*.42;
    box(ctx,-10,-10,470,290,"#11173c");ctx.restore();
  }
  for(const f of explosions)if(f.crater){
    const p=1-f.life/f.total;
    ctx.save();ctx.globalAlpha=unit((1-p)*3);
    const r=f.size*.79*fanOut(p*2.1);
    ellipse(f.x,f.y,r*.54,r*.21,"#0e071ca6");
    fissures(f.x,f.y,p,r,elements[f.element],11,.34);
    ctx.restore();
  }
  for(const f of explosions)paintBloom(f);
}
function renderFragments(){
  if(motionReduced)return;
  for(const f of explosions){
    if(f.level<1)continue;
    const p=1-f.life/(f.total-f.delay);
    if(p<=0)continue;
    const n=f.outer?4:f.level===3?24:f.level===2?8:5;
    const r=f.size,seed=f.x*.04+f.y*.08;
    ctx.save();ctx.globalAlpha=unit((1-p)*3.5);
    for(let i=0;i<n;i++){
      const a=i*2.399+seed,d=(.28+((i*19)%43)*.015)*r;
      const h=(.24+.39*(i*11%17)/17)*r;
      const x=f.x+Math.cos(a)*d*(1-(1-p)**1.6),land=f.y+Math.sin(a)*d*.45*p;
      const bounce=p<.74?p/.74:(p-.74)/.26;
      const y=land-h*(p<.74?1:.14)*4*bounce*(1-bounce);
      const s=(i%5===0?4:i%2?1.25:2)*Math.min(1,r/69);
      if(i%5===0){
        ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(i+p*(i%3+4));
        shape(ctx,[[-s,-.7*s],[0,-s],[s,0],[.6*s,s],[-.6*s,s]],"#100f27");
        shape(ctx,[[-s,-.7*s],[0,-s],[s,0],[0,0]],f.color);
        box(ctx,0,0,2,2,"#9d7696");ctx.restore();
      }else box(ctx,x,y,s,s,i%3?elements[f.element]:"#fffed9");
    }
    ctx.restore();
  }
}
function drawCounter(){
  const f=player.echo;
  if(!f)return;
  const p=1-f.left/.37;
  const dir=f.dx<0?-1:1,x=f.t.x+dir*(29+28*(1-fanOut(p*2))),y=f.t.y-elevation(f.t);
  const strike=player.hero===0?transitionFrames[0][1]:stepFrames[player.hero][5];
  const pose=p<.2?stepFrames[player.hero][4]:p<.61?strike:stepFrames[player.hero][0];
  ctx.save();ctx.globalAlpha=Math.sin(p*Math.PI)*.76;
  ctx.globalCompositeOperation="lighter";
  glow(x,y-19,36,"#38e7ff",.7);
  drawHero({x,y,left:player.left,right:player.right,flash:0,anim:0},{pose,mirror:dir>0,dx:-dir,dy:0,punch:false,dash:false},true);
  ctx.restore();
}
