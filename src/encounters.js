const regions = [
  { elite:"shardling", element:"frost", trap:"Ice Spikes", radius:20, period:4.35, damage:8, active:.38 },
  { elite:"cinder", element:"ember", trap:"Fire Vent", radius:20, period:4.8, damage:10, active:1.08 },
  { elite:"harpy", element:"void", trap:"Soul Drain", radius:23, period:5, damage:9, active:.35 }
];

const eliteStats = {
  shardling:{hp:59,speed:31,reach:91,damage:8,wind:.83,radius:8},
  cinder:{hp:67,speed:43,reach:51,damage:13,wind:.78,radius:9},
  harpy:{hp:54,speed:35,reach:108,damage:11,wind:.91,radius:8}
};

// Each group has a front line, a flanker and a back line. Shuffle only
// between equivalent posts, keeping casters out of the player's entry lane.
function planEncounter(cell, finalRoom, rng) {
  const {elite} = regions[cell.biome];
  const opening = cell.id===0;
  const guard = rng()<.5 ? "brawler" : "brute";
  let pack;
  if (opening) pack=["brawler","runner","spitter"];
  else if (finalRoom) pack=["brute","runner","brawler","spitter",elite];
  else pack=[guard,"runner","runner",elite];


  const incoming = Object.keys(cell.links).find(dir=>cell.links[dir]===cell.id-1);
  const entry = incoming ? exits[incoming] : {x:225,y:205};
  const points=[];
  for (const y of [83, 143, 204]) {
    for (const x of [79,139,194,257,315,372]) {
      const spot = {x,y};
      if (inObstacle(cell,x,y,14) || distance(entry,spot)<92) continue;
      if (Object.keys(cell.links).some(key=>distance(exits[key],spot)<60)) continue;
      points.push(spot);
    }
  }
  const posts=shuffled(points,rng).sort((a,b)=>distance(a,entry)-distance(b,entry));
  cell.spawns = pack.map(kind=>{
    const rear = kind==="spitter" || kind===elite;
    const band = Math.min(3,posts.length);
    const offset = Math.floor(rng()*band);
    const index = rear ? posts.length-1-offset : offset;
    const [spot] = posts.splice(index,1);
    return {kind,...spot};
  });

  // The opening pincer uses a spare post without rerolling the room.
  if(opening&&posts.length>1)cell.spawns.push({kind:"runner",...posts.shift()});
  const sites = shuffled([
    [80,117],[85,177],[145,116],[149,174],[186,144],[225,110],[225,145],
    [266,143],[302,118],[303,176],[371,116],[366,177],[190,193],[258,192]
  ],rng);
  cell.traps=[];
  for(const [x,y] of sites) {
    const point={x,y};
    if (inObstacle(cell,x,y,25) || distance(entry,point)<72) continue;
    if (cell.spawns.some(s=>distance(s,point)<32)) continue;
    if (cell.traps.some(s=>distance(s,point)<75)) continue;
    cell.traps.push({x,y, clock:-.55-cell.traps.length*1.18, triggered:false, victims:new Set()});
    if (cell.traps.length===(opening?2:3)) break;
  }
}

function updateTraps(dt) {
  if (room.cleared || !room.traps) return;
  if(!training)dt*=.76+.04*dungeon.curve.index;
  if(wildZone(room.biome))return stepWildPlates(dt);
  const trap = regions[room.biome];
  for (const plate of room.traps) {
    plate.clock+=dt*(voyage?.asura?1.34:1.18);
    if (plate.clock >= trap.period) {
      plate.clock -= trap.period;
      plate.triggered=false;
      plate.victims.clear();
    }
    const time = plate.clock-1.05;
    if (time<0) {
      if (plate.clock>0 && trap.element==="void" && player.dashTime<=0 && distance(player,plate)<59 &&
          clearLine(room,plate.x,plate.y,player.x,player.y)) {
        const [dx,dy]=norm(plate.x-player.x,plate.y-player.y);
        position(player, player.x+dx*dt*23,player.y+dy*dt*23);
      }
      continue;
    }
    if (time>=trap.active) continue;
    if (!plate.triggered) {
      plate.triggered=true;
      impact(plate.x,plate.y,trap.element,trap.radius,.44);
      sound([674,118,264][room.biome],.19,.047,"triangle",67);
    }
    for (const actor of [player,...activeEnemies()]) {
      if (actor.kind==="boss"||plate.victims.has(actor)||elevation(actor)>10) continue;
      const d = Math.hypot(actor.x-plate.x,(actor.y-plate.y)/.71);
      if (d>trap.radius+2) continue;
      plate.victims.add(actor);
      if (actor===player) {
        const hp=player.hp;
        damagePlayer(trap.damage,plate.x,plate.y);
        if (player.hp<hp) {
          if (trap.element==="frost") player.slow=.82;
          status(trap.trap+" · Dodge as the red ring fills");
        }
      } else {
        hurtEnemy(actor,24,dungeon.world.color);
        stunEnemy(actor,.48);
      }
    }
  }
}

function stampTrap(plate) {
  if(wildZone(room.biome))return drawWildPlate(plate);
  const {x,y,clock}=plate;
  const trap=regions[room.biome];
  const charging=clock>=0 && clock<1.05;
  const firing=clock>=1.05 && clock<1.05+trap.active;
  const color=dungeon.world.color;
  const bright = charging || firing;
  const r=trap.radius;
  const edge=bright ? "#ff6260" : "#837a99";
  const inner=bright ? color : dungeon.world.ink;
  pixelOval(x,y+2,r+2,r*.71+1,"#09081abe",true);
  pixelOval(x,y+1,r+1,r*.71+1,"#151129",true);
  pixelOval(x,y+1,r,r*.71,bright?"#b3263b":"#43415c",true);
  pixelOval(x,y,r,r*.71,"#1e1935",true);
  pixelOval(x,y,r,r*.71,edge);
  pixelOval(x,y,r-2,(r-2)*.71,"#0b0e20",true);
  pixelOval(x,y,r-4,(r-4)*.71,inner);
  glow(x,y,r,color,bright?.28:.18);
  for (let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    const px=x+Math.round((r-1)*Math.cos(angle));
    const py=y+Math.round((r-1)*.71*Math.sin(angle));
    box(ctx,px-2,py-2,5,5,"#161730");
    box(ctx,px-1,py-2,3,5,bright?"#d34529":"#66627b");
    box(ctx,px-2,py-1,5,3,bright?"#ffc541":"#9d93a2");
    box(ctx,px-1,py-1,3,3,bright?"#ff6729":dungeon.world.ink);
    box(ctx,px,py-1,1,2,bright?"#fff6cb":color);
  }
  if (charging || firing) {
    const amount=Math.min(clock/1.05,1);
    pixelOval(x,y,r*amount,r*.71*amount,"#ff384d66",true);
    pixelOval(x,y,r*amount,r*.71*amount,"#ffbd65");
    if(charging && distance(plate,player)>r+9) pixelText(ctx,"!",x-1,y-r*.71-15,"#fff190",2);
  }
  const pattern=[
    ["...#...","..###..","#..#..#",".#####.","#..#..#","..###..","...#..."],
    ["....#..","...##..",".#.###.",".####.#","###.###","##...##",".#####."],
    ["..###..",".#...#.","#..##.#","#.#.#.#","#.##..#",".#...#.","..###.."]
  ][room.biome];
  pattern.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(row[i]==="#") box(ctx,x-7+i*2,y-7+j*2,2,2,bright?"#fff7df":color);
  });
  if (charging && trap.element==="void") {
    for(let i=0;i<12;i++) {
      const angle=i*2.84+ambient*2;
      const d=r+(i*11-clock*31+62)%31;
      box(ctx,x+d*Math.cos(angle),y+d*Math.sin(angle)*.71,2,2,i%2?"#d081ff":"#f964fa");
    }
  }
  if (firing && trap.element==="ember") {
    for (const dx of [-11,0,11]) flame(x+dx,y+4,17,ambient+dx);
  }
}

function shootEnemy(enemy) {
  const {kind,x,y,strikeX,strikeY}=enemy;
  const angle=Math.atan2(strikeY-y,strikeX-x);
  const type=regions[room.biome].element;
  const spread=volley(enemy);
  const speed=training?109:room.biome===0?174:155;
  for (const offset of spread) {
    shots.push({x,y,muzzle:.18,side:enemy.face||1,vx:Math.cos(angle+offset)*speed,vy:Math.sin(angle+offset)*speed,
      damage:enemy.damage,life:2.15,type});
  }
  sound(193,.15,.05,"triangle",85);
}

function enemyAim(enemy,progress) {
  const x=enemy.x, y=enemy.y;
  const dx=enemy.strikeX-x, dy=enemy.strikeY-y;
  const base=Math.atan2(dy,dx);
  const length=Math.max(38, Math.hypot(dx,dy)+16);
  const offsets=volley(enemy);
  for (const offset of offsets) {
    for (let i=8;i<length;i+=5) {
      const u=x+Math.cos(base+offset)*i, v=y+Math.sin(base+offset)*i;
      if(inObstacle(room,u,v)) break;
      box(ctx,u,v-2,3,1.5,i<length*progress?"#fff493":"#ff755c");
    }
  }
}

// Shared roles use the same silhouette within the full region palette.
const armyFrames={
  brawler0:[27,16,295,286,34],runner0:[322,51,322,258,27],spitter0:[646,3,326,302,35],brute0:[957,7,338,299,42],shardling0:[1292,5,324,311,34],
  brawler1:[7,330,317,282,35],runner1:[325,380,312,238,28],spitter1:[644,320,315,304,36],brute1:[954,335,361,280,40],cinder1:[1324,331,287,288,31],
  brawler2:[0,637,320,304,35],runner2:[305,676,326,266,26],spitter2:[634,628,330,317,35],brute2:[926,628,380,320,42],harpy2:[1265,640,354,311,33]
};
function clipArmy(painter,name,x,y,w,h) {
  const outline={
    spitter0:[[646,3],[972,3],[972,116],[943,141],[943,305],[646,305]],
    brute0:[[957,121],[1012,7],[1295,7],[1295,69],[1281,151],[1295,193],[1295,306],[957,306]],
    shardling0:[[1292,5],[1616,5],[1616,316],[1292,316],[1306,199],[1292,162]],
    brawler2:[[0,637],[320,637],[320,744],[288,782],[278,941],[0,941]],
    runner2:[[305,787],[327,749],[329,676],[631,676],[631,942],[305,942]],
    spitter2:[[634,628],[964,628],[964,717],[918,780],[918,945],[634,945]],
    brute2:[[926,782],[982,628],[1246,628],[1265,779],[1306,809],[1306,948],[926,948]],
    harpy2:[[1265,640],[1619,640],[1619,951],[1304,951],[1304,796],[1265,778]]
  }[name];
  if (!outline) return;
  painter.beginPath();
  for(const [u,v] of outline) painter.lineTo((u-x)*painter.canvas.width/w,(v-y)*painter.canvas.height/h);
  painter.closePath();
  painter.clip();
}

function markThreat() {
  if (room.cleared||player.dashTime>0)return;
  const plate=wildZone(room.biome)?wildWarningAtPlayer():room.traps?.find(t=>t.clock>0 && t.clock<1.05 &&
    Math.hypot(t.x-player.x,(t.y-player.y)/.71)<regions[room.biome].radius+4);
  if(!plate&&!ambushWarning()&&!deathtrapWarning())return;
  const x=player.x, y=Math.max(8,player.y-57);
  for(let row=-7;row<=7;row++) {
    const width=7-Math.abs(row);
    box(ctx,x-width,y+row,2*width+1,1,"#620f24");
    if (width>0) box(ctx,x-width+1,y+row,2*width-1,1,"#ff412b");
  }
  pixelText(ctx,"!",x-1,y-4,"#fff7af",1.8);
}

// Fast enemies choose a landing point once. The final leap is simulated in
// the room, so a sidestep punishes the miss and a stun cuts it short.
const packReach=[
  {runner:44,brawler:24,brute:27},
  {runner:48,brawler:27,brute:26},
  {runner:53,brawler:28,brute:28}
];
function beginEnemySwing(a,gap){
  a.pattern++;
  const leap=a.kind==="runner",melee=!!packReach[room.biome][a.kind];
  const long=melee&&gap>a.reach+3;
  a.fullWindup=a.wind+(long?(leap?.135:.049):0);
  a.windup=a.fullWindup;
  a.stepIn=null;
  if(melee){
    const stop=leap?12:a.kind==="brute"?17:14;
    const drift=Math.max(0,gap-stop);
    if(drift>1){
      a.stepIn={x:a.x,y:a.y,dx:a.fx*drift,dy:a.fy*drift,start:leap?.55:.72};
    }
  }
  const lock=!melee||long||leap;
  a.strikeX=lock?player.x:a.x+a.fx*a.reach*.72;
  a.strikeY=lock?player.y:a.y+a.fy*a.reach*.72;
  a.strikeRadius=a.kind==="harpy"?23:a.kind==="cinder"?21:a.reach*.85;
}
function enemyLunge(a,dt){
  if(!a.stepIn)return;
  const {dx,dy,start}=a.stepIn;
  const progress=1-Math.max(0,a.windup-dt)/a.fullWindup;
  if(progress<=start)return;
  const step=ramp(progress,start,1)-ramp(1-a.windup/a.fullWindup,start,1);
  position(a,a.x+dx*step,a.y+dy*step);
  if(a.kind==="runner"&&!motionReduced&&Math.hypot(dx,dy)>22){
    if(!a.lastPrint||distance(a.lastPrint,a)>8){
      a.lastPrint={x:a.x,y:a.y};
      burst(a.x,a.y,dungeon.world.light,2,17);
    }
  }
}
function volley(a){
  if(a.kind==="shardling")return !training&&a.pattern%2===0?[-.54,-.27,0,.27,.54]:[-.35,0,.35];
  if(a.kind!=="spitter"||training)return [0];
  return a.pattern%2===0?[-.39,-.13,.13,.39]:[-.29,0,.29];
}
