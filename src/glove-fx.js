// Six hand-drawn key poses per glove. Preserve the common cell pivot,
// including empty space around small objects and burst fragments.
const relicVFX=["punchBurstA","punchBurstB"].map(id=>$("#"+id)),relicClips=new Map();
function prepareGloveVFX(){
  const order=Object.keys(curios);
  for(const [idx,type] of order.entries()){
    const src=relicVFX[Math.floor(idx/6)],j=idx%6;
    const strip=[];
    for(let k=0;k<6;k++){
      const frame=document.createElement("canvas"),n=frame.width=frame.height=120;
      const g=frame.getContext("2d");
      g.imageSmoothingQuality="high";
      const cell=src.naturalWidth/6;
      const ys=idx<6?[0,212,419,625,836,1043,1254]:[0,202,418,625,829,1039,1254];
      const {c}=wildCell(src,k*cell,ys[j],(k+1)*cell,ys[j+1]);
      g.drawImage(c,0,0,n,n);
      strip.push(frame);
    }
    relicClips.set(type,strip);
  }
}
function gloveKey(type,x,y,size,index,flip=1,angle=0,alpha=1){
  if(size<2||alpha<=0)return;
  const strip=relicClips.get(type),i=clamp(index,0,5),a=Math.floor(i),q=ramp(i-a,.7,.89);
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.rotate(angle);ctx.scale(flip,1);ctx.imageSmoothingEnabled=false;
  const r=Math.round(size/2),opacity=ctx.globalAlpha*alpha;
  ctx.globalAlpha=opacity*(1-q*.8);ctx.drawImage(strip[a],-r,-r,r*2,r*2);
  if(q>0&&a<5){ctx.globalAlpha=opacity*q;ctx.drawImage(strip[a+1],-r,-r,r*2,r*2)}
  ctx.restore();
}

// Glove effects start at the actual contact. Echoes borrow the victim's
// position only while attached. Sparks stay where the metal touched.
function paintCurio(f,p){
  const {type,color,dx,dy,echo,die}=f;
  const g=curios[type],side=dx<0?-1:1;
  const end=fanOut(p),wave=Math.sin(Math.PI*p),flash=1-ramp(p,.04,.31);
  const ox=f.ox??f.x-dx*28,oy=f.oy??f.y-dy*28;
  const bound=f.target?.hp>0&&oneOf(type,"maw kraken saw thorn voodoo wraith");
  const pos=bound?f.target:null;
  const x=pos?pos.x:f.x,y=pos?pos.y-elevation(pos)-12:f.y;
  const spread=motionReduced?.74:1;
  const stamp=(X,Y,r,frame,flip=side,angle=0,opacity=1)=>{
    gloveKey(type,X,Y,r*spread,frame,flip,angle,opacity);
  };
  ctx.save();
  ctx.globalAlpha*=unit((1-p)*4.5);
  glow(x,y,26+18*wave,color,.28+flash*.36);
  const trail=(ax,ay,bx,by,d,ink,width)=>{
    const v=[];
    for(let j=0;j<=15;j++){
      const t=j/15;
      v.push([lerp(ax,bx,t)+dy*d*Math.sin(Math.PI*t),lerp(ay,by,t)-dx*d*Math.sin(Math.PI*t)]);
    }
    ribbon(v,ink,width);
  };
  switch(type){
    case "fuse":
      if(echo){
        stamp(x,y-15*end,64+22*end,2.4+2.6*end);
        fissures(x,y+9,p,48,color,6);
      }else{
        stamp(x+9*side,y-13*wave,23+wave*7,p*2);
        curl(x,y,1.4+p,3+end*3,7,25,color,3,.7);
      }
      break;
    case "maw":
      stamp(x+10*side,y+2*wave-4,58+14*wave,1+4*p**.87,side,side*.26*(1-end));
      if(p>.42)tear(x,y,24,phase(p,.42,1),-.21*side,"#ff5878");
      break;
    case "slime":{
      const q=unit(p*2.65);
      if(echo)trail(ox,oy,x,y,18*(1-end),color,5);
      const X=echo?lerp(ox,x,q):x+side*9*end,Y=echo?lerp(oy,y,q)-Math.sin(q*Math.PI)*21:y;
      stamp(X+side*18,Y-6*wave,42+21*wave,p*5);
      break;
    }
    case "voodoo":{
      const X=x+side*(11+13*wave),Y=y-17*wave;
      for(let j=-1;j<=1;j++)trail(ox,oy+4*j,X,Y,j*11*wave,"#fa458e",2);
      stamp(X,Y,echo?58:42,(echo?2.6:0)+p*(echo?2.4:3.6));
      break;
    }
    case "hourglass":
      for(const h of [-1,1])arcCut(x,y,0,12+19*(echo?1-end:end),p*6+h*1.6,p*6+h*1.6+2.7,color,2);
      stamp(x+side*(12+19*wave),y-19*wave,40+wave*8,echo?3.2+1.8*p:3.3*p);
      break;
    case "dice":
      stamp(x+side*18,y-31*wave,39+9*wave,p*5);
      if(p>.24)comicText(String(die),x+side*31,y-30*wave-9,14,"#fff9cb","center",3);
      break;
    case "thorn":
      stamp(x+side*(echo?22:24),y-11*wave,(echo?37:55)+wave*12,echo?3.2+1.8*p:p*5,-side);
      if(!echo)for(const h of [-1,1])curl(x,y+10,p*6,p*6+2,6,28,color,3,.47,h*.36);
      break;
    case "mirror":
      if(echo)beam([ox,oy],[x,y],7,color,"#e6caff",p);
      for(const h of [-1,1])stamp(x+h*(13+7*end),y-6,45,echo?3+p*2:5*p,h,h*.32);
      break;
    case "magnet":
      for(const h of [-1,1])arcCut(x,y,.5*h*Math.PI,echo?end*40:8+32*(1-end),.41,2.75,color,2);
      stamp(x+23*side,y+2,55+15*wave,p*5,side,1.32*side);
      break;
    case "kraken":
      for(const h of [-1,1])stamp(x+h*(33-6*wave),y-10,68,p*5,-h,h*.28);
      break;
    case "saw":
      stamp(x+side*(9+11*(1-p)),y+dy*13*wave,48+14*wave,p*5,side,side*(p<.68?p*7:4.76));
      if(!motionReduced)jets(x-4*side,y+5,p,33,"#ff8622","#ffe390",17,1.2);
      break;
    case "wraith":
      stamp(x+side*(20+23*(1-end))*(echo?-1:1),y-22*wave,58,p*5,echo?-side:side);
      if(echo)curl(x,y,p*4,2+end*6,6,32,color,4,.68);
      break;
  }
  if(!motionReduced)jets(x,y,p,echo?31:23,g.color,"#ffeebc",8);
  ctx.restore();
}


// A short contact pass above the enemy. Do not paint any opaque part
// of the larger summoned object in this pass.
function gloveSparks(f){
  const p=1-f.life/f.total;
  if(p>.56||motionReduced)return;
  const {dx,dy,x,y,color}=f,theta=Math.atan2(dy,dx);
  const q=unit(p/.56),r=fanOut(q);
  ctx.save();
  ctx.globalAlpha=(1-q)*.88;
  glow(x-7*dx,y-7*dy,17,color,.28);
  for(let j=0;j<6;j++){
    const a=theta+(j%2?1:-1)*(.68+j*.17),d=(10+3*j)*r;
    const X=x+Math.cos(a)*d-5*dx,Y=y+Math.sin(a)*d-5*dy+7*q*q;
    gleam(X,Y,j%2?2:3,j%3?color:"#fff5ce");
  }
  if(f.type==="saw"||f.type==="maw"||f.type==="thorn")tear(x-5*dx,y-8,16,q,theta-.87,color);
  ctx.restore();
}

// Short attack transients sit over the shared low-frequency impact.
function soundGlove(type,weight){
  const tone=(from,to,seconds,shape="triangle",gain=.046)=>sound(from,seconds,gain*weight,shape,to);
  switch(type){
    case "fuse":tone(210,43,.28,"sawtooth",.029);tone(93,27,.33,"sine",.11);break;
    case "maw":tone(334,61,.12,"sawtooth");tone(133,39,.24);break;
    case "slime":tone(164,676,.14,"sine",.11);tone(507,88,.21);break;
    case "voodoo":tone(710,762,.24);tone(548,176,.29,"sine");break;
    case "hourglass":tone(575,1141,.35,"sine");tone(1422,510,.18);break;
    case "dice":tone(819,742,.071);tone(1228,987,.103);break;
    case "thorn":tone(106,352,.17,"sawtooth",.024);tone(405,79,.27);break;
    case "mirror":for(const freq of [876,1340,1734])tone(freq,.84*freq,.33,"sine",.035);break;
    case "magnet":tone(94,415,.19);tone(293,40,.32,"sine",.093);break;
    case "kraken":tone(184,50,.37,"sine",.092);tone(321,139,.22);break;
    case "saw":tone(86,228,.19,"sawtooth",.03);tone(457,118,.29,"triangle",.051);break;
    case "wraith":tone(352,87,.56,"sine",.084);tone(532,492,.48,"sine",.042);break;
  }
}
