// The first entry in each region is the original boss and its phase-II art.
const rivalAtlas=$("#rivalAtlas"),strideAtlas=$("#strideAtlas");
const strideTextures=new WeakSet();
const newMobs=[["owl","crab"],["boar","bomber"],["watcher","jackal"]];
const mobBook={
  owl:    {name:"Snow Owl",hint:"Fires two staggered volleys of ice feathers.",hp:49,speed:42,reach:138,wind:.74,damage:9,radius:7},
  crab:   {name:"Ice Crab",hint:"Closes both claws, then blasts the center with ice.",hp:82,speed:35,reach:48,wind:.75,damage:12,radius:10},
  boar:   {name:"Firetusk",hint:"Charges straight ahead, leaving a trail of fire.",hp:67,speed:52,reach:92,wind:.73,damage:13,radius:9},
  bomber: {name:"Bandit Gunner",hint:"Fires mortar shells that split on impact.",hp:57,speed:34,reach:158,wind:.83,damage:11,radius:8},
  watcher:{name:"Evil Eye",hint:"Fires a piercing beam along its sights.",hp:48,speed:44,reach:160,wind:.82,damage:12,radius:7},
  jackal: {name:"Shadow Jackal",hint:"Leaps behind you and slashes back.",hp:61,speed:56,reach:78,wind:.67,damage:12,radius:8}
};
function rival(key,base,name,ink,rim,dark,style,titles){
  const [first,spells]=titles.map(t=>t.split("|"));
  return {key,id:key+"II",base,name,ink,rim,dark,style,first,spells,h:76};
}
const lords=[
 [
  rival("yuki","Snow Maiden","Dancing Snow Fox","#55f4ff","#fff4fb","#273fa3","Turns the wind with her fan and calls illusions.",[
    "Wind Fan|Backdraft|Ice Dance","Fox Mirrors|Snow Tide|Fan Storm"]),
  rival("tusk","White Tusk","Glacier Walrus","#6baaff","#ffebaa","#2641b1","Swings a mace, charges and cracks the ice.",[
    "Ice Crusher|Snow Mace|Twin Tusks","Glacial Rift|Deluge|Chain Mace"])
 ],[
  rival("ronin","Crimson Shade","Six-Blade Asura","#ff4547","#fff09f","#9f1731","Dashes through you and slashes from several angles.",[
    "Severed Shadow|Returning Blade|Blood Trail","Six Blades|Triple Cut|Fire Lotus"]),
  rival("salamander","Magma Beast","Twin-Headed Fire Drake","#ff922c","#fff3aa","#a92c17","Spits lava, lashes its tail and hunts in tandem.",[
    "Magma Tail|Rock Burst|Flame Breath","Twin Breath|Crater|Rolling Lava"])
 ],[
  rival("reaper","Deathscythe","Reaper King","#ff528c","#ffe0bf","#731154","Pulls you within scythe range and harvests your soul.",[
    "Soul Hook|Shadow Harvest|Death Mark","Samsara|Twin Scythes|Judgment"]),
  rival("weaver","Venom Spider","Web Empress","#4bf5ab","#f1ffab","#3b257c","Corners you with webs, then pounces from above.",[
    "Poison Silk|Pounce|Egg Nest","Death Web|Toxic Cocoon|Spider Swarm"])
 ]
];
for(const [i,list] of lords.entries()){
  list.unshift({...ascendants[i],base:worlds[i].boss,key:["king","bull","queen"][i],
    first:bossSpells[i],style:["Fires ice, closes a ring around you and dives from above.","Charges across the room and calls down meteors.","Pulls you into a black hole, teleports and summons clones."][i]});
}
const lordOf=b=>lords[room.biome][b.lord||0];
const rivalHeights={};
for(const [i,rows] of rivalCells.entries()){
  const [_,one,two]=lords[i];
  const keys=[one.key,one.id,two.key,two.id,...newMobs[i]];
  for(const [j,key] of keys.entries()){
    const cells=rows[j],heavy=j===2||j===3||key==="crab";
    const fly=key==="owl"||key==="watcher"||key==="yukiII"||key==="reaperII";
    const extra=strideCells[i][j];
    for(const c of extra)strideTextures.add(c);
    // Keep the common pose slots for knockback, deaths and aerial combos.
    // A stride has two contacts, two passing poses and two extensions.
    const stride=key==="owl"||key==="watcher"
      ? [extra[0],extra[2],cells[1],extra[1],cells[2],cells[0]]
      : [cells[1],extra[1],extra[0],cells[2],cells[0],extra[2]];
    // Compress on contact, arch back in flight, tuck in and land.
    foeCells[key]=[...stride,cells[0],cells[3],cells[4],extra[1],cells[5],
      extra[5],cells[0],extra[3],extra[4],extra[3],...extra];
    rivalHeights[key]=cells[0][3]/2;
    enemyGaits[key]=gait(j<4?(heavy?39:31):key==="boar"?32:24,fly?[1,3,4,2,0,0]:[0,1,3,0,1,2],
      fly?[]:[0,3],j<4?(heavy?2.38:1.78):heavy?1.42:.86,fly?5:0);
    const prepare=action([6,.13,19,.45,7,.87,20],[8,.34,20,.61,19,.84,6],heavy?6:3,heavy?5:7,fly?3:0);
    enemyActions[key]=j<4?[prepare,
      action([6,.18,17,.38,19,.68,7,.94,20],[8,.32,20,.65,17,.87,6],4,5,heavy?4:9),
      action([6,.16,7,.42,19,.71,7,.9,20],[8,.38,20,.67,19,.88,6],3,6,3)]:prepare;
  }
}

// Draw the rush and the reverse slash at the actual point of contact.
Object.assign(enemyActions,{
  owl:action([1,.21,19,.44,0,.78,7,.93,20],[8,.31,1,.59,0,.82,8],3,3,7),
  crab:action([6,.23,19,.49,7,.81,20],[8,.41,20,.69,19,.9,6],4,4),
  boar:action([6,.17,7,.39,19,.64,16,.73,17,.81,18,.89,20],[8,.35,19,.65,17,.83,6],4,2),
  bomber:action([6,.17,19,.43,20,.67,7,.93,20],[8,.28,10,.51,19,.81,6],2,2),
  watcher:action([1,.21,19,.47,7,.77,0,.94,20],[8,.45,20,.65,1,.9,6],3,3,4),
  jackal:action([6,.14,7,.31,19,.48,16,.64,18,.84,7,.94,20],[8,.35,20,.57,19,.82,6],3,3)
});

// Consume a draw only when entering a real floor. A checkpoint stores the
// chosen index, so previews, the dojo and reloads never consume the next one.
const bossBags=[];
function drawLord(i,seed,journey=false){
  const key=(journey?"qstd-journey-bag-":"qstd-bag-")+i,n=lords[i].length,valid=k=>Number.isInteger(k)&&k>=0&&k<n;
  let bag=bossBags[key];
  try{bag=JSON.parse(localStorage.getItem(key))||bag}catch{}
  if(n===1)return 0;
  if(!bag||!valid(bag.last)||!Array.isArray(bag.left)||bag.left.some(k=>!valid(k)||k===bag.last)||
    new Set(bag.left).size!==bag.left.length)bag={last:-1,left:[]};
  if(!bag.left.length){
    const rng=randomizer((seed^0x74d9b17f^Math.imul(i,0x9e3779b1))>>>0);
    bag.left=shuffled(lords[i].map((_,j)=>j),rng);
    if(bag.left[0]===bag.last){
      const k=1+Math.floor(rng()*(n-1));
      [bag.left[0],bag.left[k]]=[bag.left[k],bag.left[0]];
    }
  }
  bag.last=bag.left.shift();bossBags[key]=bag;
  try{localStorage.setItem(key,JSON.stringify(bag))}catch{}
  return bag.last;
}
function selectLord(d,route){
  const i=d.world.biome;
  const chosen=route?.lord??drawLord(i,d.seed);
  if(route)route.lord=chosen;
  d.lord=chosen;
  const arena=d.cells.find(c=>c.kind==="boss");
  if(arena)arena.spawns[0].lord=chosen;
}
// In the dungeon, draw each move once before a reshuffle. A new deck
// never starts with the previous finisher. Practice is repeatable.
function chooseSpell(b){
  const specialty=lordOf(b).duel.slots[b.phase-1];
  if(training)return (b.pattern+++(b.drillStart??(b.rehearse?specialty:0)))%3;
  if(!b.deck?.length){
    const rng=randomizer((room.seed+9176*b.pattern+b.phase*738697)>>>0);
    const next=shuffled([0,1,2],rng);
    // Show the new mechanic before a fast build can skip the phase.
    if(!b.pattern&&next[2]===specialty)[next[0],next[2]]=[next[2],next[0]];
    if(next[0]===b.previousSpell)[next[0],next[1]]=[next[1],next[0]];
    b.deck=next;
  }
  bossBrain.prefer(b,b.deck);
  b.pattern++;
  return b.previousSpell=b.deck.shift();
}
