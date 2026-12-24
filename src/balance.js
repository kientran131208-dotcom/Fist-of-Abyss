// The original nine tiers still drive Tam Giới, Asura and reward rarity.
const floorCurve=[
  // boss HP, mob HP, speed, incoming damage, boss tempo, plates, extra enemy chance %,
  // moving trap rest (s), extra glove %, rare+ %, epic+ %, legendary %
  [ 540, .85, .92, .68,.78,2,12,  0,55,30, 3, 0],
  [ 740,1.02, .98, .75,.82,3,20,4.2,58,38, 6, 0],
  [ 980,1.23,1.06, .84,.86,3,27,3.6,60,46,11, 1],
  [1260,1.48,1.15, .94,.89,4,35,3.0,62,54,17, 2],
  [1600,1.76,1.23,1.03,.92,4,43,2.6,65,62,24, 4],
  [2020,2.08,1.32,1.12,.95,4,51,2.2,68,69,30, 6],
  [2510,2.45,1.41,1.21,.98,5,59,1.9,70,76,37, 9],
  [3090,2.88,1.50,1.29,1.0,5,67,1.65,72,82,44,13],
  [3780,3.34,1.59,1.37,1.03,5,75,1.4,75,88,52,18]
].map(([boss,hp,speed,damage,tempo,plates,extraMob,rest,drop,rare,epic,legend],index)=>
  ({index,boss,hp,speed,damage,tempo,plates,bossPlates:2,
    wind:1.22-.055*index,heal:Math.max(3,8-Math.floor(index*.7)),
    links:index===0?[1,1]:index<3?[1,2]:index<5?[2,2]:[2,3],
    ambushWave:index<2?0:1,reprisal:.12,
    pack:index<4?6:7,elite:20+index*5,extraMob,rest,drop,rare,epic,legend}));

// Tứ Vực has twelve maps in a random order of biomes. Keep the economy
// milestones and tune encounters independently on each map.
const journeyBoss=[
  {boss:660, tempo:.78, bossPlates:1, links:[1,1], reprisal:.75},
  {boss:1140,tempo:.89, bossPlates:1, links:[1,2], reprisal:.45},
  {boss:1840,tempo:.98, bossPlates:2, links:[2,2], reprisal:.25},
  {boss:2860,tempo:1.05,bossPlates:2, links:[2,3], reprisal:.12}
];
const journeyCurve=[
  // tier, hp, speed, damage, windup, pack, +1 %, elite %, plates, ambush rest, room heal
  [0, .78, .85, .58,1.34, 5, 8, 6,1,  0,10],
  [1, .88, .91, .65,1.26, 5,32,12,1,  0, 9],
  [1, .99, .97, .72,1.19, 5,64,18,2,4.8, 8],
  [2,1.11,1.02, .78,1.14, 6, 8,23,2,4.4, 8],
  [3,1.24,1.07, .85,1.09, 6,23,28,3,3.9, 7],
  [4,1.38,1.13, .92,1.04, 6,41,33,3,3.4, 7],
  [4,1.56,1.18, .98, .99, 6,63,39,3,2.9, 6],
  [5,1.76,1.24,1.04, .95, 6,82,46,4,2.5, 6],
  [6,1.98,1.30,1.10, .91, 7, 7,52,4,2.2, 5],
  [7,2.22,1.36,1.16, .87, 7,32,58,4,1.9, 5],
  [7,2.47,1.43,1.23, .82, 7,57,65,5,1.7, 4],
  [8,2.74,1.50,1.30, .78, 7,80,72,5,1.4, 4]
].map(([tier,hp,speed,damage,wind,pack,extraMob,elite,plates,rest,heal],map)=>({
  ...floorCurve[tier],...journeyBoss[Math.floor(map/3)],
  map,hp,speed,damage,wind,pack,extraMob,elite,plates,rest,heal,
  // Bosses introduce pursuit patterns. In region two, regular rooms
  // introduce them on wave two before they can occur on both waves.
  ambushWave:map<3?0:map<5?2:1
}));

function curveFor(run){
  const n=run.worlds.length-1;
  const leg=run.leg??1;
  if(run.plan)return journeyCurve[n*3+leg-1];
  const peak=(run.asura?[3,5,8]:[2,4,7])[n];
  return floorCurve[peak+leg-3];
}
function stageStats(kind,base,curve) {
  if(kind==="boss")return {...base,hp:curve.boss};
  // Stage durability also scales destructible ward damage via curve.hp.
  const durability=.63+.022*curve.index;
  return {...base,hp:Math.round(base.hp*curve.hp*durability),speed:base.speed*curve.speed,
    damage:Math.round(base.damage*(.80+.02*curve.index)),
    wind:Math.max(.325,base.wind*curve.wind)};
}
function lootTier(c,roll,source){
  // Cumulative tiers, with a better roll in the vault and at the merchant.
  const chest=source==="chest",shop=source==="shop";
  const p=100*roll;
  if(p<c.legend*(chest?2:shop?1.45:1))return 3;
  if(p<c.epic+(chest?10:shop?6:0))return 2;
  return chest||p<c.rare+(shop?12:0)?1:0;
}
function tuneRooms(cells,c,seed,asura){
  const dice=randomizer(seed^0x25af894);
  const fights=cells.filter(cell=>cell.kind==="fight");
  for(const cell of fights){
    furnishArena(cell,c);
    planWaves(cell,c,asura);
    // Every floor opens with a glove. Later rooms always pay something.
    const glove=cell.id===0||dice()*100<c.drop;
    const potion=dice()*100<42-c.index*2;
    cell.prize=glove?"glove":potion?"heal":"gold";
    cell.extraHeal=glove&&dice()*100<Math.max(8,26-2*c.index);
    cell.purse=6+Math.floor(dice()*5);
  }
  const bossRoom=cells.find(cell=>cell.kind==="boss");
  if(bossRoom)furnishArena(bossRoom,c);
  const chest=cells.find(cell=>cell.kind==="cache").chest;
  // Milestones prevent long dry spells. The final guaranteed item is
  // obtained before the last fight, never after the run has already ended.
  chest.rank=Math.max(chest.rank,c.index===8?3:(c.index===4||c.index===6)?2:1);
  const shop=cells.find(cell=>cell.kind==="shop");
  const tiers=shop.drops.map(()=>lootTier(c,dice(),"shop"));
  tiers[0]=Math.max(tiers[0],c.index>=4?2:1);
  if(c.index>=6)tiers[1]=Math.max(1,tiers[1]);
  const ordered=shuffled(tiers,dice);
  for(const [i,item] of shop.drops.entries()){
    item.rank=ordered[i];
    item.price=ranks[item.rank].cost;
    item.blood=[10,16,25,36][item.rank];
  }
}
function killGold(enemy,curve=dungeon.curve){
  if(enemy.kind==="boss")return 10+(curve?.index??0);
  const base=enemy.bounty??({runner:8,brute:13,cinder:12,shardling:12,harpy:12,crab:12}[enemy.kind]||10);
  return Math.max(1,Math.round(base*(.12+.011*(curve?.index??0))))+(learned("fortune")?2:0);
}
function rewardRoom(cell){
  const x=clamp(lastDefeat?.x??225,bounds.left+22,bounds.right-22);
  const y=clamp(lastDefeat?.y??149,bounds.top+19,bounds.bottom-18);
  function drop(kind,px){
    const item={kind,x:px,y};
    if(kind==="glove")Object.assign(item,{type:cell.reward,rank:cell.rank});
    placeDrop(cell,item);cell.drops.push(item);
    burst(item.x,item.y-4,kind==="glove"?ranks[item.rank].color:"#ff91ae",14);
  }
  if(cell.prize==="gold"){
    player.gold+=cell.purse;
    popups.push({x,y,life:.88,damage:cell.purse,color:"#ffda59",gold:true});
    return "+"+cell.purse+" gold";
  }
  if(cell.prize==="heal"){drop("heal",x);return "Healing potion"}
  drop("glove",x);
  if(cell.extraHeal)drop("heal",x+(x>225?-35:35));
  return gloves[cell.reward].name+" · "+ranks[cell.rank].name;
}
