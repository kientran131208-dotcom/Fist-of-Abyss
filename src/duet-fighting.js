// The second confirmed input is the first contact of a short physical form.
// The two follow-throughs are not button presses. They never re-enter the
// glove/status/skill/rage pipeline and do not consume the third school input.
const duetFighting=(()=>{
  // Drive, lift, sweep, trap, chase and crush. Each digit is an attack in
  // that school's measured strike sheet. 3 is Muay's spin or Baji's palms.
  const lines=[
    ["102","021","213","120","012","203"],
    ["012","102","201","021","210","120"],
    ["013","201","102","210","012","123"],
    ["102","210","021","120","201","012"],
    ["012","102","210","120","201","021"],
    ["012","012","102","102","012","012"]
  ];
  const weights=[
    [.205,.218],[.207,.216],[.243,.26],[.17,.196],[.217,.236],[.188,.237]
  ];
  const groups=[
    ["rocket","shark","saw","spark"],["launch","phoenix","slime","kraken"],
    ["frost","mirror","solar","thorn"],["hook","gravity","magnet","voodoo"],
    ["tiger","wraith","hourglass","dice"],["quake","fuse","maw","ember"]
  ];
  const group=new Map(groups.flatMap((row,i)=>row.map(key=>[key,i])));
  function form(hero,route){
    const {a,b,key}=route;
    let groupId=group.get(b);
    // A twin pair changes stance on the other opening hand. Two gloves
    // from the same family use the inverse footwork in the reverse order.
    const invert=a===b?key.endsWith("*"):groupId===group.get(a)&&groups[groupId].indexOf(a)>groups[groupId].indexOf(b);
    if(invert)groupId=(groupId+3)%6;
    const moves=Array.from(lines[hero][groupId],Number);
    const names=moves.map(m=>schools[hero].attacks[m]?.label||"Twin palms");
    const [first,second]=weights[hero];
    const curve=groupId===1||groupId===2;
    const times=[0,first+(curve?.015:0),first+second+(groupId===5?.025:0)];
    return {hero,group:groupId,moves,names,times};
  }
  const live=t=>!!t&&t.hp>0&&!t.pendingDefeat&&!t.rite;
  const visible=t=>live(t)&&clearLine(room,player.x,player.y,t.x,t.y,2);
  const usable=p=>freeRun(player,p)&&legalFoot(p.x,p.y);
  const handAt=(s,i)=>i===1?s.first:s.last;
  const get=()=>player?.form?.duet;
  const busy=()=>!!get()&&!get().released;
  function clear(){
    if(!get())return;
    player.form.duet=null;
    player.form.anim=null;
    player.anim=0;
  }
  function prepare(w){
    const a=gloveLinks.primed;
    if(!a||a.side===w.side||a.type!==player[a.side]||!w.target||a.left<w.delay)return;
    const route=gloveLinks.describe(a.type,player[w.side],a.side);
    const plan=form(player.hero,route);
    // If this input finishes a three-key school technique, honour its pose.
    if(w.path)plan.moves[0]=w.move;
    else{
      if(schools[player.hero].attacks[plan.moves[0]].delay>a.left)return;
      w.move=plan.moves[0];w.profile=schools[player.hero].attacks[w.move];
      w.delay=w.time=Math.max(w.delay,w.profile.delay);
      w.duration=w.profile.duration;
    }
    w.duet=plan;
    w.start={x:player.x,y:player.y};
  }
  const grip=(id,m)=>strikeFrames[id][m*3+1].contact;
  function height(t,id,m){
    if(id===2&&m===2)return 0;
    const low=id===1&&m===1||id===5&&m===2||id===4&&m===1;
    return contactHeight(t,low?2:0);
  }
  function aim(t,id,m,sign){
    const tip=grip(id,m);
    const plant=id===2&&m===2;
    const h=height(t,id,m);
    const reach=clamp(tip.x+t.radius*.38,13,35);
    const x=t.x-sign*reach;
    const y=t.y+(plant?0:clamp(-tip.y-h,-6,10));
    return {x,y};
  }
  function slide(p,cap){
    if(player.rooted>0||player.tide)return;
    const len=distance(p,player);
    if(!len)return;
    const amount=Math.min(cap,len)/len;
    const dest={x:lerp(player.x,p.x,amount),y:lerp(player.y,p.y,amount)};
    if(!usable(dest))return;
    position(player,dest.x,dest.y);
    player.stride+=len*amount;
  }
  // Start closing the distance during the accepted input's wind-up. An
  // out-of-range press still uses ordinary acquisition and can still miss.
  function enter(w,p,dt){
    if(!w.duet||!visible(w.target))return;
    const {hero:id}=w.duet,t=w.target;
    const goal=aim(t,id,w.move,w.sign);
    const travel=distance(w.start,goal);
    const amount=smooth(p);
    const lean=id===1?7:id===3?4:0;
    const p1={x:lerp(w.start.x,goal.x,amount),y:lerp(w.start.y,goal.y,amount)+
      lean*(w.side==="left"?1:-1)*Math.sin(p*Math.PI)};
    if(travel<=61&&usable(goal))slide(p1,dt*528);
  }
  function findTarget(s,prior){
    if(visible(prior)&&distance(player,prior)<=79)return prior;
    // Only take another opponent already in this exchange, never a distant
    // enemy on the far side of a room or behind a column.
    return around(player,52).filter(t=>visible(t)&&distance(t,s.lastPoint)<54)
      .sort((a,b)=>distance(a,player)-distance(b,player))[0];
  }
  function liftVictim(s,t,high){
    if(!live(t)||t.kind==="boss"||t.frozen||t.bowling||t.reel)return;
    const h=high?34:19;
    if(!t.air||elevation(t)<h*.48)toss(t,h,high?.52:.37,s.color);
  }
  function start(route,first,t,w,hit){
    if(!w?.duet||!player.form||currentRite()||ultimate||player.dashTime||player.active)return;
    const id=player.hero;
    const s={...w.duet,first:first.side,last:w.side,target:t,hit,route,
      index:0,age:0,sign:w.sign,color:fighters[id].color,
      lastPoint:{x:t.x,y:t.y},lift:elevation(player),drive:w.drive,contacts:1,released:false};
    const foe=findTarget(s,t);
    // Keep the normal finishing pose if that punch already cleared the room.
    if(!foe)return;
    player.form.duet=s;
    player.air=player.flight=null;
    player.form.anim=null;
    player.moving=false;
    s.target=foe;
    if(foe===t){
      if(id===5)liftVictim(s,t,true);
      if(id===0&&s.moves[0]===2)liftVictim(s,t,false);
    }
    adjust(s,t);
    return s;
  }
  function adjust(s,t){
    const move=s.moves[s.index],tip=grip(s.hero,move),h=height(t,s.hero,move);
    s.drive=clamp((t.x-player.x)*s.sign-t.radius*.35-tip.x,-3,6);
    s.lift=clamp(player.y-t.y+elevation(t)+h+tip.y,0,Math.max(0,player.y-36));
    s.baseLift=s.lift;
  }
  function wind(s){
    const {hero:id,index:i}=s,j=i+1;
    const t=findTarget(s,s.target);
    if(!t){clear();return}
    s.target=t;
    const turn=id===3||id===1&&j===2&&s.group!==5;
    const sign=t.x<player.x?-1:1;
    const target=aim(t,id,s.moves[j],-sign);
    const flip=turn&&!player.rooted&&distance(target,player)<66&&usable(target);
    const face=flip?-sign:sign;
    const start={x:player.x,y:player.y},z=s.lift;
    const side=(s.first==="left"?1:-1)*(j===1?1:-1);
    let arc=0,jump=0;
    if(id===0)jump=[2,5,13,14][s.moves[j]];
    if(id===1)arc=side*(flip?19:12);
    if(id===2)jump=s.moves[j]===2?7:0;
    if(id===3){arc=side*9;jump=flip?9:4}
    if(id===4)jump=s.moves[j]===1?16:4;
    if(id===5)jump=j===1?9:14;
    s.wind={j,start,face,flip,z,arc,jump,from:s.age,until:s.times[j],move:s.moves[j],p:0};
  }
  function travel(s,dt){
    const k=s.wind,{hero:id,target:t}=s;
    const p=k.p=unit((s.age-k.from)/(k.until-k.from));
    const advance=id===2?ramp(p,.21,1):id===3?ramp(p,.04,.87):smooth(p);
    const arc=Math.sin(Math.PI*advance);
    // A rewind or grappling pull can swap sides halfway through a strike.
    if(!k.flip&&(t.x-player.x)*k.face < -6)k.face*=-1;
    let end=aim(t,id,k.move,k.face);
    // A moving victim can take the intended crossing behind cover.
    // Fall back to the near side and let the range check decide contact.
    if(k.flip&&!usable(end)){
      k.flip=false;k.face=t.x<player.x?-1:1;
      end=aim(t,id,k.move,k.face);k.arc=0;
    }
    // Load on the rear foot before driving the knee, shoulder or palm.
    const load=(id===2?6:id===0?4:id===4?3:0)*Math.sin(Math.PI*unit(p/.75));
    const goal={x:lerp(k.start.x,end.x,advance)-k.face*load,y:lerp(k.start.y,end.y,advance)+k.arc*arc};
    if(!usable(goal)){goal.y-=k.arc*arc;goal.x+=k.face*load}
    if(!motionReduced&&(k.flip||id===5||k.jump>10)&&p>.16&&p<.88&&
        (!s.echo||distance(s.echo,player)>9)){
      s.echo={x:player.x,y:player.y};
      ghosts.push({kind:"player",state:pose(s),x:player.x,y:player.y-s.lift,left:player.left,right:player.right,life:.102});
    }
    slide(goal,dt*(id===3?1000:id===1?815:602));
    // Accelerate the last part of the victim's arc. The existing fall
    // integrator will still finish it if the player cancels the finisher.
    if(k.j===2&&(id===5||id===4&&k.move===1)&&p>.48&&!k.falling&&
       t.air&&t.kind!=="boss"&&!t.frozen&&distance(t,player)<43&&visible(t)){
      const time=Math.max(.02,k.until-s.age);
      t.air={height:elevation(t),total:2*time,time,color:s.color};
      k.falling=true;
    }
    const tip=grip(id,k.move);
    const z=Math.max(0,player.y-t.y+height(t,id,k.move)+tip.y+elevation(t));
    s.lift=clamp(lerp(k.z,z,advance)+k.jump*arc,0,Math.max(0,player.y-36));
    s.drive=-Math.sin(Math.PI*p)*(id===2?3:1);
    s.sign=k.face;
    player.facing=k.face;
    [player.fx,player.fy]=norm(t.x-player.x||.001,t.y-player.y);
  }
  function land(s){
    const {hero:id,target:t,wind:k}=s;
    const fin=k.j===2;
    const m=k.move;
    const sign=k.face,tip=grip(id,m);
    const reach=(t.x-player.x)*sign;
    const ground=id===2&&m===2;
    if(!visible(t)||Math.abs(player.y-t.y)>23||distance(player,t)>49||
       (!ground&&(reach< -1||Math.abs(reach-tip.x)>t.radius+10))){
      clear();return;
    }
    s.index=k.j;s.wind=null;s.echo=null;s.contacts++;
    s.lastPoint={x:t.x,y:t.y};
    adjust(s,t);
    const heavy=fin||id===2;
    const [ax,ay]=norm(t.x-player.x||sign,t.y-player.y);
    const point=limbPoint(player,pose(s));
    const vulnerable=t.kind!=="boss"&&!t.frozen&&!t.pendingDefeat;
    const canMove=vulnerable&&!t.reel&&!t.bowling;
    const color=gloves[player[handAt(s,s.index)]].color;
    if((id===0||id===4)&&m===2)liftVictim(s,t,false);
    if(!fin){
      if(id===5)liftVictim(s,t,true);
      if(id===4&&m===0&&canMove){
        t.reel={x:player.x,y:player.y,stop:14,time:.14};t.vx=t.vy=0;
      }
    }
    const slam=fin&&(id===5||id===4&&m===1);
    if(slam&&vulnerable&&t.air){
      // Settle any fractional frame still left in the fall.
      const z=elevation(t);
      t.air=null;t.landing=.17;
      s.baseLift=s.lift=Math.max(0,s.lift-z);
    }
    if(canMove&&!t.reel){
      const speed=fin?[148,94,169,92,78,91][id]:id===2?97:54;
      if(!t.air&&!slam)recoil(t,ax,ay,speed);
      else if(!t.reel){t.vx=ax*speed*.48;t.vy=ay*speed*.48}
    }
    if(vulnerable)stunEnemy(t,fin?(id===1?.38:.2):.16);
    if(id===2){t.crack=Math.max(t.crack||0,1.1);breakGuard(t,fin?7:3)}
    if(id===3&&fin&&k.flip)breakGuard(t,3);
    if(id===0&&m===0)breakGuard(t,3);
    if(id===4&&fin&&t.hp<=t.maxHp*.5)player.hp=Math.min(player.maxHp,player.hp+2);
    if(id===5&&fin)breakGuard(t,5);
    // These are extra contacts, not extra primary attacks.
    s.hit(t,fin?4:2,true);
    if(currentRite()||get()!==s)return;
    if(t.hp)enemyHit(t,ax,ay,heavy);
    if(id===1&&m===1||ground||slam||id===0&&m===3){
      for(const e of around(t,ground?38:31).filter(e=>e!==t&&live(e)).slice(0,3)){
        s.hit(e,3,true);
        if(currentRite()||get()!==s)return;
        if(live(e)&&!e.bowling&&!e.reel&&!e.frozen&&e.kind!=="boss"){
          const [x,y]=norm(e.x-t.x||sign,e.y-t.y);
          recoil(e,x,y,75,id===1?7:0);stunEnemy(e,.22);
        }
      }
    }
    if(ground||slam){
      ripples.push({x:t.x,y:t.y,life:.21,total:.21,radius:34,color:s.color});
    }
    const x=ground?t.x:point.x,y=ground||slam?t.y-6:point.y;
    visual("hit",x,y,.148,{dx:ax,dy:ay,color,heavy:false});
    burst(x,y,color,heavy?4:2,47);
    heavySound(heavy,heavy?.65:.38);
    camKick={life:.1,dx:ground||slam?0:ax,dy:ground||slam?1:ay,power:heavy?2.2:1.1};
    hitStop=Math.max(hitStop,motionReduced?.012:heavy?.042:.024);
    if(fin)s.end=s.age+.147;
  }
  function step(dt){
    const s=get();
    if(!s)return;
    if(player.active||ultimate||currentRite()||player.dashTime||player.hp<=0||room.cleared){
      clear();return;
    }
    s.age+=dt;
    const elapsed=s.age-s.times[s.index];
    if(!s.wind){
      const settle=s.index===2?.15:.11;
      s.lift=s.baseLift*(1-ramp(elapsed,.013,settle)*(s.index<2&&s.hero===5?.13:1));
      if(s.index===2){
        if(elapsed>.05)s.released=true;
        if(s.age>=s.end||s.released&&(player.form.wind||player.moving||player.pursuit))clear();
        return;
      }
      if(elapsed<(s.hero===2?.074:s.hero===3?.045:.06))return;
      wind(s);
      if(!s.wind)return;
    }
    if(!live(s.target)){
      const t=findTarget(s,null);
      if(!t||s.wind.p>.66){clear();return}
      s.target=t;
      s.wind.face=t.x>=player.x?1:-1;
      s.wind.flip=false;
    }
    travel(s,dt);
    if(s.wind.p>=1)land(s);
  }
  function pose(s=get()){
    const {hero:id,index:i,sign,wind:k}=s;
    const m=k?k.move:s.moves[i],j=k?k.j:i;
    const side=handAt(s,j),fist=!!schools[id].attacks[m]?.fist||id===2&&m===3;
    let frame,extend=false,tilt=0;
    if(k){
      const p=k.p;
      frame=chamber(id,m,p,k.until-k.from);
      if(id===1)tilt=(k.arc>0?1:-1)*Math.sin(Math.PI*p)*.15;
      if(id===5&&k.z>8&&p<.43)frame=transitionFrames[5][m===2?4:2];
      if(id===0&&m===3&&p<.29)frame=strikeFrames[id][9];
    }else{
      const age=s.age-s.times[i];
      const hold=i===2?.073:id===2?.054:.04;
      extend=age<hold;
      frame=extend?strikeFrames[id][m*3+1]:withdraw(id,m,phase(age,hold,i===2?.146:.08));
    }
    return {pose:frame,side,dx:sign,dy:0,mirror:sign<0,reachHand:fist,punch:fist&&extend,tilt,lift:0,drive:s.drive};
  }
  function draw(){
    const s=get();
    if(!s||s.hero!==3||motionReduced)return;
    const k=s.wind;
    if(!k?.flip)return;
    const x=k.start.x,y=k.start.y;
    const state=pose(s);
    state.mirror=!state.mirror;state.dx*=-1;state.shade=true;
    ctx.save();
    ctx.globalAlpha=.5*Math.sin(k.p*Math.PI);
    drawHero({x,y:y-k.z,left:player.left,right:player.right},state,true);
    ctx.restore();
  }
  return {form,prepare,enter,start,step,pose,draw,clear,busy,get};
})();
