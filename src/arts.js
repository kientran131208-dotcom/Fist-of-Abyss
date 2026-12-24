const relicCells=[[0,8,311,292],[319,1,307,312],[641,10,292,307],[950,0,297,322],
[0,319,315,298],[320,319,301,303],[627,320,312,299],[945,326,309,291],
[0,624,309,296],[313,630,311,303],[626,677,315,189],[946,625,308,296],
[0,929,312,325],[316,949,310,251],[630,950,316,251],[948,931,306,318]];
const manuals=[
  ["thunder",11,"Storm Seal","Every third hit chains lightning for 18 damage.","#83d9ff"],
  ["blood",9,"Blood Dragon","Heal 2 HP on kills and 8 HP on guard breaks.","#ff9772"],
  ["meteor",4,"Meteor","Wall impacts cause a blast for 24 area damage.","#ffb04e"],
  ["gust",8,"Shadowless","Dodge recharges 35% faster. Pursuit deals 30% more damage.","#63fedd"],
  ["soul",12,"Second Life","Revive once with 45 HP and full Rage.","#ffe580"],
  ["rage",0,"Fury Fist","Gain 5 extra Rage per hit. Ultimates deal 15% more damage.","#ffbb63"],
  ["breaker",1,"Guard Crusher","Break guard 50% faster. Deal 25% more damage to airborne enemies.","#85d9ff"],
  ["echo",15,"Aftershock","Switch hands to deal 7 extra area damage.","#d5a0ff"],
  ["spring",2,"Longevity","Heal an extra 6 HP after clearing a battle room.","#77ffd0"],
  ["flow",5,"Inner Focus","Reduce school skill cooldown by 20%.","#93cfff"],
  ["fortune",13,"Gold Rush","Earn 2 extra gold per regular enemy defeated.","#ffd272"],
  ["swift",6,"Roaming Dragon","Gain 22 extra Rage on perfect dodges.","#ce9aff"]
];
const learned=key=>player.arts?.includes(key);
function manualIcon(row){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=80;
  const g=canvas.getContext("2d");
  g.imageSmoothingQuality="high";
  const cell=relicCells[row[1]];
  g.drawImage($("#relics"),...cell,0,0,80,80);
  return canvas;
}
function showManuals(){
  const known=$("#learned"),gifts=voyage?.gifts||[];
  known.hidden=training||!(player.arts.length+gifts.length);
  known.replaceChildren();
  if(known.hidden)return;
  function add(icon,name,desc,color){
    const el=document.createElement("span");
    el.style.setProperty("--tint",color);
    el.append(icon,name);el.title=desc;known.append(el);
  }
  for(const key of player.arts){
    const row=manuals.find(item=>item[0]===key),spent=key==="soul"&&player.revived;
    add(manualIcon(row),row[2]+(spent?" ✓":""),spent?"Revived":row[3],row[4]);
  }
  for(const id of gifts){
    const gift=favors[id];
    add(statueIcon(id),gift.name,gift.desc,gift.color);
  }
}
function artSplash(center,amount,r,kind,clr){
  bloomAt(center.x,center.y,kind,r*1.6,clr,1);
  for(const foe of around(center,r))hurtEnemy(foe,amount,clr);
}
function triggerArt(t,swap){
  if(learned("echo")&&swap)artSplash(t,7,38,3,"#d5a0ff");
  if(learned("thunder")&&++player.strikes%3===0)artSplash(t,18,63,2,"#8beaff");
}
function restoreSoul(){
  if(!learned("soul")||player.revived)return false;
  player.hp=45;player.revived=true;player.invulnerable=1.6;
  shots.length=hazards.length=0;
  addRage(100);showManuals();updateHud();
  bloomAt(player.x,player.y,2,144,"#ffe684",2);
  sound(174,.64,.09,"sine",1046);
  status("Second Life · Revived · Full Rage");
  return true;
}
