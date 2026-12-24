// A confirmed punch stores a charge. The next hit with the other hand
// spends it once. Regular strikes, pursuit and the training UI use the same route.
const gloveLinks=(()=>{
  const duration=1.35;
  const moves={
    "hook/launch":["Steel Shot","Turn an enemy into a projectile that explodes on hitting a wall or another enemy."],
    "launch/hook":["Dragnet","Pull the group around a launched enemy in front of you."],
    "ember/frost":["Frost Mist","Freezing steam traps enemies around the impact."],
    "frost/ember":["Ember Rain","Fire heated ice shards at three nearby enemies to ignite them."],
    "gravity/rocket":["Gravity Shot","A flying enemy pulls nearby foes into the blast."],
    "rocket/gravity":["Orbital Cannon","Three shots spiral inward and explode in succession."],
    "thorn/voodoo":["Shared Roots","Bind up to three enemies. Hitting one hurts the others."],
    "voodoo/thorn":["Thorn Doll","A doll marks the first hit. Thorns pull enemies back to it and erupt."],
    "fuse/slime":["Pass the Bomb","Slime bounces through three enemies, planting a bomb on each."],
    "slime/fuse":["Sticky Mine","Glue enemies around the fuse and detonate the area."],
    "hourglass/wraith":["Past Shadows","Two shadows repeat your hits, then drag enemies to the first mark."],
    "wraith/hourglass":["Witching Hour","Root the target and summon three shadows to strike from behind."],
    "magnet/saw":["Magnetic Saws","Two saws pull enemies together, hit three times and break armor."],
    "saw/magnet":["Split Polarity","Two saws fly apart, shredding armor along the way."],
    "mirror/spark":["Prism","Split lightning into two bouncing arcs. Each enemy is hit once."],
    "spark/mirror":["Volt Shield","Reflect shots for 1 second. Each reflection grants 4 Rage."],
    "maw/shark":["Blood Hunt","A shark bites the three weakest enemies. Bites below half HP heal you."],
    "shark/maw":["Abyssal Maw","A vortex gathers enemies for a group bite. Weakened targets take more damage."],
    "phoenix/quake":["Phoenix Dive","Slam airborne enemies into the ground and ignite the landing point."],
    "quake/phoenix":["Eruption","Three lava pillars erupt ahead, launching enemies."],
    "solar/dice":["Six Suns","Focus six beams on the target and add one Solar charge."],
    "dice/solar":["Lucky Break","Heal by the number rolled. A six cuts skill cooldown by 2s."],
    "kraken/tiger":["Kraken Claw","Grab the two nearest enemies. White Tiger pounces on each one."],
    "tiger/kraken":["Tiger Ambush","Smash enemies together twice, then launch the group."],
    "solar/gravity":["Eclipse","A black hole absorbs nearby shots and grants 3 Rage for each."],
    "gravity/solar":["Black Sun","Pull enemies toward you and push them back with a light wave."],
    "phoenix/rocket":["Meteor","The flying enemy leaves three patches of fire that ignite passing foes."],
    "rocket/phoenix":["Skyrocket","Launch enemies and detonate them in midair."],
  };
  const routes=duetArts.compile(moves);
  function describe(a,b,openingSide="left"){
    const key=a+"/"+b+(a===b&&openingSide==="right"?"*":"");
    const route=routes.get(key);
    if(!route)throw Error("Missing glove link "+key);
    return route;
  }
  const pos=t=>({x:t.x,y:t.y});
  const valid=t=>t&&t.hp>0&&!t.pendingDefeat&&!t.rite;
  const clear=(p,q)=>clearLine(room,p.x,p.y,q.x,q.y,2);
  const near=(o,r)=>around(o,r).filter(valid).sort((a,b)=>distance(a,o)-distance(b,o));
  const hpOrder=(a,b)=>a.hp/a.maxHp-b.hp/b.maxHp;
  function drawTo(t,p,seconds=.24,stop=7){
    if(!valid(t)||!clear(t,p))return;
    if(t.kind==="boss"){breakGuard(t,4);return}
    t.reel={...pos(p),time:seconds,stop};
    t.vx=t.vy=t.bowling=0;stunEnemy(t,seconds+.08);
  }
  const jobs=[],vfx=[];
  let seed=null,notice=null;
  function reset(){
    duetFighting.clear();
    seed=notice=null;jobs.length=vfx.length=0;
    if(player?.chargedGlass>0)player.reflect=player.chargedGlass=0;
    for(const t of enemies){t.linkRoot=t.linkCrash=t.linkSeal=null}
  }
  function step(dt){
    if(seed&&(seed.left-=dt)<=0)seed=null;
    if(notice&&(notice.life-=dt)<=0)notice=null;
    if(player.chargedGlass>0)player.chargedGlass-=dt;
    for(let i=vfx.length-1;i>=0;i--){
      const v=vfx[i];v.age+=dt;if(v.age>=v.span)vfx.splice(i,1);
    }
    duetFighting.step(dt);
    if(!jobs.length)return;
    for(const j of jobs.slice()){
      if(!jobs.includes(j))continue;
      j.time+=dt;
      while(j.actions.length&&j.actions[0].at<=j.time){
        j.actions.shift().fn();
        if(currentRite()||ultimate||!jobs.includes(j))return;
      }
      if(!j.actions.length)jobs.splice(jobs.indexOf(j),1);
    }
  }
  function punch(side,t,dx,dy,die,w){
    if(!t){seed=null;return}
    if(currentRite()||ultimate||room.cleared)return;
    const a=seed,b=player[side];
    if(!a||a.side===side||a.type!==player[a.side]){
      seed={side,type:b,at:pos(t),target:t,left:duration,die};
      // A school may request a repeat with the same hand after a launcher.
      // Keep that input and let the glowing glove pursue the launch too.
      const chase=player.chase;
      if(chase?.target===t){
        const options=chase.buttons||[chase.side==="left"?"J":"K"];
        chase.buttons=[...new Set([...options,side==="left"?"K":"J"])];
      }
      return;
    }
    seed=null;
    const route=describe(a.type,b,a.side);
    notice={name:route.name,color:gloves[b].color,life:.82};
    release(route,a,t,dx,dy,die,w);
  }
  function release(route,first,target,dx,dy,die,w){
    const {a,b,key}=route,o=pos(target),origin=first.at,hand=pos(player);
    const ink=gloves[a].color,rim=gloves[b].color;
    const weight=(ranks[player.ranks.left].power+ranks[player.ranks.right].power)/2;
    const job={time:0,actions:[]},budget=new Map();
    function later(at,fn){
      job.actions.push({at:job.time+at,fn});
      job.actions.sort((x,y)=>x.at-y.at);
    }
    const fx=(style,from,to=from,r=26,span=.34,type=b,options={})=>{
      if(currentRite()||ultimate)return;
      vfx.push({style,from:pos(from),to:pos(to),r,span,age:0,ink,rim,type,dx,dy,...options});
      if(vfx.length>32)vfx.shift();
    };
    function point(p,d,w=0){
      let result=pos(p);
      const length=Math.ceil(Math.hypot(d,w)/3);
      for(let k=1;k<=length;k++){
        const x=p.x+(d*dx-w*dy)*k/length,y=p.y+(d*dy+w*dx)*k/length;
        if(!openLane(x,y)||inObstacle(room,x,y,3))break;
        result={x,y};
      }
      return result;
    }
    const main=()=>valid(target)?target:near(o,67)[0];
    const live=()=>target.hp?target:o;
    const heal=n=>{player.hp=Math.min(player.maxHp,player.hp+n)};
    // Only direct punches create a charge. Residual hits cannot charge nộ,
    // pets, another combination or an unbounded chain of secondary hits.
    // Reserve a portion of the existing per-target budget for real contacts.
    // Overlapping traps, extra hits and glove echoes still share one ceiling.
    const physical=duetFighting.start(route,first,target,w,harm);
    function harm(t,n,limb=false){
      if(!valid(t)||currentRite()||!n)return;
      const reserved=!limb&&physical&&duetFighting.get()===physical&&physical.target===t?
        [6,4,0][physical.index]:0;
      const cap=(t.kind==="boss"?13:18)-(budget.get(t)||0)-reserved;
      if(cap<=0)return;
      const cost=Math.min(n,cap);
      budget.set(t,(budget.get(t)||0)+cost);
      hurtEnemy(t,Math.max(1,Math.round(cost*weight)),ink,false);
    }
    function wave(p,r,n=7,style="ring",apply=harm){
      if(currentRite())return;
      fx(style,p,p,r,.37);
      for(const t of near(p,r).slice(0,5))apply(t,n);
    }
    function bomb(t,wait,r,n,apply=harm){
      const fixed=pos(t);
      fx("bomb",fixed,fixed,15,wait,"fuse");
      if(vfx.length&&t.hp)vfx.at(-1).follow=t;
      later(wait,()=>wave(t.hp?t:fixed,r,n,"flare",apply));
    }
    function rush(p,q,r,n,style="trail",apply=harm){
      if(!clear(p,q))return;
      fx(style,p,q,r,.32);
      for(const t of near(p,distance(p,q)+r)){
        const d=segmentDistance(t,p.x,p.y,q.x,q.y);
        if(d<r+t.radius*.5)apply(t,n);
      }
    }
    function pop(t,n){harm(t,n);if(valid(t))toss(t,24,.42,rim)}
    function push(t,n,p=o){
      harm(t,n);
      if(!valid(t)||t.kind==="boss"||t.bowling)return;
      const [x,y]=distance(t,p)<1?[dx,dy]:norm(t.x-p.x,t.y-p.y);
      recoil(t,x,y,132,11);
    }
    function fanOut(count,radius,duration,style,apply=harm,weakest=false){
      const used=new Set();
      let last=o;
      for(let j=0;j<count;j++)later(.02+j*duration,()=>{
        const list=near(last,radius).filter(t=>!used.has(t));
        if(weakest)list.sort(hpOrder);
        const t=list[0]||(!j?main():null);
        if(!t)return;
        used.add(t);fx(style,last,t,19,duration+.07);
        apply(t,j?6:8);last=pos(t);
      });
    }
    function pillars(apply=harm){
      for(let j=0;j<3;j++){
        const p=point(o,j*36);
        later(.025+j*.12,()=>wave(p,27,6,"pillar",apply));
      }
    }
    function vortex(p,r,apply=harm){
      fx("well",p,p,r,.48,"gravity");
      for(const t of near(p,r))drawTo(t,p,.28,10);
      later(.32,()=>wave(p,r*.69,8,"ring",apply));
    }
    function spin(p,r){
      fx("saw",p,p,r,.57,"saw");
      for(let j=0;j<3;j++)later(.14+j*.16,()=>{for(const t of near(p,r)){if(!j)drawTo(t,origin);harm(t,4)}});
    }
    // Hand-authored exceptions use the actual landing position, first
    // victim, charge count or die roll from the two underlying attacks.
    function signature(){
      switch(key){
        case "hook/launch":{
          if(target.kind==="boss"){breakGuard(target,8);wave(o,46,9,"flare",harm);break}
          let done=false;
          const crash=()=>{
            if(done)return;
            done=true;target.linkCrash=null;
            wave(target,50,10,"flare",(t,n)=>{harm(t,n);if(valid(t)&&t!==target)recoil(t,dx,dy,132,15)});
          };
          target.linkCrash=crash;
          later(.66,()=>{target.linkCrash=null});
          fx("trail",hand,o,21,.28);break;
        }
        case "launch/hook":{
          const p=point(hand,23);
          for(const t of near(o,86)){
            fx("thread",p,t,12,.29,"hook");drawTo(t,p,.25,6);harm(t,6);
          }
          break;
        }
        case "ember/frost":
          wave(o,61,5,"ice",t=>{
            if(t.freezeGuard<=0)freeze(t);else{t.chill=2;t.chillTime=3}
            harm(t,5);
          });break;
        case "frost/ember":{
          const caught=near(o,106).filter(t=>t!==target).slice(0,3);
          if(!caught.length&&valid(target))caught.push(target);
          fx("ice",o,o,39,.29,"frost");
          for(const t of caught){
            fx("shard",o,t,15,.19,"ember");
            later(.19,()=>{
              if(!valid(t)||!clear(o,t))return;
              harm(t,6);ignite(t,Math.max(t.burnDamage||0,Math.ceil(weight*2)));
              fx("flare",t,t,21,.27);
            });
          }
          break;
        }
        case "gravity/rocket":
          later(.23,()=>vortex(pos(target),69,harm));break;
        case "rocket/gravity":
          fx("orbit",o,o,55,.57,"rocket");
          for(let j=0;j<3;j++)later(.27+j*.13,()=>wave(o,48-5*j,5,"flare",harm));
          break;
        case "thorn/voodoo":{
          const family=near(o,91).slice(0,3);
          const root={family,harm,fx};
          family.forEach(t=>{
            t.linkRoot=root;stunEnemy(t,.56);fx("bloom",t,t,21,.39,"thorn");harm(t,5);
          });
          later(1.65,()=>{for(const t of family)if(t.linkRoot===root)t.linkRoot=null});
          break;
        }
        case "voodoo/thorn":
          fx("idol",origin,origin,32,.71,"voodoo");
          for(const t of near(origin,78)){drawTo(t,origin,.27);fx("thread",origin,t,10,.34,"thorn")}
          later(.33,()=>wave(origin,48,10,"bloom",(t,n)=>{harm(t,n);stunEnemy(t,.41)}));break;
        case "fuse/slime":
          fanOut(3,90,.13,"bounce",t=>bomb(t,.32,34,8));break;
        case "slime/fuse":
          wave(o,54,3,"pool",t=>{stunEnemy(t,.65);t.venom=1.45;harm(t,3)});
          bomb(o,.43,58,9);break;
        case "hourglass/wraith":
          for(const [j,p] of [origin,o].entries())later(.09+j*.22,()=>wave(p,42,6,"shade",harm));
          later(.53,()=>{
            fx("clock",origin,o,28,.31,a);
            for(const t of near(o,64)){drawTo(t,origin,.19,4);harm(t,3)}
          });break;
        case "wraith/hourglass":
          stunEnemy(target,.64);fx("clock",o,o,26,.68,b);
          for(const at of [.16,.31,.46])later(at,()=>wave(live(),34,5,"shade",harm));
          break;
        case "magnet/saw":
          for(const t of near(o,77)){drawTo(t,o,.23,8);t.crack=1;breakGuard(t,5)}
          spin(o,52);break;
        case "saw/magnet":
          for(const sign of [-1,1]){
            const p=point(o,9,sign*81);
            rush(o,p,22,8,"blade",(t,n)=>{
              t.crack=1.1;harm(t,n);
              if(valid(t)&&t!==target)recoil(t,-sign*dy,sign*dx,146,10);
            });
          }break;
        case "mirror/spark":{
          const branches=[o,o],visited=new Set([target]);
          harm(target,7);
          for(let j=0;j<3;j++)later(.075*j,()=>{
            for(const k of [0,1]){
              const from=branches[k],t=near(from,84).find(e=>!visited.has(e));
              if(!t)continue;
              visited.add(t);fx("shard",from,t,12,.21,"mirror");
              harm(t,6);stunEnemy(t,.3);branches[k]=pos(t);
            }
          });
          fx("glass",o,o,28,.35,"mirror");break;
        }
        case "spark/mirror":
          player.reflect=player.chargedGlass=1;player.reflectPower=Math.round(weight*21);
          fx("glass",hand,hand,35,.5,b);harm(target,6);break;
        case "maw/shark":
          fanOut(3,113,.15,"fin",(t,n)=>{if(t.hp<=t.maxHp*.5)heal(2);harm(t,n+2)},true);break;
        case "shark/maw":
          vortex(o,66,(t,n)=>{fx("jaws",t,t,22,.25,"maw");harm(t,t.hp<t.maxHp*.5?16:n)});break;
        case "phoenix/quake":
          for(const t of near(o,55)){
            if(t.air){t.air=null;t.landing=.19}
            stunEnemy(t,.3);harm(t,4);
          }
          later(.12,()=>wave(o,56,7,"flare",(t,n)=>{harm(t,n);ignite(t,3)}));break;
        case "quake/phoenix":pillars(pop);break;
        case "solar/dice":
          player.suns=Math.min(2,player.suns+1);
          for(let i=0;i<6;i++){
            const angle=i*TAU/6,from=point(o,53*Math.cos(angle),53*Math.sin(angle));
            later(i*.047,()=>{
              const t=main()||o;fx("shard",from,t,11,.24,"solar");harm(t,2);
            });
          }break;
        case "dice/solar":
          heal(first.die);if(first.die===6)player.skillCd=Math.max(0,player.skillCd-2);
          wave(hand,65,first.die+2,"sun",harm);break;
        case "kraken/tiger":{
          const list=near(o,86).slice(0,3);
          list.forEach((t,i)=>{
            fx("thread",o,t,14,.36,"kraken");drawTo(t,o,.26);
            later(.12+i*.115,()=>{if(valid(t)){fx("claw",t,t,23,.25,"tiger");harm(t,10)}});
          });break;
        }
        case "tiger/kraken":
          for(const t of near(o,77)){drawTo(t,o,.21);fx("claw",t,t,20,.24,"tiger");harm(t,4)}
          later(.24,()=>wave(o,49,7,"ring",pop));break;
        case "solar/gravity":{
          let consumed=0;
          fx("sun",o,o,63,.77,"solar");
          for(let j=0;j<10;j++)later(.07*j,()=>{
            for(let i=shots.length-1;i>=0&&consumed<6;i--){
              const s=shots[i];
              if(s.delay>0||distance(s,o)>66||!clear(o,s))continue;
              fx("shard",s,o,11,.17,"solar");shots.splice(i,1);addRage(3);consumed++;
            }
          });
          later(.71,()=>wave(o,57,8+consumed,"sun",harm));break;
        }
        case "gravity/solar":
          vortex(hand,77,(t,n)=>push(t,n,hand));break;
        case "phoenix/rocket":
          for(const at of [.04,.21,.38])later(at,()=>{
            const p=pos(target);fx("flare",p,p,26,.58,"phoenix");
            for(const d of [0,.18,.36])later(d,()=>{
              for(const t of near(p,27)){harm(t,3);if(!t.burnTicks)ignite(t,2)}
            });
          });break;
        case "rocket/phoenix":
          if(valid(target))toss(target,36,.54,rim);
          later(.27,()=>wave(live(),54,10,"flare",push));break;
        default:throw Error("Missing glove link "+key);
      }
    }
    if(route.beats){
      duetArts.perform(route,{physical,first,target,o,origin,hand,dx,dy,weight,die,
        later,fx,harm,valid,near,point,pos,clear,drawTo,heal,hpOrder});
    }else signature();
    if(job.actions.length&&!currentRite())jobs.push(job);
  }
  function share(t){
    if(t.linkSeal&&valid(t))t.linkSeal();
    const root=t.linkRoot;
    if(!root||!valid(t))return;
    for(const peer of root.family){
      if(peer===t||!valid(peer)||!clear(t,peer))continue;
      root.fx("thread",t,peer,14,.28,"thorn");
      root.harm(peer,7);
    }
  }
  function collide(t){if(t.linkCrash&&!currentRite())t.linkCrash()}
  return {punch,share,collide,reset,step,describe,duration,cancel(){seed=null},
    get primed(){return seed},get banner(){return notice},vfx};
})();
