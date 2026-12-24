// Static geometry belongs to the room. Two side lanes stay accessible from
// every doorway. A separate stream never changes the floor's bosses or loot.
function bossCover(seed){
  const random=randomizer(seed^0x39c80f1c),pattern=Math.floor(random()*4);
  return [0,1].map(j=>{
    const low=(pattern>>j)&1;
    return {pillar:true,x:(j?328:85)+Math.floor(14*random()),y:(low?184:84)+Math.floor(12*random()),w:24,h:17};
  });
}
function paintPillar(wall,biome){
  const d=worlds[biome],ink=d.color,edge=d.light,dark=d.ink;
  const x=Math.round(wall.x+wall.w/2),y=wall.y+wall.h;
  const h=wall.h+22;
  bg.save();bg.translate(x,y);
  const rect=(u,v,w,h,c)=>box(bg,u,v,w,h,c);
  const rim=(u,v,w,c)=>rect(u,v,w,2,c);
  const line=(pts,c,n=1)=>pixelLine(pts,c,n,bg);
  const base=(v,w)=>{
    rect(-w,v,w*2,6,"#100e20");
    rect(1-w,v,w*2-2,4,"#38293d");
    rect(2-w,v,w-2,4,"#705163");rect(3-w,v+1,w-5,2,"#8e6871");
    rim(1-w,v,w*2-2,"#bd875d");rim(2-w,v,w-2,"#ffe398");
    rect(w-4,v+1,2,3,"#825039");
  };
  pixelOval(1,-2,18,6,"#06031680",true,bg);
  base(-5,15);base(-10,13);
  rect(-11,-h,22,h-10,"#0d0c20");
  rect(-9,-h,17,h-10,"#302641");rect(-9,-h,4,h-10,"#594a67");rect(-8,-h,1,h-10,edge+"ba");
  rect(4,-h,3,h-10,"#19132b");rect(7,-h,2,h-10,dark);
  for(let j=-14;j>-h;j-=7)rim(-8,j,16,"#0c0c2259");
  rect(-4,-h+3,8,h-16,dark);rect(-1,-h+4,2,h-18,ink);
  for(const k of [-1,1])line([[0,-14],[5*k,-21],[0,-28]],"#fdc969");
  glow(0,-21,11,ink,.42,bg);gleam(0,-21,3,edge,bg);
  base(-h-1,13);base(-h-5,15);
  rect(-12,-h-8,24,4,"#181326");rim(-10,-h-7,20,dark);
  for(const k of [-1,1]){
    line([[0,-h-16],[6*k,-h-8],[0,-h-3]],"#110e1f",3);
    line([[0,-h-15],[5*k,-h-8],[0,-h-4]],ink,2);
  }
  gleam(-1,-h-9,3,edge,bg);
  bg.restore();
}
function smashPillar(p){
  if(!p?.pillar||!room.obstacles.includes(p))return;
  room.obstacles=room.obstacles.filter(o=>o!==p);
  (room.rubble??=[]).push(p);
  paintDungeon(room);
  const x=p.x+p.w/2,y=p.y+p.h/2;
  burst(x,y-8,dungeon.world.color,19,84);
  burst(x,y-11,"#ffc674",14,62);
  heavySound(true,.93);shake=Math.max(shake,.16);
}
// Steering between attacks uses the same corner graph as a melee ultimate.
function skirtPillar(b,dt){
  if(!room.obstacles.length||clearLine(room,b.x,b.y,player.x,player.y,b.radius))return false;
  let best,score=Infinity;
  for(const node of approachRoutes(b,b.radius).slice(1)){
    if(!Number.isFinite(node.cost))continue;
    const cost=node.cost+distance(node,player)+(clearLine(room,node.x,node.y,player.x,player.y,4)?0:250);
    if(cost<score){score=cost;best=node}
  }
  if(!best)return false;
  while(best.via?.via)best=best.via;
  const dist=distance(best,b);
  if(dist<.1)return false;
  const before={x:b.x,y:b.y},p=Math.min(1,dt*100/dist);
  position(b,lerp(b.x,best.x,p),lerp(b.y,best.y,p));
  const moved=distance(before,b);
  if(moved<.01)return false;
  b.moving=true;actorStep(b,moved);return true;
}

// Add structures without mutating the reusable layout templates. Keep a
// clear route down the middle of each doorway, including the return trip.
function furnishArena(cell,curve){
  const boss=cell.kind==="boss",dice=randomizer(cell.seed^0x52e3d593);
  cell.obstacles=[...cell.obstacles];
  const entries=Object.values(exits).map(d=>({x:d.x-d.dx*23,y:d.y-d.dy*23}));
  const clearApproach=p=>entries.every(e=>distance(p,e)>53)&&(!boss||distance(p,{x:225,y:137})>101);
  const sites=[];
  for(let y=86;y<=202;y+=29)for(let x=76;x<=374;x+=27){
    const p={x:x+Math.floor(dice()*7)-3,y:y+Math.floor(dice()*7)-3};
    if(clearApproach(p))sites.push(p);
  }
  const order=shuffled(sites,dice);
  // One breakable on either flank. A single-block layout also gets a pillar.
  for(const side of [-1,1,0]){
    if(!side&&cell.obstacles.length>=4)break;
    const ward=!!side,w=ward?20:24,h=16;
    const spot=order.find(p=>(!side||(p.x-225)*side>36)&&!inObstacle(cell,p.x,p.y,44));
    if(spot)cell.obstacles.push({x:spot.x-w/2,y:spot.y-h/2,w,h,ward,pillar:!ward});
  }
  const count=boss?curve.bossPlates:curve.plates;
  const valid=sites.filter(p=>!inObstacle(cell,p.x,p.y,25));
  cell.traps=[];
  // Farthest-point placement spreads pressure across lanes. The clock
  // offsets keep all the plates from flashing or detonating together.
  for(let i=0;i<count;i++){
    let best,score=-1;
    for(const p of valid){
      const sep=Math.min(90,...cell.traps.map(t=>distance(t,p)));
      const value=sep+dice()*6;
      if(value>score){score=value;best=p}
    }
    // Pillars can cover a whole flank of the coarse grid. Try the gaps
    // between sites before dropping a trap from the late boss encounters.
    if((!best||score<46)&&boss&&curve.map!=null){
      for(let y=82;y<=206;y+=6)for(let x=72;x<=378;x+=6){
        const p={x,y};
        if(!clearApproach(p)||inObstacle(cell,x,y,25))continue;
        const sep=Math.min(90,...cell.traps.map(t=>distance(t,p)));
        if(sep>score){score=sep;best=p}
      }
    }
    if(!best||score<46)break;
    cell.traps.push({...best,clock:-(boss?1.5:.65)-i*regions[cell.biome].period/count,
      triggered:false,victims:new Set()});
  }
}
function paintWard(w,biome){
  const {light,color,ink}=worlds[biome];
  bg.save();bg.translate(w.x+10,w.y+16);
  const rect=(x,y,a,b,c)=>box(bg,x,y,a,b,c);
  const gem=(size,y,c)=>shape(bg,[[0,y-size],[size*.73,y],[0,y+size],[-size*.73,y]],c);
  pixelOval(0,-4,15,6,"#090719a8",true,bg);
  for(const [y,r] of [[-7,12],[-12,10],[-17,8]]){
    rect(-r,y,r*2,7,"#0c0b1c");rect(1-r,y+1,r*2-2,4,"#443043");
    rect(1-r,y+1,r,3,"#956451");rect(1-r,y+1,r*2-2,1,"#ffd485");
    rect(-3,y+1,6,4,ink);rect(-1,y+1,2,3,color);
  }
  gem(15,-24,"#130d21");gem(13,-24,"#ffbc59");gem(11,-24,ink);
  gem(9,-24,color);gem(5,-24,light);
  for(const k of [-1,1]){
    const hook=[[k*5,-13],[k*10,-19],[k*10,-26],[k*7,-23]];
    pixelLine(hook,"#170e23",5,bg);pixelLine(hook,"#ab6038",3,bg);
    pixelLine(hook,"#ffd884",1,bg);
  }
  glow(0,-24,17,color,.51,bg);gleam(-1,-25,3,light,bg);
  bg.restore();
}
function shatterWard(dx,dy,reach){
  if(room.cleared)return;
  for(const w of room.obstacles){
    if(!w.ward)continue;
    const x=w.x+10,y=w.y+8,rx=x-player.x,ry=y-player.y;
    if(Math.hypot(rx,ry)>reach||dx*rx+dy*ry<0||Math.abs(dx*ry-dy*rx)>18)continue;
    room.obstacles=room.obstacles.filter(o=>o!==w);
    (room.rubble??=[]).push(w);
    paintDungeon(room);
    const color=dungeon.world.color;
    impact(x,y,regions[room.biome].element,67,.38);
    burst(x,y-15,color,21,94);
    for(const e of activeEnemies()){
      if(Math.hypot(e.x-x,(e.y-y)/.78)>67+e.radius||!clearLine(room,x,y,e.x,e.y))continue;
      if(e.kind==="boss"){breakGuard(e,12);continue}
      hurtEnemy(e,Math.round(28*dungeon.curve.hp),color);
      if(e.hp>0)stunEnemy(e,.52);
    }
    shake=Math.max(shake,.11);
    break;
  }
}
