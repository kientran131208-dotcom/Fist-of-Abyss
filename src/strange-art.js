// Draw the two working parts of a combo in world space. The actor layer
// is composited last, so neither teeth nor projectiles hide a contact.
const paintStrange=(()=>{
  const pi=Math.PI,sin=Math.sin,cos=Math.cos,white="#fff9db",black="#110d28";
  const point=(x,y,r,a,scale=1)=>[x+cos(a)*r,y+sin(a)*r*scale];
  const orb=(x,y,r,c)=>pixelOval(x,y,r,r,c,true);
  const poly=(v,c)=>shape(ctx,v,c);
  function line(nodes,c,size=2){
    pixelLine(nodes,black,size+2);pixelLine(nodes,c,size);
  }
  function edge(x,y,a,r,c,w=.22){
    const tip=point(x,y,r,a),right=point(x,y,r*w,a+1.57),left=point(x,y,r*w,a-1.57);
    poly([right,tip,left],c);pixelLine([left,tip],white);
  }
  function fuse(x,y,r,t,c){
    glow(x,y,r*1.9,c,.27);
    gloveKey("fuse",x,y,r*3.52,1+.94*sin(t*7),1,.17*sin(t*6));
  }
  function drop(x,y,r,t,stretch,c){
    glow(x,y,r*1.6,c,.37);
    gloveKey("slime",x,y,r*2.73,.25+stretch*1.79,1,.21*sin(t*11));
  }
  function doll(x,y,r,t,c){
    glow(x,y,r*2.61,c,.32);
    gloveKey("voodoo",x,y,r*3.14,1.7+1.32*sin(t*4),1,.2*sin(t*6));
  }
  function clockFace(x,y,r,t,reverse,c){
    const time=t*(reverse?-1:1);
    pixelOval(x,y,r,r,"#29153777",true);
    for(const R of [r,r*.83,r*.36])pixelOval(x,y,R,R,R===r?c:"#f4bd655e");
    for(let j=0;j<24;j++){
      const a=j*TAU/24-time*.39;
      pixelLine([point(x,y,r,a),point(x,y,r*(j%3?.87:.76),a)],j%3?c:white,j%3?1:2);
    }
    const h=time*6;
    line([point(x,y,r*.69,h),[x,y],point(x,y,r*.46,-time*3)],c,2);
    orb(x,y,3,white);
  }
  function die(x,y,r,t,n,c){
    // A perspective cube. The front face settles on the actual rolled value.
    const a=t-.37,b=-t*.74+.24;
    const cube=(u,v,z)=>{
      const X=u*cos(a)+z*sin(a),D=z*cos(a)-u*sin(a);
      const Y=v*cos(b)+D*sin(b),Z=D*cos(b)-v*sin(b);
      const s=r/(1.24-.167*Z);
      return [x+X*s,y+Y*s,Z];
    };
    const faces=[(u,v)=>cube(u,v,1),(u,v)=>cube(u,v,-1),(u,v)=>cube(1,v,u),
      (u,v)=>cube(-1,v,u),(u,v)=>cube(u,-1,v),(u,v)=>cube(u,1,v)];
    const sides=[n,7-n,n%3+1,6-n%3,(n+1)%3+1,6-(n+1)%3];
    const visible=faces.map((f,i)=>({i,z:f(0,0)[2],f})).filter(o=>o.z>.13).sort((a,b)=>a.z-b.z);
    for(const {i,f} of visible){
      const pts=[f(-1,-1),f(1,-1),f(1,1),f(-1,1),f(-1,-1)];
      poly(pts,i===0?white:i<4?"#be302e":"#ff9990");pixelLine(pts,"#741420",4);pixelLine(pts,"#ffc04d",2);
      const v=sides[i];
      const pip=(u,w)=>{const [X,Y]=f(u,w);orb(X,Y,Math.max(1,r*.158),i===0?"#ad1d26":white);orb(X-1,Y-1,1,i===0?"#ec5d43":"#ffdd99")};
      if(v%2)pip(0,0);
      for(const j of [-.54,.54]){
        if(v>=2)pip(j,j);
        if(v>=4)pip(j,-j);
        if(v===6)pip(j,0);
      }
    }
  }
  function blade(x,y,r,t,c){
    const a=t*10;
    gloveKey("saw",x,y,r*2.44,2.25+.75*sin(t*11),1,a);
    for(let i=0;i<3;i++){
      const b=a+i*TAU/3;
      curl(x,y,b,b+1.53,r*.97,r*1.16,c,2,1);
    }
  }
  function panel(x,y,r,t,c,copy){
    const w=r*.46;
    gloveKey("mirror",x,y,2.75*r,2.09+.65*sin(t*6));
    ctx.save();ctx.beginPath();ctx.ellipse(x,y,w,r*.77,0,0,TAU);ctx.clip();
    ctx.globalAlpha*=.75;copy();
    ctx.restore();gleam(x+w,y-r*.66,4,white);
  }
  // Each glove changes shape over the shared attack clock. Large forms
  // operate the trap. The smaller forms ride the moving edges of the trap.
  function mechanism(type,state,power){
    const {u,k,s,x,y,t,q,p,beat,stage,side,finish}=state;
    const c=gloves[type].color,partner=type===s.main?s.d:s.c;
    const energy=power*(stage===0?.74:stage===1?.88:1.1);
    const m=motionReduced?0:t,spin=sin(m*6),reach=32*energy;
    const pulse=finish?sin(beat*pi):k.landed?1-unit(k.after*4):0;
    const dx=cos(s.theta??0),dy=sin(s.theta??0);
    const twins=fn=>{for(const dir of [-1,1])fn(dir)};
    const copies=s.echo?5:3;
    switch(type){
      case "fuse":{
        const count=s.echo?7:s.has("dice")?s.roll+1:s.has("kraken")?0:s.has("slime")?3:4;
        for(let j=0;j<count;j++){
          const a=TAU*j/count+m*1.42,R=(31+22*energy)*(1-.65*pulse);
          let [X,Y]=point(x,y,R,a,.76);
          if(s.has("hourglass")&&s.stops.length){
            const pin=s.stops[j%s.stops.length];
            X=pin.x+cos(a)*22;Y=pin.y-16+sin(a)*21;
          }
          if(s.has("slime"))Y-=pulse*23;
          if(s.has("kraken")){
            X=x+cos(a)*(70-56*q);Y=y+sin(a)*(50-40*q);
          }
          const path=[[x,y],[lerp(x,X,.52)+3,lerp(y,Y,.52)+6*sin(a+m)],[X,Y]];
          pixelLine(path,"#ffc46d",1);
          gleam(lerp(X,x,pulse),lerp(Y,y,pulse),3,"#fff893");
          fuse(X,Y,Math.max(4,energy*9),m+j*.21,c);
        }
        break;
      }
      case "maw":{
        const open=finish?2.6+1.71*ramp(beat,.47,.98):1+q*2;
        if(s.echo)twins(dir=>gloveKey(type,x+dir*41,y,81*energy,open,-dir,-dir*.53));
        else gloveKey(type,x,y,116*energy,open,side,side*.09*spin);
        if(s.has("slime"))curl(x,y,0,4.7,23,56,partner,6,.55,.24);
        break;
      }
      case "slime":{
        const h=unit(1-Math.abs(beat-.5)*2);
        pixelOval(x,u.focus.y,23+25*h,4+7*pulse,c);
        for(let j=0;j<copies;j++){
          const a=j*TAU/copies+m*2;
          let [X,Y]=point(x,y,reach*.95+18,a,.52);
          Y-=Math.abs(sin(m*6+j))*23;
          drop(X,Y,energy*(10+j%2*5),m+j,h,c);
        }
        break;
      }
      case "voodoo":{
        const X=x+side*(42+24*energy),Y=y-23-14*spin;
        const targets=[[x,y],...s.crowd?.slice(0,3).map(v=>[v.x,v.y-elevation(v)-12])||[]];
        for(const [a,b] of targets)for(const h of [-1,1]){
          const wire=[[X+h*9,Y],[a+(X-a)*.46,b-12+(1-q)*17],[a+h*9,b]];
          pixelLine(wire,"#b41251",3);pixelLine(wire,c,1);
        }
        for(let j=0;j<4;j++){
          const a=j*pi/2+pi*.25-m*.64;
          const pin=point(X,Y,13+(1-pulse)*25,a);
          line([[X,Y],pin],"#d9fbff",2);orb(...pin,3,j%2?"#f53b64":partner);
        }
        doll(X,Y,18*energy,m,c);
        if(s.echo)doll(x-side*62,y-29,17,m+.33,c);
        break;
      }
      case "hourglass":{
        const o=s.start,rewind=finish&&(p>.26||s.path!=="recall");
        const R=reach+37;
        clockFace(x,y,R,m,rewind,c);
        const X=o.x-side*63,Y=o.y-37;
        gloveKey("hourglass",X,Y,65*energy,finish?3.1+p*1.6:1+sin(m*5),1,.15*spin);
        for(const stop of s.stops){
          ctx.save();ctx.globalAlpha*=.42;
          paintFoe(frameOf(u.focus),10,stop.x,stop.y-stop.z,-stop.sign);ctx.restore();
          pixelOval(stop.x,stop.y,17,6,c);
        }
        break;
      }
      case "dice":{
        const r=17*energy+3,h=motionReduced?0:finish?0:m*8;
        const X=x+side*(29+r),Y=y-42-pulse*15;
        if(!finish){
          gloveKey("dice",X,Y,61*energy,1.82+1.73*sin(t*8),1,.16*spin);
          if(s.echo)gloveKey("dice",x-side*(29+r),Y,57*energy,2+1.71*cos(t*8),-1);
        }else{
          glow(X,Y,40,c,.53);die(X,Y,r,0,s.roll,c);
          if(s.echo)die(x-side*(29+r),Y,r,0,s.roll,c);
        }
        for(let i=0;i<s.roll;i++){
          const a=i*TAU/s.roll+q*pi*.67;
          const [u,v]=point(x,y,reach+22,a,.77);
          orb(u,v,4,black);orb(u,v,3,i+1<=s.index?c:white);
        }
        break;
      }
      case "thorn":case "kraken":{
        const vine=type==="thorn",count=s.echo?6:vine?3:s.has("dice")?6:4;
        const center=s.origin?.x??x;
        for(let j=0;j<count;j++){
          const dir=j%2?1:-1,a=j*TAU/count+1.14,tilt=sin(m*6+j*.8);
          const reach=finish?1-ramp(p,.21,.87):1;
          const [X,Y]=point(center,u.focus.y,48+28*energy+16*reach,a,.54);
          const side=X<x?1:-1;
          const phase=finish?2+2.89*p:Math.max(.04,stage*.84+1.6*q+.42*tilt);
          const size=(vine?64:74)*energy*(.95+.15*cos(a));
          pixelOval(X,Y,19,5,c);
          const arm=side*(.1+.22*tilt+.6*(1-reach));
          ctx.save();ctx.translate(X,Y);ctx.rotate(arm);
          gloveKey(type,0,-size*.43,size,phase,side);
          if(s.has("fuse"))fuse(side*7,-size*.74,6,m+j,"#ff9742");
          if(s.has("saw"))blade(0,-size*.65,12,m+j,partner);
          ctx.restore();
        }
        break;
      }
      case "mirror":case "wraith":{
        const mirror=type==="mirror";
        const count=s.echo?5:mirror?3:2;
        for(let j=0;j<count;j++){
          const f=motionReduced?0:(m*2.21+j/count)%1;
          const a=TAU*j/count+m*(mirror?.4:1.15),rush=sin(f*pi)**3;
          const [X,Y]=point(x,y+14,reach+49-rush*(mirror?12:37),a,.58);
          const sign=X>x?-1:1;
          const pose=techniquePose(u.hero,3*((k.b.move+j)%schools[u.hero].attacks.length)+(f<.37?0:f<.62?1:2),sign,k.hand);
          const shadow=()=>{
            ctx.save();ctx.globalAlpha*=mirror?.97:.74;
            drawHero({x:X,y:Y,left:player.left,right:player.right,punchSide:k.hand},pose,true);
            ctx.restore();
          };
          if(mirror)panel(X,Y-22,energy*22+13,m+j,c,shadow);
          else{
            gloveKey("wraith",X,Y-18,71*energy,finish?2+3*p:1.5+sin(m*5),sign);
            glow(X,Y-15,27,c,.43);
            for(let i=0;i<3;i++)curl(X,Y,m+i,m+i+2.1,12,24,c,3,.45);
            shadow();
          }
          if(f>.35&&f<.75)tear(X+sign*13,Y-21,21,(f-.35)*2.5,-sign*.76,c);
        }
        break;
      }
      case "magnet":{
        const gap=42+25*(1-pulse);
        twins(h=>{
          const X=x+h*gap,Y=y-6;
          gloveKey("magnet",X,Y,63*energy,finish?3+2*p:1.4+1.25*spin,-h,-h*1.57);
          for(const side of [-1,1]){
            const nodes=[];
            for(let j=0;j<=24;j++){
              const f=j/24;
              nodes.push([x+h*gap*(1-f),Y+side*(10+sin(f*1.57)*(20+7*spin))]);
            }
            pixelLine(nodes,h>0?c:"#70cbf3",1);
            for(let j=0;j<3;j++){
              const part=(m*2+j*.33)%1,idx=Math.floor((finish?1-part:part)*24);
              const [u,v]=nodes[idx];box(ctx,u-2,v-1,5,3,j?white:partner);
            }
          }
        });
        break;
      }
      case "saw":{
        const count=s.echo?5:2;
        for(let j=0;j<count;j++){
          const a=j*TAU/count+m*3.61;
          const [X,Y]=point(x,y,37+energy*8-pulse*18,a,.84);
          if(s.has("hook"))chainLink(player.x,player.y-17,X,Y,.88,c);
          blade(X,Y,reach*.66+6,m*(j%2?-1:1),c);
          if(finish)jets(lerp(X,x,.37),lerp(Y,y,.37),beat,21,c,white,7,a);
        }
        break;
      }
      case "hook":chainLink(player.x,player.y-u.lift-22,x,y,pulse,c);break;
      case "launch":
        for(let j=0;j<5;j++)pixelOval(x,y+24-j*9-(m*43)%8,23-j*2,6,j%2?c:white);
        break;
      case "ember":twins(h=>firePlume(x+28*h,y+16,.12+((m+h+2)*1.5)%.71,36+26*energy,h+4));break;
      case "frost":case "quake":crown(x,y+15,finish?.2+p*.68:.34,49*energy+12,c,type==="frost");break;
      case "spark":
        for(let j=0;j<4;j++){
          const a=j*1.57+m;
          const path=Array.from({length:8},(_,i)=>point(x,y,(reach+26)*i/7,a+.19*sin(i*2.61+m*18)));
          ribbon(path,"#ffab35",4);
        }break;
      default:
        energyMove(type,x+side*17,y+16,x-dx*67,y-dy*67,side,finish?.11+p*.74:.12+q*.43,86*energy+29,c,partner,finish);
    }
  }
  function release(state){
    const {s,u,x,y,t,finish,p,stage}=state;
    const c=s.c,d=s.d,time=s.elapsed,root=s.origin;
    const cx=root?.x??x,cy=(root?.y??u.focus.y)-4;
    const a=s.theta??Math.atan2(u.dy,u.dx);
    const q=finish?p:0;
    const strength=finish?1:stage===2?ramp(state.q,.03,.96):0;
    const mark=(X,Y,size)=>{pixelOval(X,Y,size,size*.45,d);orb(X,Y,2,c)};
    if(strength>0){
      ctx.save();ctx.globalAlpha*=strength*.83;
      switch(s.path){
        case "rail":case "fault":case "mine":case "volley":{
          for(let j=-1;j<2;j++){
            if(!j||s.path==="volley"){
              for(let i=0;i<5;i++){
                const [u,v]=point(cx,cy,27*i+11,a);
                if(s.path==="mine")mark(u,v,10);
                if(s.path==="fault")fissures(u,v,q,32,c,4,a);
                if(s.path==="volley"&&finish)beam([cx+22*j,cy-85],[x,y],5,c,d,unit(q*1.55-j*.26));
              }
            }
            if(j){
              const [X,Y]=point(cx,cy,22*j,a+pi*.5);
              const tip=point(X,Y,159,a);line([[X,Y],tip],d,1);
              const end=point(X,Y,159*q,a);
              pixelLine([[X,Y],end],c,3);
            }
          }
          break;
        }
        case "ladder":case "spiral":case "bloom":case "slam":case "rain":
          for(let j=0;j<7;j++){
            const a=t*4+j*TAU/7;
            if(s.path==="rain"){
              const X=cx-80+26*j,Y=cy-111+((t+.34*j)%1)*97;
              edge(X,Y,pi*.5,25,d,.12);
            }else if(s.path==="bloom"){
              const pts=[[cx,cy],point(cx,cy,55,a-.32),point(cx,cy,86,a),point(cx,cy,53,a+.34)];
              pixelLine(pts.concat([[cx,cy]]),j%2?c:d,2);
            }else curl(x,cy-17*j*q,a,a+2.7,26+j*3,49+j*2,j%2?c:d,3,.33);
          }break;
        case "divide":case "cross":case "pendulum":case "sling":
          for(const h of [-1,1]){
            const b=a+h*(s.path==="cross"?.79:1.57);
            if(oneOf(s.path,"pendulum sling"))chainLink(cx,cy-80,x+10*h,y+6,q,c);
            else beam(point(cx,cy,90,b),point(cx,cy,-90,b),9,c,d,.34+q*.57);
          }break;
        case "hunt":case "swarm":
          for(const e of s.others||[]){
            if(e.hp<=0||distance(e,u.focus)>171)continue;
            pixelOval(e.x,e.y,14,6,c);
            if(s.path==="swarm")pixelLine([[x,y],[e.x,e.y-10]],d,1);
          }break;
        case "gates":case "recall":
          for(const pos of s.marks){
            pixelOval(pos.x,pos.y-20,11,29,d);pixelOval(pos.x,pos.y-20,8,25,c);
          }break;
        case "tide":case "ricochet":case "nova":
          for(let j=0;j<3;j++){
            const r=23+98*((q*1.4+j/3)%1);
            pixelOval(x,cy,r,r*.39,j%2?c:d);
          }break;
        default:{
          const orbit=oneOf(s.path,"ring vortex wheel");
          const rad=orbit?79-41*q:85-61*strength*q;
          for(let j=0;j<8;j++){
            const ang=t*2+j*TAU/8;
            if(orbit)curl(cx,cy,ang,ang+.63,rad,rad-18,j%2?c:d,4,.54);
            else{
              const [u,v]=point(cx,cy,rad,ang,.63);
              gleam(u,v,3+sin(t*7+j),j%2?c:d);
            }
          }
        }
      }
      ctx.restore();
    }
    if(s.trail.length>2){
      const pts=s.trail.map(v=>[v.x,v.y]);
      ribbon(pts,d,8,c);
      for(let i=2;i<pts.length;i+=5)orb(...pts[i],2,white);
    }
  }
  function explode(u,s){
    for(const hit of s.hits){
      const last=hit.j===s.times.length-1;
      const p=(u.age-hit.at)/(last?.347:.21);
      if(p>=1)continue;
      const x=hit.x,y=hit.y-hit.z-10;
      const ink=hit.j%2?s.c:s.d;
      const r=(last?106:28)*fanOut(p),a=s.theta+hit.j*2.39;
      ctx.save();ctx.globalAlpha*=unit((1-p)*3.6);
      if(hit.link)beam([x,y],[hit.link.x,hit.link.y-14],7,s.d,s.c,p);
      if(last){
        gloveKey(s.main,x,y-14,138+36*fanOut(p),3+p*2,1,0,.92);
        if(curios[s.other]&&s.other!==s.main){
          for(const side of [-1,1]){
            const X=x+side*(32+55*fanOut(p));
            gloveKey(s.other,X,y-6-16*sin(p*pi),65+27*fanOut(p),2+3*p,-side,.31*side);
          }
        }
        if(!motionReduced){
          glow(x,y,108,ink,.55*(1-p));
          glow(x,y,55,white,.46*(1-p));
        }
        if(s.has("quake")||s.has("saw")||s.has("fuse")||s.path==="slam")fissures(x,hit.y,p,122,ink,10,a);
        for(let j=0;j<8;j++){
          const angle=a+j*TAU/8+p*.29;
          const R=r*(j%2?1.04:.92);
          curl(x,y,angle,angle+.64,R*.8,R,j%2?ink:white,Math.max(1,7*(1-p)),.52);
          if(!motionReduced){
            const [u,v]=point(x,y,R,angle,.71);
            const Y=v-32*sin(pi*p);
            orb(u,Y,2.7,j%2?s.c:s.d);
            gleam(u,Y,3,white);
          }
        }
        if(s.has("mirror")||s.has("frost"))crown(x,hit.y,p,66,"#bce8ff",true);
        if(s.has("slime"))for(let i=0;i<7;i++){const [u,v]=point(x,y,r*.81,a+i*2.4,.6);drop(u,v-34*sin(pi*p),6,p,p,"#30f9c4")}
      }else{
        if(s.has("fuse"))gloveKey("fuse",x,y-5,59+22*p,3+2*p);
        else if(s.has("slime"))gloveKey("slime",x,y,69,3+2*p);
        else if(s.has("wraith"))gloveKey("wraith",x,y-10,70,2+3*p,hit.j%2?1:-1);
        if(s.has("saw")||s.has("tiger")||s.has("mirror"))tear(x,y,34,p,a,ink);
        pixelOval(x,hit.y,r,r*.38,ink);
        jets(x,y,p,32,ink,white,8,a);
      }
      ctx.restore();
    }
  }
  return u=>{
    const k=u.action,s=u.act,focus=u.focus,finish=!!s.final;
    const time=s.elapsed,n=finish?strangeClock(s,time):0;
    const p=finish?n/s.times.length:0;
    const t=motionReduced?.13:u.age;
    const x=focus.x,y=focus.y-elevation(focus)-(focus.kind==="boss"?23:14);
    const q=k.landed?1:unit(u.timer/k.contact),side=k.sign;
    const fade=finish?1-ramp(time,s.timeEnd-.035,s.timeEnd+.264):1;
    const beat=finish?n%1:q;
    const state={u,k,s,x,y,t,q,p,beat,stage:u.step,side,finish};
    ctx.save();
    if(u.step===2){
      const darkness=finish?1-ramp(time,s.timeEnd,s.timeEnd+.32):q;
      ctx.globalAlpha=darkness*.46;
      box(ctx,-18,-185,495,504,"#07021a");ctx.globalAlpha=1;
    }
    ctx.globalAlpha=fade*(motionReduced?.69:1);
    release(state);
    const flare=unit((u.age-u.reel.intro)*5);
    ctx.globalAlpha*=flare;
    // Keep the first hand dominant until its strike engages the second.
    const lead=u.step===0&&k.type===s.other?s.other:s.main;
    const partner=lead===s.main?s.other:s.main;
    if(u.step>0&&!s.echo){
      ctx.save();
      ctx.globalAlpha*=.87;
      mechanism(partner,state,.81);
      ctx.restore();
    }
    mechanism(lead,state,s.echo?1.28:1);
    if(!finish&&k.landed){
      const f=unit(k.after/.28);
      if(f<1)jets(k.touchX,k.touchY,f,38,k.ink,white,11,s.theta||0);
    }
    ctx.restore();
    if(finish)explode(u,s);
  };
})();
