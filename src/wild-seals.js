// The previous 18 ids stay stable for saved Tam Giới and Cửu Ải runs.
soulArts.push(
  {name:"Leaf of Life",limit:5,cue:"Land 5 hits",desc:"Drain enemies near the hit for 31 damage and heal up to 6 HP.",times:[.22]},
  {name:"Ironwood",event:"skill",cue:"Use your school skill",desc:"Ancient thorns deal 53 damage and pin enemies for 1s.",times:[.31]},
  {name:"Backwash",event:"evade",cue:"Perfect dodge",desc:"Deal 46 damage and knock back nearby enemies.",times:[.19]},
  {name:"Sea Pearl",limit:4,cue:"Land 4 hits",desc:"Clear nearby shots, deal 32 damage and gain 10 Rage.",times:[.17]},
  {name:"Sun Seal",event:"skill",cue:"Use your school skill",desc:"Scorch an area for 48 damage, then apply burn.",times:[.35]},
  {name:"Hawk Strike",limit:4,cue:"Land 4 hits",desc:"Two wings launch enemies for 21 damage each.",times:[.13,.29]},
  {name:"Whirling Saw",limit:5,cue:"Land 5 hits",desc:"Three tracking saw hits each deal 18 damage and 12 guard damage.",times:[.11,.27,.43]},
  {name:"Turn Back Time",event:"evade",cue:"Perfect dodge",desc:"Cut skill cooldown by 2s. Stun nearby enemies and deal 36 damage.",times:[.14]},
  {name:"Fox Fan",limit:3,cue:"Land 3 hits",desc:"Slash a group twice for 16 damage per hit.",times:[.12,.32]},
  {name:"Cherry Blossom",event:"skill",cue:"Use your school skill",desc:"Petals burst around you for 41 damage. Heal 5 HP on hit.",times:[.2]},
  {name:"Lunar Eclipse",event:"evade",cue:"Perfect dodge",desc:"Pull nearby enemies toward you and deal 55 damage.",times:[.48]},
  {name:"Starfall",limit:5,cue:"Land 5 hits",desc:"A falling star deals 67 damage and 30 guard damage in a small area.",times:[.41]}
);
function prepareWildSeal(c){
  if([20,21,25,27,28].includes(c.id)){c.x=c.sx;c.y=c.sy;return}
  sealTarget(c,c.t===player?foesInSight()[0]:c.t);
}
function releaseWildSeal(c,d,targets){
  const {id,x,y}=c;
  const radius=[57,60,92,73,62,44,38,86,54,80,85,42][id-18];
  const foes=targets(radius).filter(t=>!t.rite);
  const power=[31,53,46,32,48,21,18,36,16,41,55,67][id-18];
  for(const t of foes){
    const [dx,dy]=norm(t.x-player.x,t.y-player.y);
    hurtEnemy(t,power,d.ink);
    if(!t.hp||t.rite)continue;
    if(id===19)stunEnemy(t,1);
    if(id===20)recoil(t,dx,dy,221,20,.37);
    if(id===22)ignite(t,4);
    if(id===23)recoil(t,dx,dy,33,38,.49);
    if(id===24||id===29)breakGuard(t,id===24?12:30);
    if(id===25)stunEnemy(t,.59);
  }
  if(id===21){
    addRage(10);
    for(let k=shots.length-1;k>=0;k--)if(distance(shots[k],c)<radius)shots.splice(k,1);
  }
  if(id===25)player.skillCd=Math.max(0,player.skillCd-2);
  if(id===18||id===27)player.hp=Math.min(player.maxHp,player.hp+Math.min(id===18?6:5,foes.length*(id===18?3:5)));
  if(id===26||id===23)visual("slash",x,y-8,.21,{dx:.87,dy:c.beat?.5:-.5,turn:c.beat?-1:1,color:d.ink});
  ripples.push({x,y,life:.25,total:.25,radius,color:d.ink});
}
function drawWildSeal(c,d,fade){
  const {id,x,y,age,times}=c,i=sealRegion(id);
  const p=unit(age/times.at(-1)),r=16+21*p;
  ctx.save();ctx.globalAlpha*=fade*(soulCasts.length>2?.53:.89);
  if(id===29||id===22){
    const u=x+(1-p)*34,v=y-7-(1-p)*99;
    pixelLine([[u+11,v-25],[u,v]],d.ink,3);
    wildGlyph(i,u,v,16,age);
  }else if(id===24){
    wildGlyph(i,x,y-8,19,age*2);
  }else{
    for(let k=0;k<4;k++){
      const a=k*TAU/4+age*(id%2?5:-5),rr=id===28?70-p*57:r;
      wildGlyph(i,x+Math.cos(a)*rr,y-6+Math.sin(a)*rr*.66,7,age);
    }
  }
  ctx.restore();
}
