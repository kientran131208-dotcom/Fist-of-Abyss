// Each boss owns the transition and its attack clock. Re-entering a room,
// retrying or changing sparring opponents cannot inherit a previous cast.
const evolvedArt = $("#evolvedArt");
const ascendants=[
  {id:"glacier",name:"Frostfang Dragon King",h:76,ink:"#54eaff",rim:"#dfffff",dark:"#2355d2",
    spells:["Arctic Breath","Closing Ice Prison","Dragon Dive"],
    hints:["Dash through the ice or get behind the dragon","Escape the ring of ice fangs before it closes","Stand under the dragon or clear the blast zone"],
    times:[[.92,1.08],[.86,.92],[.98,.54]]},
  {id:"titan",name:"Four-Armed Bull Demon",h:78,ink:"#ff782e",rim:"#ffed88",dark:"#b62423",
    spells:["Fourfold Fist","Infernal Pincer","Triple Earthbreaker"],
    hints:["Keep moving to dodge all four punches","Slip between the walls of fire","Stand between cracks or dodge behind him"],
    times:[[.75,1.53],[1.08,1.16],[.87,.84]]},
  {id:"eclipse",name:"Eclipse Empress",h:77,ink:"#ff4d95",rim:"#ffe29d",dark:"#7923c0",
    spells:["Solar Wheel","Bloodfeather Rain","Triple Shadow Dance"],
    hints:["Follow the spin or dash through the beam","Find a gap in the feathers","Avoid all three charging clones"],
    times:[[1.05,1.37],[1,1.16],[.83,1.48]]}
];
for(const [i,def] of ascendants.entries()){
  // Indices 0–15 are shared with hit, juggle, death and ultimate code.
  // The full set of unique drawings starts at index 16.
  const row=ascensionCells[i];
  foeCells[def.id]=[...[5,6,7,8,9,5,10,12,14,20,21,23,24,17,18,22].map(k=>row[k]),...row];
  enemyGaits[def.id]=[
    gait(43,[0,3,1,0,3,0],[0,3],2.35),
    gait(46,[0,2,4,0,3,0],[0,3],2.78),
    gait(37,[0,2,4,2,1,0],[],1.52,7)
  ][i];
}
function foeHeight(base){
  return rivalHeights[base]??(castFrames[base]||armyFrames[base])?.[4]??ascendants.find(d=>d.id===base).h;
}
function currentRite(){
  return room?.kind==="boss"&&enemies[0]?.rite||null;
}
function beginAscension(b,excess){
  gloveLinks.reset();
  b.brand=null;
  b.rite={age:0,excess,started:false,face:b.face||(b.x>player.x?-1:1)};
  b.charge=b.cast=b.spellCast=b.follow=null;b.windup=b.anim=0;b.moving=false;
  shots.length=hazards.length=ghosts.length=0;
  if(room.ambush){room.ambush.pulses=null;room.ambush.wave=room.ambush.art=null;room.ambush.wait=1.55}
}
// Finish a started ultimate before moving the camera. Accumulate any
// excess strikes for the new form without allowing a one-hit phase skip.
function gateBossDamage(b,amount){
  if(b.kind!=="boss"||b.phase===2||b.maxHp<2)return amount;
  if(b.rite){
    if(!b.rite.started)b.rite.excess+=amount;
    return 0;
  }
  const threshold=Math.floor(b.maxHp/2);
  if(b.hp-amount>threshold)return amount;
  const applied=Math.max(0,b.hp-threshold);
  beginAscension(b,amount-applied);
  return applied;
}
function tickAscension(b,dt){
  const r=b.rite,d=lordOf(b);
  if(!r.started){
    r.started=true;
    b.charge=b.cast=b.stagger=b.kick=null;
    b.broken=b.pressure=b.windup=b.anim=b.flash=b.frozen=b.chill=b.chillTime=b.crack=0;
    b.moving=false;
    r.face=b.face||(b.x>player.x?-1:1);
    bufferedAttack=null;movementTaps.clear();
    shake=0;camKick=null;
    shots.length=hazards.length=ghosts.length=0;
    sound(100,.69,.11,"sine",28);
    sound([211,89,326][room.biome%3],1.14,.064,"triangle",[793,375,880][room.biome%3]);
    status("Awakening · "+d.name);
    updateHud();
  }
  const last=r.age;
  r.age+=dt;
  for(const [i,t] of [.28,.56,.86,1.12,1.29,1.55].entries()){
    if(last<t&&r.age>=t){
      if(i===3){heavySound(true,1.4);sound(88,.68,.14,"sine",24)}
      sound([250,143,330][room.biome%3]*[1,1.25,1.5,2,2.5,3][i],.32,.062,"triangle",i===3?98:620);
    }
  }
  if(r.age<2.18)return;
  b.rite=null;b.phase=2;b.deck=null;b.previousSpell=null;b.pattern=0;b.clock=0;b.stride=0;b.face=r.face;
  b.recovering=.54;b.freezeGuard=.65;b.spellCast=null;b.braced=0;
  // Preserve the value of the triggering blow and the rest of the combo.
  const carry=Math.min(b.hp-1,r.excess);
  if(carry>0){
    b.hp-=carry;
    popups.push({id:b.id,x:b.x+8,y:Math.max(30,b.y-d.h),life:.62,damage:carry,color:d.rim});
  }
  player.invulnerable=Math.max(player.invulnerable,.6);
  player.dashCooldown=0;
  burst(b.x,b.y-25,d.ink,22,88);
  impact(b.x,b.y,regions[room.biome].element,45,.44);
  if(training)setLabel($("#sparringName"),d.name+" · Phase II");
  status("Phase II · "+d.name);
  updateHud();
}

function startEvolvedSpell(b,spell=chooseSpell(b)){
  const world=room.biome,d=ascendants[world];
  const [charge,duration]=d.times[spell],id=world*3+spell;
  const angle=Math.atan2(player.y-b.y,player.x-b.x);
  const x=player.x,y=player.y;
  const s=b.spellCast={world,spell,id,age:0,charge,duration,angle,x,y,ox:b.x,oy:b.y,
    targets:[],struck:new Set(),sound:new Set(),turn:b.pattern%2?1:-1};
  if(id===3)s.targets.push({x,y});
  if(id===4)s.gap=clamp(y+(y>144?-39:39),84,207);
  if(id===7)s.lane=clamp(Math.floor((x-27)/66),0,5);
  if(id===8){
    for(let k=0;k<3;k++){
      const a=angle+[-1.02,.03,1.02][k]*s.turn;
      s.targets.push({x,y,dx:Math.cos(a),dy:Math.sin(a)});
    }
  }
  b.cast=s;
  b.fullWindup=b.windup=charge;
  b.recovering=0;b.moving=false;
  sound([333,124,444][world],charge,.049,"triangle",[830,312,222][world]);
  status(d.spells[spell]+" · "+d.hints[spell]);
}
function stepEvolvedSpell(b,dt){
  const s=b.spellCast;
  s.age+=dt;
  const t=s.age-s.charge;
  b.windup=Math.max(0,-t);
  if(s.id===3&&s.targets.length<4&&t>=(s.targets.length*.39-.51)){
    s.targets.push({x:player.x,y:player.y});
  }
  if(s.id===2){
    const p=ramp(s.age,.32,s.charge);
    position(b,lerp(s.ox,s.x,p),lerp(s.oy,s.y,p));
  }
  if(t>=0){
    if(!s.released){
      s.released=true;bossVfx.release(b);
      b.swingTime=s.duration;
      const d=ascendants[s.world];
      burst(b.x,b.y-22,d.ink,12,59);
      sound([550,120,690][s.world],.43,.08,"triangle",46);
    }
    b.anim=Math.max(0,s.duration-t);
  }
  spellGeometry(b,false);
  if(t>=s.duration){
    bossVfx.finish(b,s);
    b.windup=b.anim=0;b.spellCast=null;b.cast=null;b.recovering=training?.68:.41;
  }
}
function evolvedPose(b,state,m){
  const s=b.spellCast;
  if(!s){
    const t=b.clock;
    if(b.moving||m.hover){
      const p=m.hover?t*1.54:b.stride/m.span;
      const k=Math.floor(p*5)%5;
      state.key=k;
      if(!motionReduced)state.y-=m.hover+lerp(m.rise[k],m.rise[(k+1)%5],smooth(p*5%1));
    }else{
      state.key=6;
      if(!motionReduced&&!b.frozen)state.y-=1.4*Math.sin(t*2.1)**2;
    }
    return state;
  }
  const q=unit(s.age/s.charge),t=s.age-s.charge,f=unit(t/s.duration);
  const high=[1,2,4,5,7].includes(s.id);
  let key=t<0?(high?sampleEnemy([10,.19,15,.46,16,.75,17],q):sampleEnemy([10,.27,11,.58,12,.86,13],q)):
    (high?sampleEnemy([18,.28,19,.65,15,.85,10],f):sampleEnemy([14,.38,13,.75,11,.9,10],f));
  let lift=m.hover,reach=0;
  switch(s.id){
    case 0:
      if(t>=0){
        key=sampleEnemy([14,.68,13,.76,14,.88,13,.96,11],f);
        lift+=1.7*Math.sin(f*Math.PI*3)**2;
      }
      reach=t<0?-6*Math.sin(q*Math.PI)+6*ramp(q,.84,1):6*(1-ramp(f,.74,1));break;
    case 1: if(t>=0)key=f<.52?17:f<.83?18:19;break;
    case 2: lift+=Math.sin(Math.PI*ramp(q,.24,1))*42;break;
    case 3:
      if(t>=0){
        const beat=t%.39/.39;
        key=sampleEnemy([14,.27,13,.48,11,.69,12,.94,13],beat);
        reach=10*(1-ramp(beat,.12,.71)+ramp(beat,.78,1)*(t<1.17?1:0));
      }else reach=10*ramp(q,.82,1);
      break;
    case 4: if(t>=0)key=f<.56?17:f<.82?16:15;break;
    case 5: lift+=Math.sin(Math.PI*ramp(q,.53,1))*13;break;
    case 6:
      if(t>=0)key=sampleEnemy([14,.25,13,.38,14,.61,13,.72,14,.89,12],f);
      lift+=8*Math.sin(Math.PI*unit(s.age/(s.charge+s.duration)));break;
    case 7:
      if(t>=0)key=f<.29?17:f<.58?18:f<.8?17:19;
      lift+=15*Math.sin(Math.PI*unit(s.age/(s.charge+s.duration)));break;
    case 8: if(t>=0)key=sampleEnemy([12,.45,13,.64,14,.9,10],t%.49/.49);break;
  }
  state.key=16+key;
  if(!motionReduced){state.x+=reach*b.fx;state.y+=reach*b.fy-lift}
  return state;
}
