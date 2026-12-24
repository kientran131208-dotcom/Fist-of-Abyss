// Boss spells are sampled at combat time. Geometry, damage and target selection
// stay in the encounter code. All secondary animation is a function of that
// same clock, so freeze, hit stop and slow motion also hold the effects.
const bossVfx=(()=>{
  const {ctx,line,glow,ellipse,ring,gleam,paintFoe}=bossPixels;
  const rows={ice:0,storm:1,fan:2,flower:3,tusks:4,mace:5,
    fist:6,meteor:7,cut:8,lotus:9,vent:10,jet:11,
    eclipse:12,feather:13,skull:14,scythe:15,egg:16,spider:17};
  const red="#ff5569",gold="#ffe68f",safe="#89ffca",white="#fffde9";
  const cos=Math.cos,sin=Math.sin,pi=Math.PI;
  const clock=t=>motionReduced?0:t;
  const rad=(x,y,a,r,s=1)=>[x+cos(a)*r,y+sin(a)*r*s];
  const fade=(p,at=.75)=>1-ramp(p,at,1);
  const hotColor=q=>q>.78?gold:red;
  function sprite(name,x,y,size,progress,angle=0,alpha=1,flip=1){
    bossPixels.stamp(rows[name],x,y,size,progress,angle,alpha,flip,false);
  }
  function loop(name,x,y,size,t,angle=0,alpha=1,flip=1){
    bossPixels.stamp(rows[name],x,y,size,motionReduced?.45:t,angle,alpha,flip,true);
  }
  // A tapered stroke with a sharpened point, dark silhouette and a light edge.
  function prism(x,y,a,len,w,d){
    const u=cos(a),v=sin(a),X=x+u*len*.6,Y=y+v*len*.6;
    const o=[x-u*len*.42,y-v*len*.42],l=[x+v*w,y-u*w],r=[x-v*w,y+u*w];
    shape(ctx,[o,l,[X,Y],r],d.dark);
    shape(ctx,[o,l,[X,Y],[x,y]],d.ink);
    line([l,[X,Y],o],d.rim,1);
  }
  function arc(x,y,r,a,len,c,width,ratio=.76){
    if(r<=0)return;
    ctx.beginPath();ctx.ellipse(x,y,r,r*ratio,0,a,a+len,len<0);
    ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();ctx.lineWidth=1;
  }
  const fract=n=>n-Math.floor(n);
  // Build a stroke along its actual trajectory. The normal at each sample
  // follows the bend. Shadows, crest, thin core and flecks advect together.
  const ramps={
    elder:["#102f29","#227243","#7bc640","#b0fa57","#fffee2"],
    abyss:["#122550","#0d6191","#11c1d6","#49fff1","#e8fffc"],
    pharaoh:["#571f23","#ad5113","#ffa813","#ffe84b","#fffcda"],
    clockwork:["#340e22","#9a401c","#ee6221","#ffc368","#a8ffff"],
    priestess:["#410b31","#9f1756","#ed3360","#ff86a9","#fff3ed"],
    lunar:["#1c0d42","#422ba2","#9660e0","#c7a1ff","#fff9c3"],
    king:      ["#0d1c51","#1849b5","#1a96ed","#66f8ff","#edfffe"],
    yuki:      ["#23205e","#595ace","#2cb9ec","#a4feff","#fffaff"],
    tusk:      ["#17205a","#3343a8","#398beb","#8fefff","#fffbe2"],
    bull:      ["#410b2e","#ae1d23","#ff510f","#ffbc17","#fff7a9"],
    ronin:     ["#430932","#a50930","#fb2639","#ff8939","#ffffc1"],
    salamander:["#560d28","#ce1b0e","#ff6308","#ffba0c","#fffac9"],
    queen:     ["#24083e","#700e94","#dd197f","#ff67a3","#fff0b5"],
    reaper:    ["#1a0c39","#590d65","#b91872","#ff437a","#ffe9d2"],
    weaver:    ["#1c0938","#4c2584","#00ab8a","#6cff9b","#f6ffc0"]
  };
  function colors(d){
    if(d.variant!=null)return d.palette;
    return ramps[d.key]||ramps[["king","bull","queen"][room.biome]];
  }
  function ribbon(path,w,t,d,count=36,rough=.18,ratio=1){
    const palette=colors(d),p=[],dx=[],dy=[],height=[],mid=[];
    for(let j=0;j<=count;j++)p.push(path(j/count));
    for(let j=0;j<=count;j++){
      const a=p[Math.max(0,j-1)],b=p[Math.min(count,j+1)];
      const X=b[0]-a[0],Y=b[1]-a[1],l=Math.hypot(X,Y)||1;
      const f=j/count;
      dx[j]=-Y/l;dy[j]=X/l;
      const z=sin(f*23-t*16)+.64*sin(f*37-t*24)+.51*sin(f*63-t*34);
      height[j]=w(f)*(.97+rough*z*.55);
      mid[j]=height[j]*(.11*sin(f*15-t*13)+rough*.31*sin(f*39-t*19));
    }
    function at(j,k){
      const h=mid[j]+height[j]*k;
      return [p[j][0]+dx[j]*h,p[j][1]+dy[j]*h*ratio];
    }
    // These are solid bands of colour, no vector glow on the lit edge.
    for(let k=0;k<5;k++){
      const pts=[],r=[1.08,.95,.75,.47,.21][k];
      for(const sign of [-1,1])for(let i=0;i<=count;i++){
        const j=sign===1?i:count-i,u=j/count;
        const ripple=sin(u*35-t*24+k*.5+sign)+.54*sin(u*59-t*29+sign);
        pts.push(at(j,sign*r*(1+rough*ripple*(k*.16+.56))-.066*k));
      }
      shape(ctx,pts,palette[k]);
    }
    if(motionReduced)return;
    for(let j=0;j<count/4;j++){
      const f=fract(t*(.87+.08*(j%4))+j*.618),s=j%2?-1:1;
      const i=Math.floor(f*count);
      const [X,Y]=at(i,s*(1.04+.36*sin(f*9+j*3)));
      const n=1+Math.round(sin(f*pi)*(j%3===0?2:1));
      box(ctx,X,Y,n,n,j%3?palette[3]:palette[4]);
    }
  }
  function swirl(x,y,r,ang,span,width,d,ratio=.76){
    if(r<=1||Math.abs(span)<.002)return;
    const steps=Math.max(10,Math.min(48,Math.ceil(r*Math.abs(span)*.42)));
    const pt=u=>rad(x,y,ang-span*(1-u),r-width*.19*(1-u),ratio);
    const core=[],lip=[],belly=[],night=[];
    for(let j=0;j<=steps;j++){
      const u=j/steps,a=ang-span*(1-u),w=width*sin(pi*u)**.73*(.28+.92*u);
      const h=r-width*.19*(1-u);
      lip.push(rad(x,y,a,h+w*.33,ratio));
      core.push(rad(x,y,a,h+w*.15,ratio));
      belly.push(rad(x,y,a,h-w*.66,ratio));
      night.push(rad(x,y,a,h-w,ratio));
    }
    const col=colors(d);
    shape(ctx,[...lip,...night.reverse()],col[1]+"c0");
    shape(ctx,[...lip,...belly.reverse()],col[2]+"df");
    shape(ctx,[...lip,...core.reverse()],col[3]);
    line(lip.slice(Math.floor(steps*.42)),col[4],1.25);
    const [u,v]=pt(1);box(ctx,u-1,v-1,2,2,white);
  }
  // Released fragments have individual launch angles and hang times.
  function chips(x,y,r,p,d,n=13,spin=0){
    if(motionReduced||p<=0||p>=1)return;
    ctx.save();ctx.globalAlpha*=fade(p,.55);
    for(let i=0;i<n;i++){
      const a=i*2.4+spin,k=unit(p*(1+i%4*.12)),u=r*(.12+k*(.7+.09*(i%3)));
      const h=4*k*(1-k)*r*(.17+.12*(i%4));
      const X=x+u*cos(a),Y=y+.76*u*sin(a)-h;
      if(i%3)box(ctx,X,Y,1+(i%2),2,i%2?d.rim:d.ink);
      else prism(X,Y,a+5*k,3+r*.08,1.6,d);
    }
    ctx.restore();
  }
  // Countdown rim and closing inner arc are drawn on the actual footprint.
  function mark(x,y,r,q,d,tilt=.76){
    const c=hotColor(q),a=clock(q)*1.24,col=colors(d);
    ellipse(x,y,r,r*tilt,"#ca153036");
    ring(x,y,r,r*tilt,"#1c0d2ccf",3);
    ring(x,y,r,r*tilt,c,1.5);
    const core=r*(.14+.83*q);
    ring(x,y,core,core*tilt,col[3]+"96");
    for(let i=0;i<4;i++){
      const t=a+i*pi/2;
      arc(x,y,r-2,t+.08,.13+1.24*q,col[3],1.35,tilt);
      const [u,v]=rad(x,y,t,r-1,tilt);
      prism(u,v,t+pi,6,1.9,{ink:c,rim:white,dark:col[0]});
      const [X,Y]=rad(x,y,-t,core,tilt);
      box(ctx,X,Y,2,2,col[4]);
    }
  }
  function lane(x,y,a,len,w,q,hot,d){
    if(len<.01)return;
    const color=colors(d);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ctx.fillStyle=hot?color[1]+"50":"#e817361f";
    ctx.fillRect(0,-w,len,2*w);
    const c=hot?color[3]:hotColor(q),opacity=ctx.globalAlpha;
    for(const s of [-1,1]){
      const h=w*s;
      line([[0,h],[len,h]],color[0]+"ca",2.5);
      line([[0,h],[len,h]],c,1.2);
      if(!hot){
        line([[0,h-s*2],[len*q,h-s*2]],color[3]+"b0",1);
        const step=30;
        for(let u=step*fract(clock(q)*1.7);u<len-1;u+=step){
          const z=Math.min(7,u);
          shape(ctx,[[u-z,h],[u,h],[u-z,h-s*3]],q>.78?white:c);
        }
      }
    }
    if(!hot&&len>5){
      const u=len*q;
      const v=Math.min(w*.43,3.7);
      const n=Math.max(1,Math.ceil(len/45));
      for(let k=0;k<n;k++){
        const f=fract(k/n+clock(q)*1.43),h=f*len,z=Math.min(9,h);
        ctx.globalAlpha=opacity*(.32+.5*sin(f*pi));
        shape(ctx,[[h-z,-v],[h,0],[h-z,v],[h-z*.57,0]],c);
      }
      ctx.globalAlpha=opacity;
      if(q>.58){
        ctx.globalAlpha*=ramp(q,.58,.95);
        line([[Math.max(0,u-22),0],[u,0]],color[3],1.2);
        gleam(u,0,2,color[4]);
      }
    }
    ctx.restore();
  }
  function web(x,y,r,p,d){
    const at=(a,f)=>rad(x,y,a,r*f,.76);
    ctx.save();ctx.globalAlpha*=.44+.42*p;
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      line([at(a,.12),at(a,1)],d.ink,1);
      for(const f of [.48,.74,.98])line([at(a,f),at(a+pi/8,f*.8),at(a+pi/4,f)],d.rim,.7);
    }
    ctx.restore();
  }
  function spiral(x,y,r,t,d,dir=1){
    for(let i=0;i<3;i++){
      const pts=[];
      for(let j=0;j<=18;j++){
        const f=j/18,a=i*TAU/3+dir*(t*2.6+f*2.52);
        pts.push(rad(x,y,a,r*(1-f*.86),.76));
      }
      line(pts,d.ink+"8a",1.25);
      if(!motionReduced){
        const [x,y]=pts[Math.floor((t*1.52+i*.35)%1*18)];
        gleam(x,y,2,d.rim);
      }
    }
  }
  function active(){
    if(room?.kind!=="boss")return false;
    const b=enemies[0];
    return !!b?.hp&&!!(b.spellCast||b.windup||b.charge||b.anim||hazards.length||shots.length);
  }
  function charge(b){
    if(b.windup<=0||b.broken||b.rite)return;
    const d=lordOf(b),s=b.spellCast||b.cast;
    if(!s)return;
    const f=unit(1-b.windup/b.fullWindup),t=clock(b.clock),second=b.phase===2;
    const {x,y}=b,h=foeHeight(frameOf(b)),pull=ramp(f,.66,1);
    const r=27+f*(second?15:10)-pull*18;
    ctx.save();ctx.globalAlpha*=ramp(f,0,.22)*(spotlight()?.61:.9);
    glow(x,y-h*.43,r+29,d.ink,(.21+.46*pull)*f);
    if(s.signature&&s.motion){
      // Latch charge to the hand or blade. A second floating prop here
      // would look like a dropped weapon, especially on a reversal.
      const {palm,end}=bossJoints.world(b);
      const [px,py]=s.motion.q<-.56?[x+12*b.face,y-h*.53]:s.unarmed?palm:end;
      glow(px,py,10+10*f,d.ink,.56);
      if(!motionReduced)for(let i=0;i<6;i++){
        const k=fract(t*1.48+i/6),a=t*3.2+i*2.4,q=(1-k)*(11+10*f);
        bossBursts.fleck(d,px+cos(a)*q,py+sin(a)*q,4+4*k,a,Math.sin(k*pi)*.9);
      }
      ctx.restore();return;
    }
    const turns=second?3:2;
    for(let j=0;j<turns;j++){
      const a=t*2.6+clock(f*f)*2+j*TAU/turns;
      swirl(x,y-1,r,a,1.64,3+f*3,d,.36);
      arc(x,y,r+3,-a,.69,d.rim,1,.36);
    }
    // Loom up from the footprint and fold into the release pose.
    for(const sign of [-1,1]){
      const a=t*1.96+sign*.62;
      const source=z=>[x+sign*((32+11*sin(pi*z))*(1-pull*.65)+4*sin(a*2+z*2)),y-h*(.05+(.31+.41*f)*z)-cos(a)*4*z];
      const [u,v]=source(1),mag=(12+f*(second?16:10))*(1-pull*.66);
      if(!motionReduced){
        const pts=[];
        for(let j=0;j<=14;j++)pts.push(source(j/14));
        line(pts,d.ink+"6f",1.45);
        for(let j=0;j<5;j++){
          const z=fract(f*1.53+j*.2);
          const [X,Y]=source(z);
          box(ctx,X,Y,j%2+1,1+Math.round(2*z),j%2?d.rim:d.ink);
        }
      }
      if(d.key==="king"){
        prism(u,v,-pi/2+sign*.43,mag*1.23,6,d);
        sprite("ice",u-sign*2,v+12,mag*1.36,.13+.37*f,sign*.48,.71);
      }
      if(d.frontier)lordGlyph(d,u,v,mag*.5,t,ctx);
      if(d.key==="yuki")sprite("fan",u,v,mag*1.35,f,sign*.62,.97,sign);
      if(d.key==="tusk")loop("mace",u,v,mag,t*1.5,sign*t);
      if(d.key==="bull")loop("meteor",u,v,mag*1.21,t*1.8,.4*sign);
      if(d.key==="ronin"){
        sabre(u,v,-pi/2+sign*.69,mag,3.4,d);
        sprite("cut",u,v,mag*1.52,f*.41,sign*.66,.85,sign);
      }
      if(d.key==="salamander")loop("jet",u,v,mag*1.37,t*2,-pi/2+sign*.6);
      if(d.key==="queen")loop("feather",u,v,mag*1.34,t*1.2,sign*.35,.95,sign);
      if(d.key==="reaper")sprite("skull",u,v,mag*1.3,.13+.46*f);
      if(d.key==="weaver"){
        line([[u,v-mag],[u,v]],d.rim+"bf");
        loop("spider",u,v,mag,t*1.5,pi/2);
      }
    }
    ctx.restore();
  }
  // Use the boss clock for fading strike residue. The list is owned by this
  // particular enemy, never shared between rooms or across phase changes.
  function echo(b,name,x,y,r,life=.45,a=0){
    if(!b||b.kind!=="boss"||b.rite)return;
    const list=b.spellEchoes??=[];
    list.push({name,x,y,r,life,a,start:b.clock,phase:b.phase});
    if(list.length>18)list.shift();
  }
  // Settle on the last simulated point, even at low FPS. Only fragments
  // survive, never a damaging outline, a warning or a second hit.
  function release(b){
    echo(b,"launch",b.x,b.y,b.phase===2?49:39,.26,Math.atan2(b.fy,b.fx));
  }
  function scatter(b,x,y,a,len,width=9){
    if(motionReduced||b.rite||b.hp<=0)return;
    echo(b,"trail",x,y,len,.32,a);
    b.spellEchoes.at(-1).width=width;
  }
  function settle(b,e){
    if(motionReduced||e.type==="pull"||e.type==="jump")return;
    const {x,y,type,w}=e;
    if(type==="beam"||type==="cone")scatter(b,x,y,e.theta+(e.sweep||0),e.len,w||18);
    else if(type==="ring"||type==="whirl"||type==="nova"){
      echo(b,"rim",x,y,type==="ring"?e.to:e.r,.32);
    }else if(type!=="salvo"){
      const tip=pathPoint(e,1),from=pathPoint(e,.76);
      scatter(b,from.x,from.y,Math.atan2(tip.y-from.y,tip.x-from.x),distance(tip,from),w);
    }
  }
  function finish(b,s){
    if(motionReduced)return;
    const {x,y,angle:a,turn}=s;
    switch(s.id){
      case 0:scatter(b,b.x,b.y,a+.82*turn,166,13);break;
      case 1:echo(b,"ice",x,y,26,.35);break;
      case 2:echo(b,"rim",b.x,b.y,89,.46);break;
      case 4:
        for(const [lo,hi] of [[48,s.gap-23],[s.gap+23,240]])scatter(b,225,lo,pi/2,hi-lo,21);
        break;
      case 6:
        for(let j=0;j<4;j++){
          const ang=a+1.27*turn+pi*.5*j;
          const [u,v]=rad(b.x,b.y,ang,23);
          scatter(b,u,v,ang,262,7);
        }
        break;
    }
  }
  function drift(e,p,d){
    const col=colors(d),circle=e.name==="rim",{x,y,a,r,width}=e;
    const n=clamp(Math.ceil(r/(circle?3:7)),6,33);
    ctx.globalAlpha*=.86*(1-p);
    for(let i=0;i<n;i++){
      const f=fract(i*.618+.12*sin(i*7)),z=circle?TAU*f:a;
      const k=unit(p*(1+i%4*.08)),h=4*k*(1-k);
      const v=circle?0:(width||8)*sin(i*4.1)*(.65+.4*p);
      const len=(circle?r:r*f)+k*(7+i%11);
      const u=x+cos(z)*len-sin(z)*v;
      const m=y+(sin(z)*len+cos(z)*v)*(circle?.76:1)-h*(6+i%13);
      if(d.key==="yuki"&&i%3===0)sprite("flower",u,m,13,.52+p*.47,k*3);
      else if((d.key==="king"||d.key==="tusk")&&i%3===0)prism(u,m,z+k*3,9-5*k,2-k,d);
      else if(d.key==="queen"&&i%4===0)loop("feather",u,m,14,p,z+k);
      else{
        const l=1+Math.round(2*(1-p));
        box(ctx,u-1,m+1,l+1,l,col[1]);box(ctx,u,m,l,l,col[3+i%2]);
      }
    }
  }
  function remnants(b){
    if(!b.spellEchoes?.length||!b.hp)return;
    const d=lordOf(b);
    for(const e of b.spellEchoes){
      const {name,x,y,r,life,a,start,phase}=e;
      const p=(b.clock-start)/life;
      if(p<0||p>=1||phase!==b.phase)continue;
      ctx.save();ctx.globalAlpha*=fade(p,.48)*(spotlight() ? .58 : 1);
      const k=1-(1-p)**3;
      if(name==="trail"||name==="rim"){
        drift(e,p,d);ctx.restore();continue;
      }
      if(name==="launch"){
        const z=r*(.52+.63*k);
        ctx.globalAlpha*=1-p;
        glow(x,y-17,r,d.ink,.61);
        if(!motionReduced){
          for(let j=0;j<3;j++)swirl(x,y,z,a+TAU*j/3+1.71*k,1.65,7-5*p,d,.41);
          chips(x,y,z,p,d,11,a);
        }
        ctx.restore();continue;
      }
      glow(x,y,r*1.3,d.ink,.37*(1-k));
      ring(x,y,r*(.26+.8*k),r*(.26+.8*k)*.76,d.rim+"a3",1.2);
      if(name==="mist"){
        loop("storm",x,y-r*.22,r*2.45,p,clock(p)*1.32,.73);
      }else if(name==="portal")loop("eclipse",x,y-3,2*r*(1-p*.46),p*1.7,a);
      else if(name==="fissure")fracture(x,y,r,k,d,a);
      else if(name==="tusks")sprite(name,x,y-r*.52,r*2,.15+.84*p);
      else if(name==="cut")sprite(name,x,y-9,2.3*r,p,a);
      else if(name==="ice"||name==="vent")sprite(name,x,y-r*.43,1.96*r,p);
      else if(name==="egg"||name==="skull")sprite(name,x,y-r*.27,1.77*r,.48+.52*p);
      chips(x,y,r,p,d,Math.min(15,Math.ceil(r/3)),a);
      ctx.restore();
    }
  }
  function fracture(x,y,r,k,d,a=0){
    for(let n=0;n<7;n++){
      const z=n*TAU/7+a,pts=[[x,y]];
      for(let j=1;j<=4;j++)pts.push(rad(x,y,z+sin(27*n+j*5)*.17,r*(.16+.8*k)*j/4,.76));
      line(pts,"#180e22",4);line(pts,d.ink,1.6);line(pts.slice(1,3),d.rim,.85);
    }
  }
  function sabre(x,y,a,len,w,d){
    if(len<=0)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    const ridge=[[0,-w*.3],[len*.57,-w*.39],[len*.87,-w*.65],[len,-w]];
    const edge=[[0,w*.64],[len*.53,w*.58],[len*.83,w*.28],[len*.96,-w*.19],[len,-w]];
    shape(ctx,[...ridge,...edge.slice().reverse()],d.dark);
    line(ridge,d.ink,2);line(edge,d.rim,2);
    for(let j=1;j<6;j++){
      const X=len*j/7;
      line([[X-3,w*.15],[X,-w*.3],[X+2,-w*.24]],d.ink,1.4);
    }
    ctx.restore();
  }
  // The first three guardians use delayed zones and free projectiles.
  // Center falling objects over their shadows only on the contact frame.
  function falling(name,x,y,r,q,d,a=0){
    const k=motionReduced?1:q*q,alt=83*(1-k),u=x+alt*sin(a),v=y-alt;
    ellipse(x,y,5+12*k,3+6*k,"#1407208c");
    if(name==="meteor"){
      if(!motionReduced){
        for(let i=1;i<4;i++)loop("jet",u+sin(a)*9*i,v-10*i,r*(1.26-.17*i),q*2+i/4,pi/2+a,.8-i*.17);
      }
      loop("meteor",u,v,r*1.68,q*2,-.71+a);
    }else{
      for(let i=-1;i<=1;i++){
        const V=v-8-Math.abs(i)*7;
        prism(u+i*8,V,pi/2-i*.14,r*(i?.81:1.63),i?3:6,d);
        if(!motionReduced)line([[u+i*8,V-6],[u+i*9,V-21]],d.ink+"90");
      }
    }
    gleam(u,v,3,d.rim);
  }
  function pending(b,z){
    const d=lordOf(b),{x,y,life,total,radius:r}=z,q=unit(1-life/total);
    mark(x,y,r,q,d);
    if(z.type==="void"){
      spiral(x,y,Math.min(88,34+q*57),clock(b.clock),d,-1);
      loop("eclipse",x,y,r*(.86+q*1.18),b.clock*1.4,0,.88);
      if(z.spell===2&&q>.32){
        ctx.save();ctx.globalAlpha*=ramp(q,.32,1)*.6;
        paintFoe(d.key,sampleEnemy([6,.6,13,.9,7],q),x,y-7*(1-q),b.face);
        ctx.restore();
      }
    }else if((z.type==="ember"&&z.spell===1)||(z.type==="frost"&&z.spell===2)){
      if(life<.44)falling(z.type==="ember"?"meteor":"ice",x,y,r,unit(1-life/.44),d,z.type==="ember"?-.38:0);
    }else{
      for(let j=0;j<8;j++){
        const a=j*pi/4+clock(q)*.6;
        const [u,v]=rad(x,y,a,r*.79,.76);
        if(z.type==="frost")prism(u,v,a,9+15*q,3+q,d);
        else loop("jet",u,v,12+17*q,b.clock+j/3,a,.83);
      }
    }
  }
  function fanAim(e,q,d){
    const full=e.spread>=TAU;
    for(let j=0;j<e.count;j++){
      const a=e.theta+(full?j/e.count:j/(e.count-1)-.5)*e.spread,r=51+58*q;
      ctx.setLineDash([3,4]);
      line([rad(e.x,e.y,a,12),rad(e.x,e.y,a,r)],hotColor(q),1.15);
      ctx.setLineDash([]);
      const [u,v]=rad(e.x,e.y,a,(26+18*q)*(1-.88*ramp(q,.71,1)));
      if(d.key==="yuki")sprite("fan",u,v,13+10*q,q,a+pi/2,.9);
      else if(d.key==="queen")loop("feather",u,v,20,q,a+.72);
      else prism(u,v,a,8+11*q,3.5,d);
    }
  }
  function first(b){
    const s=b.cast,d=lordOf(b);
    if(!s)return;
    const {world,spell,angle:a,toX,toY,rage}=s,q=unit(1-b.windup/b.fullWindup);
    if(world===1&&spell===0&&(b.charge||b.windup>0)){
      const len=Math.hypot(toX-b.x,toY-b.y);
      lane(b.x,b.y,a,len,26,q,false,d);
      arc(toX,toY,25,a-pi/2,pi,hotColor(q),1.5,1);
      if(b.charge){
        const {ox,oy}=s,r=Math.hypot(b.x-ox,b.y-oy);
        for(let k=0;k<5;k++){
          const h=14+18*k;
          if(r<h)break;
          const [u,v]=rad(b.x,b.y,a,-h);
          loop("jet",u,v,57-6*k,b.clock*2-k*.18,a+pi,1-k*.17);
        }
        for(const side of [-1,1]){
          const [u,v]=rad(b.x,b.y,a+side*pi/2,20);
          swirl(u,v-9,13,a+side*1.15,side*2.4,5,d,1);
        }
      }
    }else if(b.windup>0&&((world===0&&spell===0)||(world===2&&spell===1))){
      if(world===2)loop("eclipse",b.x,b.y-23,60+46*q,b.clock,0,.65);
      fanAim({x:b.x,y:b.y,count:world===0?(rage?7:5):(rage?13:9),spread:world===0?1.35:TAU,theta:a},q,d);
    }
  }
  function fired(b){
    release(b);
    const s=b.cast;
    if(s.world===2&&s.spell===2)echo(b,"portal",b.x,b.y,39,.41);
    else if(s.world===2&&s.spell===1)echo(b,"portal",b.x,b.y,54,.45);
    else if(s.world===0&&s.spell===0)echo(b,"mist",b.x,b.y,37,.38);
    else if(s.world===1&&s.spell===0)echo(b,"fissure",b.x,b.y,38,.32);
  }
  function shot(z,b){
    const d=lordOf(b),x=z.x,y=z.y,a=Math.atan2(z.vy,z.vx);
    const t=(3.6-z.life),f=clock(t),r=Math.min(24,t*Math.hypot(z.vx,z.vy));
    ctx.save();
    glow(x,y,13,d.ink,.54);
    if(t<.08)ctx.globalAlpha*=.47+.53*t/.08;
    if(r>1){
      const tail=k=>rad(x,y,a,-r*(1-k));
      const pts=[tail(0),tail(.31),tail(.6),tail(1)];
      for(let j=1;j<3;j++){
        const off=sin(j*2+f*27)*1.24;
        pts[j][0]-=off*sin(a);pts[j][1]+=off*cos(a);
      }
      const col=colors(d);
      line(pts,col[2]+"7d",3.8);
      line(pts.slice(1),col[3],1.65);
      line(pts.slice(2),col[4],1);
      if(!motionReduced)for(let j=0;j<3;j++){
        const h=fract(j/3+f*3.1);
        const [X,Y]=tail(1-h);
        const z=sin(j*3.1+f*11)*h*6;
        box(ctx,X-sin(a)*z,Y+cos(a)*z,1,2,col[3+j%2]);
      }
    }
    if(d.frontier){
      ellipse(x,y,6,6,d.dark);ring(x,y,6,6,d.rim);
      lordGlyph(d,x,y,6,t,ctx);
    }else if(d.key==="king"){
      prism(x,y,a,23,5.5,d);
      for(const side of [-1,1]){
        const [X,Y]=rad(x,y,a+pi+side*.47,7);
        prism(X,Y,a+side*.47,8,1.6,d);
      }
      gleam(x+3*cos(a),y+3*sin(a),2,white);
    }else if(d.key==="yuki"){
      sprite("fan",x,y,25,unit(.46+t*4),a+pi/2+sin(f*15)*.39);
    }else if(d.key==="queen")loop("feather",x,y,23,f*2,a+.78);
    else if(d.key==="weaver"){
      ellipse(x,y,6,6,"#120b29");ellipse(x,y,5,4,d.ink);ellipse(x-1,y,3,3,"#6030a0");
      for(let k=0;k<2;k++){
        const [U,V]=rad(x,y,f*9+k*pi,5);
        box(ctx,U,V,2,2,white);
      }
    }else loop("meteor",x,y,23,f*2,a-.74);
    ctx.restore();
  }
  // Tapered streams travel down the local X axis. Underneath them the
  // actual damaging lane stays visible even in the mouth's blind spot.
  function current(x,y,angle,len,w,t,d,drop=0){
    if(len<1)return;
    t=clock(t);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    const side=f=>drop*(1-(1-f)**3)+w*(.11*sin(13*f-t*13)+.075*sin(31*f-t*27));
    const width=f=>w*(.38+.63*f)*(.99+.08*cos(23*f-t*21));
    ribbon(f=>[f*len,side(f)],width,t,d,Math.max(16,Math.ceil(len/2)),.36);
    // Flame tongues grow from the stream, roll outward and pinch off.
    for(let j=0;j<Math.ceil(len/12);j++){
      const f=fract(j*.618034+t*(1.11+j%4*.083));
      const u=f*len,s=j%2?-1:1,k=sin(pi*f);
      const h=width(f),v=side(f)+s*h*(.46+.5*sin(j*4+f*7));
      const reach=Math.min((1-f)*len,(.79+.52*sin(j+f*6))*22*k);
      const body=[[u-5*k,v],[u,v+s*h*.57*k],[u+reach*.63,v+s*h*.5*k],
        [u+reach,v+s*h*.96*k],[u+reach*.59,v+s*h*.19*k],[u+reach*.7,v-s*h*.33*k]];
      shape(ctx,body,j%3?"#ff971b":"#ffe747");
      if(k>.6)box(ctx,u+reach*.57,v,3,2,"#fffabc");
      if(j%2===0)loop("jet",u,v,26+14*k,t*1.8+j*.36,.18*s,.54*k);
    }
    ctx.restore();
  }
  // Billows use a common shadow, a scalloped light side and a rolling
  // crest. Their centres travel with the flow and vanish before wrapping.
  function flurry(x,y,r,a,k){
    if(r<1||k<=0)return;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));
    ctx.globalAlpha*=k;
    const lumps=[];
    for(let j=0;j<5;j++){
      const z=a+j*TAU/5;
      lumps.push([Math.round(cos(z)*r*.5),Math.round(sin(z)*r*.42),Math.max(1,Math.round((.47+.13*cos(a+j*7))*r))]);
    }
    for(const [u,v,w] of lumps)ellipse(u,v+1,w+1,w,"#3155bd");
    for(const [u,v,w] of lumps)ellipse(u,v,w,w,"#6fb0f1");
    for(const [u,v,w] of lumps)ellipse(u,v-1,w*.81,w*.69,"#b5f7ff");
    const roll=[];
    for(let j=0;j<16;j++){
      const f=j/15,z=a+f*4.97;
      roll.push([cos(z)*r*(.8-.68*f),sin(z)*r*(.6-.53*f)]);
    }
    line(roll,"#4983dd",2);
    line(roll.map(([u,v])=>[u,v-1]),white,1.2);
    ctx.restore();
  }
  function snow(x,y,angle,len,w,t,d,mirror){
    if(len<=0)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    t=clock(t);
    ctx.beginPath();ctx.rect(0,-w-1,len,2*w+2);ctx.clip();
    const n=Math.max(4,Math.ceil(len/12));
    for(let j=0;j<n;j++){
      const f=fract(j/n+t*.89);
      const k=sin(f*pi)**.44;
      const h=sin(4*j+f*5)*w*.38;
      flurry(f*len,h,(.53+.41*k)*w,t*4+j,.82*k);
    }
    for(let s of [-1,1]){
      const strand=[];
      for(let j=0;j<=26;j++){
        const f=j/26;
        strand.push([f*len,s*w*(.67+.19*sin(f*10-t*8))]);
      }
      line(strand,"#adfcffd4",1.2);
      for(let j=0;j<=n;j++){
        const f=fract(j*.618+t*1.41+s*.14);
        const u=f*len,v=s*w*(.27+.44*sin(f*11-t*9+j)),k=sin(f*pi);
        if(mirror||j%3===0)prism(u,v,s*.14,3+12*k,1+1.4*k,d);
        else if(j%3===1)gleam(u,v,1+k,white);
        else sprite("flower",u,v,17+6*k,.16+.84*f,t+j,.95*k);
      }
    }
    ctx.restore();
  }
  function breath(x,y,X,Y,angle,t,d,strength){
    const dx=cos(angle),dy=sin(angle);
    t=clock(t);
    // A curved stream tied to the jaw and tangent to the sweep. The frost
    // curls around the stream instead of repeating a row of circular decals.
    const tongue=(f,z=0)=>{
      const u=1-f,k=u*u;
      const drift=sin(14*f-t*13)*2.4*sin(f*pi)+z;
      return [X-u*166*dx+(x-X+166*dx)*k-dy*drift,
        Y-u*166*dy+(y-Y+166*dy)*k+dx*drift];
    };
    const width=f=>(5+11*f)*strength;
    ribbon(tongue,width,t,d,74,.09);
    for(let i=0;i<12;i++){
      const f=fract(t*1.19+i/12),s=i%2?-1:1;
      const [u,v]=tongue(f,width(f)*s*(.44+.22*cos(i+f*9)));
      flurry(u,v,width(f)*(.57+.5*f),s*(3.8*t+i),.96*sin(pi*f)**.36);
    }
    for(let side of [-1,1]){
      const cloud=[];
      for(let i=0;i<=48;i++){
        const f=i/48;
        cloud.push(tongue(f,side*width(f)*(.6+.4*sin(f*9-t*9))));
      }
      line(cloud,"#bdfdff",1.6);
    }
    for(let i=0;i<21;i++){
      const f=fract(t*(1.41+(i%4)*.11)+i*.618),s=i%2?-1:1;
      const [u,v]=tongue(f,width(f)*s*(.71+.56*sin(2*i+f*4)));
      if(i%4===0)gleam(u,v,1+sin(f*pi)*2,white);
      else prism(u,v,angle+.17*s,4+sin(pi*f)*11,1.2+1.3*f,d);
    }
    loop("storm",X,Y,52*strength,t*1.98,t*3.7);
    for(let j=0;j<3;j++){
      const k=fract(t*2+j/3);
      const [u,v]=rad(X,Y,angle+(j-1)*.86,14*k);
      sprite("ice",u,v-5,31,k,angle+pi/2,sin(k*pi));
    }
    glow(x,y,14,d.ink,.69);
  }
  function frostWake(x,y,a,t,d){
    t=clock(t);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ctx.fillStyle="#3681cf4a";ctx.fillRect(0,-12,166,24);
    for(let side of [-1,1]){
      const h=side*12;
      line([[0,h],[166,h]],d.rim,1.25);
      for(let j=0;j<9;j++){
        const f=fract(t*.93+(j+side*.31)/9),z=side*(7+2*sin(j+t*3.1));
        prism(f*166,z,.19*side,5+7*sin(f*pi),1.65,d);
      }
    }
    for(let j=0;j<6;j++){
      const f=fract(j/6+t*.88),v=sin(j+7*f)*4;
      loop("storm",f*166,v,36,t+j/6,.8*f,.55*sin(f*pi));
    }
    ctx.restore();
  }
  function gate(x,y,w,q,d){
    const r=6+3*q;
    ring(x,y,r,r,d.dark,3);ring(x,y,r,r,d.ink,1.4);
    if(w>0)gleam(x,y,3,d.rim);
  }
  function feather(x,y,k,t,hot){
    const a=clock(t);
    loop("feather",x+3*sin(k+a*5),y,hot?24:17,a+k*.28,2.29+sin(k+a*4)*.39,hot?.93:.65);
  }
  function sunRay(x,y,a,len,w,t,d){
    t=clock(t);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ribbon(f=>[len*f,0],f=>w*(.86+.16*cos(f*25-t*18)),t,d,82,.14);
    for(let side of [-1,1]){
      const pts=[];
      for(let j=0;j<=47;j++){
        const f=j/47;
        pts.push([len*f,side*w*sin(f*24-t*13)]);
      }
      line(pts,side<0?"#ffbcee":"#fff9c9",1.3);
    }
    for(let j=0;j<8;j++){
      const f=fract(j/8+t*.91);
      const v=w*(j%2?1:-1)*(.95+.55*sin(j+t*7));
      loop("feather",f*len,v,19,t+j*.23,.84,sin(f*pi)**.5);
    }
    ctx.restore();
  }
  // Six challengers. The silhouettes on the warning show what will happen
  // and the progress ring counts down independently for each delayed pulse.
  function eruption(e,p,q,hot,d,s){
    const {x,y,r}=e,k=hot?1:q;
    if(!hot)mark(x,y,r,q,d);
    else{
      ellipse(x,y,r,r*.76,d.dark+"96");
      glow(x,y,r*1.35,d.ink,.44*fade(p,.29));
      ring(x,y,r,r*.76,d.ink,2);
      ring(x,y,r*(.25+.75*p),r*.76*(.25+.75*p),d.rim);
      chips(x,y,r,p,d,r<20?5:12,x*.07);
    }
    if(d.frontier){
      if(!hot){
        lordGlyph(d,x,y,4+q*5,s.age,ctx);
        if(d.key==="lunar"&&q>.3){
          const h=(1-q)*123;
          prism(x+h*.36,y-h,1.91,21,6,d);
          line([[x+h*.36,y-h],[x+h*.36+10,y-h-29]],d.ink,2);
        }
        return;
      }
      const z=sin(pi*p),t=clock(s.age);
      if(d.key==="elder"){
        for(let j=0;j<5;j++){
          const [u,v]=rad(x,y,j*2.4,r*(.21+.13*j),.76);
          const h=r*z*(.86+.45*(j%3)),f=j%2?1:-1;
          const root=[[u,v],[u+f*4,v-h*.48],[u-f*2,v-h]];
          line(root,d.dark,6);line(root,d.ink,3);
          line([[u+f*4,v-h*.48],[u+f*10,v-h*.8]],d.rim,2);
          prism(u-f*2,v-h,-1.57,13,2.5,d);
        }
      }else if(d.key==="priestess"){
        for(let j=0;j<7;j++){
          const a=j*TAU/7+p*.64;
          const [u,v]=rad(x,y,a,r*.67,.76);
          swirl(x,y,r*.85,a,.8,11,d);
          wildGlyph(7,u,v-z*16,4+z*5,t,ctx);
        }
      }else{
        if(d.key==="clockwork")fracture(x,y,r,p,d);
        for(let j=0;j<4;j++)swirl(x,y,r*(.19+.78*p),p*3+j*pi/2,1.4,6,d);
        lordGlyph(d,x,y-r*.38*z,r*(.38+.36*z),t,ctx);
      }
    }else if(d.key==="ronin"){
      // The six outer buds unfold in order, then the heart blooms.
      sprite("lotus",x,y-r*.37,r*(r>30?2.48:2),hot?.33+.66*p:q*.31,0,hot?1:.48+.25*q);
      if(hot){
        for(const side of [-1,1])swirl(x,y,r*.91,side*pi+p*2,1.5,5,d);
      }
    }else if(d.key==="tusk"){
      if(hot){
        fracture(x,y,r,p,d);
        sprite(r<24?"ice":"tusks",x,y-.56*r,r*2.24,.12+.83*p,0,.99);
      }else if(r<24)prism(x,y-2,-pi*.48,7+9*k,4,d);
    }else if(d.key==="salamander"){
      fracture(x,y,r,k,d);
      if(hot){
        const f=unit(p*1.36);
        sprite("vent",x,y-r*.69,r*2.32,Math.min(.83,f),0,fade(p,.82));
        if(p>.54){
          for(let j=0;j<4;j++){
            const [u,v]=rad(x,y,1.57*j+s.age,r*.61,.65);
            loop("jet",u,v-5,r*.85,s.age*2+j*.31,-pi/2);
          }
        }
      }else sprite("vent",x,y-8,r*1.23,.04,0,k*.77);
    }else if(d.key==="reaper"){
      loop("eclipse",x,y,2.04*r,s.age*1.52,0,.52);
      sprite("skull",x,y-r*(.32+sin(p*pi)*.46),r*1.84,hot?.41+p*.59:.33*q,0,.5+.5*k);
    }else if(d.key==="weaver"){
      web(x,y,r,k,d);
      if(hot){
        const f=clock(p);
        glow(x,y-5,r,d.ink,.45*sin(pi*p));
        for(let j=0;j<8;j++){
          const a=j*pi/4,z=f*.84+.06*(j%3);
          const [u,v]=rad(x,y,a,z*r,.76);
          const h=sin(z*pi)*(9+j%3*4);
          ellipse(u,v-h,2.6,3.5,"#0d3846");
          box(ctx,u-1,v-h-2,2,3,"#bcff64");
        }
      }
      if(s.spell!==1||s.events.some(f=>f.type==="spider")){
        sprite("egg",x,y-r*.44,r*1.72,hot?.39+p*.6:.29*q);
      }else if(hot)for(let i=0;i<6;i++){
        const [u,v]=rad(x,y,TAU*i/6,r*(.45+p*.41),.76);
        prism(u,v-6,i*TAU/6,17,4,d);
      }
    }
  }
  function chain(x,y,u,v,slack,d){
    const count=Math.max(3,Math.round(Math.hypot(x-u,y-v)/6));
    const path=f=>[lerp(x,u,f),lerp(y,v,f)+sin(f*pi)*slack];
    for(let j=0;j<count;j++){
      const [a,b]=path(j/count),[c,h]=path((j+1)/count);
      ctx.save();ctx.translate((a+c)/2,(b+h)/2);ctx.rotate(Math.atan2(h-b,c-a));
      const width=j%2?1.1:2.45;
      ring(0,0,4,width,"#160f2d",3);ring(0,0,4,width,d.rim,1.15);
      ctx.restore();
    }
  }
  // Project the moving crest onto the floor instead of scaling a single
  // texture to the size of the arena. The centre stays clear via the clip.
  function vortex(x,y,lo,hi,t,p,d){
    const col=colors(d),gap=hi-lo;
    if(gap<1)return;
    const arms=gap>32?5:3;
    ctx.save();
    ctx.globalAlpha*=.48+.5*sin(pi*p);
    for(let j=0;j<arms;j++){
      const angle=t*3.3+TAU*j/arms;
      const at=f=>rad(x,y,angle-2.8*f,hi-gap*(.04+.93*f),.76);
      ribbon(at,f=>Math.min(9,gap*.17)*sin(pi*f)**.54,t+.31*j,d,33,.23,.76);
      const a=angle-1.2;
      if(gap>28){
        const [u,v]=at(.62);
        if(d.key==="reaper")sprite("skull",u,v,Math.min(gap*.46,31),.26+.41*sin(p*pi),.15*sin(t*4+j),.82);
        else if(d.key==="yuki")sprite("flower",u,v,Math.min(gap*.52,28),.21+.5*p,a);
        else prism(u,v,a-1.5,16,4,d);
      }
    }
    for(let j=0;j<18;j++){
      const f=fract(j*.618+t*.84),z=t*3+j*2.4;
      const [u,v]=rad(x,y,z,lo+f*gap,.76);
      box(ctx,u,v,j%3?1:2,2,col[3+j%2]);
    }
    ctx.restore();
  }
  function wheel(e,p,q,hot,d,s){
    const {x,y,r,w}=e,disk=e.type==="whirl",R=disk?r:lerp(r,e.to,p);
    const lo=disk?e.inner:Math.max(0,R-w),hi=disk?r:R+w;
    const c=hot?d.ink:hotColor(q),rot=clock(s.age*s.turn),dir=disk?1:Math.sign(e.to-r);
    ctx.save();
    ctx.beginPath();ctx.ellipse(x,y,hi,hi*.76,0,0,TAU);
    if(lo>0)ctx.ellipse(x,y,lo,lo*.76,0,0,TAU);
    ctx.fillStyle=hot?d.dark+"92":"#ed173341";ctx.fill("evenodd");
    ctx.clip("evenodd");
    if(!hot){
      ring(x,y,lerp(lo,hi,q),lerp(lo,hi,q)*.76,d.rim);
    }else if(disk||d.key==="yuki"||d.key==="reaper"){
      vortex(x,y,lo,hi,rot,p,d);
    }
    // Continue the pre-cast angle through contact, then accelerate.
    const spin=(slow,fast)=>rot*slow+clock(Math.max(0,s.age-e.at))*s.turn*(fast-slow);
    const n=Math.max(4,Math.floor(Math.max(e.r,e.to||0)/17));
    if(hot&&d.key==="tusk"&&!disk&&s.spell===1){
      for(let j=0;j<5;j++){
        const split=R+(j-2)*4.1;
        if(split>0)ring(x,y,split,split*.76,["#55abee","#9288f1","#80caff","#aeeaf8","#d3f9fff2"][j],5);
      }
    }
    for(let j=0;j<n;j++){
      const a=TAU*j/n+spin(.47,2.7);
      if(hot)swirl(x,y,hi-1,a,TAU*.86/n,Math.min(12,(hi-lo)*.73),d);
      else{
        const a0=hi-3,a1=disk?hi-10:dir<0?lo+2:hi-1;
        line([rad(x,y,a-.066,dir<0||disk?a0:lo+2,.76),rad(x,y,a,a1,.76),rad(x,y,a+.066,dir<0||disk?a0:lo+2,.76)],c,1.4);
      }
    }
    ctx.restore();
    if(d.key==="yuki"){
      if(!disk&&s.spell===1)sprite("flower",x,y,37,hot?.44+.54*p:q*.44,rot*.32,.85);
      for(let j=0;j<5;j++){
        const a=spin(.64,3)+TAU*j/5,[u,v]=rad(x,y,hi-8,.76);
        sprite("fan",u,v,Math.min(38,hi*.7),.31+.67*q,a+pi/2,hot?.97:.6);
        if(hot){
          const [X,Y]=rad(x,y,a+.35,hi-4,.76);
          sprite("flower",X,Y,Math.min(21,hi*.52),.53+.37*sin(rot*5+j),a);
        }
      }
    }else if(d.key==="tusk"){
      if(disk&&hot){
        const a=s.turn*(clock(p)*TAU*1.2-1);
        const [u,v]=rad(x,y,a,r-14,.76);
        chain(x,y-8,u,v,7,d);loop("mace",u,v,40,p*1.8,a);
      }else if(hot){
        for(let j=0;j<n;j++){
          const a=TAU*j/n+.24,[u,v]=rad(x,y,a,R,.76);
          if(s.spell===1){
            const f=clock(p)*2+j*1.713;
            const crest=18+Math.min(1,R/86)*(15+sin(f*5)*7);
            loop("storm",u,v,crest,f,a,.84);
            if(j%2===0){
              const angle=a+(dir>0?pi/2:-pi/2);
              sprite("ice",u,v,crest*.94,.37+.11*sin(f*4),angle,.67);
            }
            const high=R+dir*5;
            for(let k=0;k<6;k++){
              const z=a+k*TAU/(6*n);
              const h=high+Math.sin(k*.87+f*8)*3;
              const [X,Y]=rad(x,y,z,h,.76);
              const m=1+Math.floor(2.5*(1+cos(f*7+k*1.14)));
              ellipse(X,Y,m+2,m*.6+1,k%2?"#b0f5ffe0":"#e5fffdc4");
              if(!motionReduced)box(ctx,X,Y-5-(f*27+k*3)%14,2,2,"#e3feff");
            }
            swirl(x,y,hi-4,a,-TAU/n,9,d);
            const z=a+clock(p)*.33;
            const [U,V]=rad(x,y,z,R+dir*3,.76);
            const m=1+sin(f*7);
            flurry(U,V,5+m*2,z+3*f,.85);
            if(j%2===0)prism(U,V-5,z+(dir<0?pi:0),12+4*m,3,d);
          }else prism(u,v,a,17,5,d);
        }
      }
    }else if(d.key==="reaper"){
      const count=disk?2:Math.max(3,Math.floor(Math.max(r,e.to)/27));
      for(let j=0;j<count;j++){
        const a=j*TAU/count+spin(.65,3.31);
        const [u,v]=rad(x,y,a,hi-(disk?20:8),.76);
        if(disk)sprite("scythe",u,v,Math.min(77,hi*.8),hot?.23+.58*p:.07,a+.68,hot?1:.63);
        else sprite("skull",u,v,Math.min(31,hi*.65),hot?.17+.71*p:.12,0,hot?.87:.48);
      }
    }
    // Redraw active and safe edges after all ornaments, including the inner
    // safe pocket under the mace and the scythes in Judgment.
    ring(x,y,hi,hi*.76,c,1.5);
    if(lo>0)ring(x,y,lo,lo*.76,disk?safe:c,disk?2:1.3);
  }
  function scaleTail(x,y,a,len,w,t,d){
    const tip=rad(x,y,a,len);
    for(let j=0;j<=8;j++){
      const f=j/8,r=w*(.89-f*.52);
      const [u,v]=rad(x,y,a+sin(pi*f)*.094*sin(t*8),len*f*.89);
      ellipse(u,v,r,r*.81,"#270e28");
      ring(u,v,r,r*.81,"#fe6615",1.5);
      prism(u,v-r*.7,a-.6,r*1.37,r*.35,d);
    }
    loop("meteor",tip[0],tip[1],w*2.43,t*1.7,a-.77);
  }
  function thread(x,y,a,len,w,p,q,hot,d){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    // Slack silk pulls tight on the first damage frame. Small pearls travel
    // in opposite directions to distinguish threads from a solid laser.
    const f=clock(hot?1+p:q),tension=hot?.19*sin(pi*p):1-q;
    if(hot){
      ctx.save();
      ctx.globalAlpha*=.76;
      ribbon(v=>[len*v,sin(21*v-f*8)*1.5],v=>1.8+.85*sin(56*v-f*14),f,d,Math.min(126,Math.ceil(len/4)),.16);
      ctx.restore();
      for(let j=9;j<len-9;j+=18){
        line([[j-8,-w*.95],[j,0],[j+9,-w*.95]],d.ink+"91",1);
        line([[j-8,w*.95],[j,0],[j+9,w*.95]],d.ink+"91",1);
      }
      const start=Math.max(0,-x*cos(a)-y*sin(a));
      for(let j=0;j<Math.ceil(len/115);j++){
        const u=(j*115+f*94+start)%len;
        loop("spider",u,0,24,f*1.33);
      }
    }
    for(const sign of [-1,1]){
      const pts=[];
      for(let j=0;j<=34;j++){
        const u=j*len/34,v=sin(j*.62+sign*6*f)*(w*.39+5*tension);
        pts.push([u,v*sign]);
      }
      line(pts,hot?"#c5ffe5":"#78f4c28a",hot?1.4:.7);
      for(let j=0;j<len/34;j++){
        const u=(j*34+f*39+len)%len;
        const v=sin(u*34/len*.62+sign*6*f)*(w*.39+5*tension)*sign;
        ellipse(u,v,hot?3:2,hot?2.3:1.4,d.ink);
        if(hot)box(ctx,u,v-1,1,2,white);
      }
    }
    ctx.restore();
  }
  function bladePath(e,p,q,hot,d,s){
    const {x,y,w,len}=e,a=e.theta+e.sweep*p,tip=pathPoint(e,p);
    lane(x,y,a,len,w,q,hot,d);
    if(e.mirror){
      const key=sampleEnemy([19,.42,7,.81,20,1,8,1.39,20,1.77,7],hot?1+p:q);
      const sign=tip.x<x?-1:1;
      ctx.save();ctx.globalAlpha*=hot?.87:.39+.26*q;
      if(d.key==="yuki")sprite("flower",x,y-5,56,hot?.45+.55*p:q*.45);
      else loop("eclipse",x,y-5,59,s.age);
      ctx.translate(x,y+5);ctx.scale(.77,.77);
      paintFoe(d.id,key,0,0,sign);
      ctx.restore();
    }
    if(e.sweep){
      const L=Math.min(len,72);
      for(let i=1;i<=12;i++){
        const [u,v]=rad(x,y,e.theta+e.sweep*(p+(1-p)*i/12),L);
        box(ctx,u,v,2,2,i===12?d.rim:hotColor(q));
      }
    }
    if(d.key==="weaver"){
      thread(x,y,a,len,w,p,q,hot,d);
      return;
    }
    if(!hot){
      // The strike grows out of its preview. Boundary and timing stay fixed.
      if(q>.68){
        ctx.save();ctx.globalAlpha*=ramp(q,.68,1)*.51;
        const n=len*ramp(q,.68,1);
        if(n>1){
          if(d.key==="ronin"||d.key==="reaper")sabre(x,y,a,n,w*.61,d);
          else if(d.key==="salamander"&&len<120)scaleTail(x,y,a,n,w,clock(s.age),d);
          else{
            ctx.translate(x,y);ctx.rotate(a);
            const k=clock(s.age);
            line([[0,0],[n,0]],d.ink,2.4);
            for(let j=0;j<Math.ceil(len/18);j++){
              const f=fract(k+j*.618);
              const h=sin(f*13-k*6)*w*.39;
              if(d.key==="salamander")loop("jet",n*f,h,18,k+j,0,.9);
              else prism(n*f,h,0,9,2,d);
            }
          }
        }
        ctx.restore();
      }
      return;
    }
    if(d.frontier){
      const t=clock(s.age),col=colors(d);
      if(d.key==="clockwork"){
        // Brass hands and engraved tick marks stay on their live bearings.
        line([[x,y],[tip.x,tip.y]],col[0],w*1.36);
        line([[x,y],[tip.x,tip.y]],col[2],w);
        line([[x,y],[tip.x,tip.y]],d.rim,2);
        for(let k=24;k<len;k+=21){
          const [u,v]=rad(x,y,a,k);
          line([rad(u,v,a+pi/2,.48*w),rad(u,v,a-pi/2,.48*w)],col[3],2);
        }
        wildGlyph(6,tip.x,tip.y,w*1.14,t,ctx);
        wildGlyph(6,x,y,11,t,ctx);
      }else if(d.key==="priestess"){
        sabre(x,y,a,len,w*.69,d);
        for(let j=0;j<5;j++){
          const [u,v]=rad(x,y,a,len*fract(j/5+p));
          wildGlyph(7,u,v,3+j%3,t,ctx);
        }
      }else{
        ribbon(f=>rad(x,y,a,len*f),f=>w*(.74+.19*sin(f*11+t*7)),t,d,32,.15);
        for(let k=0;k<5;k++){
          const [u,v]=rad(x,y,a,len*fract(k/5+t*.81));
          gleam(u,v,3+k%3,d.rim);
        }
        prism(tip.x,tip.y,a,17,w*.8,d);
      }
    }else if(d.key==="ronin"){
      if(e.sweep){
        const sweep=Math.sign(e.sweep)*Math.min(.28,Math.abs(e.sweep*p));
        if(sweep)swirl(x,y,len*.78,a,sweep,21,d,1);
        sabre(x,y,a,len,w,d);
        const [U,V]=rad(x,y,a,len*.86);
        sprite("cut",U,V,54,.24+.41*p,a+.4,.9);
        swirl(x,y,len*.93,a,e.sweep*.24,6,d,1);
        gleam(tip.x,tip.y,5,white);
      }else{
        const front=ramp(p,0,.76);
        const [X,Y]=rad(x,y,a,len*front);
        ctx.save();ctx.translate(x,y);ctx.rotate(a);
        // The back cut follows the first stroke, both inside the strike.
        const arch=f=>-w*.64*sin(f*pi);
        const path=f=>[len*f,arch(f)];
        // Split the strike into two tapered edges with a travelling glint.
        const bow=f=>sin(pi*f)**.72;
        ribbon(path,f=>w*(.08+.47*bow(f))*(.59+.48*sin(pi*(.05+.93*p))),
          clock(s.age),d,76,.10);
        for(let j=0;j<3;j++){
          const pts=[],sub=[];
          const sign=j?1:-1;
          for(let i=0;i<=32;i++){
            const f=i/32,h=w*bow(f)*(.45+.5*sin(p*pi));
            const a=arch(f)*.41+sign*h*(j===1?1.15:.71);
            pts.push([f*len,a]);sub.push([f*len,a+sign*h*.33]);
          }
          shape(ctx,[...pts,...sub.reverse()],j===1?"#ed2335c8":"#ff922390");
          line(pts,j===2?gold:d.rim,j===1?1.5:1);
        }
        for(let i=0;i<11;i++){
          const f=fract(.62*i+clock(p)*.36);
          const k=bow(f),v=w*(1.32*sin(i*4.1)+.33*cos(f*9));
          if(i%3===0)gleam(f*len,v,1+k*2,d.rim);
          else box(ctx,f*len,v,3,2,i%2?d.ink:d.rim);
        }
        ctx.restore();
        glow(X,Y,19,d.ink,.77);gleam(X,Y,6,d.rim);
      }
    }else if(d.key==="yuki"){
      snow(x,y,a,len,w,s.age,d,e.mirror);
      if(e.mirror){
        const [X,Y]=rad(x,y,a,len*p);
        sprite("fan",X,Y,47,.53+.45*p,a+pi/2);
      }else{
        sprite("flower",tip.x,tip.y,23,p,a+.13);
      }
    }else if(d.key==="tusk"){
      const [X,Y]=rad(x,y,a,len*.65);
      for(let j=1;j<8;j++){
        const [m,n]=rad(x,y,a,j*len/8);
        sprite("ice",m,n,30,unit(.21+p*.72-j*.02),a+pi*.5,.85);
      }
      sabre(x,y,a,len,w,d);prism(X,Y,a,len*.65,w*.7,d);
      sprite("tusks",tip.x,tip.y-14,42,p);
    }else if(d.key==="reaper"){
      const [X,Y]=rad(x,y,a,len-24);
      const spread=Math.sign(e.sweep)*Math.min(.75,Math.abs(e.sweep*p));
      if(spread){
        for(let k=0;k<3;k++)swirl(x,y,len-5-k*9,a,spread*(1-.19*k),15-k*4,d,1);
      }
      line([[x,y],[X,Y]],"#140a31",7);line([[x,y],[X,Y]],d.ink,3);
      for(let i=1;i<7;i++){
        const [h,k]=rad(x,y,a,(len-28)*i/7);
        prism(h,k,a,10,4,d);
      }
      sprite("scythe",X,Y,83,.12+.67*p,a+.51);
      gleam(tip.x,tip.y,5,d.rim);
    }else if(d.key==="salamander"){
      if(s.spell===0&&s.events.length===1)scaleTail(x,y,a,len,w,clock(s.age),d);
      else{
        // The floor is the collision strip. The actual stream travels
        // from the jaw above it, with sparks marking the ground contact.
        for(let j=0;j<12;j++){
          const f=fract(clock(s.age)*1.25+j/12);
          const [u,v]=rad(x,y,a,len*f);
          const h=sin(j*3+f*pi)*w*.71;
          if(j%3===0)loop("jet",u,v,21,s.age*1.6+j*.36,a,.58);
          box(ctx,u-sin(a)*h,v+cos(a)*h,2,2,j%3?d.ink:d.rim);
        }
      }
    }
  }
  function cone(e,p,q,hot,d,s){
    const {x,y,len,theta,spread}=e,pts=[[x,y]];
    for(let i=0;i<=26;i++)pts.push(rad(x,y,theta+(i/13-1)*spread,len));
    pts.push([x,y]);
    if(d.variant!=null){
      // Keep the cast's two boundary lines readable all the way to release.
      shape(ctx,pts,hot?d.dark+"99":"#d8192e40");
      if(hot){
        const time=clock(s.age);
        for(let j=-2;j<=2;j++){
          const angle=theta+spread*j*.39;
          const path=f=>rad(x,y,angle+sin(time*6+f*7+j)*.035,len*f);
          ribbon(path,f=>3.7+f*3,time+j*.18,d,18,.18);
          for(const f of [.12,.56]){
            const [u,v]=path(.13+.81*fract(f+j*.17+time*1.54));
            dynastyGlyph(d,u,v,6,time,ctx);
          }
        }
      }else{
        arc(x,y,len*q,theta-spread,spread*2,d.rim,1,1);
        dynastyGlyph(d,x+cos(theta)*27,y+sin(theta)*27,5+q*5,clock(s.age),ctx);
      }
      line(pts,hot?d.rim:hotColor(q),1.5);return;
    }
    shape(ctx,pts,hot?"#c93717a0":"#d8192e40");
    if(hot){
      ctx.save();ctx.clip();
      for(let j=-2;j<=2;j++){
        const a=theta+j*spread*.38;
        current(x,y,a,len,15,clock(s.age)+j*.21,d);
      }
      ctx.restore();
    }else{
      arc(x,y,len*q,theta-spread,spread*2,d.rim,1,1);
      loop("jet",x+cos(theta)*31,y+sin(theta)*31,43*q,s.age*2,theta);
    }
    line(pts,hot?gold:hotColor(q),1.5);
  }
  function rush(b,e,p,q,hot,d,s){
    const a=Math.atan2(e.to.y-e.y,e.to.x-e.x),len=distance(e,e.to);
    const pt=pathPoint(e,p);
    lane(pt.x,pt.y,a,len*(1-p),e.w,q,false,d);
    if(!hot)return;
    for(let j=3;j>0;j--){
      if(p<j*.11)continue;
      const v=pathPoint(e,p-j*.11);
      ctx.save();ctx.globalAlpha*=(4-j)*.11;
      paintFoe(frameOf(b),[0,20,16,19][j],v.x,v.y,cos(a)<0?-1:1);ctx.restore();
    }
    if(d.key==="tusk"){
      sprite("tusks",pt.x+cos(a)*21,pt.y+sin(a)*21-5,57,.1+.53*p,a+pi/2);
    }else if(d.key==="yuki"){
      loop("storm",pt.x,pt.y-19,82,clock(s.age)*2,a,.6);
    }else{
      const tail=Math.min(.54,p);
      if(tail>0)ribbon(f=>{
        const pos=pathPoint(e,p-tail*(1-f));
        return [pos.x,pos.y-10-6*sin(f*pi)];
      },f=>2+8*f,clock(s.age),d,26,.2);
      swirl(pt.x,pt.y-14,24,a+1.4,2.9,10,d,1);
    }
    for(const side of [-1,1]){
      const start=pathPoint(e,Math.max(0,p-.35));
      const offX=-sin(a)*e.w*side,offY=cos(a)*e.w*side;
      line([[start.x+offX,start.y+offY],[pt.x+offX,pt.y+offY]],d.rim,2);
    }
  }
  function missile(e,p,q,hot,d,s){
    const {x,y,w,type,to}=e,t=clock(s.age),pt=pathPoint(e,p);
    const a=type==="flail"?e.theta+e.sweep*p:Math.atan2(to.y-y,to.x-x);
    if(type==="blade"||type==="flail"){
      for(let i=0;i<39;i++){
        const loc=pathPoint(e,(i+.5)/39);
        box(ctx,loc.x-1,loc.y-1,2,2,hot?d.rim+"91":hotColor(q));
      }
    }else{
      const len=distance(pt,to);
      if(!hot)lane(x,y,a,len,w,q,false,d);
      else{
        ctx.setLineDash([4,5]);line([[pt.x,pt.y],[to.x,to.y]],d.ink+"88");ctx.setLineDash([]);
      }
    }
    const r=hot?1:.44+.55*q;
    if(hot){
      const tail=[];
      for(let k=0;k<7;k++){
        const v=pathPoint(e,Math.max(0,p-.018*k));tail.push([v.x,v.y]);
        if(!d.frontier&&k%2===0&&type==="boulder")loop("jet",v.x,v.y-5,46-k*4,t*2+k*.15,a+pi,.87-.09*k);
      }
      line(tail,d.ink+"72",w*.73);line(tail.slice(0,4),d.rim+"c5",1.8);
    }
    ellipse(pt.x,pt.y+3,w,w*.49,"#0b071ca8");
    if(d.frontier){
      const {x:u,y:v}=pt;
      glow(u,v,w*1.74,d.ink,.5);
      if(d.key==="lunar"){
        const spin=t*5+pi;
        swirl(u,v,w*r,spin,4.7,w*.75,d,1);
        swirl(u,v,w*r*.78,spin,3.7,w*.48,d,1);
        wildGlyph(8,u,v,8*r,t,ctx);
      }else if(d.key==="abyss"){
        ellipse(u,v,w*r,w*r,"#09547ac7");
        for(let j=0;j<3;j++)swirl(u,v,w*r*(.84-j*.22),j*2+t*6,4,7,d,1);
        wildGlyph(4,u,v,w*.48,t,ctx);
      }else{
        ellipse(u,v,w*r,w*r,d.dark);
        lordGlyph(d,u,v,w*r,t,ctx);
        if(type==="blade")swirl(u,v,w+1,t*8,3.61,5,d,1);
      }
    }else if(type==="flail"){
      chain(x,y-16,pt.x,pt.y,hot?7:15,d);
      loop("mace",pt.x,pt.y,53*r,t*2,t*3.4);
    }else if(type==="blade"){
      const z=t*10*Math.sign(e.bend);
      for(let j=0;j<3;j++){
        const k=z+j*TAU/3;
        sabre(pt.x,pt.y,k,15*r,3.5,d);
      }
      sprite("cut",pt.x,pt.y,38,.47,z,.87);
      gleam(pt.x,pt.y,3,d.rim);
    }else if(type==="spider"){
      if(!hot)web(x,y,18,q,d);
      if(hot)web(pt.x,pt.y,w*1.35,.25,d);
      loop("spider",pt.x,pt.y-2,44*r,t*2.35,cos(a)<0?-.1:.1,1,cos(a)<0?-1:1);
    }else{
      loop("meteor",pt.x-6*cos(a),pt.y-6*sin(a),57*r,t*2.4,a-.77);
      if(hot&&!motionReduced)chips(pt.x,pt.y+6,19,(t*4)%1,d,7,a);
    }
    ring(pt.x,pt.y,w,w,hot?d.rim+"c9":hotColor(q));
  }
  function routine(b){
    const s=b.spellCast,d=lordOf(b);
    ctx.save();ctx.beginPath();ctx.rect(26,48,398,192);ctx.clip();
    for(const e of s.events){
      const t=s.age-e.at;
      if(t< -e.warn||t>=e.life)continue;
      const hot=t>=0,q=hot?1:unit(1+t/(e.warn||1)),p=unit(t/e.life);
      switch(e.type){
        case "nova":eruption(e,p,q,hot,d,s);break;
        case "whirl":case "ring":wheel(e,p,q,hot,d,s);break;
        case "beam":bladePath(e,p,q,hot,d,s);break;
        case "salvo":
          if(!hot)fanAim(e,q,d);
          else if(d.key==="yuki")sprite("flower",e.x,e.y-4,52,p);
          else if(d.key==="weaver")web(e.x,e.y,34,1-p,d);
          break;
        case "pull":
          spiral(e.x,e.y,108,clock(s.age),d,s.turn);
          if(d.key==="reaper")loop("eclipse",e.x,e.y,59,s.age,0,.78);
          break;
        case "cone":cone(e,p,q,hot,d,s);break;
        case "rush":rush(b,e,p,q,hot,d,s);break;
        case "jump":{
          const loc=pathPoint(e,p);
          ellipse(loc.x,loc.y,22-10*sin(pi*p),6,"#0d0829aa");
          if(d.key==="weaver")line([[loc.x,47],[loc.x,loc.y-11-s.air]],d.rim,1.5);
          if(d.key==="tusk")loop("mace",loc.x+b.face*27,loc.y-s.air-28,37,s.age,p*pi);
          if(d.key==="reaper")sprite("scythe",loc.x+b.face*24,loc.y-s.air-18,61,p,p*pi);
          break;
        }
        default:missile(e,p,q,hot,d,s);
      }
    }
    ctx.restore();
  }
  function afterBeat(b,e){
    const d=lordOf(b);
    if(e.type==="whirl"||e.type==="nova"&&e.r>=30){
      echo(b,d.key==="tusk"?"fissure":d.key==="weaver"?"egg":d.key==="reaper"?"skull":"pulse",
        e.x,e.y,Math.min(e.r*.9,45),.45);
    }
    if(e.type==="rush"&&d.key==="ronin")echo(b,"cut",e.x,e.y-7,33,.31,Math.atan2(e.to.y-e.y,e.to.x-e.x));
  }
  // Phase II of the original three guardians uses nine distinct geometries.
  function glacierRing(x,y,p,hot,d,turn){
    const a=clock(p)*turn*1.3;
    if(!hot){
      for(let j=0;j<8;j++){
        const [u,v]=rad(x,y,j*pi/4,80,.75);
        prism(u,v,j*pi/4+pi,11,3,d);
      }
      return;
    }
    ctx.save();
    ctx.beginPath();ctx.ellipse(x,y,92,69,0,0,TAU);ctx.ellipse(x,y,28,21,0,0,TAU);
    ctx.clip("evenodd");
    vortex(x,y,28,92,a,p,d);
    for(let j=0;j<13;j++){
      const z=TAU*j/13,r=57+13*(j%2),[u,v]=rad(x,y,z,r,.75);
      sprite("ice",u,v-7,48+(j%2)*16,unit(1.29*p-.14*(j%3)),z+pi/2,.94);
    }
    ctx.restore();
    ring(x,y,28,21,safe,2);
  }
  function hammer(u,v,age,d,sign){
    const q=ramp(age,-.24,0),p=unit(age/.31);
    ctx.save();ctx.globalAlpha*=ramp(age,-.24,-.15)*fade(p,.75);
    const z=motionReduced?0:1-q;
    if(age>=0){
      fracture(u,v,25,unit(p*3),d);
      ring(u,v,25,18.75,d.ink,1.5);
      chips(u,v,29,p,d,13);
    }
    const x=u+sign*z*22,y=v-21-z*60;
    glow(x,y,29,d.ink,.58);
    sprite("fist",x,y,72,age<0?q*.31:.35+.65*p,0,1,sign);
    ctx.restore();
  }
  function fireWall(X,gap,t,side,d){
    for(const [lo,hi] of [[47,gap-23],[gap+23,240]]){
      if(hi<=lo)continue;
      ctx.save();
      ctx.beginPath();ctx.rect(X-27,lo,54,hi-lo);ctx.clip();
      const width=5+8*ramp(t,-.26,0),time=clock(t);
      ctx.fillStyle="#ad271bb5";ctx.fillRect(X-width,lo,2*width,hi-lo);
      const count=Math.ceil((hi-lo)/12);
      const pt=f=>[X+1.6*sin(24*f-time*12),lo+f*(hi-lo)];
      ribbon(pt,f=>width*(.81+.21*cos(17*f-time*11)),time,d,Math.max(10,count*6),.25);
      for(let j=0;j<count;j++){
        const k=time*1.83+j*.618,v=lo+j*12+6+3*cos(k*2.9);
        const u=X+side*(4+4*sin(k*4));
        loop("jet",u,v,width*(2.6+.58*sin(k*4)),k,side>0?pi:0,.88);
        box(ctx,u-side*width*1.4,v+sin(k*6)*7,2,2,"#ffed8c");
      }
      line([[X-side*width,lo],[X-side*width,hi]],d.rim,1.7);
      ctx.restore();
    }
    for(const k of [-1,1]){
      const v=gap+23*k;
      line([[X-17,v],[X+17,v]],safe,2);gleam(X,v,4,safe);
    }
  }
  function lava(x,y,age,j,a,d){
    const p=unit(age/.35),k=1-ramp(p,.5,1);
    const r=3+10*k;
    ellipse(x,y,r,r*.74,"#661226");
    const dx=cos(a),dy=sin(a);
    if(j>1){
      const sign=j%2?1:-1;
      const pt=f=>[x-(16*dx+6*dy*sign)*(1-f),y-(16*dy-6*dx*sign)*(1-f)];
      ribbon(pt,f=>(5+4*f)*k,clock(age),d,10,.31);
    }
    if(p>.07&&p<.79)fracture(x,y,12,k,d,a+j);
    if(j%2===0)sprite("vent",x,y-12,48,p,0,.98);
    else loop("jet",x,y-6,33,age*2+j*.33,-pi/2+.31*sin(j*2),k);
    chips(x,y,16,p,d,5,j);
  }
  // Fire and ice sources move with the actor's attack pose. Keep the
  // projected threat on the floor, with a short link up to the mouth.
  function mouths(b){
    const s=b.spellCast;
    if(!s||s.age<s.charge)return;
    const d=lordOf(b),frame=combatFrame(b),sign=frame.sign;
    if(s.id===0){
      const p=unit((s.age-s.charge)/s.duration);
      const a=s.angle+s.turn*(-.82+1.64*smooth(p));
      const [x,y]=rad(b.x,b.y,a,166);
      const [forward,lift]=frame.key===30?[47,41]:frame.key===29?[37,36]:[19,62];
      const u=frame.x+sign*forward,v=frame.y-lift;
      const strength=.5+.5*ramp(p,0,.047)-.4*ramp(p,.91,1);
      breath(u,v,x,y,a,s.age,d,strength);
    }else if(d.key==="salamander"){
      let j=0;
      for(const e of s.events){
        const t=s.age-e.at;
        if((e.type!=="beam"&&e.type!=="cone")||e.len<120||t<0||t>e.life)continue;
        const f=unit(t/e.life),a=e.theta+(e.sweep||0)*f;
        const cone=e.type==="cone",front=sign<0?j===0:j===1;
        const [forward,lift]=cone?(frame.key===20?[29,27]:[30,15]):
          frame.key===7?(front?[26,54]:[7,48]):(front?[35,20]:[19,33]);
        const u=frame.x+sign*forward,v=frame.y-lift;
        const [x,y]=rad(e.x,e.y,a,cone?66:e.len);
        const magnitude=.53+.47*ramp(f,0,.05)-.5*ramp(f,.9,1);
        const width=(cone?9:e.w)*magnitude;
        const angle=cone?Math.atan2(y-v,x-u):a;
        const length=(x-u)*cos(angle)+(y-v)*sin(angle);
        const drop=(y-v)*cos(angle)-(x-u)*sin(angle);
        ctx.save();
        ctx.beginPath();ctx.rect(22,24,406,220);ctx.clip();
        current(u,v,angle,length,width,t+j*.36,d,drop);
        glow(u,v,12,d.ink,.64);
        if(!cone){
          loop("jet",u,v,16,t*2,angle,.82);
          loop("jet",x,y,34*magnitude,t*2.1+j*.41,angle);
          gleam(u,v,2,d.rim);
        }
        ctx.restore();
        j++;
      }
    }
  }
  return {sabre,fracture,web,chain,chips,ribbon,active,charge,remnants,echo,release,settle,finish,shot,pending,first,fired,routine,afterBeat,mark,swirl,
    lane,loop,sprite,prism,frostWake,glacierRing,hammer,fireWall,lava,sunRay,gate,feather,mouths};
})();
