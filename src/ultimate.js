let ultimate=null;
const meter=$("#rage");
const badge=$("#finishTitle");
const rageFill=$("#rageAmount");
const canSurge=()=>mode==="fight" && !currentRite() && !ultimate && !player.active && !player.blessing.queued && player.rage>=100 && !room.cleared && activeEnemies().length>0;
function updateRage() {
  const pair=equippedPair();
  const value=player.rage;

  if(meter.dataset.key!==pair.key || meter.dataset.hand!==player.left || meter.dataset.hero!==String(player.hero)){
    const art=strangeForm(player.hero,pair);
    meter.dataset.hero=player.hero;
    meter.dataset.key=pair.key;
    meter.dataset.hand=player.left;
    setLabel($("#rageName"),pair.title);
    setLabel($("#ultPair"),pair.title);
    setLabel($("#technique"),(pair.score?.labels||pair.steps.map(id=>moveLabels[id])).join(" → "));
    setLabel($("#superTitle"),art.title);
    setLabel($("#superSteps"),art.summary);
    document.body.style.setProperty("--lead",gloves[player.left].color);
    document.body.style.setProperty("--follow",gloves[player.right].color);
    meter.title=pair.title+" · "+(pair.score?pair.score.labels.join(" → ")+" · ":"")+art.title+" · "+art.summary;
    $("#touchUltimate").title=meter.title;
    for (const id of ["left","right"]){
      const icon=$("#"+id+"Seal");
      icon.dataset.icon=player[id];drawIcon(icon);
    }
  }
  if(meter.dataset.n!==String(value)) {
    meter.dataset.n=String(value);
    rageFill.style.width=value+"%";
    $("#rageBar").setAttribute("aria-valuenow",String(value));
    setLabel($("#rageNumber"),value+"%");
  }
  const ready=canSurge();
  document.body.classList.toggle("surgeReady",ready);
  for(const el of [meter,$("#touchUltimate")]){
    el.setAttribute("aria-disabled",String(!ready));
    el.setAttribute("aria-label",pair.title+" · "+schoolSupers[player.hero].title+" · "+value+"% Rage · R");
  }
  setLabel($("#ragePrompt"),player.blessing.queued?"Queued":ultimate?"Casting":value===100?(ready?"Unleash":"Full Rage"):"Build Rage");
  $("#fillDrill").disabled=!!ultimate || value>=100 || mode!=="fight";
}
function addRage(n) {
  if(ultimate || mode!=="fight" || player.rage>=100)return;
  player.rage=Math.min(100,player.rage+n);
  if (player.rage===100){
    sound(522,.26,.075,"triangle",1046);
    sound(783,.34,.065,"sine",1566);
    burst(player.x,player.y-19,"#ffdd6c",18,62);
  }
  updateRage();
}
function tryUltimate() {
  if(mode!=="fight"||currentRite())return;
  if(ultimate||player.active||player.blessing.queued)return;
  const summon=player.blessing.cast;
  if(summon && summon.beat<summon.events.length && canSurge()){
    player.blessing.queued=true;
    updateHud();
    status("Queued · Waiting for your spirit to finish");
    return;
  }
  if(!canSurge()){
    status(player.rage<100?"Land hits to build Rage · "+player.rage+" / 100":"Save Rage for a room with enemies");
    return;
  }
  const s=player.blessing;
  const partner=s.def&&spiritAfterglow()?{index:s.index,color:s.def.color,name:s.def.name}:null;
  player.blessing.cast=null;
  const foes=activeEnemies().sort((a,b)=>distance(player,a)-distance(player,b));
  const focus=foes.find(t=>t.kind==="boss")||foes[0];
  const pair=equippedPair();
  const [dx,dy]=norm(focus.x-player.x||.01,focus.y-player.y);
  const initialLift=elevation(player);
  const camera={x:player.x,y:player.y-20};
  const reel=reels.get(pair.key);
  const hero=player.hero,form=strangeForm(hero,pair);
  const bannerY=Math.min(player.y-initialLift,focus.y-elevation(focus))<110?245:25;
  ultimate={pair,reel,hero,form,partner,bannerY,index:-1,prepaid:0,age:0,step:-1,timer:0,focus,camera,dx,dy,
    initialLift,lift:initialLift,echoes:[],impacts:[],
    weight:(ranks[player.ranks.left].power+ranks[player.ranks.right].power)*.5,
    performed:[],debt:new Map(),damage:0};
  gloveLinks.reset();
  startStrange(ultimate);
  player.chase=player.pursuit=player.echo=null;
  player.form=newForm();
  player.slowWorld=0;
  if(learned("rage"))ultimate.weight*=1.15;
  player.rage=0;
  player.air=player.flight=bufferedAttack=null;
  player.moving=false;
  player.anim=player.dashTime=player.attackCooldown=player.airBonus=0;
  player.fx=dx;player.fy=dy;
  hitStop=shake=0;camKick=null;
  // Committing to a finisher cancels follow-up punches still in the buffer.
  for(const a of [swipes,shockwaves,ghosts,fxTracks,motes,ripples,timedMoves,popups,explosions])a.length=0;
  for(const t of foes) {t.rocket=null;t.reel=null;}
  setLabel($("#finishName"),pair.title);
  setLabel($("#finishStep"),form.title);
  openingChord(reel);
  badge.hidden=false;
  status(form.title+" · "+form.summary);
  sound(87,.42,.11,"sine",392);sound(209,.4,.065,"triangle",785);
  updateHud();
}
function stopUltimate() {
  if(ultimate)for(const t of enemies)t.kick=null;
  ultimate=null;
  badge.hidden=true;
}
function completeSurge() {
  if(ultimate.performed.length===3){
    status(ultimate.form.title+" · "+ultimate.form.beats.length+" hits landed");
  }
  const landed=ultimate.performed.length>0;
  stopUltimate();
  if(landed)queueReprisal();
  player.invulnerable=Math.max(.43,player.invulnerable);
  player.attackCooldown=.09;player.moving=false;player.stride=player.settle=0;
  player.chainTime=1.3;
  movementTaps.clear();
  player.dashCooldown=0;
  if(!activeEnemies().length && !room.cleared)roomWon();
  updateHud();updatePickup();
}
// The actors themselves change position. Only the brief name reveal is a cut-in.
function ultimateStage(u) {
  u.index++;u.timer=0;
  const beat=u.form.beats[u.index];
  if(!beat||u.focus.hp<=0){completeSurge();return}
  u.step=beat.phase;
  const move=u.pair.steps[u.step],type=moveType[move];
  const {act,duration,at}=u.reel.beats[u.step];
  const stage=surgeBeat(u,strangeBeat(u,beat),type,act,duration,at);
  if(!stage){
    if(!u.performed.length)player.rage=100;
    status("Cannot reach target");
    completeSurge();return;
  }
  if(u.act&&stage.fin)stage.follow=u.act.times.at(-1)+.365+(stage.b.drop?.145:0);
  u.action={...stage,move,type,element:affinity(type),dropTime:.145};
  player.punchSide=stage.hand;
  player.moving=true;
  cueSound(act,u.step);
  const cue=(u.index+1)+"/"+u.form.beats.length+" · "+beat.name;
  setLabel($("#finishStep"),cue);
  status(cue+" · "+(u.act?u.act.labels[u.step]:moveLabels[move]));
  if(!motionReduced)burst(player.x,player.y-2,stage.ink,6,34);
}
function surgeTargets(u,k) {
  const {move,fin}=k,center=u.focus;
  if(k.link)return [center];
  const crowd=oneOf(move,"web storm hunt salvo rain stars judgment prison slime_1 slime_2 voodoo_2 wraith_2");
  const line=oneOf(move,"drill tide cannon jet flash rift bite saw_0 saw_1 saw_2 mirror_2");
  const circle=oneOf(move,"orbit sink maelstrom halo tremor stone spikes sun wings bind fuse_2 magnet_1 kraken_1 thorn_2");
  const r=Math.max((circle?132:96)*(fin?1.44:1),
    u.hero===4&&!u.step?156:u.hero===1&&!u.step?118:u.hero===2&&fin?158:0);
  return activeEnemies().filter(t=>{
    if(t===center)return true;
    if(!clearLine(room,center.x,center.y,t.x,t.y,1))return false;
    if(u.act)return !t.pendingDefeat&&strangeArea(u,k,t);
    const px=t.x-center.x,py=t.y-center.y;
    return distance(t,center)<=(crowd?305:r) ||
        (line&&Math.abs(px*u.dy-py*u.dx)<68&&px*u.dx+py*u.dy>0);
  });
}
function launchVictim(t,k,dx,dy,drawIn) {
  const boss=t.kind==="boss",weight=boss?.58:t.kind==="brute"?.79:1;
  const beat=k.b,primary=t===ultimate.focus;
  const hold=primary&&beat.hold?beat.hold*(boss?.82:1):0;
  const drop=primary&&beat.drop,slam=k.style===2;
  const z=elevation(t);
  const height=beat.height*weight;
  const duration=k.fin?.4:hold?1.1:Math.min(.42,k.follow+.136);
  const carry=beat.carry*(primary?1:k.fin?1:.72);
  const length=drawIn?Math.max(0,distance(t,k)-18):carry*weight;
  const slide=k.fin?.245:Math.max(.07,k.follow-.025);
  t.kick={dx,dy,t:0,length,height,z,start:z,slam,duration,slide,hold,
    drop:drop?k.dropTime:0,fin:k.fin,sign:dx<0?-1:1,ink:k.ink,wall:false,down:false};
  t.air=t.reel=t.charge=t.stagger=t.cast=t.spellCast=null;
  if(boss)t.follow=null;
  t.face=-t.kick.sign;
  t.fx=-dx;t.fy=-dy;t.hitX=dx;t.hitY=dy;
  t.vx=t.vy=t.bowling=t.anim=t.windup=0;t.landing=0;
  t.moving=false;
  t.recovering=Math.max(t.recovering,boss?.52:.33);
  if(!boss)stunEnemy(t,.48);
}
function kickStep(t,dt) {
  const f=t.kick,prev=f.t;
  if(f.score){rideStrange(t,f);return}
  f.t+=dt;
  const q=unit(f.t/f.duration);
  // Integrate the impulse over the frame so the carry is identical at 30 and 120 Hz.
  const travel=s=>1-(1-unit((s-f.drop)/f.slide))**2.4;
  const d=f.length*(travel(f.t)-travel(prev));
  if(d>.00001){
    const x=t.x+f.dx*d,y=t.y+f.dy*d;
    if(position(t,x,y)){
      if(!f.wall){
        f.wall=true;f.bonk=f.t;
        if(f.fin){
          if(learned("meteor"))artSplash(t,24,52,0,"#ffa748");
          else bloomAt(t.x,t.y,ultimate.action.element,68,f.ink,1);
        }
        burst(t.x,t.y-f.z-9,f.ink,f.fin?14:7,63);
        sound(110,.115,.09,"triangle",31);
        if(f.fin){camKick={life:.123,dx:f.dx,dy:f.dy,power:3.2};hitStop=motionReduced?0:.036}
      }
      if(Math.abs(x-t.x)>.001)f.dx*=-.37;
      if(Math.abs(y-t.y)>.001)f.dy*=-.37;
    }
  }
  // Sustained lifts join the next impact continuously, even at low frame rates.
  const floor=f.drop|| (f.slam?f.duration*.16:0);
  if(f.hold){
    const lift=ramp(f.t,0,.23);
    f.z=lerp(f.start,f.hold,lift)+Math.sin(Math.PI*lift)*5;
  }else if(f.t<floor){
    f.z=f.start*(1-(f.t/floor)**2);
  }else{
    const p=phase(f.t,floor,f.duration);
    f.z=(floor?0:f.start*(1-p))+4*p*(1-p)*f.height;
  }
  if(!f.down&&!f.hold&&f.t>=(floor||f.duration)){
    f.down=true;
    ripples.push({x:t.x,y:t.y,life:.18,total:.18,radius:f.fin?26:13,color:f.ink});
    burst(t.x,t.y,dungeon.world.light,f.fin?10:4,f.fin?60:33);
    if(f.fin)sound(102,.15,.09,"sine",34);
  }
  if(!f.hold&&f.t>=f.duration+(t.hp>0?.124:.08))t.kick=null;
}
function landStage(u,k) {
  const focus=u.focus;
  if(distance(focus,player)>38||!clearLine(room,player.x,player.y,focus.x,focus.y,1)){
    if(!u.performed.length)player.rage=100;
    completeSurge();return;
  }
  const {fin,ink,accent,style}=k;
  k.landed=true;k.after=0;u.timer=k.contact;
  player.facing=k.sign;player.fx=k.sign;player.fy=0;
  k.x=focus.x;k.y=focus.y;k.z=elevation(focus);
  k.reach=clamp(k.sign*(focus.x-player.x)-focus.radius*.43-k.limb.x,-4,4);
  k.touchX=player.x+k.sign*(k.limb.x+k.reach);
  k.touchY=player.y-u.lift-k.limb.h;
  k.baseLift=u.lift;
  [u.dx,u.dy]=norm(focus.x-player.x,focus.y-player.y);
  player.fx=u.dx;player.fy=u.dy;player.moving=false;
  k.dx=u.dx;k.dy=u.dy;
  if(!k.link)u.performed.push(k.move);
  if(k.b.drop){
    // The heel connects in midair. The rest of its damage, AoE and element
    // arrive when the body strikes the floor, including lethal damage.
    const tap=Math.min(Math.floor(focus.hp*.25),Math.round(17*u.weight));
    if(tap>0)hurtEnemy(focus,tap,ink);
    u.damage+=tap;u.prepaid+=tap;
    launchVictim(focus,k,u.dx,u.dy,false);
  }else resolvePhase(u,k);
  schoolRelease(u,k);
  if(fin&&!k.b.drop){shots.length=0;breakGuard(focus,22)}
  if(!k.link)raiseStyle(fin?2:1);
  player.chain++;player.chainTime=1.35;
  heavySound(!k.link,fin?1.35:k.link?.65:u.hero===2?1.15:.87);
  if(!k.link&&!k.b.drop)strikeChord(k.act,fin,u.reel);
  hitStop=motionReduced?.021:k.b.drop?.052:fin?.103:k.link?.035:u.hero===2?.087:.056;
  camKick={life:.135,dx:u.dx,dy:style===1?-.66:style===2?.83:u.dy,power:k.link?1.6:k.b.drop?2.2:fin?6:2.8};
  burst(k.touchX,k.touchY,accent,fin?17:7,fin?134:84);
  updateHud();
}
function resolvePhase(u,k){
  const focus=u.focus,{move,type,fin,ink}=k;
  k.targets=surgeTargets(u,k);
  if(!k.link&&k.targets.length>1){
    // Leave an expanding echo under each collateral hit. It starts on
    // the victim's actual contact tile, before the launch moves them.
    for(const t of k.targets)if(t!==focus){
      ripples.push({x:t.x,y:t.y,life:.3,total:.3,radius:fin?29:18,color:k.accent||ink});
    }
  }
  const scatter=oneOf(move,"hammer drill cannon jet blast tremor shatter bite dive collapse sun saw_2 fuse_2 magnet_2");
  const pull=u.act?strangePull(u):oneOf(move,"orbit prison bind sink maelstrom kraken_0 kraken_1 magnet_0 magnet_1")||(u.hero===4&&!u.step);
  const power=fin?76:u.step===1?34:26;
  for(const t of k.targets) {
    const primary=t===focus;
    const [nx,ny]=primary?[u.dx,u.dy]:norm((t.x-k.x)||u.dx*.1,(t.y-k.y)||u.dy*.1);
    const bonus=t.chill&&scatter?12:0;
    const extra=type==="maw"&&t.hp<t.maxHp*.35?12:type==="dice"?6:type==="fuse"&&fin?11:type==="wraith"?4:0;
    const amount=Math.round((power+bonus+extra+(move==="drill"||move==="cannon"?7:0))*u.weight*(primary?1:.76));
    // Intermediate contacts borrow from this phase. Preserve the original
    // three elemental payouts and reserve the last point of HP for the end.
    let dealt;
    if(k.link){
      dealt=Math.min(Math.floor(t.hp*.28),Math.round(power*.36*u.weight));
      u.prepaid+=dealt;
    }else{
      const owed=amount+(u.debt.get(t)||0)-(primary?u.prepaid:0);
      dealt=primary&&!fin?Math.min(Math.floor(t.hp/(3-u.step)),owed):owed;
      u.debt.set(t,owed-dealt);
      if(primary)u.prepaid=0;
    }
    // Split the finishing blow over the actual collisions. A 1 HP victim
    // stays in the combo until the last collision, even during a boss rite.
    if(primary&&fin&&u.act){
      const reserve=Math.max(0,Math.min(t.hp-1,Math.floor(dealt*.41)));
      u.act.saved=dealt-reserve;
      u.act.held=0;
      dealt=reserve;
    }
    if(primary)u.damage+=dealt;
    if(dealt>0){
      hurtEnemy(t,dealt,ink);
      const label=popups.find(p=>p.id===t.id&&p.life>.60);
      if(label){
        label.x=clamp(t.x+nx*(t.kind==="boss"?21:14)-4,24,418);
        label.y=Math.max(22,t.y-elevation(t)-(t.kind==="boss"?64:43));
      }
    }
    const drawIn=!primary&&pull&&!fin;
    if(!primary||!k.b.drop)launchVictim(t,k,drawIn?-nx:nx,drawIn?-ny:ny,drawIn);
    burst(t.x,t.y-elevation(t)-13,ink,fin?13:6,fin?110:76);
    if(!t.hp||k.link)continue;
    if(bonus)t.chill=t.frozen=t.chillTime=0;
    if(type==="ember"||type==="phoenix")ignite(t,5);
    if(type==="frost"&&move!=="shatter"){
      t.chill=2;t.chillTime=2.6;t.frozen=t.kind==="boss"?.35:1.25;
    }
    if(type==="spark"||type==="tiger")stunEnemy(t,.62);
    if(!t.rite){
      if(type==="saw"||type==="magnet")breakGuard(t,type==="saw"?14:7);
      if(type==="thorn"||type==="hourglass"||type==="kraken")stunEnemy(t,.81);
      if(type==="voodoo")t.crack=1.45;
      if(type==="slime"||type==="thorn")t.venom=1.87;
      if(type==="mirror"){player.reflect=.76;player.reflectPower=19}
    }
    if(drawIn)t.pulled=.95;
  }
  if(u.act)strangeContact(u,k);
  if(!k.link&&type==="solar")player.hp=Math.min(player.maxHp,player.hp+(fin?9:4));
}
function contactHeight(t,style){
  const h=foeHeight(frameOf(t));
  return Math.round(h*(t.kind==="boss"?[.48,.65,.42]:[.68,.84,.45])[style]);
}
// Outside the exchange, keep footsteps and projectiles moving in slow time.
// Do not let a fresh attack or a damage tick break the school combo.
function moveSurroundings(u,dt){
  const slow=dt*.24;
  updateShots(slow);
  for(const t of enemies){
    if(t===u.focus||!t.hp||t.kick||t.air||t.kind==="boss"||t.frozen>0||t.stun>0||t.windup>0)continue;
    const d=distance(player,t);
    t.anim=Math.max(0,t.anim-slow);t.clock+=slow;
    t.moving=false;
    [t.fx,t.fy]=norm(player.x-t.x,player.y-t.y);
    if(Math.abs(t.fx)>.14)t.face=Math.sign(t.fx);
    if(d>t.reach+3)moveEnemy(t,slow,false);
    else if(d<44&&oneOf(t.kind,"spitter shardling harpy"))moveEnemy(t,slow,true);
  }
}
function advanceUltimate(dt) {
  const u=ultimate;
  u.age+=dt;u.timer+=dt;
  if(u.step>=0)moveSurroundings(u,dt);
  for(const t of enemies){
    tickReaction(t,dt);
    t.flash=Math.max(0,t.flash-dt);
    if(t.kick)kickStep(t,dt);
    else if(t.air)fall(t,dt);
  }
  if(u.act)tickStrange(u);
  if(u.step<0){
    u.lift=u.initialLift*(1-ramp(u.timer,0,u.reel.intro));
    if(u.timer>=u.reel.intro)ultimateStage(u);
  }else if(u.action.landed)finishFist(u,u.action);
  else driveFist(u,u.action);
  if(!ultimate)return;
  const roof=Math.min(player.y-u.lift-54,u.focus.y-elevation(u.focus)-(u.focus.kind==="boss"?74:49));
  const pad=9+18*ramp(Math.max(u.lift,elevation(u.focus)),18,48);
  u.camera.roof=Math.min(roof-pad,(u.camera.roof??roof)+dt*310);
  const f=1-Math.exp(-dt*12);
  u.camera.x=lerp(u.camera.x,(player.x+u.focus.x)/2,f);
  u.camera.y=lerp(u.camera.y,(player.y-u.lift+u.focus.y-elevation(u.focus))/2-23,f);
  if(!motionReduced&&u.action&&!u.action.landed){
    const last=u.echoes.at(-1);
    if(!last || Math.hypot(last.x-player.x,last.y-player.y+u.lift)>9)u.echoes.push({...fighterPose(u),time:u.age});
  }
  u.echoes=u.echoes.filter(e=>u.age-e.time<.092).slice(-4);
}
$("#fillDrill").addEventListener("click",()=>{
  if(mode==="fight" && training && !ultimate)addRage(100);
  $("#fillDrill").blur();
});
for(const button of [meter,$("#touchUltimate")]){
  button.addEventListener("click",()=>{tryUltimate();button.blur()});
}
