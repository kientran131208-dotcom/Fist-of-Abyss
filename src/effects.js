function bossWarnings(lord){
  bossVfx.remnants(lord);
  bossVfx.charge(lord);
  for(const zone of hazards)if(zone.spell!=null)bossVfx.pending(lord,zone);
  if(lord.spellCast?.signature)bossDuels.draw(lord);
  else if(lord.spellCast?.routine)bossVfx.routine(lord);
  else if(lord.spellCast)spellGeometry(lord,true);
  else if(!lord.lord&&(lord.windup>0||lord.charge))bossVfx.first(lord);
}
function dangerWarnings() {
  const lord=room.kind==="boss"&&enemies[0]?.kind==="boss"&&enemies[0];
  if(lord?.hp>0)bossPixels.pass(bossWarnings,lord);
  for(const zone of hazards) {
    if(lord&&zone.spell!=null)continue;
    if(zone.elite!=null){sentinelFX.zone(zone);continue}
    const {x,y,radius:r,life,total,type}=zone;
    const p=1-life/total;
    const color=wildZone(room.biome)?dungeon.world.color:type==="void"?"#fd7dff":type==="frost"?"#71faff":"#ff8035";
    pixelOval(x,y,r,r*.76,color+"2e",true);
    pixelOval(x,y,r,r*.76,"#ff6979");
    pixelOval(x,y,p*r,p*r*.76,color);
    if(type==="void") {
      ellipse(x,y,r*p*.75,r*p*.57,"#160529cc");
      for (let i=0;i<13;i++) {
        const a=ambient*6+i*2.41;
        const d=10+((i*4+80-ambient*35%40)%40);
        box(ctx,x+Math.cos(a)*d,y+Math.sin(a)*d*.76,2,2,color);
      }
    } else {
      line([[x-5,y],[x+5,y]],color);
      line([[x,y-5],[x,y+5]],color);
    }
  }
}
function royalShots(boss){
  for(const shot of shots)if(shot.royal&&!(shot.delay>0))bossVfx.shot(shot,boss);
}
function paintShot(shot) {
  const {type,vx,vy}=shot;
  const muzzle=shot.muzzle?ramp(shot.muzzle,0,.18):0;
  const x=shot.x+(shot.side||0)*12*muzzle,y=shot.y-18*muzzle;
  if(shot.elite!=null)return sentinelFX.shot(shot,x,y);
  const color=wildZone(room.biome)?dungeon.world.color:type==="void"?"#ea6eff":type==="ember"?"#ff712d":"#65ebff";
  glow(x,y,12,color,.72);
  for(let i=4;i>0;i--) {
    const d=i*.029;
    box(ctx,x-vx*d-1,y-vy*d-1,5-i,5-i,color+"99");
  }
  if(type==="frost") {
    const [dx,dy]=norm(vx,vy);
    for (let j=-6;j<=7;j++) {
      const n=Math.max(1,Math.round((7-Math.abs(j))*.52));
      pixelLine([[x+j*dx-dy*n,y+j*dy+dx*n],[x+j*dx+dy*n,y+j*dy-dx*n]],color,2);
    }
    pixelLine([[x-dx*3,y-dy*3],[x+dx*7,y+dy*7]],"#f8ffff",2);
  } else {
    pixelOval(x,y,5,5,color,true);
    pixelOval(x,y,3,3,type==="void"?"#3c095e":"#ffffb2",true);
    box(ctx,x-2,y-3,2,2,"#fff7b0");
  }
}

function atmosphere() {
  const color = room.biome === 9 ? "#ffe159" : dungeon.world.color;
  for (const x of [83,367]) {
    glow(x,230,29,color,.12+Math.sin(ambient*5)*.035);
  }
  if (motionReduced) return;
  for(let i=0;i<39;i++) {
    const x=(i*147.3+Math.sin(i+ambient*.75)*13+450)%450;
    const step=(ambient*(5+i%6)+i*89)%270;
    const y=room.biome===0 ? step : 270-step;
    ctx.globalAlpha=.31+Math.sin(i+ambient*2)*.18;
    box(ctx,x,y,i%3?1:1.5,i%4?1:2,color);
  }
  ctx.globalAlpha=1;
}

function combatEffects(){
  for(const effect of swipes)paintSwipe(effect);
  for(const fx of shockwaves)if(fx.elite==null) (specialGear[fx.type]?powerImpact:paintImpact)(fx);
  for(const f of fxTracks) if(f.kind!=="ko" && f.kind!=="hit" && f.kind!=="curio")powerTrack(f);
  if(!ultimate)drawForm();
  drawCounter();
  if(ultimate)duelTrails(ultimate);
}
function floatingDebris(){
  renderFragments();
  ctx.save();
  for(const p of motes) {
    ctx.globalAlpha=Math.min(1,p.life*6);
    box(ctx,p.x,p.y,p.size,p.size,p.color);
  }
  ctx.restore();
}
function render() {
  if(currentRite()&&!ultimate){renderAscension(enemies[0]);return}
  ctx.save();
  if(ultimate)frameDuel(ultimate);
  if(motionReduced===false&&player.slowWorld>0&&!ultimate){
    const z=1+.08*Math.sin(Math.PI*unit(player.slowWorld/.51));
    ctx.translate((1-z)*player.x,(1-z)*player.y);ctx.scale(z,z);
  }
  cameraImpact();
  if(shake>0 && hitStop<=0 && !motionReduced) ctx.translate(Math.round((Math.random()-.5)*shake*19),Math.round((Math.random()-.5)*shake*15));
  ctx.drawImage(backdrop,0,0,WIDTH,HEIGHT);
  atmosphere();
  if(!ultimate&&room.kind==="boss"&&!room.cleared)box(ctx,0,0,WIDTH,HEIGHT,"#0b04191b");
  for(const [direction,id] of Object.entries(room.links)) {
    paintDoor(direction,room.cleared,dungeon.cells[id],ambient);
  }
  drawFurniture();
  if (!room.cleared) for(const plate of room.traps||[]) stampTrap(plate);
  if(!ultimate)for(const fx of shockwaves)if(fx.elite!=null)sentinelFX.bloom(fx);
  drawAmbush();
  drawDeathtrap();
  if(!ultimate&&soulPool())drawSoulArts();
  if(!ultimate){drawCurioMarks();drawGloveLinks()}
  const visible=ultimate?enemies.filter(e=>e.hp>0||e.kick):activeEnemies();

  if(!ultimate)for(const a of visible)if(a.champion)drawChampionAim(a);
  const focused=spotlight();
  const target=ultimate?.focus||player.blessing.cast?.target;
  surgeBackdrop();
  if(!ultimate)drawBlessing();
  if(!focused)drawPet();
  if(!ultimate)for(const enemy of visible) if (enemy.windup>0 && enemy.kind!=="boss") telegraph(enemy);
  ctx.save();
  if(ultimate)ctx.globalAlpha=.42;
  dangerWarnings();
  ctx.restore();
  for(const fx of ripples) {
    const r=fx.radius*(1.15-fx.life/fx.total*.67);
    ctx.globalAlpha=fx.life/fx.total;
    pixelOval(fx.x,fx.y,r,r*.68,fx.color);
  }
  for(const ghost of ghosts){
    ctx.globalAlpha=ghost.life*2;
    if (ghost.kind==="player") {
      drawHero(ghost,ghost.state,true);
      continue;
    }
    paintFoe(frameOf(ghost),ghost.key??14,ghost.x,ghost.y,ghost.fx<0?-1:1);
  }
  ctx.globalAlpha=1;
  for (const f of fxTracks) if(f.kind==="ko")powerTrack(f);
  if(ultimate)drawSurgeFloor(ultimate);
  else for(const f of fxTracks)if(f.kind==="curio")powerTrack(f);
  if(focused){
    // Render secondary strikes and debris underneath the original sprites.
    // Telegraph borders, projectiles and contact sparks retain priority.
    combatEffects();
    floatingDebris();
    ctx.globalAlpha=1;
    shadeCombatants(visible);
    drawPet();
  }
  visible.sort((a,b)=>Number(a===target)-Number(b===target)||a.y-b.y);
  for (const actor of visible) {
    if(actor.kick)drawReaction(actor);else animatedBody(actor,ambient);
  }
  if(!ultimate)for(const a of visible)if(a.kind==="watcher")watcherRay(a);else if(a.anim>.14&&wildMobKinds[a.kind]!=null&&a.hunt)wildWarning(a);
  if(!ultimate&&room.kind==="boss"&&enemies[0]?.hp>0){
    const cast=enemies[0].spellCast;
    if(cast?.signature&&(cast.overlay.length||cast.window))bossPixels.pass(bossDuels.foreground,enemies[0]);
    if(cast&&!cast.signature&&cast.age>=cast.charge&&(cast.id===0||lordOf(enemies[0]).key==="salamander"))
      bossPixels.pass(bossVfx.mouths,enemies[0]);
  }
  for(const drop of room.drops) paintDrop(drop);
  if(!focused)combatEffects();
  if(!ultimate)for(const f of fxTracks)if(f.kind==="curio")gloveSparks(f);
  if(ultimate)liveFighter(ultimate);else drawPlayer();
  if(!ultimate)for(const f of fxTracks) if(f.kind==="hit")powerTrack(f);
  if(!ultimate && (fxTracks.some(f=>f.kind!=="ko") || shockwaves.length)){
    for(const enemy of visible) {
      if(enemy.windup<=0 || enemy.kind==="boss")continue;
      if(mobBook[enemy.kind]){warnRivalMob(enemy);continue}
      if(enemy.kind==="spitter" || enemy.kind==="shardling")enemyAim(enemy,1-enemy.windup/enemy.fullWindup);
      else pixelOval(enemy.strikeX,enemy.strikeY,enemy.strikeRadius,enemy.strikeRadius*.72,"#ff9c6a");
    }
  }
  // Preserve the boundary of a pending slam above bright elemental bursts.
  if(!ultimate)for (const zone of hazards) {
    pixelOval(zone.x,zone.y,zone.radius,zone.radius*.76,"#ff617c");
  }
  if(!ultimate)markThreat();
  const royal=enemies[0]?.kind==="boss"&&shots.some(z=>z.royal);
  if(royal)bossPixels.pass(royalShots,enemies[0]);
  for(const shot of shots)if(!(shot.delay>0)&&!(royal&&shot.royal))paintShot(shot);
  if(!focused)floatingDebris();
  if(focused&&popups.length)combatLabels(visible);
  else for(const p of popups) {
    ctx.globalAlpha=Math.min(1,p.life*4);
    const size=p.gold?1:2;
    const x=p.x-5;
    const y=Math.max(5,p.y-10);
    pixelText(ctx,p.damage,x+1,y+1,"#140825",size);
    pixelText(ctx,p.damage,x,y,p.color,size);
    if(p.gold) {
      ellipse(x-5,y+3,3,3,"#efa22a");
      ring(x-5,y+3,2.5,2.5,"#ffe96a");
    }
  }
  ctx.restore();
  if(ultimate && ultimate.step<0)shortIntro(ultimate);
  else if(ultimate&&mode==="fight")showFormBeat(ultimate);
}
