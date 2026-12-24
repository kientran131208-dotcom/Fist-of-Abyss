const favors=[
  ["force","Dragon Force","Glove attacks deal 15% more damage."],
  ["spirit","Burning Heart","Gain 3 extra Rage per glove hit."],
  ["armor","Golden Body","Take 2 less damage from attacks and traps."],
  ["pressure","Tiger’s Might","Deal 25% more guard damage to bosses."],
  ["focus","Fox Heart","Reduce school skill cooldown by 15%."],
  ["speed","Wolf Stride","Run 13% faster."],
  ["slayer","Mountain Breaker","Deal 15% more damage to bosses, including spirit damage."],
  ["dash","Raven Shadow","Reduce dodge cooldown by 20%."],
  ["heal","Spirit Spring","Heal 5 extra HP when you clear a battle room."],
  ["guard","Moon Ward","Gain 0.18s of extra invulnerability after taking a hit."]
].map(([key,name,desc],id)=>({key,name,desc,color:patrons[id]?.color||"#ef9aff"}));
function hasFavor(key){
  return !!voyage?.gifts?.some(id=>favors[id].key===key);
}
// Statues hold actual companions. Gifts are selected separately after the boss.
function placeAltars(d,run){
  const cache=d.cells.find(c=>c.kind==="cache"),owned=run.fighter?.pet??-1;
  if(!cache)return;
  const ids=shuffled(patrons.map((_,i)=>i).filter(i=>i!==owned),randomizer(d.seed^0x8f32a63));
  cache.altars=ids.slice(0,2).map((id,i)=>({kind:"altar",id,x:i?337:113,y:153,
    price:petPrice+3*(run.worlds.length-1),blood:owned<0?petLife:0}));
}
function touchStatue(event){
  if(room?.kind!=="cache"||room.offered!=null||!room.altars)return false;
  const rect=canvas.getBoundingClientRect();
  const x=(event.clientX-rect.left)*WIDTH/rect.width,y=(event.clientY-rect.top)*HEIGHT/rect.height;
  const target=room.altars.find(a=>Math.abs(x-a.x)<=32&&y>=a.y-76&&y<=a.y+12);
  if(!target)return false;
  if(nearestItem()===target)offerPayment(target);
  else status("Approach the "+patrons[target.id].name+" statue");
  return true;
}
const bronzeSprites=new Map();
function bronze(id){
  if(bronzeSprites.has(id))return bronzeSprites.get(id);
  const c=document.createElement("canvas");c.width=c.height=68;
  const g=c.getContext("2d");g.imageSmoothingQuality="high";
  if(id===9)drawSeal(c,2);
  else g.drawImage(guardianSprites[id][2],0,0,68,68);
  const data=g.getImageData(0,0,68,68),v=data.data;
  // Bronze in the highlights, oxidized jade in the shadows.
  const tones=[[19,19,38],[35,40,60],[49,78,89],[74,115,118],[130,153,137],[196,162,95],[249,206,117],[255,245,193]];
  let bottom=0;
  for(let i=0;i<v.length;i+=4){
    if(v[i+3]<90){v[i+3]=0;continue}
    const y=Math.floor(i/272);bottom=Math.max(bottom,y);
    const n=(v[i]*.32+v[i+1]*.5+v[i+2]*.18)*1.07+18-y*.37;
    const p=tones[clamp(Math.floor(n/32),0,7)];
    v[i]=p[0];v[i+1]=p[1];v[i+2]=p[2];v[i+3]=255;
  }
  g.clearRect(0,0,68,68);g.putImageData(data,0,67-bottom);
  bronzeSprites.set(id,c);return c;
}
function statueIcon(id){
  const c=document.createElement("canvas");c.width=c.height=68;
  c.getContext("2d").drawImage(bronze(id),0,0);return c;
}
function favorRow(id){
  const d=favors[id],el=document.createElement("div");
  el.className="sealRow";el.style.setProperty("--tone",d.color);
  el.innerHTML='<span><strong>'+d.name+'</strong><small>'+d.desc+'</small></span>';
  el.prepend(statueIcon(id));return el;
}
function paintStatue(a){
  const {x,y,id}=a,d=patrons[id],taken=room.offered===id,sleep=room.offered!=null&&!taken;
  const color=sleep?"#83768c":taken?"#ffdc6d":d.color,t=motionReduced?0:ambient;
  ctx.save();ctx.translate(x,y);ctx.imageSmoothingEnabled=false;
  ellipse(0,1,31,7,"#0b0517cc");
  if(!sleep){
    glow(0,-36,53,color,.55+.09*Math.sin(t*3));
    pixelOval(0,-36,27,27,color+"98");
    pixelOval(0,-36,24,24,"#ffea9579");
    for(let j=0;j<10;j++){
      const z=t*.55+j*TAU/10;
      const X=Math.cos(z)*27,Y=Math.sin(z)*27-36;
      box(ctx,X-1,Y-1,3,3,color);box(ctx,X,Y,1,1,"#fffdd8");
      const f=(t*.4+j*.21)%1;
      box(ctx,Math.sin(j*42+t)*32,-f*59,1,2,j%2?color:"#ffffc8");
    }
  }else ctx.globalAlpha=.45;
  for(const [w,dy,h,c] of [[27,0,5,"#120e26"],[26,-2,3,"#826243"],[23,-5,10,"#182031"],
    [21,-6,7,"#344151"],[25,-13,4,"#101427"],[24,-14,2,"#f6be67"]])box(ctx,-w,dy-h,w*2,h,c);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(10+j*5);
      box(ctx,x-2,-12,4,6,"#18202c");
      box(ctx,x-1,-11,2,4,"#896842");
      box(ctx,x-1,-11,1,3,"#e9be70");
    }
    box(ctx,side*24-2,-15,4,3,"#e2ac63");
    box(ctx,side*23-3,-4,6,2,"#c8874c");
  }
  box(ctx,-22,-15,44,1,"#fff0b0");
  box(ctx,-21,-5,42,1,"#edb368");
  for(let i=-4;i<=4;i++){
    const r=4-Math.abs(i);
    box(ctx,-r-2,-9+i,r*2+5,1,"#332037");
    box(ctx,-r-1,-9+i,r*2+3,1,"#ce9052");
    box(ctx,-r,-9+i,r*2+1,1,color);
  }
  if(!taken)ctx.drawImage(bronze(id),-30,-75,60,60);
  else{
    // The spirit has left its pedestal and is now beside the fighter.
    for(let i=0;i<4;i++)gleam(Math.sin(i+t)*12,-19-((t*14+i*7)%35),2,color);
  }
  if(taken)gleam(0,-9,5,"#fff6a5");
  ctx.restore();
  if(!sleep&&distance(player,a)>40)label(x,y+15,taken?"Bonded":d.name+" · "+a.price+" gold",color);
}
function specialPickup(a){
  const d=patrons[a.id];
  setLabel($("#lootName"),d.name+" · "+d.type);
  setLabel($("#lootEffect"),a.price+" gold"+(a.blood?" / "+a.blood+" max HP":""));
  setLabel($("#interactLabel"),player.blessing.def?"Switch spirit":"Bond");
  pickup.style.setProperty("--loot",d.color);
}
function offerPayment(item,side){
  if(realmDialog.open||mode!=="fight"||training||!voyage||nearestItem()!==item)return;
  const altar=item.kind==="altar",d=altar?patrons[item.id]:gloves[item.type];
  const color=altar?d.color:ranks[item.rank].color;
  const tag=altar?"Spirit statue  •  "+d.title:ranks[item.rank].name+"  •  "+(side==="left"?"Left hand":"Right hand");
  keys.clear();movementTaps.clear();fingers.clear();bufferedAttack=null;
  realmDialog.classList.add("journey","offering");
  realmDialog.style.setProperty("--accent",color);
  const current=player.blessing.def;
  const detail=altar?d.rule+" "+(current?"Replace "+current.name+".":"This spirit will follow you.")+" Only one bond per stage.":
    "Replace "+gloves[player[side]].name+". Your previous glove drops here. Pick it up again for free.";
  const note=altar?(item.blood?"Sacrificing HP lowers max HP for the rest of the run.":"Switch spirits with gold. Max HP stays the same."):
    "You can recover this HP. Keep at least 1 HP.";
  realmDialog.innerHTML=`<div class="offeringHead"><button class="realmClose" aria-label="Close">×</button>
    <div class="offeringArt"></div><div class="realmKicker">${tag}</div>
    <h2 id="realmTitle">${d.name}</h2><p>${altar?d.effect:d.desc}</p></div>
    <div class="offeringDetail">${detail}</div><div id="journeyActions"></div>
    <p class="priceNote">${note}</p>`;
  realmDialog.querySelector(".realmClose").onclick=()=>realmDialog.close();
  const art=realmDialog.querySelector(".offeringArt");
  const icon=document.createElement("canvas");
  icon.width=icon.height=altar?128:64;
  if(altar)patronIcon(icon,item.id);
  else{icon.dataset.icon=item.type;drawIcon(icon)}
  art.append(icon);
  function pay(currency,amount){
    if(!realmDialog.open||nearestItem()!==item||!item.price||mode!=="fight"||training||!voyage)return;
    if(player[currency]-amount<(currency==="gold"?0:1))return;
    if(altar){
      if(room.offered!=null||!room.altars?.includes(item)||player.blessing.def!==current)return;
      if(currency==="maxHp"&&(current||player.maxHp!==100))return;
    }else if(player[side]===item.type&&player.ranks[side]===item.rank)return;
    player[currency]-=amount;
    realmDialog.close();
    if(altar){
      player.hp=Math.min(player.hp,player.maxHp);
      room.offered=item.id;
      adoptPet(item.id);
      bloomAt(item.x,item.y-14,2,60,color,1);
      updatePickup();render();
    }else wearGlove(side,item);
  }
  const prices=[["gold",item.price,"gold"]];
  if(item.blood)prices.push([altar?"maxHp":"hp",item.blood,altar?"max HP":"HP"]);
  for(const [currency,amount,label] of prices){
    const gold=currency==="gold",rem=player[currency]-amount;
    const btn=journeyButton("",()=>pay(currency,amount),gold?"primary":"sacrifice");
    btn.dataset.pay=currency;btn.disabled=rem<(gold?0:1);
    btn.innerHTML=`<strong>${gold?"Pay":"Sacrifice"} ${amount} ${label}</strong><small>${btn.disabled?"Need "+(amount-player[currency]+(gold?0:1))+" "+label:player[currency]+" → "+rem+" "+label}</small>`;
  }
  showJourney(realmDialog.querySelector(".realmClose"));
}
