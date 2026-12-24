// Boss-specific techniques use the boss's local clock. The cast owns its
// targets, input handlers and drawing commands, including during hit-stop.
const bossDuels=(()=>{
  const {ctx:g,pixelOval:oval,pixelLine:line,glow,gleam,paintFoe}=bossPixels;
  const {loop,sprite,swirl,prism,mark,lane}=bossVfx;
  const {sin,cos,PI:pi,atan2}=Math,teal="#76ffce",gold="#ffdc78",red="#ff5368",white="#fff8db",night="#150d28";
  const point=(x,y)=>({x,y}),at=p=>point(p.x,p.y),mid=(p,q,k)=>point(lerp(p.x,q.x,k),lerp(p.y,q.y,k));
  const ang=(p,q)=>atan2(q.y-p.y,q.x-p.x),near=(p,r)=>distance(player,p)<=r;
  const off=(p,a,r,h=1)=>point(p.x+cos(a)*r,p.y+sin(a)*r*h);
  const floor=(p,r=0)=>point(clamp(p.x,40+r,410-r),clamp(p.y,59+r,230-r));
  const fxTime=t=>motionReduced?0:t, dash=()=>player.dashTime>0;
  const stroke=(p,q,c,w=1)=>line([[p.x,p.y],[q.x,q.y]],c,w);
  function tint(alpha,fn){g.save();g.globalAlpha*=alpha;fn();g.restore()}
  function disc(p,r,c,fill=false,h=1){oval(p.x,p.y,r,r*h,c,fill)}
  function sigil(p,r,t,c=teal,h=1){
    const k=fxTime(t);
    disc(p,r,c+"27",true,h);disc(p,r,night,false,h);disc(p,r-1,c,false,h);
    for(let i=0;i<4;i++){
      const a=i*pi/2+k*1.36,q=off(p,a,r-1,h);
      stroke(q,off(p,a,r-6,h),white,2);gleam(q.x,q.y,2,c);
    }
  }
  function thread(p,q,t,c,w=1){
    stroke(p,q,night,w+2);stroke(p,q,c,w);
    const n=Math.max(1,Math.floor(distance(p,q)/17));
    for(let i=0;i<n;i++){
      const o=mid(p,q,(i+fxTime(t*2)%1)/n);
      oval(o.x,o.y,w+1,w+1,white,true);
    }
  }
  function band(p,q,r,k,d){
    const length=distance(p,q),a=ang(p,q);
    if(length<3)return;
    g.save();g.translate(p.x,p.y);g.rotate(a);
    const grad=g.createLinearGradient(0,-r,0,r);
    grad.addColorStop(0,"#ff475360");grad.addColorStop(.17,"#ff474d1c");
    grad.addColorStop(.8,"#ff474d1c");grad.addColorStop(1,"#ff475360");
    g.fillStyle=grad;g.fillRect(0,-r,length,r*2);
    for(const side of [-1,1])for(let x=8;x<=length;x+=14){
      const v=unit(k*1.25-x/length+.42);
      box(g,x,side*r,6,1,v>.42?gold:red);
      if(v>.32&&v<.66)gleam(x,side*r,3,d.rim);
    }
    g.restore();
  }
  function debris(p,c,n=9){
    burst(p.x,p.y,c,n,68);
    if(!motionReduced)shake=Math.max(shake,.083);
  }
  function bell(n=1){sound(464*n,.25,.057,"triangle",920*n)}
  function thud(p,d){
    heavySound(true,.75);debris(p,d.ink,12);impact(p.x,p.y,regions[room.biome].element,30,.31);
  }
  function force(p,speed,dt){
    if(dash())return;
    const [x,y]=norm(p.x-player.x,p.y-player.y);
    position(player,player.x+x*dt*speed,player.y+y*dt*speed);
  }
  function imageOf(b,p,alpha=.75,scale=1,frame=7){
    const f=frameOf(b);
    tint(alpha,()=>{
      g.translate(Math.round(p.x),Math.round(p.y));g.scale(scale,scale);
      paintFoe(f,frame,0,0,b.face||1);
    });
  }
  function warning(p,r,t,at,d,lead=.68){
    mark(p.x,p.y,r,unit(1-(at-t)/lead),d,1);
  }
  const rewards=[
    ["Freeze the boss",b=>freeze(b)],
    ["Crack armor for 3s",b=>b.crack=Math.max(3,b.crack||0)],
    ["Heal 6 HP",()=>player.hp=Math.min(player.maxHp,player.hp+6)],
    ["Deal 35 guard damage",b=>breakGuard(b,35)],
    ["Counter ready",()=>{player.counterTime=2;player.dashCooldown=0}],
    ["Gain 18 Rage",()=>addRage(18)],
    ["Cut cooldown by 4s",()=>player.skillCd=Math.max(0,player.skillCd-4)],
    ["Attack faster for 3s",()=>player.blessing.haste=Math.max(3,player.blessing.haste||0)],
    ["Slow time",()=>{player.slowWorld=.88;player.dashCooldown=0}]
  ];
  function tech(key,i,title,j,evolved,tip,build){
    const d=lords.flat().find(r=>r.key===key);
    // Copy arrays so the original spell metadata is still available.
    d.first=d.first.slice();d.spells=d.spells.slice();
    d.first[i]=title;d.spells[j]=evolved;
    d.duel={slots:[i,j],title,evolved,tip,build};
  }

  const face=(b,p)=>{
    const [u,v]=norm(p.x-b.x,p.y-b.y);
    if(Math.abs(u)+Math.abs(v)>.01){b.fx=u;b.fy=v;if(Math.abs(u)>.07)b.face=Math.sign(u)}
  };
  const open=(a,b)=>clearLine(room,a.x,a.y,b.x,b.y,2);
  function start(b,spell){
    const d=lordOf(b),two=b.phase===2,B=at(b),P=at(player),sign=b.pattern%2?1:-1;
    const s=b.spellCast=b.cast={
      signature:true,spell,age:0,prev:-1,end:0,charge:Infinity,paint:[],overlay:[],
      spent:new Set(),actions:[],last:P,air:0,drive:0,
      show(fn){s.paint.push(fn)},front(fn){s.overlay.push(fn)},
      beat(t){return s.prev<t&&s.age>=t},
      offer(p,sendBack=null,speed=1){
        if(!s.window&&!s.won&&!s.returning&&open(player,p))s.window={p:at(p),sendBack,speed};
      },
      hit(id,test,hp=16,origin=B,style=""){
        if(!test||s.spent.has(id)||s.won||s.returning||player.hp<=0||(!dash()&&player.invulnerable>0))return false;
        s.spent.add(id);
        const before=player.hp;
        if(dash())s.dodged=true;
        damagePlayer(hp,origin.x,origin.y);
        if(before<=player.hp)return false;
        s.contact={x:player.x,y:player.y-7,time:s.age,hp,style};
        s.hits++;if(id&&typeof id==="object")id.hit=true;
        const [dx,dy]=norm(player.x-origin.x,player.y-origin.y);
        if(style==="launch")toss(player,23,.33,d.ink);
        if(style==="drag")force(b,Math.min(53,Math.max(0,distance(player,b)-25)),1);
        if(style==="slow")player.slow=.65;
        if(style==="steal")b.hp=Math.min(two?Math.floor(b.maxHp/2):b.maxHp,b.hp+18);
        const knock=style==="smash"?29:style==="launch"?14:0;
        if(knock)position(player,player.x+dx*knock,player.y+dy*knock);
        if(style==="smash"||style==="launch"){
          hitStop=Math.max(hitStop,motionReduced?.018:.055);
          camKick={life:.12,dx,dy,power:2.7};
        }
        return true;
      }
    };
    s.specialty=spell===d.duel.slots[b.phase-1];
    bossBrain.begin(b,s);
    const kit={...fightKit(s,b,d,two,sign),b,d,s,B,P,two,sign};
    if(s.specialty)d.duel.build(kit);
    else bossRepertoire.start(kit,spell);
    b.moving=false;b.fullWindup=b.windup=s.charge;b.recovering=b.anim=0;
    status((s.link>1?"Combo ×"+s.link+" · ":"")+(two?d.spells:d.first)[spell]+
      (s.specialty?" · "+d.duel.tip:s.response?" · "+s.response:""));
    sound(160+room.biome*54,.32,.044,"triangle",752);
    tick(b,0);
  }
  function payback(b,s,reflected=false){
    if(!b.hp||b.rite||s.won||b.spellCast!==s)return;
    s.contact={x:b.x,y:b.y-13,time:s.age,style:"parry"};
    s.won=true;s.returning=null;s.end=s.age+.34;s.air=b.windup=0;
    s.window=s.punch=s.onBlow=null;s.pose=9;s.paint.length=s.overlay.length=0;
    const [dx,dy]=norm(b.x-player.x,b.y-player.y);
    const type=player[player.punchSide];
    contact(b,dx,dy,type,true,true);
    hitStop=Math.max(hitStop,motionReduced?.03:.091);
    position(b,b.x+dx*12,b.y+dy*12);
    hurtEnemy(b,Math.round((reflected?62:48)*ranks[player.ranks[player.punchSide]].power),gold);
    addRage(9);raiseStyle(2);bell(1.35);debris(b,gold);
    player.dashCooldown=0;
    s.cue="Counter  ·  "+rewards[room.biome][0];
    status(s.cue);
    if(!b.rite&&b.hp){rewards[room.biome][1](b);breakGuard(b,29)}
  }
  // A fresh press, never a held key or a pet attack. A counter can cancel
  // recovery but cannot steal an active skill, dash or ultimate.
  function canCounter(b,s){
    return !!(s?.window&&b.hp&&!b.rite&&!b.broken&&!b.frozen&&!ultimate&&!player.active&&
      !player.pursuit&&!dash()&&player.hp>0&&mode==="fight"&&!s.won&&!s.returning);
  }
  function counter(side){
    const b=room.kind==="boss"&&enemies[0],s=b?.spellCast;
    if(!canCounter(b,s))return false;
    const {p,sendBack}=s.window;
    if(!open(player,p))return false;
    const [dx,dy]=norm(p.x-player.x||.001,p.y-player.y);
    s.window=null;bufferedAttack=player.form.wind=null;
    const gap=distance(player,p),step=Math.max(0,gap-(sendBack?14:25));
    if(step>5&&!motionReduced)ghosts.push({kind:"player",state:movingPose(player),x:player.x,y:player.y,left:player.left,right:player.right,life:.14});
    position(player,player.x+dx*step,player.y+dy*step);
    player.fx=dx;player.fy=dy;player.facing=dx<0?-1:1;player.moving=false;
    player.punchSide=side;player.punchX=dx;player.punchY=dy;
    const move=[2,2,1,0,0,0][player.hero];
    player.form.anim={move,sign:player.facing,side,dx,dy,drive:5,age:0,duration:.27};
    player.anim=.27;player.attackCooldown=.19;
    player.invulnerable=Math.max(.28,player.invulnerable);
    s.punch=null;s.air=0;b.windup=0;
    if(sendBack){
      if(sendBack.haft)s.unarmed=sendBack.haft;
      hitStop=Math.max(hitStop,.055);
      debris(p,gold);bell();heavySound(false,.7);
      s.paint.length=s.overlay.length=0;
      s.returning={from:p,start:s.age,span:clamp(distance(p,b)/475,.16,.68),draw:sendBack};
      s.end=s.age+s.returning.span+.23;
    }else payback(b,s);
    updateHud();return true;
  }
  function tick(b,dt){
    const s=b.spellCast;
    if(dt>0)s.prev=s.age;
    if(s.deferCatch){s.unarmed=s.deferCatch=null;s.catchAt=s.age}
    dt*=!training&&b.phase===2?(b.hp<=b.maxHp*.25?1.13:1.05):1;
    // Only ease the last few frames of very fast, counterable dashes.
    if(canCounter(b,s))dt*=s.window.speed;
    const t=s.age+=dt;
    s.paint.length=s.overlay.length=0;s.window=null;s.air=s.drive=0;s.pose=s.motion=s.pulse=null;
    b.windup=Math.max(0,s.charge-t);
    if(s.returning){
      b.windup=0;
      const {from,start,span,draw}=s.returning,p=unit((t-start)/span),q=mid(from,b,p);
      s.front(()=>{thread(mid(from,q,.56),q,t,gold,2);draw(q,ang(from,b),t);gleam(q.x,q.y,5,white)});
      if(p>=1)payback(b,s,true);
    }else if(!s.won){
      if(!b.windup&&!s.released){s.released=true;bossVfx.release(b)}
      for(const action of s.actions){
        action(t,dt);
        if(s.won||b.spellCast!==s)break;
      }
      if(s.window&&!s.ready){s.ready=true;sound(798,.13,.052,"sine",1472)}
      if(!s.window)s.ready=false;
    }
    if(b.spellCast!==s)return;
    bossJoints.sample(b,s);
    if(s.catchAt!=null&&t-s.catchAt<.18&&!s.unarmed&&!s.won)s.show(()=>{
      const f=unit((t-s.catchAt)/.18),[x,y]=bossJoints.world(b).end,d=lordOf(b);
      glow(x,y,26,d.rim,.7*(1-f));
      if(f<.75)gleam(x,y,8*(1-f),"#ffedb4");
    });
    if(s.contact&&t-s.contact.time<.32)s.show(()=>bossBursts.strike(lordOf(b),s.contact,t-s.contact.time));
    s.last=at(player);
    if(s.won){
      b.windup=0;s.pose=t<s.end-.15?9:11;
      s.show(()=>sigil(b,24+10*unit(1-(s.end-t)/.34),t,teal,.44));
    }
    if(b.spellCast!==s)return;
    if(t>=s.end){
      b.anim=b.windup=0;b.cast=b.spellCast=null;
      bossBrain.finish(b,s);
    }
  }
  function pose(b,state){
    const s=b.spellCast,high=b.phase===2&&!b.lord&&!wildZone(room.biome);
    const q=unit(s.age/(s.charge||1));
    let index=s.pose??(s.age<s.charge?sampleEnemy([6,.16,13,.42,7,.84,14],q):6);
    if(high)index=({6:26,7:28,8:30,13:27,14:29})[index]??index;
    state.key=foeMotion.duel(b,state.base,index);
    const push=motionReduced?0:s.drive;
    state.x+=b.fx*push;state.y+=b.fy*push-s.air;
  }
  function foreground(b){
    const s=b.spellCast;
    for(const paint of s.overlay)paint();
    if(canCounter(b,s)){
      const {x,y}=s.window.p,Y=y-18;
      glow(x,Y,26,gold,.37);
      for(const k of [-1,1]){
        const pts=[[x+k*5,Y-14],[x+k*18,Y],[x+k*5,Y+14]];
        line(pts,night,5);line(pts,gold,3);line(pts,white);
      }
      gleam(x,Y-15,4,gold);
    }
  }
  function draw(b){
    const s=b.spellCast;
    if(!s?.signature||ultimate)return;
    g.save();g.beginPath();g.rect(24,8,402,236);g.clip();
    for(const paint of s.paint)paint();
    g.restore();
  }
  function hud(b){
    const cue=$("#bossCue"),s=b?.spellCast,ready=canCounter(b,s);
    cue.hidden=!s?.signature||!!ultimate||b.hp<=0||!!b.rite||!(ready||s.returning||s.won);
    if(cue.hidden)return;
    setLabel(cue.firstChild,s.won?s.cue:s.returning?"Strike back!":battleUI.onTouch()?"Tap to counter":"Counter  ·  Click / J / K");
    cue.style.setProperty("--t",1);cue.style.setProperty("--tone",s.won?teal:gold);
  }


  function fightKit(s,b,d,two,sign){
    // Re-aim only between blows. Contact uses the actual swept body after
    // wall collision, never the ideal end of a dash.
    const run=(end,fn)=>{
      s.end=Math.max(s.end,end);
      s.actions.push((t,dt)=>{if(t<=end||s.prev<end)fn(t,dt)});
    };
    const first=t=>s.charge=Math.min(s.charge,t);
    const eligible=(m)=>!m.when||m.when();
    const splash=(p,h,r,m,landing=false)=>{
      const k=unit(h/.36);
      if(m.web)bossVfx.web(p.x,p.y,r,k,d);
      if(h<.36)bossBursts.erupt(d,p,k,r,landing||m.heavy,landing);
      if(m.poison)for(let j=0;j<7;j++){
        const q=off(p,TAU*j/7+s.age,r*.72,.8);
        disc(q,5+3*sin(j+s.age*9),d.ink+"96",true);
        gleam(q.x-2,q.y-2,2,d.rim);
      }
      if(h<=.36){
        bossVfx.fracture(p.x,p.y,r,k,d);
        if(k<.67)disc(p,r*(.38+.62*ramp(k,0,.67)),d.rim+"9c");
      }
    };
    // A wave or mine may fire more than once during a single cast.
    function pulse(h,lead){
      if(h<.32&&(!s.pulse||Math.abs(h)<Math.abs(s.pulse.h)))s.pulse={h,lead};
    }
    function mine(time,r,m={}){
      const lead=m.lead??.53,duration=m.life??.25;
      first(time);
      const e={};
      run(time+Math.max(.38,duration),(t,dt)=>{
        const h=t-time;
        if(h< -lead||!eligible(m))return;
        if(!e.p){
          const source=m.from?m.from():bossBrain.aim(b,.85);
          if(!source||source.x<20||source.x>430||source.y<40||source.y>249)return;
          e.p=floor(source);
        }
        pulse(h,lead);
        const p=e.p;
        if(s.beat(time)){
          if(m.heavy)thud(p,d);else{debris(p,d.ink,5);sound(211,.14,.04)}
        }
        if(h>=0&&h<duration)s.hit(e,near(p,r),m.hp??14,p,m.style);
        s.show(()=>{
          if(h<0)warning(p,r,t,time,d,lead);
          else{
            if(h<duration&&duration>.32){disc(p,r,d.ink+"27",true);disc(p,r,red)}
            splash(p,h,r,m);
          }
        });
      });
      return e;
    }
    function zone(time,m={}){
      const lead=m.lead??.47,life=m.life??.58;
      first(time);
      const e={};
      run(time+life,t=>{
        const h=t-time;
        if(h< -lead||!eligible(m))return;
        if(!e.p)e.p=at(m.from?m.from():b);
        pulse(h,lead);
        const p=e.p,u=unit(h/life),r=lerp(m.start??14,m.end??105,u),size=m.w??8;
        if(s.beat(time))thud(p,d);
        if(h>=0)s.hit(e,Math.abs(distance(p,player)-r)<=size,m.hp??14,p,m.style);
        s.show(()=>{
          if(h<0){disc(p,r,red);disc(p,lerp(r,m.end??105,1+h/lead),d.rim+"90");return}
          bossStamps.wave(d,p,r,t,u);
        });
      });
    }
    function wing(time,m={}){
      // A weapon traces a sector from the fighter's current pivot. The
      // outside edge, opening and real damage all use the same angles.
      const lead=m.lead??.44,life=m.life??.26,r=m.r??61,arc=m.arc??2.78;
      const e={};first(time);
      run(time+life+.11,(t,dt)=>{
        const h=t-time;
        if(h< -lead||!eligible(m))return;
        const p=m.from?m.from():b;
        if(e.a==null){
          const h0=bossBrain.read(b);
          e.spin=h0.habit==="orbit"?-h0.side:m.dir??sign;
          // Reassess between strikes. Warn at the plant point, then commit.
          if(!m.from&&!s.specialty&&lead>=.28&&!s.air&&(!s.motion||s.motion.q>=1)&&!s.dodged){
            const f=bossBrain.footwork(b,h0,e.spin,r);
            const plan={x:b.x,y:b.y,radius:b.radius};
            position(plan,b.x+f.dx*.68,b.y+f.dy*.68);
            e.plant=at(plan);e.from=at(b);e.habit=h0.habit;
          }
          e.a=ang(e.plant||p,bossBrain.aim(b,.54))+(m.angle??0);
        }
        if(e.plant&&h<0){
          const q=mid(e.from,e.plant,smooth(unit((lead+h)/(lead*.61))));
          position(b,q.x,q.y);
        }
        const a=e.a,spin=e.spin,start=a-spin*arc/2,progress=unit(h/life),edge=start+spin*arc*progress;
        if(!m.from){
          bossJoints.key(s,"sweep",a,h<0?h/lead:h/life,spin,edge,arc,r,e);
          if(h<0){
            face(b,off(b,a,23));
            s.pose=h<-.23?13:h<-.11?7:14;
            s.drive=-3*sin(pi*unit(1+h/lead));
          }else if(h<life){
            s.pose=sampleEnemy([8,.29,14,.61,8,.91,13],progress);
            s.drive=6*sin(progress*pi);
          }
        }
        if(m.counter&&h>=-.24&&h<0&&near(b,57)&&cos(ang(b,player)-a)>=cos(arc/2+.18))s.offer(b);
        if(s.beat(time))sound(m.heavy?215:644,.23,.065,"triangle",53);
        if(h>=0&&h-dt<=life){
          const prev=start+spin*arc*unit((h-dt)/life),delta=Math.abs(edge-prev);
          const inSweep=cos(ang(p,player)-(edge+prev)/2)>=cos(Math.min(pi,delta/2+.32));
          const inside=distance(p,player);
          s.hit(e,inSweep&&inside<r+4&&inside>=(m.inner??0)&&open(p,player),m.hp??16,p,m.style);
        }
        s.show(()=>{
          if(h<0){
            const q=unit(1+h/lead);
            const pivot=e.plant||p,points=Array.from({length:32},(_,i)=>{const o=off(pivot,start+spin*arc*i/31,r);return [o.x,o.y]});
            shape(g,[[pivot.x,pivot.y],...points],"#ff355124");line(points,q>.71?gold:red,1);
            const o=off(pivot,start,r);
            gleam(o.x,o.y,3,d.rim);
          }else{
            bossStamps.cut(p,d,t,h/life,edge,spin,r,arc,e);
          }
        });
      });
      return e;
    }
    function rush(time,m={}){
      const life=m.life??.29,lead=m.lead??.52,w=m.w??16;
      const e={};first(time);
      run(time+life+.09,(t,dt)=>{
        const h=t-time;
        if(h< -lead||e.done||!eligible(m))return;
        if(!e.from){
          e.from=at(b);
          const a=ang(b,bossBrain.aim(b))+(m.angle??0);
          e.to=floor(m.to?m.to(b,a):off(b,a,clamp(distance(b,player)+(m.over??35),0,m.reach??300)),5);
          e.a=ang(e.from,e.to);
          const h0=bossBrain.read(b);
          e.bend=m.bend??0;
          if(!s.specialty&&!m.to){
            if(h0.habit==="orbit"&&e.bend)e.bend=Math.abs(e.bend)*h0.side;
            else if(h0.habit==="press"&&!m.heavy&&!e.bend)e.bend=sign*22;
          }
          face(b,e.to);
        }
        const {from,to,a,bend}=e;
        const path=k=>off(mid(from,to,k),a+pi/2,bend*sin(k*pi));
        const p=unit(h/life),k=unit(1+h/lead),length=distance(from,to);
        if(!m.feint)bossJoints.key(s,"thrust",a,h<0?h/lead:h/life,sign,a,0,w,e);
        if(h<0){
          s.drive=-6*sin(pi*k);s.pose=sampleEnemy([6,.24,13,.58,7,.87,14],k);
          if(m.counter&&h>=-.23&&near(b,52))s.offer(b);
          s.show(()=>{
            if(bend){
              const pts=Array.from({length:31},(_,j)=>{const u=path(j/30);return [u.x,u.y]});
              bossPixels.line(pts,"#de2d4938",2*w);
              for(let j=1;j<=30;j+=3){const [x,y]=pts[j];gleam(x,y,j/30>k?1:3,k>.65?gold:red)}
            }else band(from,to,w,k,d);
            if(m.ghost)imageOf(b,to,.32,1,7);
          });
          return;
        }
        if(s.beat(time)){sound(m.heavy?172:560,.3,.07,"triangle",52);debris(b,d.ink,7)}
        const last=at(b),goal=path(p);
        face(b,goal);
        const blocked=position(b,goal.x,goal.y);
        if(blocked){
          const wall=room.obstacles.find(o=>o.pillar&&b.x>=o.x-22&&b.x<=o.x+o.w+22&&b.y>=o.y-19&&b.y<=o.y+o.h+19);
          if(wall&&m.heavy){smashPillar(wall);s.pose=9}
          else if(wall){e.done=true;thud(b,d);return}
        }
        const hit=segmentDistance(player,last.x,last.y,b.x,b.y)<w&&open(b,player);
        if(m.counter&&!s.spent.has(e)&&!hit&&near(b,64)&&cos(ang(b,player)-a)>.2){
          const velocity=(length+Math.abs(bend)*pi*.55)/life;
          s.offer(b,null,clamp((64-w)/(.20*velocity||1),.24,1));
        }
        if(!m.feint&&s.hit(e,hit,m.hp??16,from,m.style))e.hit=true;
        if(m.onMove)m.onMove(e,p);
        s.pose=m.heavy?[14,3,8,0][Math.floor(p*10)%4]:sampleEnemy([14,.15,8,.67,14,.9,13],p);
        s.drive=6*sin(p*pi);
        const now=at(b);
        s.show(()=>{
          const tail=path(unit(p-.34));
          bossStamps.wake(d,tail,now,t,m.heavy,e);
        });
        if(p>=1){e.done=true;if(m.heavy)thud(b,d)}
      });
      return e;
    }
    function jump(time,m={}){
      const duration=m.duration??.53,lead=m.lead??duration+.17,r=m.r??40,e={};first(time);
      run(time+.39,(t,dt)=>{
        const h=t-time;
        if(h< -lead||!eligible(m))return;
        if(!e.from){
          e.from=at(b);
          const dest=floor(m.to?m.to():bossBrain.aim(b),5);
          e.p=dest;e.angle=ang(b,dest);
          if(!legalFoot(dest.x,dest.y,b.radius)){
            let best=Infinity;
            for(let j=0;j<18;j++){
              const q=off(dest,j*TAU/18,37),p=arenaPoint(q.x,q.y);
              if(legalFoot(p.x,p.y,b.radius)&&distance(b,p)<best){best=distance(b,p);e.p=p}
            }
            if(best===Infinity)e.p=at(b);
          }
          face(b,e.p);
        }
        const {p,from}=e,f=unit(1+h/duration);
        bossJoints.key(s,"slam",e.angle,h<0?h/lead:h/.28,sign);
        if(h<0){
          s.air=(m.height??43)*sin(pi*f);
          s.pose=sampleEnemy([7,.1,13,.28,14,.68,7,.88,8],f);
          const q=mid(from,p,smooth(f));
          // Flight crosses cover. Store only valid feet so a cancelled jump
          // cannot leave a fighter inside a pillar.
          if(legalFoot(q.x,q.y,b.radius)){b.x=q.x;b.y=q.y}
          if(m.counter&&h>-.21&&near(p,r)&&near(b,53))s.offer(b);
          s.show(()=>{
            warning(p,r,t,time,d,lead);
            if(m.web){thread(point(b.x,34),point(b.x,b.y-s.air-19),t,d.rim);bossVfx.web(p.x,p.y,r,unit(1+h/lead),d)}
            if(m.art)glow(b.x,b.y-s.air-18,28,d.ink,.48);
          });
        }else{
          if(s.beat(time)){
            b.x=p.x;b.y=p.y;thud(p,d);
            if(m.landed)m.landed(p);
          }
          if(h<.21){
            s.pose=h<.11?8:13;
            if(s.hit(e,near(p,r),m.hp??19,p,m.style??"launch"))e.hit=true;
          }
          s.show(()=>splash(p,h,r,m,true));
        }
      });
      return e;
    }

    // A returned weapon has its own flight. Damage is paid only on reaching
    // the boss. Ordinary rounds are stopped by room geometry.
    function shot(time,m={}){
      const lead=m.lead??.53,life=m.life??1.28,r=m.r??11,e={};
      first(time);
      function paint(o,a,t){
        const {x,y}=o;
        glow(x,y-7,r*2.4,d.ink,.5);
        if(m.art==="mace"){bossJoints.mallet(g,b,x,y-7,t-time);return}
        if(bossStamps.bolt(m.art,d,o,a,t,r))return;
        loop(m.art||"meteor",x,y-7,3.3*r,t*1.44,a);
      }
      if(m.art==="mace")paint.haft=e;
      run(time+life+.12,(t,dt)=>{
        const h=t-time;
        if(h< -lead||e.done||!eligible(m))return;
        if(!e.p){
          const o=m.from?m.from():b;
          e.p=at(o);e.from=at(o);
          e.a=m.angle??ang(o,bossBrain.aim(b))+(m.offset??0);
          e.to=off(o,e.a,m.range??(m.back?distance(player,o)+47:420));
          if(!m.from)face(b,e.to);
        }
        if(!m.from)bossJoints.key(s,"shoot",e.a-(m.offset||0),h<0?h/lead:h/.33,sign);
        if(h<0){
          if(!m.from){s.pose=h<-.27?13:7;s.drive=-4*sin(pi*unit(1+h/lead))}
          s.show(()=>{
            if(m.guide!==false)band(e.from,m.back?e.to:off(e.from,e.a,Math.min(m.range??420,distance(e.from,player)+48)),r,1+h/lead,d);
            if(!m.from&&s.motion?.kind==="shoot"&&s.motion.q>=-.56)glow(...bossJoints.world(b).end,15,d.ink,.63);
          });
          if(m.counter&&h>=-.21&&near(e.p,48))s.offer(e.p,paint);
          return;
        }
        if(s.beat(time)){
          if(m.art==="mace"){s.unarmed=e;s.catchAt=null}
          sound(615,.24,.048,"triangle",145);
          if(!m.from){
            s.pose=8;
            if(s.motion?.kind==="shoot"){
              const {palm,end}=bossJoints.world(b);
              const centre=m.art==="mace"?.72:1;
              e.origin={x:lerp(palm[0],end[0],centre),y:lerp(palm[1],end[1],centre)+7};
            }
          }
        }
        const prev=e.p,k=unit(h/life);
        if(m.back){
          const u=mid(e.from,e.to,sin(pi*k));
          e.p=off(u,e.a+pi/2,(m.bend||0)*sin(k*TAU));
        }else{
          const v=m.speed??157;
          e.p=off(e.p,e.a,v*Math.min(h,dt));
        }
        const p=e.p;
        if(!open(prev,p)||p.x<27||p.x>423||p.y<49||p.y>239){
          e.done=true;
          if(s.unarmed===e){s.unarmed=null;s.catchAt=t}
          debris(prev,d.ink,5);return;
        }
        const crossed=segmentDistance(player,prev.x,prev.y,p.x,p.y)<r+3;
        if(!s.spent.has(e)&&!crossed&&m.counter&&near(p,50))s.offer(p,paint);
        if(crossed&&!s.spent.has(e)){
          e.hit=s.hit(e,true,m.hp??15,p,m.style);
          if(e.hit&&m.onHit)m.onHit(p);
          if(!m.back&&s.spent.has(e))e.done=true;
        }
        s.show(()=>{
          let q=p;
          if(e.origin&&!crossed&&s.window?.sendBack!==paint){
            // Join a fresh release to the missile's path only once it has
            // travelled beyond the grip. A returning hammer meets the hand.
            const span=m.art==="mace"?.24:.14;
            if(h<span)q=mid(e.origin,p,smooth(h/span));
            if(m.back&&m.art==="mace"&&k>.91&&s.motion&&s.motion.q>=-.56){
              const hand=bossJoints.world(b);
              q=mid(p,{x:hand.end[0]-9*b.face,y:hand.end[1]+7},ramp(k,.91,1));
            }
          }
          if(m.art==="anchor"){
            const [X,Y]=s.motion&&s.motion.q>=-.56?bossJoints.world(b).palm:[b.x,b.y-19];
            bossVfx.chain(X,Y,q.x,q.y-6,9,d);
          }
          else bossBursts.jet(d,q,ang(prev,p),t,r);
          paint(q,ang(prev,p),t);
        });
        if(k>=1)e.done=true;
        if(e.done&&s.unarmed===e){s.deferCatch=e}
      });
      return e;
    }
    function volley(time,count,spread,m={}){
      for(let j=0;j<count;j++)shot(time,{...m,offset:(m.offset||0)+(j/(count-1)-.5)*spread});
    }
    // Cancel a follow-up by punching into the boss's opening. This is
    // ordinary contact, so pets and holding attack never fabricate a parry.
    function stagger(from,to,n=1){
      let hits=0;
      s.onBlow=()=>{
        if(s.age<from||s.age>to||++hits<n)return;
        s.stopped=true;s.motion=null;s.end=s.age+.25;s.actions.length=0;s.paint.length=0;s.window=s.punch=s.onBlow=null;
        b.windup=s.charge=0;b.fullWindup=1;s.released=true;
        breakGuard(b,27);bell();debris(b,gold);
        status("Combo stopped!");
      };
    }
    return {run,wing,jump,rush,mine,zone,shot,volley,stagger};
  }

  // Băng Vực
  tech("king",2,"Dragon Uppercut",1,"Scale Breaker",
    "The dragon skims the floor and snaps upward. In phase II, a hit leads to a dive. A miss triggers ice spikes.",({rush,wing,jump,mine,zone,two,sign,b})=>{
    const jaw=rush(.69,{life:.31,w:20,over:-15,style:"launch",art:"ice",heavy:true});
    wing(1.29,{lead:.31,arc:2.42,r:67,weapon:"fist",counter:true,style:"slow"});
    if(two){
      jump(2.37,{duration:.56,lead:.73,art:"ice",frost:true,r:46,when:()=>jaw.hit});
      for(let j=-1;j<=1;j++)mine(2.09+.17*Math.abs(j),28,{frost:true,style:"slow",
        when:()=>!jaw.hit,from:()=>off(player,ang(b,player)+pi/2,j*52)});
    }else zone(1.66,{end:93,life:.5,style:"slow",lead:.16});
  });
  tech("yuki",1,"Fox Step",0,"Twin Fox Pincer",
    "The fox flanks you and throws a returning fan. In phase II a second shadow cuts off your retreat.",({b,s,run,sign,two,rush,shot,wing})=>{
    rush(.56,{over:47,life:.48,bend:55*sign,w:14,ghost:true,art:"fan"});
    shot(1.43,{lead:.35,back:true,life:1.23,bend:-40*sign,art:"fan",r:13,counter:true});
    if(two){
      let mirror;
      const source=()=>mirror??=floor(off(player,ang(b,player),74),8);
      run(2.55,t=>{
        if(t<1.12)return;
        const p=source();s.show(()=>imageOf(b,p,.7,.91,t<1.62?7:8));
      });
      shot(1.65,{from:source,back:true,life:1.14,bend:35*sign,art:"fan",r:12});
      wing(2.28,{r:65,arc:4.25,dir:-sign});
    }
  });
  tech("tusk",1,"Mace Hook",1,"Hunting Tusks",
    "A wide sweep pulls you into tusk range. In phase II the walrus charges as it reels in the chain.",({wing,rush,jump,two,sign})=>{
    wing(.7,{weapon:"mace",arc:4.72,r:92,inner:21,life:.56,style:"drag",heavy:true});
    rush(1.66,{lead:.39,life:.23,reach:117,over:9,art:"tusks",heavy:true,style:"smash",counter:true});
    if(two){
      wing(2.21,{lead:.28,weapon:"mace",r:73,arc:TAU,dir:-sign,life:.44,style:"drag"});
      jump(3.29,{lead:.6,duration:.45,art:"mace",style:"smash",r:41});
    }
  });

  // Hỏa Sơn
  tech("bull",0,"Iron Bull Rush",2,"Four-Fist Siege",
    "The bull breaks through pillars, pivots and throws an uppercut. In phase II it turns between charges.",({b,s,run,two,rush,wing,jump,sign})=>{
    rush(.83,{life:.42,heavy:true,style:"smash",over:79,w:20,art:"jet"});
    wing(1.62,{lead:.35,r:67,arc:3.78,weapon:"fist",style:"launch",counter:true});
    if(two){
      rush(2.27,{lead:.36,life:.31,over:-11,heavy:true,w:22,art:"jet",style:"launch"});
      jump(3.24,{duration:.43,lead:.61,r:47,flame:true,style:"smash"});
      run(3.55,t=>{if(t>3.02)s.show(()=>{for(const k of [-1,1])bossVfx.hammer(b.x+k*23,b.y,t-3.24,lordOf(b),k)})});
    }
  });
  tech("ronin",2,"Afterimage Cut",2,"Asura Reversal",
    "The swordsman passes through you, leaving a shadow to slash along the same path. Wait before returning.",({b,s,d,two,run,rush,wing})=>{
    const lineCuts=two?[.62,1.47,2.28]:[.69,1.68];
    for(const time of lineCuts){
      const r=rush(time,{life:.19,w:13,over:74,lead:.48,art:"cut"});
      run(time+1.13,t=>{
        const f=t-time-.83;
        if(!r.from||f<-.6)return;
        const p=r.from,q=r.to,o=mid(p,q,unit(1-f/.23));
        if(f>=0&&f<.16)s.hit(r.from,segmentDistance(player,p.x,p.y,q.x,q.y)<12&&open(p,player),14,p);
        if(s.beat(time+.83))sound(800,.18,.056,"triangle",98);
        s.show(()=>{
          if(f<0){band(q,p,12,1+f/.6,d);imageOf(b,q,.47,.92,7)}
          else{imageOf(b,o,.7,1,8);bossStamps.wake(d,q,o,t,true);bossStamps.stamp(d,8,o.x,o.y-16,78,f/.24,r.a)}
        });
      });
    }
    if(two)wing(3.16,{counter:true,r:69,arc:4.3,style:"smash"});
  });
  tech("salamander",1,"Ember Sweep",1,"Twin Dragon Bite",
    "The beast charges and whips its tail. In phase II it breathes fire along its path and doubles back to bite.",({s,b,d,two,rush,wing,sign,mine,volley})=>{
    const run=rush(.62,{over:44,art:"jet",life:.4,bend:sign*29,style:"smash",heavy:true});
    wing(1.39,{lead:.36,weapon:"fire",r:86,arc:5.37,life:.53,style:"smash",dir:-sign});
    if(two){
      for(let j=0;j<4;j++)mine(1.57+j*.18,23,{lead:.49,from:()=>mid(run.from,run.to,j/4),flame:true,life:.84});
      rush(2.48,{lead:.55,w:21,art:"jet",style:"drag",over:-18,counter:true});
      volley(3.04,4,2.6,{lead:.22,art:"jet",speed:171,r:9,life:.74});
    }
  });

  // Địa Ngục
  tech("queen",1,"Midnight Switch",1,"Shadow Exchange",
    "The queen and her double slash together. In phase II hit the real queen after the swap to break the chain.",({s,d,b,run,two,rush,wing,stagger})=>{
    let shadow;
    const clone=()=>shadow??=floor(off(player,ang(b,player),67),12);
    run(two?2.65:1.36,t=>{
      const p=clone();
      if(two&&s.beat(1.37)){
        const old=at(b);
        if(legalFoot(p.x,p.y,b.radius)){b.x=p.x;b.y=p.y;shadow=old}
        debris(old,d.ink);debris(b,d.ink);face(b,player);
      }
      s.show(()=>{imageOf(b,shadow,.63,.92,t%1<.45?7:8);loop("eclipse",shadow.x,shadow.y-18,44,t,0,.67)});
    });
    wing(.76,{from:clone,r:89,life:.39,weapon:"scythe",arc:3.34});
    rush(.86,{over:-21,life:.32,art:"feather",counter:true});
    if(two){
      wing(1.94,{from:clone,weapon:"scythe",r:75,dir:-1});
      rush(2.28,{lead:.54,over:45,art:"feather",style:"launch"});
      stagger(1.38,2.14);
    }
  });
  tech("reaper",2,"Blood Scythe",0,"Twin Reapers",
    "A circling scythe hooks you in. The reaper then drains your HP with a close slash.",({two,sign,shot,rush,wing})=>{
    shot(.63,{art:"blade",back:true,bend:sign*23,r:13,style:"drag",counter:true,life:1.1});
    if(two)shot(.96,{art:"blade",back:true,bend:-sign*39,r:13,style:"drag",life:1.23});
    rush(1.82,{over:-17,life:.23,art:"skull",style:"drag"});
    wing(2.41,{lead:.34,weapon:"scythe",arc:4.5,r:73,style:"steal",hp:20});
    if(two)wing(2.98,{lead:.22,weapon:"scythe",dir:-sign,r:81,style:"steal",counter:true});
  });
  tech("weaver",0,"Rear Ambush",0,"Eight-Leg Reaper",
    "The spider pounces from behind. On hit it bites again. On a miss it springs sideways and turns back.",({b,P,two,sign,rush,jump,wing,shot})=>{
    const pounce=jump(.78,{web:true,r:34,height:54,style:"slow",to:()=>off(player,ang(b,player),17)});
    wing(1.51,{lead:.39,r:51,arc:3.45,style:"slow",when:()=>pounce.hit,weapon:"fist"});
    rush(1.39,{lead:.35,bend:sign*54,over:39,life:.41,art:"spider",when:()=>!pounce.hit});
    if(two){
      shot(2.18,{lead:.35,art:"egg",r:11,life:1,style:"drag",counter:true});
      jump(3.02,{web:true,r:39,height:49,style:"smash"});
    }
  });

  // Trúc Lâm
  tech("elder",0,"Root Splitter",0,"Forest Tremors",
    "Ground punches send roots surging forward. Close in and interrupt the second slam.",({b,s,d,sign,two,run,wing,rush,mine,stagger})=>{
    const row=(t,a)=>{
      let origin,theta;
      run(t+.81,time=>{
        if(time<t-.49)return;
        if(!origin){origin=at(b);theta=ang(b,player)+a}
        s.show(()=>{
          for(let j=0;j<6;j++){
            const p=off(origin,theta,33+j*28),f=time-t-j*.105;
            if(f>=0&&f<.3)bossStamps.stamp(d,0,p.x,p.y-8,44,f/.3,.24*sign);
          }
        });
      });
      for(let j=0;j<6;j++)mine(t+j*.105,19,{from:()=>off(origin,theta,33+j*28),lead:.46,style:"launch",hp:13});
    };
    wing(.61,{weapon:"fist",r:52,style:"smash",counter:true});
    row(.71,0);
    rush(1.56,{over:-28,life:.3,heavy:true,style:"drag"});
    if(two){
      wing(2.51,{lead:.6,r:65,weapon:"fist",style:"smash"});
      row(2.61,-.46);row(2.61,.46);
      stagger(1.85,2.47);
    }
  });
  tech("abbot",2,"Mountain Palms",1,"Four-Hand Flurry",
    "The monk leads with his shoulder and follows with palm strikes. Retreat and he chases. Dash past his flank as he winds up.",({s,d,b,sign,two,rush,wing,run,zone,jump})=>{
    rush(.55,{reach:152,over:-17,life:.26,w:21,art:"fist",style:"drag",hp:10});
    // Commit to a different finisher depending on the distance after the palms.
    const finish=two?2.21:1.68,decide=finish-.40;
    let pursue=false;
    run(decide,t=>{if(s.beat(decide))pursue=distance(player,b)>66});
    jump(finish+.32,{when:()=>pursue,duration:.48,lead:.69,height:39,r:42,style:"smash",art:"fist"});
    const times=two?[1.02,1.34,1.68,2.21]:[1.09,1.68];
    for(const [i,t]of times.entries()){
      const k=i%2?1:-1,fin=i===times.length-1;
      wing(t,{when:()=>!fin||!pursue,lead:fin?.31:.18,weapon:"fist",r:fin?64:45,life:.14,dir:k,arc:fin?2.87:1.86,hp:fin?19:10,style:fin?"smash":""});
      run(t+.29,u=>{
        const f=u-t;
        if(f<-.19||fin&&pursue)return;
        const a=ang(b,player)+k*(.41-.39*ramp(f,-.19,0));
        const p=off(b,a,15+27*ramp(f,-.18,.02));
        if(f>=0)s.show(()=>bossStamps.stamp(d,9,p.x,p.y-5,36,f/.29));
      });
    }
    if(two)zone(2.37,{when:()=>!pursue,lead:.16,end:133,life:.7});
  });

  tech("spore",0,"Homing Spores",1,"Parasitic Split",
    "Mother Mushroom leaps and scatters homing spores. Nearby mushrooms explode in a chain reaction.",({b,d,s,two,sign,run,jump,wing})=>{
    jump(.73,{r:38,poison:true,style:"smash"});
    const caps=[];
    run(3.29,(t,dt)=>{
      if(s.beat(.73))for(let j=0;j<(two?5:3);j++)caps.push({...floor(off(b,TAU*j/(two?5:3),58,.74)),at:2.31+j*.13});
      for(const p of caps){
        if(t<p.at-.48){
          const a=ang(p,player),v=dt*(two?51:41);
          if(open(p,off(p,a,v))){p.x+=cos(a)*v;p.y+=sin(a)*v}
          if(near(p,23))p.at=t+.48;
        }
        if(s.beat(p.at)){
          debris(p,d.ink);
          for(const q of caps)if(q!==p&&distance(p,q)<53)q.at=Math.min(q.at,t+.17);
        }
        const h=t-p.at;
        if(h>.39)continue;
        if(h>=0)s.hit(p,near(p,31),13,p,"slow");
        s.show(()=>{
          if(h>=0){disc(p,31,d.ink+"39",true);sprite("flower",p.x,p.y-7,63,h/.39)}
          else{
            if(h>-.48)warning(p,31,t,p.at,d,.48);
            const y=p.y+2*sin(t*10+p.x);
            oval(p.x,y,10,4,night,true);box(g,p.x-3,y-9,6,9,"#ffddbc");
            oval(p.x,y-10,13,8,night,true);oval(p.x,y-11,12,7,h>-.17?red:d.ink,true);
            for(const j of [-1,0,1])oval(p.x+6*j,y-15+Math.abs(j)*3,2,2,white,true);
          }
        });
      }
    });
    if(two)wing(1.74,{r:69,arc:5.6,style:"drag",weapon:"fist"});
  });

  // Thủy Cung
  tech("abyss",2,"Shark Turn",1,"Shark Pincer",
    "Sharks hunt from the water’s edge during trident thrusts. They swim fast but turn slowly.",({b,d,s,B,P,two,sign,run,rush,wing})=>{
    const fins=[B,floor(off(P,ang(P,B)+1.72*sign,123))].slice(0,two?2:1)
      .map(p=>({...p,a:ang(p,P),path:[]}));
    run(two?3.36:2.58,(t,dt)=>{
      for(const [i,f] of fins.entries()){
        const u=t-.62-i*.57,before=at(f);
        if(u>0){
          const turn=ang(f,player)-f.a,v=(two?138:127)*dt;
          f.a+=clamp(atan2(sin(turn),cos(turn)),-dt*2.6,dt*2.6);
          const q=off(f,f.a,v);
          if(q.x<30||q.x>420)f.a=pi-f.a;
          if(q.y<51||q.y>237)f.a=-f.a;
          f.x=clamp(q.x,30,420);f.y=clamp(q.y,51,237);
          if(!f.path.length||distance(f.path.at(-1),f)>4)f.path.push(at(f));
          if(f.path.length>14)f.path.shift();
          if(s.hit(f,segmentDistance(player,before.x,before.y,f.x,f.y)<15,14,f,"launch"))thud(f,d);
        }
        s.show(()=>{
          if(u<0)band(f,off(f,f.a,101),15,1+u/.62,d);
          for(const k of [-1,1]){
            const trail=f.path.map((p,j)=>{
              const q=off(p,f.a+k*pi/2,5+(f.path.length-j)*1.2);return [q.x,q.y];
            });
            line(trail,d.ink+"ad",2);line(trail,white);
          }
          const {x,y}=f,v=cos(f.a)>0?1:-1;
          glow(x,y,23,d.ink,.5);swirl(x,y,17,t*6,5,6,d,.51);
          shape(g,[[x-10*v,y],[x-9*v,y-19],[x-15*v,y-25],[x+3*v,y-17],[x+10*v,y-2]],night);
          line([[x-10*v,y-22],[x+1*v,y-15],[x+9*v,y-2]],d.ink,2);
          for(let j=-1;j<2;j++)prism(x+j*6,y+2,-pi/2,9,3,d);
        });
      }
    });
    rush(.91,{over:-21,art:"cut",counter:true,life:.35,w:15});
    wing(1.81,{arc:3.2,r:72,style:"smash"});
    if(two)rush(2.73,{over:60,art:"cut",w:19,style:"launch"});
  });
  tech("corsair",0,"Anchor Snatch",1,"Ship Swallower",
    "The anchor pulls you into a tentacle slam. Punch it back or dodge sideways and close in as the line retracts.",({s,b,d,sign,two,shot,rush,wing,run})=>{
    shot(.67,{art:"anchor",style:"drag",counter:true,r:13,speed:187,life:1.31});
    wing(1.53,{weapon:"mace",r:64,arc:4.9,style:"smash"});
    if(two){
      rush(2.17,{life:.32,bend:sign*40,over:-23,art:"jet",style:"drag"});
      wing(2.96,{lead:.44,arc:5.9,r:76,style:"launch",weapon:"mace"});
      run(3.24,t=>{
        if(t<2.54)return;
        s.show(()=>{for(const k of [-1,1]){
          const q=off(b,ang(b,player)+k*(.4+sin((t-2.54)*pi*2)*.67),52);
          gloveKeyOnFloor("kraken",q,62,t);
        }});
      });
    }
  });
  function gloveKeyOnFloor(name,p,size,t){
    const frame=relicClips.get(name)[motionReduced?2:Math.round(2+sin(7*t))];
    g.drawImage(frame,Math.round(p.x-size/2),Math.round(p.y-size*.71),size,size);
  }
  tech("citadel",2,"Shield Counter",1,"Iron Breakout",
    "The shell blocks frontal hits. Strike from behind to stop the cannon volley and break guard.",({s,b,d,two,sign,run,rush,shot,wing,stagger})=>{
    const a=ang(b,player);
    const theta=()=>a+(two?sign*1.4*ramp(s.age,1.43,1.88):0);
    s.punch=(side,target)=>{
      if(!target||s.age>2.07)return;
      if(cos(ang(b,player)-theta())<-.14)return;
      debris(b,gold);sound(351,.14,.058,"square",121);return true;
    };
    stagger(.01,2.07);
    run(2.07,t=>{
      s.show(()=>{
        const a=theta();
        for(let j=-3;j<=3;j++){
          const v=a+j*.46,p=off(b,v,38);
          prism(p.x,p.y,v,20,9,d);
        }
        swirl(b.x,b.y,37,a+1.63,3.26,7,d,1);
      });
    });
    rush(.62,{over:12,life:.35,w:22,heavy:true,style:"smash"});
    shot(1.51,{lead:.49,counter:true,art:"meteor",r:14,speed:194,style:"smash"});
    if(two){
      shot(2.08,{lead:.4,art:"meteor",r:13,speed:215,style:"launch"});
      wing(2.64,{weapon:"mace",r:75,life:.49,arc:TAU});
    }
  });

  // Sa Mạc Vàng
  tech("pharaoh",2,"Sunset Sickles",0,"Solar Talons",
    "Curved blades sweep behind you. The Tomb King dives as they return.",({b,s,d,sign,two,shot,jump,wing})=>{
    for(const k of [-1,1])shot(.69+(k>0?.22:0),{back:true,bend:55*k,art:"blade",r:11,life:1.83,style:"drag",counter:k===sign});
    jump(2.14,{r:44,height:61,art:"feather",style:"smash"});
    if(two){
      wing(2.66,{lead:.34,arc:3.41,r:78,weapon:"scythe",style:"launch"});
      jump(3.49,{lead:.56,duration:.46,art:"feather",r:40,counter:true});
    }
  });
  tech("cobra",2,"Serpent Step",2,"Triple Fang",
    "Slip past the S-shaped strike. The queen bites again on hit and sweeps her tail on a miss.",({s,d,b,sign,two,rush,wing,volley})=>{
    const nip=rush(.62,{bend:sign*46,w:15,art:"cut",life:.36,over:-16,style:"slow"});
    rush(1.55,{lead:.38,bend:-sign*17,w:19,life:.25,style:"drag",over:-10,when:()=>nip.hit});
    wing(1.45,{lead:.44,life:.33,arc:5.34,r:73,style:"smash",when:()=>!nip.hit});
    if(two){
      volley(2.19,3,.85,{art:"egg",r:10,life:.95,speed:183,style:"slow"});
      rush(2.93,{lead:.54,bend:-sign*39,art:"cut",over:19,style:"launch",counter:true});
    }
  });
  tech("djinn",0,"Blade Cyclone",1,"Four-Blade Reversal",
    "The genie spins four blades to pull you in, then reverses to throw you out. Dash through the core to attack from behind.",({b,d,s,run,two,sign,wing,rush})=>{
    rush(.53,{over:-35,life:.31,art:"cut",bend:sign*22});
    run(two?2.84:2.11,(t,dt)=>{
      if(t<.88)return;
      const reversed=two&&t>1.86;
      if(distance(b,player)>13&&open(b,player))force(b,reversed?-49:52,dt);
      s.show(()=>{
        for(let j=0;j<4;j++)swirl(b.x,b.y,47+j*13,(reversed?-1:1)*t*4+j*1.58,2.71,5,d,.81);
      });
    });
    wing(1.28,{lead:.4,r:76,arc:TAU,life:.62,inner:23,style:"drag"});
    if(two){
      wing(2.38,{r:94,arc:TAU,life:.52,inner:28,dir:-sign,style:"smash"});
      rush(3.35,{lead:.43,life:.25,over:45,art:"cut",counter:true});
    }
  });

  // Tháp Đồng Hồ
  tech("clockwork",0,"Delayed Punch",2,"Piston Rewind",
    "The piston returns and strikes the same lane twice. The delayed punch explodes even after the machine pulls back.",({s,d,b,B,two,run,rush,mine,zone})=>{
    const ram=rush(.67,{life:.27,heavy:true,over:5,w:19,style:"smash",art:"fist"});
    for(const [j,k]of [.88,.57,.25].entries()){
      const time=1.5+j*.22;
      const hit=mine(time,28,{lead:.53,from:()=>mid(ram.from,ram.to,k),heavy:true,style:"launch"});
      run(time+.27,t=>{
        if(t<time-.26||!hit.p)return;
        s.show(()=>bossVfx.hammer(hit.p.x,hit.p.y,t-time,d,j%2?1:-1));
      });
    }
    rush(1.46,{lead:.49,to:()=>B,w:17,life:.28,style:"drag",counter:true});
    if(two){
      rush(2.35,{lead:.55,over:38,life:.21,heavy:true,art:"fist",style:"smash"});
      zone(2.84,{lead:.26,end:138,life:.76});
    }
  });
  tech("chemist",2,"Acid Fist",1,"Toxic Detonation",
    "Flasks leave poison pools that explode when the alchemist charges through. Punch the flasks back.",({s,b,two,shot,mine,rush,wing,run,d})=>{
    const bottle=shot(.65,{art:"flask",r:11,speed:149,counter:true,life:1.58});
    let pool,burstAt;
    run(3.2,t=>{
      if(!pool&&bottle.p&&(bottle.hit||bottle.done||t>1.3))pool=at(bottle.p);
      if(!pool)return;
      if(two&&!burstAt&&t>1.81&&distance(pool,b)<38)burstAt=t+.34;
      if(burstAt){
        if(t>=burstAt){
          if(s.beat(burstAt))thud(pool,d);
          if(t<burstAt+.32)s.hit(2,near(pool,57),17,pool,"launch");
          if(t<burstAt+.46)s.show(()=>{disc(pool,56,d.ink+"42",true);bossVfx.chips(pool.x,pool.y,60,(t-burstAt)/.46,d,23)});
        }else s.show(()=>warning(pool,57,t,burstAt,d,.34));
      }else{
        if(t>1.56)s.hit(1,near(pool,30),12,pool,"slow");
        s.show(()=>{
          disc(pool,30,d.ink+"3c",true);disc(pool,30,d.ink);
          for(let j=0;j<6;j++){const p=off(pool,j*1.08,18);lordGlyph(d,p.x,p.y,6,t+j,g)}
        });
      }
    });
    rush(1.86,{reach:194,w:20,style:"smash",over:19,art:"fist",heavy:two});
    if(two)wing(2.67,{r:70,weapon:"fist",arc:3.68,style:"smash"});
  });
  tech("doll",1,"Reaper Shears",0,"Armor Scissors",
    "Two blades close on your flanks before a thrust through the middle. In phase II the doll springs back on its wires.",({s,d,b,two,run,rush,wing})=>{
    const blades=time=>{
      let o,a;const id={};
      run(time+.32,t=>{
        const f=t-time;
        if(f<-.82)return;
        if(!o){o=at(player);a=ang(b,o)}
        bossJoints.key(s,"shoot",a,f<0?f/.84:f/.31,1);
        for(const k of [-1,1]){
          const q=off(o,a+pi/2,(70-76*ramp(f,-.43,.07))*k);
          const head=off(q,a,48),tail=off(q,a,-47);
          if(f>-.38&&f<.18)s.hit(id,segmentDistance(player,tail.x,tail.y,head.x,head.y)<11,16,q,"drag");
          s.show(()=>{
            const upper=two&&k*cos(a)<0;
            const anchor=s.motion&&s.motion.q>=-.56?point(...bossJoints.world(b,upper?1:0).palm):point(b.x+cos(a)*19,b.y-24+sin(a)*12);
            const hide=ramp(f,.18,.32),join=ramp(f,-.103,-.03);
            const pos=mid(tail,off(o,a,-47),join);
            const end=mid(point(pos.x,pos.y-8),anchor,hide);
            const latch=off(end,a,13);
            if(k>0&&join===1)return;
            g.save();g.globalAlpha*=1-hide;
            bossVfx.chain(anchor.x,anchor.y,latch.x,latch.y,6,d);
            bossJoints.shears(g,b,end.x,end.y,a,f);
            g.restore();
            if(f>-.08&&f<.19){
              const u=unit((f+.08)/.27),at=off(q,a,23);
              glow(at.x,at.y-8,19,d.rim,.48*(1-u));
              if(u<.48)gleam(at.x,at.y-8,6*(1-u),white);
              if(!motionReduced)bossVfx.chips(at.x,at.y-8,17,u,d,5);
            }
          });
        }
      });
    };
    blades(.94);
    rush(1.24,{over:78,life:.23,art:"cut",counter:true});
    if(two){
      blades(2.39);
      rush(2.75,{lead:.36,over:49,life:.3,art:"cut",style:"launch"});
      wing(3.43,{r:69,lead:.36,arc:5,life:.34});
    }
  });

  // Đền Anh Đào
  tech("priestess",1,"Lotus Fan",2,"Nine Fading Blossoms",
    "The priestess slips around you. Petals left in her path explode a beat later.",({b,s,d,two,sign,rush,mine,wing})=>{
    for(let j=0;j<(two?3:2);j++){
      const k=(j%2?-1:1)*sign,t=.56+j*.86;
      const hop=rush(t,{bend:k*42,over:48,life:.39,lead:.43,art:"fan",w:12});
      for(const u of [.27,.69])mine(t+.66+u*.28,24,{lead:.51,hp:12,petals:true,
        from:()=>off(mid(hop.from,hop.to,u),hop.a+pi/2,42*k*sin(pi*u))});
    }
    wing(two?3.2:2.31,{r:65,life:.36,arc:4.15,counter:true,dir:-sign});
  });
  tech("samurai",1,"Quickdraw Counter",1,"Double Blood Cut",
    "The swordsman guards the front and counters in the direction you attacked from. Slip behind him to bypass his guard.",({s,b,d,two,sign,run,wing,rush,shot})=>{
    const aim=ang(b,player);
    let riposte=false;
    s.punch=(side,target)=>{
      if(!target||s.age>.89||riposte)return;
      if(cos(ang(b,player)-aim)<-.1)return;
      riposte=true;debris(b,gold);bell();
      rush(s.age+.37,{lead:.36,life:.18,over:56,art:"cut",style:"smash",w:14,counter:true});
      return true;
    };
    s.onBlow=()=>{
      if(s.age<.89&&!riposte){s.punch=s.onBlow=null;s.stopped=true;s.motion=null;s.end=s.age+.22;s.actions.length=0;s.charge=b.windup=0;s.released=true;breakGuard(b,36)}
    };
    run(.89,t=>{
      if(riposte)return;
      s.pose=7;
      bossJoints.key(s,"thrust",aim,-.47+.07*sin(t*6),sign);
    });
    rush(1.39,{lead:.48,life:.21,over:51,w:13,art:"cut",counter:true,when:()=>!riposte});
    if(two){
      wing(2.04,{lead:.41,dir:-sign,arc:4.8,r:73,life:.22});
      shot(2.66,{lead:.34,art:"blade",speed:234,r:12,life:1.1,style:"launch"});
    }
  });
  tech("drummer",1,"Drumbeat Fists",1,"Thunder Roll",
    "Each impact sends out a drum wave. The final beat is delayed in phase II.",({two,sign,s,b,d,run,rush,zone})=>{
    const times=two?[.58,1.29,2.44]:[.69,1.85];
    for(const [j,time]of times.entries()){
      const k=j%2?sign:-sign;
      rush(time,{life:.25,lead:.43,over:-18,bend:two?21*k:0,w:17,reach:134,art:"fist",style:j===times.length-1?"smash":"",hp:12});
      let spot;
      run(time+.65,t=>{
        if(t<time-.28)return;
        if(t>time+.22)spot??=at(b);
        if(s.beat(time+.23))sound(128,.26,.14,"sine",38);
        s.show(()=>lordGlyph(d,b.x+24*k,b.y-20,15,t,g));
      });
      zone(time+.44,{from:()=>spot||b,start:17,end:j===times.length-1?129:87,lead:.16,life:.68,hp:12});
    }
  });

  // Đài Quan Tinh
  tech("lunar",1,"Crescent Spin",1,"Hunting Orbit",
    "Satellites circle the knight as he advances, then shoot out toward your last position.",({s,b,d,run,two,sign,rush,shot,wing})=>{
    rush(.58,{life:.51,bend:39*sign,over:-25,art:"feather",w:14});
    for(let i=0;i<(two?3:2);i++){
      const time=1.73+.54*i,id={};
      let pos;
      run(time,t=>{
        if(t>time)return;
        if(!pos||t<time-.41)pos=off(b,sign*t*3.29+i*TAU/(two?3:2),55+i*11,.83);
        if(t>.58)s.hit(id,near(pos,15),13,pos);
        s.show(()=>{disc(b,55+i*11,d.ink+"73",false,.83);thread(b,pos,t,d.ink+"7f");disc(pos,13,d.ink,true);disc(point(pos.x-3,pos.y-2),11,d.dark,true);gleam(pos.x+4,pos.y-3,4,gold)});
      });
      shot(time,{from:()=>pos,lead:.39,art:"star",r:12,speed:184,life:1.13,counter:i===0});
    }
    if(two)wing(2.3,{arc:3.2,r:68,weapon:"scythe"});
  });
  tech("rabbit",2,"Moon Hammer Duel",2,"Twin Hammer Rebound",
    "Knock the hammer back at the Jade Rabbit when the gold edge flashes. In phase II the rabbit dives after throwing.",({two,shot,jump,zone})=>{
    shot(.78,{art:"mace",r:15,speed:148,life:2.61,counter:true,style:"smash",hp:20});
    if(two){
      jump(1.78,{r:44,height:54,art:"mace",counter:true});
      zone(2.24,{lead:.29,end:146,life:.87,style:"launch"});
    }
  });
  tech("umbra",0,"Gravity Punch",1,"Binary Collapse",
    "The left fist pulls you in and the right sends you flying. In phase II each impact leaves a black hole.",({b,s,d,two,sign,run,rush,wing,mine})=>{
    const nodes=[];
    for(let j=0;j<2;j++){
      const time=.61+j*1.07,k=j?1:-1;
      rush(time,{over:-22,life:.3,bend:k*sign*24,w:14,art:"eclipse",style:k<0?"drag":"smash"});
      wing(time+.69,{lead:.37,r:70,arc:3.87,weapon:"fist",style:k<0?"drag":"smash",counter:j===1});
      run(3.48,(t,dt)=>{
        if(s.beat(time+.3))nodes[j]=at(b);
        const p=nodes[j];if(!p)return;
        if(t<time+.78||two&&t<2.88)force(p,(k<0?1:-1)*48,dt);
        if(!two&&t>time+.88)return;
        s.show(()=>{
          loop("eclipse",p.x,p.y-7,52,t);
          swirl(p.x,p.y,30,k*t*6,5,7,d,.8);
        });
      });
      if(two)mine(3.03+.23*j,52,{lead:.76,from:()=>nodes[j],style:"launch",heavy:true});
    }
  });
  return {start,tick,draw,foreground,pose,hud,counter,rewards};
})();
