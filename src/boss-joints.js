// Effect paths only. The boss always uses an intact atlas frame from
// combatFrame. These control points give the light ribbon its reach.
const bossJoints=(()=>{
  const rigs={},cos=Math.cos,sin=Math.sin,pi=Math.PI;
  function guide(key,sx,sy,ex,ey,wx,wy,tx,ty,kind="hand"){
    (rigs[key]??=[]).push({sx,sy,ex,ey,wx,wy,tx,ty,kind});
  }
  guide("king",21,27,25,27,30,28,42,28);
  guide("glacier",12,39,22,39,32,40,46,41,"jaw");
  guide("yuki",5,26,11,26,17,26,37,26,"fan");
  guide("yukiII",10,33,15,33,21,33,48,33,"fan");
  guide("tusk",2,28,8,26,16,26,53,32,"club");
  guide("tuskII",3,27,9,26,16,26,51,26,"club");
  guide("bull",-2,27,10,25,23,26,39,27);
  guide("titan",0,32,13,31,28,29,46,28);
  guide("titan",20,46,27,48,36,49,50,49,"hand");
  guide("ronin",15,26,20,26,27,26,40,26,"blade");
  guide("roninII",16,34,23,32,31,29,48,41,"blade");
  guide("roninII",19,43,25,44,32,46,27,63,"blade");
  guide("salamander",11,18,16,18,23,17,38,21,"jaw");
  guide("salamanderII",13,26,18,28,28,31,42,40,"jaw");
  guide("queen",15,35,21,35,31,36,41,37);
  guide("eclipse",16,34,22,34,31,34,42,36);
  guide("reaper",4,27,10,29,17,31,36,36,"blade");
  guide("reaperII",5,37,14,36,21,37,47,38,"blade");
  guide("weaver",20,27,25,31,31,31,44,22,"jaw");
  guide("weaverII",22,34,27,35,34,38,46,43);
  guide("elder",7,28,14,28,23,29,41,29);
  guide("elderII",6,35,15,32,25,32,47,37);
  guide("abbot",-14,40,-11,33,-8,33,46,40,"staff");
  guide("abbotII",21,28,26,26,34,27,49,26);
  guide("abbotII",22,44,26,45,34,46,49,46,"hand");
  guide("spore",8,26,14,26,22,26,40,34,"staff");
  guide("sporeII",16,36,22,35,29,35,45,34);
  guide("abyss",3,35,8,35,15,34,41,35,"staff");
  guide("abyssII",11,36,19,32,27,28,47,32);
  guide("corsair",22,33,26,33,33,33,42,33,"cutlass");
  guide("corsairII",13,31,23,35,34,36,46,25,"lash");
  guide("corsairII",16,41,25,46,33,53,43,51,"lash");
  guide("citadel",16,35,22,35,29,36,43,38,"staff");
  guide("citadelII",18,36,24,34,32,34,44,37,"jaw");
  guide("pharaoh",2,36,10,34,17,32,38,34,"blade");
  guide("pharaohII",13,43,20,43,29,46,46,50);
  guide("cobra",10,41,16,40,22,41,43,44,"staff");
  guide("cobraII",4,34,6,42,16,52,32,50,"jaw");
  guide("djinn",2,37,11,36,23,37,39,39);
  guide("djinnII",15,43,23,42,33,43,47,54,"blade");
  guide("djinnII",15,32,21,30,26,30,47,36,"blade");
  guide("clockwork",-10,28,0,28,15,28,38,29,"piston");
  guide("clockworkII",-8,34,3,29,11,26,36,23,"piston");
  guide("clockworkII",17,40,23,40,31,39,48,39,"piston");
  guide("chemist",5,28,10,27,17,27,38,33,"staff");
  guide("chemistII",6,37,10,36,17,36,46,35);
  guide("doll",-1,27,7,26,15,26,39,27,"scissor");
  guide("dollII",11,34,17,31,23,30,43,30,"scissor");
  guide("dollII",23,40,29,42,35,46,45,52,"scissor");
  guide("priestess",5,32,14,34,29,36,42,38,"fan");
  guide("priestessII",20,22,27,22,36,20,46,19);
  guide("samurai",4,29,11,28,19,28,58,29,"katana");
  guide("samuraiII",6,35,13,32,20,31,49,19,"blade");
  guide("samuraiII",19,41,26,41,34,40,51,45,"blade");
  guide("drummer",6,36,11,35,18,32,34,30,"stick");
  guide("drummerII",8,33,16,34,29,35,46,44,"stick");
  guide("lunar",3,35,9,34,14,33,39,33,"blade");
  guide("lunarII",21,43,27,44,33,44,45,46);
  guide("rabbit",4,25,10,24,17,24,46,26,"mallet");
  guide("rabbitII",4,37,13,35,22,36,51,38,"mallet");
  guide("umbra",6,33,14,33,24,33,39,36);
  guide("umbraII",16,37,22,36,29,36,48,42);

  // Read attachment points from the current sprite without changing
  // its key, stance, movement, scale or orientation.
  function world(b,index=0){
    const {base,key,x,y,sign}=combatFrame(b),j=rigs[base][index];
    const [,,w,h,anchor]=foeCells[base][key];
    const reach=(w+anchor)/2;
    const point=(u,v)=>[x+sign*u,y-v];
    if(key===8||key===14||key===29||key===30||key===foeMotion.sequences[base]?.swing)
      return {palm:point(j.wx,j.wy),end:point(Math.min(j.tx,reach-1),j.ty)};
    if(base==="rabbitII"||base==="rabbit"){
      const two=base==="rabbitII";
      if(key===6)return two?{palm:point(17,32),end:point(22,47)}:{palm:point(15,25),end:point(15,46)};
      if(key===7||key===13)return two?{palm:point(-4,23),end:point(22,22)}:{palm:point(4,13),end:point(-19,28)};
    }
    const r=Math.min(reach-2,j.tx);
    return {palm:point(Math.min(j.wx,r*.75),Math.min(j.wy,h*.31)),end:point(r,Math.min(j.ty,h*.32))};
  }

  // Preserve the established arc and taper of sweeps and rushes. The
  // two returned points only feed the effect layer in bossStamps.
  function trailPoint(b,m){
    const j=rigs[frameOf(b)][0],{kind,q,aim,edge,dir,arc}=m;
    const p=clamp(q,-1,1.6),f=unit(p),out=smooth(ramp(p,1,1.56));
    const a=kind==="sweep"?edge:aim;
    const sign=cos(kind==="sweep"&&arc>5.15?edge:aim)<0?-1:1;
    const side=dir*sign,blade=["katana","blade","club","mallet","staff","scissor","cutlass","fan"].includes(j.kind);
    const reach=sin(pi*unit(f*1.45));
    const tilt=arc>5.15?Math.atan2(sin(a),cos(a)*sign):
      Math.atan2(sin(aim),cos(aim)*sign)+(a-aim)*sign;
    const brace=1-smooth(ramp(p,-.55,.12)),pull=smooth(ramp(p,.57,1.44));
    let roll=0,extend=0,bend=0;
    if(kind==="sweep"){
      roll=clamp(tilt,-1.45,1.45)*.86-side*brace*.48+side*.18*pull;
      extend=sin(pi*f)*.23;
      bend=-side*.24*cos(pi*f);
    }else{
      roll=.77*sin(aim)+(blade?side*(smooth(ramp(p,-.23,.67))-.46)*1.63:0);
      extend=.27*reach;
    }
    if(j.kind==="jaw")roll*=.42;
    if(j.kind==="stick"){roll*=.6;roll+=.22}
    roll*=1-out*.74;
    const elbow=roll*.72+bend*.65-.38*brace;
    const wrist=(blade?roll*1.11:roll*.83)+bend*.25;
    const upper=roll*.46+.22*brace;
    const stretch=1+extend-.21*brace-.08*pull;
    const next=(x,y,a,dx,dy,k)=>[x+dx*cos(a)*k-dy*sin(a),y+dx*sin(a)*k+dy*cos(a)];
    const ex=next(j.sx,-j.sy,upper,j.ex-j.sx,j.sy-j.ey,stretch);
    const wx=next(...ex,elbow,j.wx-j.ex,j.ey-j.wy,stretch);
    const tip=next(...wx,wrist,j.tx-j.wx,j.wy-j.ty,stretch);
    const frame=combatFrame(b);
    const lean=(sin(pi*unit((q+.08)*1.24))*.091-(1-smooth(ramp(q,-.5,.1)))*.12);
    const point=([x,y])=>[Math.round(frame.x*2)/2+sign*(7+(x-7)*cos(lean)-y*sin(lean)),Math.round(frame.y*2)/2+(x-7)*sin(lean)+y*cos(lean)];
    return {palm:point(wx),end:point(tip),kind:j.kind,sign};
  }
  function sample(b,s){
    const m=s.motion;
    if(!m?.token||m.q<-.08||m.q>1.04||s.stopped||s.won||s.returning||b.rite||b.broken||motionReduced)return;
    const samples=m.token.samples??=[],last=samples.at(-1);
    if(last?.time===s.age)return;
    const pose=trailPoint(b,m);
    // A full turn reverses the light at the back of the swing.
    // Begin a fresh ribbon there instead of drawing across the body.
    if(last&&last.sign!==pose.sign)samples.length=0;
    samples.push({time:s.age,...pose});
    while(samples.length>1&&samples[0].time<s.age-.15)samples.shift();
  }

  // During a throw keep the original windup/idle drawing, masking only
  // the hammer baked into it while the projectile occupies the arena.
  function maskHammer(base,key,x,y,sign){
    const two=base==="rabbitII";
    let holes;
    if(key===6)holes=two?[[8,40,13,60,37,60,37,35,21,35,19,36,13,39],[13,28,18,28,14,20,11,21]]:
        [[6,45,6,57,27,57,27,32,17,28,13,28,13,36,9,38],[13,22,18,22,18,0,12,0]];
    else if(key===7||key===13)holes=two?[[0,25,7,25,16,35,23,39,40,39,40,5,21,5,14,15,10,18,0,18]]:
        [[-30,38,-17,38,-8,32,-10,23,-6,20,-7,17,-13,21,-20,16,-30,16]];
    else if(key===14||key===8)holes=[[two?23:19,62,60,62,60,9,two?23:19,9]];
    else return false;
    ctx.save();
    x=Math.round(x*2)/2;y=Math.round(y*2)/2;
    ctx.beginPath();ctx.rect(x-65,y-95,130,100);
    for(const h of holes){
      ctx.moveTo(x+sign*h[0],y-h[1]);
      for(let j=2;j<h.length;j+=2)ctx.lineTo(x+sign*h[j],y-h[j+1]);
      ctx.closePath();
    }
    ctx.clip("evenodd");
    return true;
  }
  // An active blow outranks the next windup, which outranks recovery.
  function key(s,kind,aim,q,dir=1,edge=aim,arc=0,r=0,token=null){
    if(q< -1||q>=1.58)return;
    const priority=q>=0&&q<1?3:q<0?2:1;
    if(s.motion&&s.motion.priority>=priority)return;
    s.motion={kind,q,aim,edge,dir,arc,r,priority,token};
  }

  // The returning projectile has its own texture, built once for each
  // phase. Only the hammerhead is sampled from the attack sheet.
  const missiles=new Map();
  function hammer(base){
    const two=base==="rabbitII",x=two?44:38,w=two?11:8;
    const sheet=document.createElement("canvas");sheet.width=224;sheet.height=188;
    const src=sheet.getContext("2d");src.translate(88,178);src.scale(2,2);
    paintFoe(base,8,0,0,1,0,false,src);
    src.save();src.translate(x,0);src.scale(-1,1);
    src.drawImage(sheet,88+2*(x-w),0,2*w,188,-w,-89,w,94);src.restore();
    const c=document.createElement("canvas");c.width=120;c.height=96;
    const steel=c.getContext("2d"),split=two?23:19,h=two?37:25;
    steel.scale(2,2);steel.translate(30-(rigs[base][0].tx-9),24+rigs[base][0].ty);
    steel.save();steel.translate(split+2,-h);steel.rotate(-.1);
    steel.fillStyle="#27142a";steel.fillRect(-17,-2,20,4);
    steel.fillStyle="#ac6724";steel.fillRect(-17,-1.5,20,3);
    steel.fillStyle="#ffe998";steel.fillRect(-16,-1,19,.75);
    for(let k=0;k<5;k++){steel.fillStyle=k===0?"#ffdc73":"#7f3824";steel.fillRect(-17+k*3,-2,1.5,4)}
    steel.restore();
    const top=two?58:40,bottom=two?16:13;
    steel.drawImage(sheet,88+split*2,178-top*2,2*(x+w-split),2*(top-bottom),split,-top,x+w-split,top-bottom);
    missiles.set(base,c);return c;
  }
  function mallet(g,b,x,y,t){
    const base=frameOf(b),sprite=missiles.get(base)||hammer(base);
    g.save();g.translate(x,y);g.rotate(t*(motionReduced?3:10));
    g.drawImage(sprite,-30,-24,60,48);g.restore();
  }
  const shearsCache=[];
  function shearArt(phase){
    if(shearsCache[phase])return shearsCache[phase];
    const art=$("#bossShears"),ox=phase===1?621:611,oy=phase===1?215:609;
    const sheet=document.createElement("canvas");sheet.width=200;sheet.height=58;
    const a=sheet.getContext("2d");a.imageSmoothingQuality="high";
    a.drawImage(art,ox-539,oy-198,1378,398,0,0,200,58);
    return shearsCache[phase]=sheet;
  }
  function shears(g,b,x,y,a,f){
    const sprite=shearArt(b.phase);
    const close=ramp(f,-.16,.015)*(1-ramp(f,.18,.31));
    const angle=.14-.31*close;
    g.save();g.translate(Math.round(x),Math.round(y));g.rotate(a);
    g.translate(37,0);
    // Each handle moves with the opposite blade around the gem pin.
    for(const side of [-1,1]){
      g.save();g.rotate(side*angle);
      const y=side>0?29:0;
      g.drawImage(sprite,78,y,122,29,0,side>0?0:-14.5,61,14.5);
      g.drawImage(sprite,0,29-y,78,29,-39,side>0?-14.5:0,39,14.5);
      g.restore();
    }
    g.drawImage(sprite,67,18,22,22,-5.5,-5.5,11,11);
    if(f>-.21&&f<.14){
      const q=ramp(f,-.21,.14);
      bossPixels.gleam(53*q,0,1+sin(pi*q)*3,"#fff2c6");
    }
    g.restore();
  }
  return {key,rigs,mallet,shears,sample,world,maskHammer};
})();
