// A performance belongs to the active ultimate, including the held damage.
// No callbacks survive a restart, travel to another room or a transformation.
const firstStroke={
 D:["Charge",.72,1.58,.7,0,4], J:["Leap",1.08,.71,1.3,12,33],
 G:["Gather",1.1,.34,.62,-12,3], V:["Shadowstep",.7,1.16,1.1,22,2,true],
 F:["Flank",.9,1.38,.9,-27,10,true], P:["Pin",1.18,.22,.42,0,1],
 A:["Lift",1.06,.75,1.6,0,17], R:["Feint",.93,1.34,.78,12,6]
};
const returnStroke={
 R:["Drag Back",.92,1.5,.7,-19,12,true], H:["Suspend",1.11,.48,1.83,0,14],
 S:["Crash",1.14,.81,.38,0,31], C:["Constrict",1.06,.2,.55,8,4],
 W:["Whirl",1.12,1.4,1.25,-28,12,true], B:["Rebound",.75,1.66,1.51,11,7,true],
 X:["Cross Strike",.68,1.2,1,20,3,true], L:["Pierce",.78,1.97,.72,0,5]
};
// Caption, hit times in seconds, capture radius, striking radius, finishing
// vault height. The last value on a route is the exit, after the final hit.
const finalMotion={
 rail:["Accelerate",[.12,.22,.29,.34],43,38,3],
 slam:["Ground Slam",[.18,.48],68,69,34],
 ladder:["Climb",[.1,.22,.35,.52],44,39,28],
 mine:["Minefield",[.11,.3,.48,.63],50,46,9],
 ring:["Encircle",[.21,.35,.47,.56],90,35,14],
 jaws:["Clamp",[.23,.51],59,48,8],
 fault:["Earthsplitter",[.11,.2,.28,.43],58,48,27],
 hunt:["Track",[.13,.34,.53],109,52,4],
 swarm:["Surround",[.12,.22,.29,.36,.42,.5],115,29,12],
 nova:["Flare",[.12,.46],114,84,36],
 prison:["Jailbreak",[.14,.29,.55],68,48,3],
 tide:["Backwash",[.17,.31,.52],85,55,17],
 sling:["Hurl",[.26,.47],76,50,12],
 vortex:["Implode",[.12,.28,.45,.58],102,48,5],
 volley:["Volley",[.1,.18,.27,.36,.47],78,32,11],
 cross:["Crosscut",[.16,.32,.52],55,51,20],
 spiral:["Updraft",[.14,.25,.36,.47,.61],69,45,23],
 ricochet:["Bounce",[.19,.36,.5,.62],65,42,8],
 pendulum:["Swerve",[.2,.44,.64],81,53,7],
 divide:["Tear Apart",[.16,.33,.52],92,45,19],
 recall:["Rewind",[.19,.37,.6],63,47,9],
 bloom:["Bloom",[.16,.43,.56],77,52,24],
 rain:["Downpour",[.14,.23,.32,.41,.57],95,36,29],
 gates:["Warp",[.21,.42,.63],60,49,3],
 crush:["Crush",[.18,.44],88,67,15],
 wheel:["Sawstorm",[.12,.21,.3,.39,.48,.57],85,39,14]
};
function scoreStrangePair(){
  const deck=new Set(),choreography=new Set(),origins=new Map(styles.map(row=>[row[0],row]));
  for(const [carrier,lines] of Object.entries(strangeScores)){
    const source=relicArts[Object.keys(curios).indexOf(carrier)];
    for(const row of lines.trim().split("\n")){
      const [mate,code,route,...name]=row.split(" ");
      const path=route.replace("*",""),swap=route.endsWith("*");
      const [main,other]=swap?[mate,carrier]:[carrier,mate];
      const [a,b]=code,first=firstStroke[a],middle=returnStroke[b],last=finalMotion[path];
      if(!first||!middle||!last||!origins.has(mate)||!curios[main])throw Error("Bad ultimate: "+row);
      const title=name.join(" "),key=pairCode(carrier,mate);
      const parts="JDVF".includes(a)?[other,main,other]:[main,other,main];
      registerPair(mate,carrier,title,parts.map((type,i)=>origins.get(type)[i+1]).join(" "));
      const pair=fusionBook.get(key);
      pair.score={main,other,a,b,path,first,middle,last,labels:[first[0],middle[0],last[0]]};
      if(deck.has(title))throw Error("Repeated title "+title);
      if(choreography.has(code+path))throw Error("Repeated move sequence "+title);
      choreography.add(code+path);deck.add(title);
      const beats=parts.map((type,k)=>{
        const act=relicActs[styles.indexOf(origins.get(type))].split(" ")[k];
        return {act,duration:k===2?.8+last[1].at(-1)*.4:k?middle[1]*.58:first[1]*.54,at:hitCue[act]??.45};
      });
      const opening=({D:"flash",A:"iris",P:"shutter",G:"iris",R:"split",F:"slash",V:"split",J:"slash"})[a];
      reels.set(key,{id:reels.size,opening,face:styles.indexOf(origins.get(mate))%7,finish:source[3],beats,intro:motionReduced?.21:.36});
    }
  }
  if(fusionBook.size!==styles.length*(styles.length+1)/2||fusionBook.size!==reels.size)throw Error("Incomplete pair book");
}
scoreStrangePair();
const pointOf=t=>({x:t.x,y:t.y});
function startStrange(u){
  const s=u.pair.score;
  if(!s)return;
  const types=new Set([s.main,s.other]),has=t=>types.has(t);
  const roll=has("dice")?1+Math.floor(Math.random()*6):0;
  const times=s.last[1].slice();
  if(roll){
    const end=times.at(-1),n=2+roll;
    times.length=0;
    for(let i=0;i<n;i++)times.push(end*(i+1)/n);
  }
  u.act={...s,has,roll,times,stops:[],marks:[],trail:[],hits:[],seen:new Map(),start:pointOf(u.focus),
         c:gloves[s.main].color,d:gloves[s.other].color,echo:s.main===s.other,elapsed:0,index:0};
}
function strangeBeat(u,beat){
  const s=u.act;
  if(!s)return beat;
  const final=u.index===u.form.beats.length-1;
  const move=beat.phase===0?s.first:s.middle;
  const jump=final?s.last[4]:move[5];
  const turn=final?oneOf(s.path,"recall divide gates pendulum sling jaws cross spiral"):move[6];
  const lift=move===returnStroke.H||move===firstStroke.A;
  // Keep a school's authored juggling and floor-contact keys.
  return {...beat,pace:beat.pace*(final?1.07:move[1]),flip:beat.flip||!!turn,
    carry:final?beat.carry:Math.min(72,beat.carry*move[2]),height:final?beat.height:Math.min(77,beat.height*move[3]),
    hold:beat.hold||(!final&&lift&&u.hero!==5?27:0),
    arc:(beat.arc||0)+(final?(turn?-17:0):move[4]),
    jump:beat.plant?0:Math.max(beat.jump||0,jump)};
}
function strangeArea(u,k,t){
  const s=u.act;
  if(t===u.focus)return true;
  const r=distance(t,u.focus),dx=t.x-u.focus.x,dy=t.y-u.focus.y;
  const side=Math.abs(dx*u.dy-dy*u.dx),along=dx*u.dx+dy*u.dy;
  if(!k.fin){
    const sweeping=u.step===0?s.a==="G":s.b==="W"||s.b==="C";
    return sweeping?r<154:s.b==="L"&&u.step===1?r<59||side<48&&along>0&&along<220:r<78;
  }
  if(r<85||s.has("voodoo")&&s.seen.has(t))return true;
  if(s.has("kraken")||s.has("magnet")||s.has("gravity"))return r<163;
  switch(s.path){
    case "rail":case "fault":case "mine":return side<s.last[2]*1.4&&along> -44&&along<245;
    case "cross":return r<162&&Math.abs(side-Math.abs(along))<42;
    case "divide":return Math.abs(along)<58&&side<172;
    case "tide":return r<183&&along> -54;
    default:return r<s.last[2]*1.4;
  }
}
function strangePull(u){
  const s=u.act;
  return u.step===0?s.a==="G"||s.has("hook")||s.has("voodoo"):s.b==="C"||s.b==="W"||s.has("kraken")||s.has("magnet");
}
function strangeContact(u,k){
  const s=u.act;
  if(!s||k.link)return;
  soundGlove(k.fin?s.main:k.type,k.fin?1:.68);
  const mark={...pointOf(u.focus),age:u.age,z:elevation(u.focus),sign:k.sign};
  s.marks.push(mark);
  for(const t of k.targets)if(!s.seen.has(t))s.seen.set(t,pointOf(t));
  if(!k.fin){
    if(s.has("hourglass")||s.has("fuse"))s.stops.push(mark);
    return;
  }
  s.origin=mark;s.theta=Math.atan2(k.dy,k.dx);s.time=u.age;
  s.final=k;s.timeEnd=s.times.at(-1);
  s.crowd=k.targets.filter(a=>a!==u.focus&&a.hp>0&&!a.pendingDefeat);
  s.strikes=new Map();
  s.others=activeEnemies().filter(t=>t!==u.focus&&!t.pendingDefeat);
  s.history=s.marks.slice().reverse();
  for(const [j,t] of k.targets.entries()){
    if(t.hp<=0||!t.kick)continue;
    s.strikes.set(t,{...pointOf(t),z:elevation(t),j,dx:t.kick.dx,dy:t.kick.dy});
    t.kick.score=s;
    Object.assign(t.kick,{t:0,duration:s.timeEnd+.155,drop:0,hold:0,slam:false});
  }
  if(s.has("dice"))status(u.pair.title+" · Roll "+s.roll+" · "+s.times.length+" hits");
  setLabel($("#finishStep"),s.roll?"Rolled "+s.roll+" · "+s.times.length+" hits":s.labels.join(" → "));
}

// Track the victim in local forward / side / elevation coordinates. A
// piecewise clock puts each bounce exactly on an impact, even for the die.
function strangePosition(s,p,n){
  const j=Math.min(s.times.length-1,Math.floor(p*s.times.length)),q=unit(p*s.times.length-j);
  const turn=Math.sin(TAU*p),swell=Math.sin(Math.PI*p),hop=4*q*(1-q);
  const wave=(j%2?-1:1),end=fanOut(p),x=98*p;
  switch(s.path){
    case "rail":return [155*p*p,0,12*swell+6*hop];
    case "ladder":return [31*p,14*wave*hop,Math.min(86,n*16)+hop*12];
    case "slam":return [34*end+12*turn,0,j===0?53*q:53*(1-q*q)];
    case "mine":return [x+14*p,wave*14*hop,25*hop];
    case "ring":return [33*turn,26*(1-Math.cos(TAU*p)),14*hop];
    case "jaws":return [17*turn,0,31*swell];
    case "fault":return [104*p,16*Math.sin(3*Math.PI*p),hop*(8+j*6)];
    case "hunt":return [68*end,24*Math.sin(n*Math.PI*.71),22*hop];
    case "swarm":return [18*end+wave*14*hop,12*Math.sin(n*2),11+11*hop];
    case "nova":return [12*swell,0,68*Math.sin(Math.PI*p)**2];
    case "prison":return [4*turn,3*turn,22*swell+6*hop];
    case "tide":return [151*p-36*swell,31*turn,32*hop];
    case "sling":return [28*turn+121*p**5,45*swell,54*swell];
    case "vortex":return [62*swell*Math.sin(2*TAU*p),36*swell*Math.cos(2*TAU*p),26*swell];
    case "volley":return [85*p,8*wave*hop,18*swell+4*hop];
    case "cross":return [47*Math.sin(2*TAU*p),29*turn,18*hop];
    case "spiral":return [38*turn,25*(1-Math.cos(TAU*p)),79*p+9*hop];
    case "ricochet":return [100*p,25*Math.sin(n*2),hop*(63-31*p)];
    case "pendulum":return [18*Math.sin(3*Math.PI*p),62*Math.sin(2.5*Math.PI*p),12+37*turn*turn];
    case "divide":return [35*p,-61*smooth(p),21*hop];
    case "recall":return [0,0,18*hop];
    case "bloom":return [12*turn,14*swell,57*p*p+8*hop];
    case "rain":return [29*p,11*turn,6*hop];
    case "gates":return [36*turn,48*Math.sin(n*2.4),18+23*hop];
    case "crush":return [21*swell,0,23*swell];
    case "wheel":return [82*p,13*Math.sin(2*TAU*p),42*Math.sin(Math.PI*p)**2];
  }
}
function strangeClock(s,time){
  const j=s.times.findIndex(t=>time<t);
  if(j===-1)return s.times.length;
  return j+phase(time,s.times[j-1]||0,s.times[j]);
}
function rideStrange(t,f){
  const s=f.score,entry=s.strikes.get(t);
  const time=Math.max(0,ultimate.age-s.time),n=strangeClock(s,time),p=n/s.times.length;
  const extra=phase(time,s.timeEnd,s.timeEnd+.155),tail=fanOut(extra);
  const boss=t.kind==="boss",mass=boss?.55:t.kind==="brute"?.8:1;
  const anchor=s.origin,j=entry.j;
  let [a,b,h]=strangePosition(s,p,n);
  const ang=s.theta;
  let x=entry.x,y=entry.y;
  const gather=s.has("kraken")||s.has("gravity")||s.has("magnet")||oneOf(s.path,"crush vortex bloom jaws");
  if(t!==ultimate.focus&&gather){
    const q=ramp(p,0,.54);
    x=lerp(x,anchor.x+Math.cos(j*2.4)*15,q);y=lerp(y,anchor.y+Math.sin(j*2.4)*12,q);
    a*=.52;b*=.52;
  }
  if(s.path==="recall"||s.has("hourglass")&&p>.52){
    const history=s.path==="recall";
    const r=history?ramp(p,.26,1):ramp(p,.52,1);
    const q=r*(s.history.length-1),i=Math.floor(q);
    const aa=s.history[i],bb=s.history[i+1]||aa;
    if(t===ultimate.focus){
      x=lerp(aa.x,bb.x,q-i);y=lerp(aa.y,bb.y,q-i);
      if(history)a=47*Math.sin(Math.PI*unit(p/.26));
      else {a*=1-r;b*=1-r}
    }else{
      x=lerp(x,s.seen.get(t).x,r);y=lerp(y,s.seen.get(t).y,r);
      a*=1-r;b*=1-r;
    }
  }
  if(s.has("slime"))h=Math.max(h,46*Math.sin(Math.PI*(n%1)));
  if(s.has("maw")){a*=.77;b*=.73;h+=16*Math.sin(p*Math.PI)}
  if(s.has("magnet")&&s.path!=="divide")a+=21*Math.sin(TAU*p);
  if(s.has("mirror")&&s.path!=="gates")b+=22*Math.sin(n*Math.PI);
  if(s.has("saw"))h+=5*Math.abs(Math.sin(TAU*n));
  if(s.has("voodoo"))h+=21*Math.sin(Math.PI*p);
  if(s.has("kraken"))b+=22*Math.sin(TAU*p);
  if(s.has("wraith"))a+=15*Math.sin(TAU*n*.5);
  if(s.has("thorn"))a*=.66;
  if(t!==ultimate.focus&&s.path==="divide")b*=j%2?-1:1;
  const push=s.has("thorn")||s.path==="prison"?5:s.has("magnet")?72:s.has("rocket")?82:38;
  const destX=x+mass*(a*Math.cos(ang)-b*Math.sin(ang)+tail*entry.dx*push);
  const destY=y+mass*(a*Math.sin(ang)+b*Math.cos(ang)+tail*entry.dy*push);
  const prevX=t.x,prevY=t.y;
  const collide=position(t,destX,destY);
  f.t=time;
  f.z=(entry.z*(1-fanOut(p*2))+h*mass)*(1-extra*extra)+10*extra*(1-extra);
  if(collide&&!f.wall){f.wall=true;f.bonk=time;burst(t.x,t.y-f.z-11,f.ink,9,65)}
  if(Math.abs(t.x-prevX)>.7)f.sign=Math.sign(t.x-prevX);
  if(t===ultimate.focus&&(Math.abs(prevX-t.x)+Math.abs(prevY-t.y)>1||time-(s.trail.at(-1)?.time||0)>.039)){
    s.trail.push({x:t.x,y:t.y-f.z-12,time});
    if(s.trail.length>24)s.trail.shift();
  }
  if(extra>=1&&time>f.duration+.06)t.kick=null;
}
function strangeSplash(s,u,j){
  const t=u.focus,hit={x:t.x,y:t.y,z:elevation(t),j,at:u.age};
  const last=j===s.times.length-1;
  s.hits.push(hit);
  const tint=(j%2?s.c:s.d);
  const c=s.path,count=s.times.length,range=s.last[3]+(s.echo?12:0);
  const nearby=s.others.filter(e=>e.hp>0&&!e.pendingDefeat&&!e.rite&&clearLine(room,t.x,t.y,e.x,e.y));
  const extraVictim=nearby.filter(e=>distance(e,t)<181)[j%Math.max(1,nearby.length)];
  if(extraVictim&&(s.has("slime")||s.has("spark")||s.has("wraith")||oneOf(c,"hunt swarm volley")))hit.link=pointOf(extraVictim);
  const budget=Math.round(s.saved*(j+1)/count)-Math.round(s.saved*j/count);
  if(t.hp>0){
    const amount=last?budget+s.held:Math.min(Math.max(t.hp-1,0),budget);
    s.held+=budget-amount;
    if(amount>0){hurtEnemy(t,amount,tint);u.damage+=amount}
  }
  for(const e of nearby){
    const linked=s.has("voodoo")&&s.seen.has(e);
    if(!linked&&!(hit.link&&e===extraVictim)&&distance(e,t)>range)continue;
    if(s.seen.has(e)&&!linked&&!last&&e!==extraVictim)continue;
    const power=linked?24/count:last?15:10;
    hurtEnemy(e,Math.round(power*u.weight),tint,false);
    if(!e.hp||e.rite)continue;
    if(!e.kick){
      const [dx,dy]=norm(e.x-t.x,e.y-t.y);
      recoil(e,dx,dy,last?168:72,last?21:6,.37);
    }
    if(s.has("thorn")){stunEnemy(e,1);e.venom=2.1}
    if(s.has("ember"))ignite(e,4);
  }
  if(t.hp&&!t.rite){
    if(s.has("saw")||s.has("quake"))breakGuard(t,Math.ceil(19/count));
    if(s.has("frost")&&!last){t.chill=2;t.chillTime=2;t.frozen=.47}
    if(s.has("maw")&&last)player.hp=Math.min(player.maxHp,player.hp+4);
    if(s.has("thorn")&&last){t.venom=2.2;stunEnemy(t,1.1)}
  }
  if(s.has("mirror")&&!j){player.reflect=.94;player.reflectPower=22}
  if(last&&s.has("solar"))player.hp=Math.min(player.maxHp,player.hp+3);
  if(last&&s.has("frost")){t.chill=t.chillTime=t.frozen=0}
  if(last&&s.has("maw")&&!t.hp)player.hp=Math.min(player.maxHp,player.hp+7);
  if(last&&s.has("phoenix"))player.invulnerable=Math.max(player.invulnerable,.81);
  const cx=t.x,cy=t.y-hit.z-9;
  burst(cx,cy,tint,last?17:6,last?104:54);
  const heavy=last||s.has("fuse");
  if(heavy||s.path==="slam"||s.path==="fault")bloomAt(cx,cy,affinity(j%2?s.main:s.other),last?148:67,tint,last?3:1);
  if(last){
    heavySound(true,1.21);thunderSound(.81);
    sound(114,.41,.085,"sine",34);
    hitStop=motionReduced?.016:.078;
  }else{
    sound((s.has("saw")?174:294)*2**(j/9),.14,.052,s.has("saw")?"sawtooth":"triangle",67);
    if(heavy||s.has("slime")){heavySound(false,.62);hitStop=motionReduced?0:.023}
  }
  if(!motionReduced)camKick={life:.132,dx:Math.cos(s.theta+j*.63),dy:Math.sin(s.theta+j*.63),power:last?6:heavy?3.8:1.9};
}
function tickStrange(u){
  const s=u.act;
  if(!s?.final)return;
  s.elapsed=u.age-s.time;
  while(s.index<s.times.length&&s.elapsed>=s.times[s.index]){
    strangeSplash(s,u,s.index++);
  }
}
// A school still owns its final physical strike. The two gloves choose
// the approach, side change, launcher and optional linking blow.
function strangeForm(hero,pair){
  const form=schoolSupers[hero],s=pair.score;
  if(!s)return form;
  const beats=form.beats.map(b=>({...b}));
  const {a,b,path,main,other}=s;
  const plunge=oneOf(path,"fault slam crush jaws bloom rain prison");
  const high=oneOf(path,"ladder spiral nova");
  const first={
    D:[0,0,1,2,0,0],J:[2,2,2,2,1,0],G:[1,1,0,0,0,0],V:[0,2,0,1,2,0],
    F:[1,0,1,1,1,0],P:[0,1,2,0,1,0],A:[2,2,0,2,2,0],R:[3,1,1,0,0,0]
  }[a][hero];
  const second={
    R:[1,0,0,1,2,1],H:[2,2,0,2,2,0],S:[0,1,2,2,1,1],C:[0,0,1,0,0,0],
    W:[3,1,1,1,0,1],B:[1,2,0,2,1,0],X:[0,0,1,0,2,1],L:[2,2,1,2,0,0]
  }[b][hero];
  const change=(beat,move)=>{
    const style=[[0,0,1,0],[0,2,1],[0,0,2,0],[0,0,1],[0,2,1],[1,0,2]][hero][move];
    Object.assign(beat,{move,style,name:schools[hero].attacks[move]?.label||beat.name,plant:hero===2&&move===2});
  };
  if(beats[0].move!==first)change(beats[0],first);
  const mid=beats.find(v=>v.phase===1);
  if(mid.move!==second)change(mid,second);
  if(hero===0){
    change(beats.at(-2),plunge?2:high?0:1);
    if(high)change(beats.at(-1),2);
    if(plunge)change(beats.at(-1),0);
  }
  if(hero===1&&plunge)change(beats.at(-1),1);
  if(hero===2&&plunge)change(beats.at(-1),2);
  if(hero===3&&high)change(beats.at(-1),1);
  if(hero===4&&b!=="H")change(mid,2);
  // Fast doubles and staggered rejoinders share the damage of a phase.
  const flurry=oneOf(main,"saw wraith")||oneOf(other,"tiger spark")||main===other;
  if(flurry||b==="X"){
    const i=beats.indexOf(mid);
    const step={...mid,flip:!mid.flip,pace:.137,carry:14,height:11,arc:12,lean:0};
    change(step,[[0,1],[0,1],[0,1],[0,1],[0,2],[0,1]][hero][second===0?1:0]);
    beats.splice(i,0,step);
  }else if(hero===0&&oneOf(main,"hourglass maw magnet"))beats.splice(-2,1);
  if(hero===5)for(let i=0;i<beats.length-1;i++)beats[i].hold=Math.max(51,beats[i].hold||0);
  return {...form,beats,summary:beats.map(b=>b.name).join(" → ")};
}

