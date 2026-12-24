// Per-opponent short term memory. Observe completed actions in world space,
// never keyboard state. Nothing from a trial carries over to a new opponent.
const bossBrain=(()=>{
  const memory=b=>b.reads??={x:player.x,y:player.y,vx:0,vy:0,
    swings:0,roll:0,pace:0,ox:0,oy:0};
  function note(b,dt){
    const m=memory(b);
    const x=player.x-m.x,y=player.y-m.y,t=Math.max(.001,dt);
    const blend=1-Math.exp(-t*10);
    const walking=!player.dashTime&&!player.active&&!player.flash&&Math.hypot(x,y)<135*t+1;
    m.vx=lerp(m.vx,walking?x/t:0,blend);m.vy=lerp(m.vy,walking?y/t:0,blend);
    m.x=player.x;m.y=player.y;
    m.roll=Math.max(0,m.roll-t);
    m.swings*=Math.exp(-1.22*t);
    if(player.dashTime>0&&!m.dashing){
      const dot=m.ox*player.dx+m.oy*player.dy;
      m.pace=m.roll>0&&dot>.55?Math.min(m.pace+1,3):1;
      m.ox=player.dx;m.oy=player.dy;m.roll=1.68;
    }
    m.dashing=player.dashTime>0;
    if(player.form?.wind&&m.punch!==player.form.wind){
      m.punch=player.form.wind;m.swings=Math.min(4,m.swings+1);
    }
    if(player.active&&m.active!==player.active){m.active=player.active;m.swings+=1.4}
  }
  function read(b){
    const m=memory(b),gap=distance(b,player);
    const [x,y]=norm(player.x-b.x,player.y-b.y);
    const cross=x*m.vy-y*m.vx,away=x*m.vx+y*m.vy;
    const side=Math.sign(cross)||1;
    let habit="watch";
    if(m.roll>1.23||m.roll>.4&&m.pace>=2)habit="dodge";
    else if(gap<77&&m.swings>1.24)habit="press";
    else if(Math.abs(cross)>40)habit="orbit";
    else if(away>31||gap>117)habit="kite";
    else if(away< -36||gap<47)habit="close";
    return {habit,gap,side,away,cross};
  }
  // Predict once, at the start of a warning. A direction change after the
  // tell beats the prediction. Deliberately cap both reach and lead time.
  function aim(b,amount=1){
    const m=memory(b),lead=amount*(b.phase===2?.31:.23);
    const repeat=m.roll>0&&m.pace>1?15:0;
    const dx=m.vx*lead+repeat*m.ox,dy=m.vy*lead+repeat*m.oy;
    const k=Math.min(1,34/(Math.hypot(dx,dy)||1));
    return {x:clamp(player.x+dx*k,36,414),y:clamp(player.y+dy*k,57,232)};
  }
  const labels={dodge:"Dodge read",press:"Intercept",orbit:"Flank",kite:"Pursuit",close:"Approach",watch:""};
  function prefer(b,deck){
    const d=lordOf(b),h=read(b),special=d.duel.slots[b.phase-1];
    const [inside,outside]=d.routes[b.phase-1];
    const selected=h.habit==="press"||h.habit==="close"?inside:
      h.habit==="orbit"||h.habit==="kite"||h.habit==="dodge"?outside:null;
    if(selected==null||selected===b.previousSpell)return;
    if(deck[0]===special&&(deck.length===2||!b.pattern&&deck[2]===selected))return;
    const i=deck.indexOf(selected);
    if(i>0)[deck[0],deck[i]]=[deck[i],deck[0]];
  }
  function begin(b,s){
    const h=read(b);
    s.read=h;s.hits=0;s.dodged=false;
    s.link=b.follow?.phase===b.phase&&b.follow.until>=b.clock?b.follow.count:1;
    s.response=labels[h.habit];b.follow=null;
  }
  // Plant a foot before the next swing. Heavies close in on pressure,
  // fencers slip to a flank and ranged fighters jump back out of reach.
  // This is computed from the last observed movement, never from future input.
  const bruisers=new Set(["bull","king","tusk","elder","abbot","citadel","clockwork","drummer","umbra"]);
  const ranged=new Set(["queen","yuki","spore","chemist","cobra","lunar","pharaoh"]);
  function footwork(b,h,sign,reach){
    const key=lordOf(b).key;
    const heavy=bruisers.has(key),long=ranged.has(key);
    const m=memory(b),[x,y]=norm(player.x-b.x,player.y-b.y);
    let side=0,drive=0,delay=0;
    switch(h.habit){
      case "press":
        drive=heavy?8:long?-28:-7;
        side=sign*(heavy?6:long?14:32);
        break;
      case "dodge":
        delay=m.pace>=2?.19:.09;
        drive=clamp(h.gap-reach*.69,0,31);side=clamp((x*m.oy-y*m.ox)*37,-26,26);
        break;
      case "orbit":side=h.side*(heavy?18:34);drive=clamp(h.gap-reach*.67,-7,30);break;
      case "kite":drive=Math.min(h.gap*.48,heavy?36:49);side=heavy?0:sign*9;break;
      default:drive=clamp(h.gap-reach*.69,-7,23);
    }
    return {dx:x*drive-y*side,dy:y*drive+x*side,delay};
  }
  function between(b,dt){
    const f=b.follow;
    if(!f||f.phase!==b.phase||b.clock>f.until)return false;
    const prev=f.spent;f.spent+=dt;
    const u=unit((prev-f.delay)/f.life),v=unit((f.spent-f.delay)/f.life);
    if(v<=0)return true;
    const k=smooth(v)-smooth(u),p={x:b.x,y:b.y};
    position(b,b.x+k*f.dx,b.y+k*f.dy);
    const delta=distance(b,p);b.moving=delta>.01;
    if(b.moving)actorStep(b,delta,f.dx*b.fx+f.dy*b.fy<0);
    return true;
  }
  function interruptStep(b){
    const f=b.follow;
    if(!f||f.phase!==b.phase||b.clock>f.until||b.broken||b.rite)return;
    // Compare with the direction of commitment, before the sprite turns
    // to face the player. A punch from the front cannot cancel the step.
    const [x,y]=norm(player.x-b.x,player.y-b.y);
    if(x*f.forwardX+y*f.forwardY>.25)return;
    b.follow=null;b.recovering=Math.max(b.recovering,.58);b.moving=false;
    status("Flank hit · Combo interrupted");
    breakGuard(b,16);
    burst(b.x,b.y-17,lordOf(b).rim,9,60);
    hitStop=Math.max(hitStop,motionReduced?.022:.065);
    sound(418,.14,.053,"triangle",108);
  }
  function finish(b,s){
    const level=training?8:dungeon.curve.index;
    const limit=training?b.phase+1:dungeon.curve.links[b.phase-1];
    const h=read(b),over=s.won||s.stopped||s.dodged||s.link>=limit;
    const follow=!over&&(s.hits||h.habit==="kite"||h.habit==="press"||h.habit==="orbit"||h.habit==="dodge");
    if(follow){
      const move=footwork(b,h,b.pattern%2?1:-1,66),life=s.hits?.19:.26;
      b.recovering=life+move.delay;
      const [forwardX,forwardY]=norm(player.x-b.x,player.y-b.y);
      b.follow={...move,forwardX,forwardY,phase:b.phase,count:s.link+1,spent:0,life,until:b.clock+b.recovering+.12};
    }else{
      b.follow=null;
      b.recovering=s.won||s.stopped?.82:s.dodged?.79:s.link>1?.74:training?.67:b.phase===2?.4:.51;
      if(!training)b.recovering+=Math.max(0,.5-level*.075);
    }
  }
  return {note,read,aim,prefer,begin,finish,footwork,between,interruptStep};
})();
