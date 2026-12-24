// Every cast stores its aim before the warning appears. Moving or dashing
// during the warning always leaves a way out, even in phase two.
const hazards = [];
const shockwaves = [];
const ghosts = [];
const bossSpells = [
  ["Ice Spear", "Shatter Ring", "Blizzard"],
  ["Siege Charge", "Meteor Rain", "Hellfire"],
  ["Black Hole", "Violet Starfall", "Shadow Shift"]
];

function impact(x, y, type, radius = 26, duration = .38) {
  shockwaves.push({ x, y, type, radius, life:duration, total:duration });
}

function circleDanger(x, y, radius, delay, type, damage, elite) {
  const spell=room.kind==="boss"?enemies[0]?.cast?.spell:undefined;
  hazards.push({ x, y, radius, life:delay, total:delay, type, damage, spell, elite });
}

function fan(x, y, angle, count, spread, speed, type) {
  if(!training)speed*=1.26;
  const full = spread >= Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const offset = full ? i * spread / count : (i / (count - 1) - .5) * spread;
    shots.push({ x, y, vx:Math.cos(angle + offset)*speed, vy:Math.sin(angle + offset)*speed,
      damage:10, life:3.6, type, royal:true });
  }
}

function updateHazards(dt) {
  for (let i = hazards.length - 1; i >= 0; i--) {
    const zone = hazards[i];
    if (enemies[0]?.kind === "boss" && enemies[0].frozen>0 && enemies[0].windup>0) continue;
    zone.life -= dt;
    if (zone.type === "void" && player.dashTime <= 0 && distance(zone, player) < 95) {
      const [x, y] = norm(zone.x - player.x, zone.y - player.y);
      position(player, player.x + x * dt * 31, player.y + y * dt * 31);
    }
    if (zone.life > 0) continue;
    const inside = Math.hypot(zone.x - player.x, (zone.y - player.y) / .76) < zone.radius + 3;
    if (inside) damagePlayer(zone.damage, zone.x, zone.y);
    if(zone.elite!=null)sentinelFX.pop(zone.elite,zone.x,zone.y,zone.radius);
    else if(zone.spell!=null){
      const name=zone.type==="ember"?"vent":zone.type==="frost"?"ice":"portal";
      bossVfx.echo(enemies[0],name,zone.x,zone.y,zone.radius,.47);
    }else impact(zone.x, zone.y, zone.type, zone.radius, .48);
    burst(zone.x,zone.y,zone.elite!=null?champions[zone.elite].ink:dungeon.world.color,zone.elite!=null?5:13,76);
    shake = Math.max(shake, .1);
    sound(zone.type === "ember" ? 82 : 210, .17, .065, "triangle", 41);
    hazards.splice(i, 1);
  }
}

function beginCast(boss,spell=chooseSpell(boss)) {
  const world = dungeon.world.biome;
  const rage = boss.hp <= boss.maxHp / 2;
  const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
  const cast = { world, spell, angle, rage, x:player.x, y:player.y,ox:boss.x,oy:boss.y };
  boss.cast = cast;
  boss.windup = boss.fullWindup = (rage ? .64 : training ? .83 : .69) + (spell === 0 ? .12 : 0);
  const delay = boss.windup;
  const step = (value, lo, hi) => clamp(value, lo, hi);
  if (world === 0) {
    if (spell === 1) circleDanger(boss.x,boss.y,49,delay,"frost",17);
    if (spell === 2) {
      for (let i = 0; i < (rage ? 7 : 5); i++) {
        const shift = (i % 2 === 0 ? 1 : -1) * Math.ceil(i/2) * 32;
        circleDanger(step(player.x+shift,36,414),step(player.y+shift*.32,56,231),25,delay+i*.105,"frost",15);
      }
    }
  } else if (world === 1) {
    if (spell === 0) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const reach = Math.max(0, Math.min(245, (dx > 0 ? 405-boss.x : boss.x-45)/Math.max(.001,Math.abs(dx)),
        (dy > 0 ? 228-boss.y : boss.y-60)/Math.max(.001,Math.abs(dy))));
      cast.toX = boss.x + dx * reach;
      cast.toY = boss.y + dy * reach;
    } else if (spell === 1) {
      for (let i=0; i < (rage ? 7 : 5); i++) {
        const theta = i * 2.4;
        const r = i === 0 ? 0 : 50;
        circleDanger(step(player.x+Math.cos(theta)*r,40,410),step(player.y+Math.sin(theta)*r*.8,59,230),29,delay+i*.135,"ember",18);
      }
    } else {
      circleDanger(boss.x, boss.y, 60, delay, "ember", 20);
    }
  } else {
    if (spell === 0) circleDanger(player.x,player.y,37,delay+.22,"void",17);
    if (spell === 2) {
      cast.x = clamp(player.x,58,392);
      cast.y = clamp(player.y,77,215);
      circleDanger(cast.x,cast.y,38,delay,"void",16);
    }
  }
  sound([420,128,300][world],delay,.038,"triangle",[820,59,120][world]);
}

function releaseCast(boss) {
  const {world,spell,angle,rage,x,y,toX,toY} = boss.cast;
  boss.recovering = training ? (rage?.56:.88) : .52;
  boss.anim=boss.swingTime=[.37,.39,.34][world];
  bossVfx.fired(boss);
  if (world === 0) {
    if (spell === 0) fan(boss.x,boss.y,angle,rage?7:5,1.35,137,"frost");
    if (spell === 1) fan(boss.x,boss.y,angle,rage?12:8,Math.PI*2,79,"frost");
  } else if (world === 1) {
    if (spell === 0) {
      boss.charge = {toX,toY,speed:rage?460:training?380:430};
    } else if (spell === 2) {
      fan(boss.x,boss.y,angle,rage?12:8,Math.PI*2,99,"ember");
    }
  } else {
    if (spell === 1) {
      fan(boss.x,boss.y,angle,rage?13:9,Math.PI*2,83,"void");
      fan(boss.x,boss.y,angle+.24,rage?10:7,Math.PI*2,53,"void");
    }
    if (spell === 2) {
      impact(boss.x,boss.y,"void",33);
      position(boss,x,y);
      fan(x,y,angle,rage?8:5,Math.PI*2,74,"void");
    }
  }
  sound(110,.21,.11,"triangle",34);
}

function updateBoss(boss, dt) {
  if(boss.spellCast?.signature){bossDuels.tick(boss,dt*(training?1:dungeon.curve.tempo));return}
  if(boss.spellCast?.routine){
    tickRoutine(boss,dt*(training||boss.phase!==2?1:boss.hp<=boss.maxHp*.25?1.28:1.11));return
  }
  if(boss.phase===2&&boss.spellCast){
    stepEvolvedSpell(boss,dt*(training?1:boss.hp<=boss.maxHp*.25?1.28:1.11));return
  }
  if (boss.charge) {
    const {toX,toY,speed} = boss.charge;
    const remaining = Math.hypot(toX-boss.x,toY-boss.y);
    const [x,y] = norm(toX-boss.x,toY-boss.y);
    const step = Math.min(remaining,dt*speed);
    if(!motionReduced&&(!ghosts.length||distance(ghosts.at(-1),boss)>10)){
      ghosts.push({x:boss.x,y:boss.y,kind:"boss",phase:boss.phase,lord:boss.lord,fx:boss.fx,key:combatFrame(boss).key,life:.14});
    }
    boss.stride+=step;
    const blocked=position(boss,boss.x+x*step,boss.y+y*step);
    if (distance(player,boss)<26&&clearLine(room,boss.x,boss.y,player.x,player.y)) damagePlayer(19,boss.x,boss.y);
    if (blocked||remaining<=step+.1) {
      boss.charge = null;
      boss.anim=boss.swingTime=.22;
      bossVfx.echo(boss,"vent",boss.x,boss.y,43,.45);
      shake = .18;
    }
    return;
  }
  if (boss.windup > 0) {
    boss.windup = Math.max(0,boss.windup-dt);
    if (!boss.windup) releaseCast(boss);
    return;
  }
  if(boss.anim>0)return;
  [boss.fx,boss.fy] = norm(player.x-boss.x,player.y-boss.y);
  if(Math.abs(boss.fx)>.14)boss.face=Math.sign(boss.fx);
  const gap = distance(player,boss);
  if (boss.recovering <= 0) {
    const spell=chooseSpell(boss);
    bossDuels.start(boss,spell);
  } else if(bossBrain.between(boss,dt)||skirtPillar(boss,dt))return;
  else if(boss.lord||wildZone(room.biome)){
    rivalFootwork(boss,gap,dt);
  } else if (gap > 31 || gap < 16) {
    const speed = gap < 16 ? -48 : training?(boss.hp<=boss.maxHp/2?81:68):boss.phase===2?101:88;
    const before={x:boss.x,y:boss.y};
    position(boss, boss.x+boss.fx*speed*dt,boss.y+boss.fy*speed*dt);
    const moved=distance(before,boss);
    boss.moving=moved>.001;
    if(boss.moving)actorStep(boss,moved,speed<0);
  }
}

function updateBossBar() {
  const boss = room.kind === "boss" && enemies[0];
  const bar = $("#bossBar");
  bar.hidden = !boss || boss.hp <= 0;
  bossDuels.hud(boss);
  if (bar.hidden) return;
  const d=lordOf(boss),second=boss.phase===2||!!boss.rite;
  bar.classList.toggle("second",second);
  bar.style.setProperty("--evolved",d.ink);
  const rage=!training&&boss.phase===2&&boss.hp<=boss.maxHp*.25;
  setLabel($("#bossName"),second?d.name+(rage?" · ENRAGED":"  ·  II"):d.base);
  setLabel($("#bossSkill"),boss.rite?"AWAKENED":boss.broken>0?"GUARD BREAK ×1.35":
    boss.spellCast?((boss.spellCast.link>1?"CHAIN ×"+boss.spellCast.link+"  ·  ":"")+(second?d.spells:d.first)[boss.spellCast.spell]):boss.windup>0?bossSpells[room.biome][boss.cast.spell]:boss.hp+" / "+boss.maxHp);
  const pressure=$("#stagger");
  pressure.style.width=(boss.broken>0?100*boss.broken/boss.breakTime:boss.pressure||0)+"%";
  pressure.classList.toggle("broken",boss.broken>0);
  pressure.classList.toggle("braced",boss.broken<=0&&boss.braced>0);
  $("#bossLife").style.width = 100*boss.hp/boss.maxHp + "%";
}
