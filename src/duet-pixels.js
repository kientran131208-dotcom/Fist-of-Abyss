// Small, world-space versions of the glove animations. Curved silhouettes
// and trailing fragments live below the actors; no overlays on telegraphs.
function paintDuet(v,p){
  if(v.trap?.spent)return;
  const {style,r,ink:c,rim:b,type,dx,dy}=v;
  const {x,y}=v.follow||v.from,to=v.aim||v.to;
  const u=to.x,w=to.y,angle=Math.atan2(dy,dx);
  const white="#fffbe2",dark="#140d28",turn=p*TAU;
  const pulse=Math.sin(p*Math.PI),grow=fanOut(p),sign=dx>=0?1:-1;
  const arc=(a,d,h=.66)=>[x+d*Math.cos(a),y+d*h*Math.sin(a)];
  function bead(X,Y,R,hue){
    pixelOval(X,Y,R+1,R+1,dark,true);
    pixelOval(X,Y,R,R,hue,true);box(ctx,X-1,Y-2,2,2,white);
  }
  function shard(X,Y,d,a,hue){
    const M=Math.cos(a),N=Math.sin(a);
    const at=(k,l)=>[X+d*(k*M-l*N),Y+d*(k*N+l*M)];
    shape(ctx,[at(1.2,0),at(-.2,.38),at(-.8,0),at(-.2,-.38)],dark);
    shape(ctx,[at(1,0),at(-.14,.29),at(-.6,0),at(-.14,-.29)],hue);
    shape(ctx,[at(1,0),at(-.1,0),at(-.35,-.19)],white);
  }
  function token(X,Y,size,dir=sign,t=p,theta=angle){
    const f=.1+.83*t;
    if(type in curios){
      const spin=type==="saw"?turn*2:type==="mirror"?Math.sin(turn)*.32:type==="hourglass"?Math.PI*smooth(t):0;
      const frame=type==="saw"?2+t:type==="fuse"?1+1.8*t:4.8*f;
      gloveKey(type,X,Y,size*1.28,frame,dir,spin);
    }else if(energyStrip[type]){
      flipbook(type,X,Y,size*1.22,f,dir);
    }else switch(type){
      case "ember":
        flame(X,Y+4,size*.62,t*.58);
        for(const s of [-1,1])curl(X,Y,s+turn,s+turn+2.6,size*.23,2,s<0?c:"#ff5125",3,1);
        break;
      case "spark":
        gleam(X,Y,4+pulse*5,c);
        for(let k=0;k<4;k++)shard(X+Math.cos(turn+k*1.57)*7,Y+Math.sin(turn+k*1.57)*7,4,turn+k*1.57,c);
        break;
      case "frost":shard(X,Y,size*.47,theta,c);gleam(X,Y,3,b);break;
      case "quake":
        for(let i=0;i<4;i++){
          const a=turn+i*1.57;
          shard(X+6*Math.cos(a),Y+5*Math.sin(a),size*.24,a,c);
        }
        bead(X,Y,4,c);break;
      case "hook":
        curl(X,Y,theta-.3,theta+4.25,size*.29,size*.15,c,5,1);
        shard(X+Math.cos(theta)*5,Y+Math.sin(theta)*5,6,theta-.6,white);
        break;
      case "launch":
        for(let j=-1;j<=1;j++){
          pixelOval(X,Y+j*(3+3*pulse),size*.33,3,dark);
          pixelOval(X,Y+j*(3+3*pulse)-1,size*.33,3,j?c:white);
        }break;
      case "rocket":flipbook("blast",X,Y,size*1.36,f,dir);break;
    }
  }
  function rosette(rad,count,a,spin=1,thickness=3){
    for(let i=0;i<count;i++){
      const q=a+i*TAU/count;
      curl(x,y,q,q-spin*4.4/count,rad,rad*.77,i%2?c:b,thickness);
      gleam(...arc(q,rad),2,c);
    }
  }
  function flicker(R,amount=12){
    jets(x,y-5,p,R,c,b,amount,angle);
    glow(x,y-8,R*.8,c,.23*pulse);
  }
  function travel(){
    const dir=u>=x?1:-1,theta=Math.atan2(w-y,u-x);
    const d=Math.hypot(u-x,w-y),k=style==="leap"?31:style==="pounce"?25:
      style==="outbound"?13:style==="inbound"?-5:style==="clone"?19:style==="pip"?15:5;
    const lift=v.aim?.air?elevation(v.aim):0;
    const loc=t=>{
      const bend=style==="returnTime"?Math.sin(t*TAU)*8:style==="fork"?dir*Math.sin(Math.PI*t)*6:0;
      return [lerp(x,u,t)-bend*Math.sin(theta),lerp(y,w,t)-8-k*Math.sin(Math.PI*t)+bend*Math.cos(theta)-lift*t];
    };
    const [X,Y]=loc(p);
    if(style==="slash"){
      tear(X,Y,22,p,theta,c);
      curl(X,Y,turn,turn+3.7,16,7,b,3,.61,theta);
    }else if(style==="haul"||type==="hook"){
      chainLink(X,Y,u,w-7,p,c);
    }else if(style==="relay"||style==="fork"||style==="siphon"){
      const mid=(p+.03)*d*.4;
      for(const h of [-1,1])curl(X,Y,theta+h*turn,theta+h*turn+1.9,Math.min(mid,12),3,h>0?b:c,3);
    }else if(style==="clone"){
      gloveKey("wraith",X-10*dir,Y-7,42,.5+p*3.6,dir,0,.81);
    }else if(style==="returnTime"){
      pixelOval(X,Y,10,6,c);
      arcCut(X,Y,0,7,-turn-.8,-turn,white,2);
    }else if(style==="leap"||style==="pounce"){
      pixelOval(X,lerp(y,w,p),9-4*pulse,3,"#150a2659",true);
    }
    if(d>4||k>9){
      const nodes=[];
      for(let j=0;j<12;j++)nodes.push(loc(Math.max(0,p-(11-j)*.041)));
      ribbon(nodes,style==="inbound"?b:c,5,white);
      for(let i=2;i<11;i+=3){
        const [a,h]=nodes[i];
        box(ctx,a+3*Math.sin(turn+i),h+i%3*3,2,2,i%2?b:c);
      }
    }
    const large=["pounce","clone","spear","jab"].includes(style);
    token(X,Y,(large?39:27)*(.72+.34*pulse),dir,p,theta);
    if(style==="spear"||style==="pinch")curl(X,Y,turn,turn+4.2,10,14,c,3,.42,theta+1.57);
  }
  switch(style){
    case "spear":case "inbound":case "outbound":case "haul":case "siphon":case "fan":
    case "relay":case "leap":case "pounce":case "jab":case "split":case "pinch":
    case "slash":case "fork":case "returnTime":case "pip":case "clone":
      travel();break;
    case "crater":case "burstHit":case "bite":case "reelHit":case "bloomHit":{
      const R=r*(.24+.76*grow);
      if(style==="crater"){
        fissures(x,y,p,r,c,6,angle);
        for(const s of [-1,1])curl(x,y,s*1.8+turn,s*1.8+turn+2.7,R,R*.63,b,4);
      }else if(style==="burstHit"){
        flipbook("blast",x,y-11,Math.min(85,r*1.59),p,sign,.75);
        rosette(R,5,turn*.38,1,4);
      }else if(style==="bite"){
        tear(x,y-11,r*.8,p,angle-.7,c);
      }else if(style==="reelHit")rosette(r*(1-p),3,-turn,-1);
      else rosette(R*.84,3,turn*.43);
      token(x,y-13,Math.min(44,19+.6*r),sign,p,angle);
      flicker(R,style==="bite"?6:12);
      break;
    }
    case "shatter":
      for(let i=0;i<9;i++){
        const a=TAU*i/9,[X,Y]=arc(a,r*grow);
        shard(X,Y-pulse*(10+4*(i%3)),9-5*p,a+p,c);
      }
      flicker(r);break;
    case "lift":{
      const high=r*(.28+grow)*unit(4*(1-p));
      if(type==="quake"||type==="frost")crown(x,y,p,high,c,type==="frost");
      else for(const j of [-1,1]){
        const nodes=[];
        for(let k=0;k<=14;k++){
          const t=k/14;
          nodes.push([x+j*Math.cos(turn*.6+t*4)*r*.46*(1-t*.52),y-high*t]);
        }
        ribbon(nodes,j>0?c:b,5);
      }
      token(x,y-high*.8,40,sign,p,-1.57);
      flicker(r);break;
    }
    case "drop":case "rain":{
      const a=p*p,flare=style==="rain"?13:0;
      const X=x-(1-a)*flare,Y=y-6-(1-a)*(flare?54:68);
      rosette(r*(1-.65*p),4,-turn);
      token(X,Y,flare?30:44,sign,p,1.42);
      for(const j of [-1,1])shard(X+9*j,Y-10,8,1.57,c);
      break;
    }
    case "countdown":case "brand":case "mine":case "footprint":{
      const mine=style==="mine",tag=style==="brand",R=r*(.85+.12*Math.sin(turn*3));
      pixelOval(x,y,R,R*.56,c+"30",true);
      arcCut(x,y,0,R,-1.57,-1.57+TAU*(1-p),c,2);
      if(style==="footprint")break;
      if(mine){
        for(let i=0;i<4;i++){
          const theta=i*1.57+turn*.23;
          shard(...arc(theta,R),5,theta,c);
        }
      }
      token(x+(tag?15:0),y-(mine?6:23)-pulse*3,tag?27:32,sign,mine?.22+p*.46:p);
      if(!tag)gleam(x+9,y-16,2+4*p,b);
      break;
    }
    case "collapse":case "waveFront":case "harvest":{
      const close=style==="collapse",R=r*(close?1-p:style==="harvest"?1-.44*p:grow);
      const spin=turn*(close?-.71:.36);
      rosette(R,6,spin,close?-1:1,4);
      for(let j=0;j<3;j++){
        const a=spin+TAU*j/3;
        const [X,Y]=arc(a,R*.92);
        token(X,Y-7,28,Math.cos(a)>0?1:-1,p,a);
      }
      if(close)glow(x,y,25,c,pulse*.4);
      if(style==="harvest")gloveKey("wraith",x,y-15,56,1+p*3);
      break;
    }
    case "poolPulse":{
      const R=r*(.89+.09*Math.sin(turn*3));
      pixelOval(x,y,R,R*.67,c+"37",true);
      for(let j=0;j<7;j++){
        const theta=j*TAU/7;
        const [X,Y]=arc(theta,R*.81);
        const k=(p*3+j*.377)%1;
        if(j%2)token(X,Y-12*Math.sin(k*Math.PI),24,sign,k,theta);
        else if(type==="ember"||type==="phoenix")flame(X,Y,10+k*12,v.age+j);
        else bead(X,Y-12*k,4-3*k,j%2?c:b);
      }
      rosette(R,5,turn*.39);rosette(R*(p*3%1),3,-turn);
      break;
    }
    case "satellite":case "guardRing":case "barrier":case "petals":{
      const petals=style==="petals",guard=style==="guardRing",wall=style==="barrier";
      const t=petals?unit(p/.8):p,n=petals?5:wall?4:guard?3:2;
      const R=petals?t*66:wall?r:r*(guard?.75+.16*Math.sin(turn*2):.88);
      if(wall)pixelOval(x,y,R,R*.66,c+"18",true);
      for(let i=0;i<n;i++){
        const a=(petals?t*2.1:turn*(wall?.48:guard?-1:1.67))+i*TAU/n;
        let [X,Y]=arc(a,R);
        if(petals){
          X=x+R*Math.cos(a+angle);Y=y+R*Math.sin(a+angle);
          shard(X,Y,9,a+angle,c);
        }else curl(x,y,a,a+(guard?1:-1)*3.5/n,R,R*.89,i%2?b:c,4);
        token(X,Y-6,wall||petals?27:36,Math.cos(a)>0?1:-1,(p*1.7+.18*i)%1,a+angle);
      }
      break;
    }
    case "wager":case "dial":{
      const clock=style==="dial",n=clock?12:v.pips;
      pixelOval(x,y,r,r*.65,c+"22",true);pixelOval(x,y,r,r*.65,c);
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        if(clock)shard(...arc(a,r*.86),i%3?3:6,a,b);
        else bead(...arc(a,r*.91),4,i<Math.round(p*n)?b:c);
      }
      if(clock)ribbon([arc(-turn,r*.78),[x,y],arc(-turn*.36,r*.55)],white,4,c);
      token(x,y-16,39);
      break;
    }
    case "stitch":case "snare":{
      const segments=Math.max(6,Math.ceil(Math.hypot(u-x,w-y)/7));
      const line=[];
      for(let j=0;j<=segments;j++){
        const t=j/segments;
        line.push([lerp(x,u,t),lerp(y,w,t)-6+Math.sin(t*Math.PI)*Math.sin(turn*2+t*7)*3]);
      }
      ribbon(line,c,3,b);
      if(type==="hook")chainLink(x,y-4,u,w-4,p,c);
      else for(let i=1;i<segments;i+=2)shard(...line[i],4+2*pulse,turn+i,b);
      if(style==="snare")token(x,y-7,27,-1,p);
      token(u,w-7,27,1,p);break;
    }
    default:throw Error("No pixel animation for "+style);
  }
}
