const exits = {
  n: { dx: 0, dy: -1, back: "s", x: 225, y: 49 },
  e: { dx: 1, dy: 0, back: "w", x: 423, y: 145 },
  s: { dx: 0, dy: 1, back: "n", x: 225, y: 239 },
  w: { dx: -1, dy: 0, back: "e", x: 27, y: 145 }
};
const layouts = [
  [{ x: 122, y: 121, w: 21, h: 35 }, { x: 307, y: 121, w: 21, h: 35 }],
  [{ x: 29, y: 158, w: 96, h: 39, wall: true }, { x: 325, y: 87, w: 96, h: 41, wall: true }],
  [{ x: 184, y: 105, w: 24, h: 19 }, { x: 245, y: 167, w: 24, h: 19 }],
  [{ x: 99, y: 93, w: 20, h: 19 }, { x: 332, y: 93, w: 20, h: 19 },
   { x: 99, y: 183, w: 20, h: 19 }, { x: 332, y: 183, w: 20, h: 19 }],
  [{ x: 156, y: 137, w: 36, h: 15 }, { x: 258, y: 137, w: 36, h: 15 }],
  [{ x: 203, y: 119, w: 45, h: 48, wall: true }]
];
const worlds = [
  { name: "Frostlands", rooms: ["Shattered Lake", "Snow Palace", "Mist Ravine"], boss: "Frostfang Tyrant", color: "#69eaff", ink: "#2752a3", light: "#cdfcff", biome: 0 },
  { name: "Volcano", rooms: ["Magma Forge", "Ash Bridge", "Crimson Peak"], boss: "Magma Bull King", color: "#ff8945", ink: "#b82c28", light: "#fff5a0", biome: 1 },
  { name: "Inferno", rooms: ["Demon Gate", "Soulspire", "Endless Pit"], boss: "Void Queen", color: "#eb86ff", ink: "#6c30be", light: "#ffe2fc", biome: 2 }
];
const ranks = [
  { name: "Common", color: "#d3dbed", power: 1, cost: 12 },
  { name: "Rare", color: "#65d8ff", power: 1.18, cost: 24 },
  { name: "Epic", color: "#e098ff", power: 1.38, cost: 46 },
  { name: "Legendary", color: "#ffcc55", power: 1.65, cost: 76 }
];
const dropTypes = ["spark", "frost", "ember", "quake"];

function shuffled(items, rng) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function generateDungeon(seed, excluded = -1, forcedBiome=null, asura=false, route=null) {
  const curve=route?curveFor(route):floorCurve[0];
  const rng = randomizer(seed);
  const count = rng() < .5 ? 5 : 6;
  const cells = [];
  const available = worlds.filter(world => world.biome !== excluded);
  const rolledWorld = available[Math.floor(rng() * available.length)];
  const world = worlds[forcedBiome] || rolledWorld;
  const lord=route?.lord??Math.floor(randomizer((seed^0xae362c51)>>>0)()*lords[world.biome].length);
  const shapes = shuffled(layouts, rng);
  const names = shuffled(world.rooms, rng);
  // A separate stream keeps enemy placement and rooms stable for old seeds.
  for(let k=0;k<5;k++)rng();
  const specialDrops=shuffled(spiritTypes,randomizer(seed^0x4e7a9d));
  const basics=shuffled(dropTypes,rng);
  const loot=[specialDrops[0],basics[0],specialDrops[1],specialDrops[2]];
  const special = shuffled(["shop", "cache"], rng);
  function add(parent, direction, kind) {
    const id = cells.length;
    const step = exits[direction];
    const x = parent ? parent.x + step.dx : 0;
    const y = parent ? parent.y + step.dy : 0;
    const name = { shop: "Lantern Market", cache: "Vault", boss: "Boss Chamber" }[kind] || names[id];
    const cell = {
      id, x, y, kind, name, seed: Math.floor(rng() * 0xffffffff),
      biome: kind === "shop" || kind === "cache" ? 9 : world.biome,
      visited: false, cleared: kind === "shop" || kind === "cache", links: {},
      obstacles: kind === "fight" ? shapes[id] : [], spawns: [], drops: []
    };
    if (parent) {
      parent.links[direction] = id;
      cell.links[step.back] = parent.id;
    }
    cells.push(cell);
    return cell;
  }

  function freeDirections(parent) {
    return Object.keys(exits).filter(key => {
      const {dx,dy} = exits[key];
      return !cells.some(cell => cell.x === parent.x + dx && cell.y === parent.y + dy);
    });
  }

  const fights = [add(null, null, "fight")];
  while (fights.length < count - 3) {
    const parent = fights.at(-1);
    fights.push(add(parent, shuffled(freeDirections(parent), rng)[0], "fight"));
  }
  const last = fights.at(-1);
  // All three legs have the same branching dungeon. The final door
  // only leads to an arena on the third map of this region.
  const arena=route?.leg===3;
  const lastRoom=add(last,shuffled(freeDirections(last),rng)[0],arena?"boss":"gate");
  if(arena){
    lastRoom.obstacles=bossCover(lastRoom.seed);
    lastRoom.spawns=[{kind:"boss",lord,x:225,y:137}];
  }else{
    lastRoom.name=route?.leg===2?"Hall of Boons":"Stage Gate";
    lastRoom.cleared=true;
    lastRoom.portal={kind:"portal",x:225,y:163,boon:route?.leg===2};
  }
  const branches = shuffled(fights, rng);
  for (const kind of special) {
    const parent = branches.shift();
    add(parent, shuffled(freeDirections(parent), rng)[0], kind);
  }
  for (const cell of fights) {
    cell.reward = loot[cell.id];
    cell.rank = lootTier(curve,rng(),"fight");
    if(asura)cell.rank=Math.min(ranks.length-1,cell.rank+1);
    planEncounter(cell, cell===last, rng);
  }
  // Independent stream: maintain existing room links, loot and difficulty parity.
  const arrivals=shuffled(newMobs[world.biome],randomizer(seed^0xc73efae1));
  for(const [j,c] of fights.entries()){
    if(wildZone(world.biome)){
      const [fast,caster,tank]=newMobs[world.biome];
      const lineup=shuffled([fast,caster,tank,arrivals[j%3],arrivals[(j+1)%3]],randomizer(c.seed^0x18f1));
      const byEntry=[...c.spawns].sort((a,b)=>Number(a.kind==="spitter")-Number(b.kind==="spitter"));
      const group=lineup.slice(0,byEntry.length);
      // Every room shows all three species and keeps a caster in the rear.
      if(byEntry.length===4)group.splice(0,4,fast,tank,arrivals[j%3],caster);
      else if(group.length>4){
        const index=group.indexOf(caster);
        [group[index],group[group.length-1]]=[group.at(-1),caster];
      }
      byEntry.forEach((s,k)=>s.kind=group[k]);
      continue;
    }
    const mix=randomizer(c.seed^0xa17b4213);
    const kind=arrivals[j%2],ranged=["owl","bomber","watcher"].includes(kind);
    const slots=c.spawns.filter(a=>a.kind==="runner"||a.kind==="spitter"||a.kind==="brawler")
      .sort((a,b)=>distance(a,{x:225,y:205})-distance(b,{x:225,y:205}));
    const post=ranged?slots.at(-1):slots[Math.floor(mix()*Math.min(2,slots.length))];
    post.kind=kind;
  }
  const cache = cells.find(c => c.kind === "cache");
  cache.chest = { x: 225, y: 139, opened: false, type: loot.at(-1), rank: lootTier(curve,rng(),"chest"), gold: 9 + Math.floor(rng()*6) };
  const shop = cells.find(c => c.kind === "shop");
  const types=shuffled([specialDrops[3],specialDrops[4],basics[1]],rng);

  shop.drops = types.map((type, i) => ({
    kind:"glove", type, x:135+i*90, y:157
  }));
  tuneRooms(cells,curve,seed,asura);
  return { seed, cells, world, lord,curve };
}

function inObstacle(room, x, y, pad = 0) {
  return room.obstacles.some((o) => x > o.x - pad && x < o.x + o.w + pad &&
    y > o.y - pad * .75 && y < o.y + o.h + pad * .75);
}

function placeDrop(room, drop) {
  if (!inObstacle(room, drop.x, drop.y, 12) &&
      !room.drops.some((other) => other !== drop && distance(drop, other) < 19)) return;
  const spots = [[225, 190], [225, 99], [167, 151], [285, 148], [225, 209], [225, 77],
    [73, 189], [377, 189], [77, 87], [377, 87]];
  const free = spots.find(([x, y]) => !inObstacle(room, x, y, 12) &&
    !room.drops.some((other) => other !== drop && distance({ x, y }, other) < 19));
  if (free) [drop.x, drop.y] = free;
}

function clearLine(room, ax, ay, bx, by, pad = 0) {
  const steps = Math.ceil(Math.hypot(ax - bx, ay - by) / 6);
  for (let i = 1; i <= steps; i++) {
    if (inObstacle(room, ax + (bx - ax) * i / steps, ay + (by - ay) * i / steps, pad)) return false;
  }
  return true;
}
