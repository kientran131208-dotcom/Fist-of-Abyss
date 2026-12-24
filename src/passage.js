// Independent rolls keep the same map, traps and loot when pack sizes change.
function planWaves(cell,c,asura){
  const dice=randomizer(cell.seed^0x145f13),local=newMobs[cell.biome];
  const opening=c.map===0&&cell.id===0;
  const crowd=c.extraMob+(asura?20:0);
  const first=c.pack+Number(dice()*100<crowd&&!opening);
  const second=c.pack+Number(dice()*100<crowd+12&&!opening);
  const wild=wildZone(cell.biome);
  const native=wild?local:[...local,regions[cell.biome].elite];
  const pool=wild?local:[...native,"runner","brawler","brute","spitter"];
  const ranged=kind=>wild?kind===local[1]:["spitter","shardling","harpy","owl","bomber","watcher"].includes(kind);
  // Let melee fighters approach first. Cap ranged attackers so their
  // volleys leave an escape route even in a crowded room.
  function lineup(size,initial){
    const kinds=[];
    let rear=c.index<3&&!asura?1:2;
    function add(kind){
      if(kinds.length===size||(ranged(kind)&&!rear))return;
      if(ranged(kind))rear--;
      kinds.push(kind);
    }
    initial.forEach(add);
    while(kinds.length<size)shuffled(pool,dice).forEach(add);
    return kinds.sort((a,b)=>Number(ranged(a))-Number(ranged(b)));
  }
  const kinds=lineup(first,cell.spawns.map(s=>s.kind));
  const entry=exits[Object.keys(cell.links).find(dir=>cell.links[dir]===cell.id-1)];
  const start=entry?{x:entry.x-entry.dx*23,y:entry.y-entry.dy*23}:{x:225,y:205};
  const points=wavePositions(cell,start,first,true);
  cell.spawns=kinds.map((kind,i)=>({kind,...points[i]}));
  cell.wave=1;
  cell.nextWave=lineup(second,shuffled(native,dice));
  if(!opening)rollChampion(cell,c,asura);
}
function wavePositions(cell,actor,count=cell.nextWave.length,opening=false){
  const candidates=[];
  const doors=Object.keys(cell.links).map(dir=>exits[dir]);
  function offer(p){
    if(inObstacle(cell,p.x,p.y,16)||distance(actor,p)<101)return;
    if(cell.traps.some(t=>distance(t,p)<32)||doors.some(d=>distance(d,p)<39))return;
    candidates.push(p);
  }
  if(opening)for(const {x,y} of cell.spawns)offer({x,y});
  // Two staggered grids leave spare positions when a player camps in the middle.
  for(let row=0;row<11;row++)for(let col=0;col<21;col++)
    offer({x:54+col*16.5+(row%2)*8,y:71+row*14.5});
  const spots=shuffled(candidates,randomizer(cell.seed^(opening?0x7299d3:0x7529ab))),chosen=[];
  // Favour spacing over distance once a spot is clear of the fighter.
  for(const p of spots){
    // The lower corners sit behind the joystick and attack buttons on phones.
    const underControls=p.y>181&&(p.x<94||p.x>355);
    p.space=Math.min(distance(actor,p)*.64,underControls?44:100);
  }
  while(chosen.length<count){
    const best=spots.reduce((a,b)=>a.space>=b.space?a:b);
    chosen.push({x:best.x,y:best.y});
    for(const p of spots)p.space=Math.min(p.space,distance(p,best));
  }
  return chosen.sort((a,b)=>distance(actor,a)-distance(actor,b));
}
function warnSecondWave(){
  gloveLinks.reset();
  const points=wavePositions(room,player);
  room.incoming={elapsed:0,duration:.92,spawns:room.nextWave.map((kind,i)=>({kind,...points[i]}))};
  room.nextWave=null;
  room.ambush=null;
  shots.length=hazards.length=0;
  updateRoomInfo();updateHud();
  status(room.champion?"Elite · "+champions[room.champion.form].name:"Wave 2 incoming");
}
function arriveSecondWave(dt){
  const wave=room.incoming;
  wave.elapsed+=dt;
  if(wave.elapsed<wave.duration)return;
  room.wave=2;
  room.incoming=null;
  for(const [i,p] of wave.spawns.entries()){
    const enemy=makeEnemy(p,i);
    enemy.recovering=Math.max(.72,enemy.recovering);
    if(i===room.champion?.slot)awakenChampion(enemy,room.champion);
    enemies.push(enemy);
    burst(p.x,p.y-8,dungeon.world.light,12,46);
    ripples.push({x:p.x,y:p.y,life:.31,total:.31,radius:24,color:dungeon.world.color});
  }
  armAmbush();
  updateRoomInfo();updateHud();
}
function drawArrivals(){
  const wave=room.incoming;
  if(!wave)return;
  const strength=wave.elapsed/wave.duration;
  for(const [index,{x,y}] of wave.spawns.entries()){
    if(index===room.champion?.slot){
      pixelOval(x,y,26,13,"#ffdc70");
      label(x,y-25,champions[room.champion.form].name,"#ffe388");
    }
    const radius=motionReduced?18:Math.round(22-7*strength);
    pixelOval(x,y,radius,Math.round(radius*.51),"#200e2ccf",true);
    pixelOval(x,y,radius,Math.round(radius*.51),"#f77d52");
    pixelOval(x,y,11,5,"#ffc267");
    for(let j=0;j<6;j++){
      const a=TAU*j/6+(motionReduced?0:strength*1.7);
      const u=x+Math.round(radius*Math.cos(a)),v=y+Math.round(radius*.51*Math.sin(a));
      box(ctx,u-1,v-1,3,3,"#ffdd7f");
      if(!motionReduced)box(ctx,u,v-4-((j*13+strength*22)%21),1,3,"#ffb55b");
    }
    glow(x,y-6,23,"#ff7839",.24+strength*.26);
    pixelText(ctx,"!",x-1,y-16,"#fff6bc",2);
  }
}

function passagePrompt(door){
  pickup.style.setProperty("--loot",door.boon?"#ffd582":"#71ffdc");
  setLabel($("#lootName"),door.boon?"Hall of Boons":"Stage Gate");
  setLabel($("#lootEffect"),door.boon?"Choose 1 of 3 before stage 3":"Keep exploring "+dungeon.world.name);
  setLabel($("#interactLabel"),door.boon?"Choose a boon":"Enter stage 2");
}
function enterPassage(){
  if(mode!=="fight"||training||!voyage||!room.portal||voyage.leg>=3||realmDialog.open||ultimate||
    dungeon.cells.some(c=>c.kind==="fight"&&!c.cleared))return;
  const next={...voyage,leg:voyage.leg+1,seed:realmSeed(),charge:[...voyage.charge],
    fighter:packFighter(),gifts:[...voyage.gifts],time:playTime,hits};
  if(next.leg===2){
    start(false,next);
    return;
  }
  changeMode("crossing");
  chooseSupport(next,route=>{realmDialog.close();start(false,route)});
}
function touchPassage(event){
  const portal=room.portal;
  if(!portal)return false;
  const rect=canvas.getBoundingClientRect();
  const x=(event.clientX-rect.left)*WIDTH/rect.width,y=(event.clientY-rect.top)*HEIGHT/rect.height;
  if(Math.abs(x-portal.x)>58||y<portal.y-99||y>portal.y+12)return false;
  enterPassage();return true;
}
function paintPassage(door){
  const t=motionReduced?0:ambient,light=door.boon?"#ffcf70":"#7fffe3";
  ctx.save();ctx.translate(door.x,door.y);
  pixelOval(0,0,73,19,"#0a061b99",true);
  for(const [y,rx,ry,c] of [[4,60,14,"#120e21"],[1,59,13,"#926947"],[-1,57,13,"#231d32"],[-4,51,10,"#e6a35e"],[-5,50,10,"#231b38"]]){
    pixelOval(0,y,rx,ry,c,true);
  }
  drawFrame(ctx,"gate"+room.biome,0,-3,88);
  glow(0,-40,70,light,.36);
  for(const [r,c] of [[26,"#160d2a"],[24,light],[22,"#261936"],[19,door.boon?"#764124":"#1a5864"],[17,"#140c28"]]){
    pixelOval(0,-39,r,Math.round(1.3*r),c,true);
  }
  for(let i=0;i<18;i++){
    const a=i*TAU/18+t*.61;
    const x=Math.round(24*Math.cos(a)),y=Math.round(31*Math.sin(a))-39;
    if(i%3===0)gleam(x,y,3,"#fff5c5");
    else box(ctx,x-1,y-1,3,3,"#fff2b2");
  }
  const hover=motionReduced?0:Math.round(Math.sin(t*3)*2);
  glow(0,-39,28,light,.51);
  if(door.boon)drawFrame(ctx,"mandala",0,-23+hover,32);
  else for(const h of [-1,7])pixelLine([[-9,h-41+hover],[0,h-48+hover],[9,h-41+hover]],"#ecfff9",3);
  for(let j=0;j<19;j++){
    const y=(j*23+t*20)%75;
    const x=(j%2?1:-1)*(32+Math.round(20*Math.sin(j*24+t*.5)));
    box(ctx,x,-7-y,2,2,j%3?light:"#fff9cc");
  }
  ctx.restore();
}
