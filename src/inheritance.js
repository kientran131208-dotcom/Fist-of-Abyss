// Pairs follow the base / ascended medals in the atlas. Seal IDs are
// persistent. Additional pairs must be appended, never reordered.
const inheritances=[
  ["Bamboo Shadow",4,"Sweep your staff in a circle for knockback and 26 guard damage.",[.19],76,37],
  ["Bodhi","evade","Prayer beads extend invulnerability by 0.7s and heal 4 HP.",[.08],42,0],
  ["Cutlass",3,"Slash twice. The second hit deals double damage.",[.12,.32],49,13],
  ["Sunken Anchor","skill","Pull a group to the target and root them.",[.46],81,51],
  ["Serpent Dance",5,"Bite the weakest enemy three times. The finisher hits harder below 30% HP.",[.12,.28,.44],28,16],
  ["Jade Venom","evade","Leave a poison pool that hits 4 times in 1.2s.",[.15,.5,.85,1.2],56,18],
  ["Acid Bath",4,"Splash acid for 35 guard damage. Cut skill cooldown by 1s on hit.",[.23],42,30],
  ["Miasma","skill","Poison the group, then blow up to 4 targets.",[.24],71,25],
  ["Demon Mask","evade","Counter in a circle and gain 18 Rage on hit.",[.1],66,42],
  ["Returning Blade",4,"Slash twice, 0.5s apart. The last strike stuns.",[.12,.62],49,24],
  ["Jade Step",3,"Cut dodge cooldown by 0.5s and launch the target.",[.14],39,30],
  ["Moon Hammer","skill","Smash the nearest enemy. Damage increases near the center.",[.41],67,39],
  ["Spore Bomb",4,"Plant a mushroom that bursts after 0.8s and spreads poison.",[.8],60,44],
  ["Spore Cloud","evade","Spread poison. Heal 2 HP per enemy hit, up to 8 HP.",[.23],89,28],
  ["Iron Shell",5,"Block hits for 0.55s and clear nearby shots.",[.07],72,16],
  ["Naval Guns","skill","Fire three volleys, switching targets after each.",[.16,.42,.68],46,27],
  ["Wish",5,"Heal 8 HP below half health. Otherwise, gain 19 Rage.",[.13],36,24],
  ["Golden Gale","skill","Pull enemies toward you and launch them.",[.19,.4,.66],86,17],
  ["Silver Shears",3,"Cross two pairs of shears for extra guard damage at the center.",[.22],61,34],
  ["Puppet Strings","evade","Pull the group to your dodge point and stun for 0.8s.",[.31],96,37],
  ["War Drums",4,"Pulse three times around you. Gain 4 Rage for each pulse that hits.",[.13,.32,.51],65,14],
  ["Crimson Thunder","skill","Red lightning hits the weakest enemy and jumps to two others.",[.28,.43,.58],34,32],
  ["Dark Sun","evade","Absorb up to 5 shots. Each adds 8 damage.",[.45],99,37],
  ["Star Fist",5,"A falling fist deals 40 guard damage and hits harder from farther away.",[.32],46,42]
];
for(const [name,trigger,desc,times] of inheritances){
  const hits=Number.isInteger(trigger);
  soulArts.push({name,desc,times,...(hits?{limit:trigger}:{event:trigger}),
    cue:hits?"Land "+trigger+" hits":trigger==="skill"?"Use your school skill":"Perfect dodge"});
}
function prepareInheritance(c){
  const n=c.id-30;
  if([0,1,5,8,13,14,17,19,20,22].includes(n)){c.x=c.sx;c.y=c.sy;c.t=null;return}
  if(n===15||n===21){
    const list=foesInSight().filter(t=>t.hp&&!t.pendingDefeat);
    if(n===21)list.sort((a,b)=>a.hp-b.hp);
    c.volley=list.slice(0,3);
  }
  sealTarget(c,c.volley?.[0]||(n===4?soulPrey():c.t!==player?c.t:foesInSight()[0]));
}
function followInheritance(c,dt){
  const n=c.id-30;
  if(c.volley?.length){
    const target=c.volley[c.beat%c.volley.length];
    if(target.hp>0)sealTarget(c,target);
    else sealTarget(c,soulPrey());
  }
  if([0,1,8,14,17,20].includes(n)){c.x=player.x;c.y=player.y}
  if(c.t?.hp&&[2,4,9,10,12,15,21,23].includes(n))sealTarget(c,c.t);
  if(n===3||n===17||n===19){
    for(const t of around(c,inheritances[n][4]))if(t.kind!=="boss"&&!t.pendingDefeat){
      const q=1-Math.exp(-dt*5);
      position(t,lerp(t.x,c.x,q),lerp(t.y,c.y,q));stunEnemy(t,.08);
    }
  }
  if(n===22)for(const shot of shots)if(distance(shot,c)<108){
    const q=1-Math.exp(-dt*7);shot.x=lerp(shot.x,c.x,q);shot.y=lerp(shot.y,c.y,q);
  }
}
function clearBullets(center,r){
  let count=0;
  for(let k=shots.length-1;k>=0;k--)if(distance(shots[k],center)<r){shots.splice(k,1);count++}
  return count;
}
trialPool.charge=Array(soulArts.length).fill(0);
function releaseInheritance(c,d,targets){
  const n=c.id-30,{x,y,beat}=c,[,,,,r,base]=inheritances[n];
  const list=targets(r).filter(t=>t.hp>0&&!t.rite),color=d.ink;
  const ammo=n===14||n===22?clearBullets(c,r):0;
  if(n===1||n===14)player.invulnerable=Math.max(player.invulnerable,n===1?.7:.55);
  const heal=v=>player.hp=Math.min(player.maxHp,player.hp+v);
  if(n===1)heal(4);
  if(n===6&&list.length)player.skillCd=Math.max(0,player.skillCd-1);
  if(n===8&&list.length)addRage(18);
  if(n===10)player.dashCooldown=Math.max(0,player.dashCooldown-.5);
  if(n===13)heal(Math.min(8,2*list.length));
  if(n===16){if(player.hp<player.maxHp*.5)heal(8);else addRage(19)}
  if(n===20&&list.length)addRage(4);
  if(n===2||n===9||n===18)for(const turn of n===18?[-1,1]:[beat?-1:1])
    visual("slash",x,y-10,.23,{dx:.87,dy:turn*.5,turn,color});
  for(const t of list){
    if(!t.hp||!base||t.pendingDefeat||t.rite)continue;
    const [dx,dy]=norm(t.x-player.x,t.y-player.y);
    let power=base;
    if(n===2&&beat||n===4&&t.hp<t.maxHp*.3)power*=2;
    if(n===11)power+=Math.round(39*(1-distance(c,t)/r));
    if(n===23)power+=Math.min(45,Math.round(distance(player,t)*.45));
    if(n===22)power+=Math.min(ammo,5)*8;
    hurtEnemy(t,power,color);
    if(!t.hp||t.rite)continue;
    if(n===0||n===6||n===23)breakGuard(t,n===0?26:n===6?35:40);
    if(n===0)recoil(t,dx,dy,186,9,.24);
    if(n===3||n===19||n===9&&beat)stunEnemy(t,n===9?.55:.8);
    if(n===5||n===7||n===12||n===13)t.venom=1.4;
    if(n===10||n===17&&beat===2)recoil(t,dx,dy,22,38,.51);
    if(n===18&&distance(c,t)<29)breakGuard(t,28);
  }
  if(n===7)for(const u of list.slice(0,4)){
    const pos={x:u.x,y:u.y};
    schedule(.19,()=>{for(const t of around(pos,43))if(!t.rite&&!t.pendingDefeat)hurtEnemy(t,17,color,false);
      ripples.push({...pos,life:.23,total:.23,radius:43,color})});
  }
  ripples.push({x,y,life:.24,total:.24,radius:r,color});
}
function drawInheritance(c,d,fade){
  const {x,y,id,times,beat,age}=c,n=id-30;
  const start=times[beat-1]||0,p=unit((age-start)/((times[beat]||start+.25)-start));
  ctx.save();ctx.globalAlpha*=fade*(soulCasts.length>2?.53:.86);
  const radius=inheritances[n][4],drop=[11,15,21,23].includes(n);
  if(drop&&beat<times.length){
    const u=x+28*(1-p),v=y-8-88*(1-p);
    pixelLine([[u+9,v-31],[u,v]],d.ink,3);
    dynastyGlyph(d,u,v,12+6*p,age,ctx);
  }else{
    const inward=[3,17,19,22].includes(n),r=12+radius*.73*(inward?1-p:p);
    for(let j=0;j<3;j++){
      const a=j*TAU/3+age*(id%2?6:-6);
      dynastyGlyph(d,x+r*Math.cos(a),y-7+r*.62*Math.sin(a),6,age,ctx);
    }
  }
  ctx.restore();
}

