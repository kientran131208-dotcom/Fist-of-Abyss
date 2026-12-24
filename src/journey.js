// IDs 0..14 preserve legacy boss selections and their Hồn Ấn.
// The six new regions share three blocks of six IDs, one block per lord.
const journeyKey="qstd-journey-v1",stageCount=4;
const stageRegion=id=>id<9?id%3:3+(id-9)%6;
const stageLord=id=>id<9?Math.floor(id/3):Math.floor((id-9)/6);
let journeyMemory=null,journeyStorage=true;
function newJourney(){
  const seed=realmSeed(),rng=randomizer(seed);
  let last=Number(lastRegion);
  try{last=Number(localStorage.getItem("qstd-last-region")??last)}catch{}
  const order=shuffled(worlds.map(w=>w.biome),rng);
  if(order[0]===last)[order[0],order[1]]=[order[1],order[0]];
  const plan=order.slice(0,stageCount).map(i=>i<3?i+3*drawLord(i,seed,true):i+6+6*drawLord(i,seed,true));
  return {version:3,leg:1,plan,worlds:[order[0]],lord:stageLord(plan[0]),seed,asura:false,
    marks:[],gifts:[],fighter:null,charge:Array(soulArts.length).fill(0),time:0,hits:0};
}
function validJourney(s){
  if(!s||s.version!==3||!Array.isArray(s.plan)||s.plan.length!==stageCount||
    !Array.isArray(s.worlds)||!Array.isArray(s.marks)||!Array.isArray(s.gifts)||s.asura!==false)return false;
  const past=s.archived??[],at=s.worlds.length-1;
  if(!Array.isArray(past)||past.length>8||![...past,...s.plan].every(n=>Number.isInteger(n)&&n>=0&&n<27))return false;
  const all=s.plan.map(stageRegion),history=[...past,...s.plan];
  return new Set(all).size===stageCount&&at>=0&&at<stageCount&&stageLord(s.plan[at])===s.lord&&
    s.worlds.every((w,i)=>w===all[i])&&validFloor(s,true)&&
    s.marks.every((id,i)=>sealPair(stageRegion(history[i]),stageLord(history[i])).includes(id));
}
// Keep the current biome, boss, items and earned seals of a nine-area save.
// Completed areas that no longer fit are archived only for seal validation.
function migrateJourney(s){
  if(!s||s.plan?.length!==9||s.version===3)return;
  const at=s.worlds.length-1;
  if(at<0||at>=9||!s.worlds.every((w,i)=>w===stageRegion(s.plan[i])))return;
  let from=at;
  const used=new Set([s.worlds[at]]);
  while(from>0&&used.size<stageCount&&!used.has(s.worlds[from-1]))used.add(s.worlds[--from]);
  const plan=s.plan.slice(from,at+1);
  for(const id of [...s.plan.slice(at+1),0,1,2,9,10,11,12,13,14]){
    if(plan.length===stageCount)break;
    if(!used.has(stageRegion(id))){plan.push(id);used.add(stageRegion(id))}
  }
  s.archived=s.plan.slice(0,from);s.plan=plan;s.worlds=s.worlds.slice(from);
  s.version=3;s.leg=1;s.gifts??=[];
}
function readJourney(){
  try{
    const s=JSON.parse(journeyStorage?localStorage.getItem(journeyKey):journeyMemory);
    migrateJourney(s);
    expandCharge(s);
    return validJourney(s)?s:null;
  }catch{return null}
}
function saveJourney(stage){
  journeyMemory=stage?JSON.stringify(stage):null;
  try{
    if(stage)localStorage.setItem(journeyKey,journeyMemory);
    else localStorage.removeItem(journeyKey);
    journeyStorage=true;
  }catch{journeyStorage=false}
}
function stageName(s=voyage){
  return "Realm "+s.worlds.length+"/"+(s.plan?stageCount:3)+" · Stage "+s.leg+"/3";
}
function stageTitle(){
  const parked=homeRun();
  const saved=parked?.plan?parked:readJourney();
  setLabel($("#begin"),saved?"Resume "+saved.worlds.length+"–"+saved.leg:"Four Realms");
  $("#realmButton").classList.toggle("parked",!!parked&&!parked.plan);
}
function requestJourney(){
  const parked=homeRun()?.plan;
  const saved=parked?voyage:readJourney(),fresh=()=>start(false);
  if(!saved){fresh();return}
  const f=parked?packFighter():saved.fighter,w=saved.worlds.at(-1);
  const current=!!voyage?.plan&&mode==="paused";
  const info=parked?"Resume in this room. Starting another mode or closing the game keeps only the stage checkpoint.":current?"A new run will end your current journey.":"Restarting will replace your saved run.";
  journeyPanel({world:w,lord:saved.lord,tag:"Four Realms  •  "+stageName(saved),
    title:parked?room.name:current?"Restart run?":"Current run",
    note:fighters[f.hero].school+"  ·  "+f.hp+"/"+f.maxHp+" HP  ·  "+f.gold+" gold  ·  "+asTime(parked?playTime:saved.time)});
  const body=$("#journeyContent");
  body.append(loadoutStrip(f));
  const tip=document.createElement("p");tip.className="journeyNote";
  tip.textContent=info;
  body.append(tip);
  const back=journeyButton(parked?"Resume fight":current?"Back":"Continue · Stage "+saved.leg,()=>{
    if(parked)return resumeHomeRun();
    realmDialog.close();if(!current)start(false,saved);
  },"primary");
  journeyButton("Restart",()=>{realmDialog.close();fresh()},"sacrifice");
  showJourney(back);
}
function completeStage(){
  if(mode!=="fight"||voyage.leg!==3||room.kind!=="boss")return;
  sound(292,.57,.13,"triangle",740);
  if(voyage.worlds.length<stageCount){
    changeMode("crossing");
    status("Boss defeated · Choose a Soul Seal to advance");
    showInheritance();
    return;
  }
  saveJourney(null);
  changeMode("won",`<h2>Four Realms cleared!</h2><p>${fighters[player.hero].name} · ${hits} enemies · ${asTime(playTime)}<br>
    4 bosses · ${voyage.marks.length} Soul Seal · ${player.arts.length+voyage.gifts.length} boons<br>
    ${gloves[player.left].name} + ${gloves[player.right].name}</p>
    <button class="cta" data-action="start">New run</button>`);
  status("Four Realms · All four bosses defeated");
}
function journeyPanel({world,lord,tag,title,note,locked=false}){
  keys.clear();movementTaps.clear();fingers.clear();bufferedAttack=null;
  realmDialog.classList.add("journey");
  realmDialog.classList.remove("offering");
  realmDialog.style.setProperty("--accent",worlds[world].color);
  realmDialog.innerHTML=`<div id="journeyBanner">
    <div class="journeyHeading"><div class="realmKicker">${tag}</div><h2 id="realmTitle">${title}</h2>
    <p>${note}</p></div>${locked?"":'<button class="realmClose" aria-label="Close">×</button>'}</div>
    <div id="journeyContent"></div><div id="journeyActions"></div>`;
  const banner=realmBanner(world,lord).firstChild;
  $("#journeyBanner").prepend(banner);
  if(!locked)realmDialog.querySelector(".realmClose").onclick=()=>realmDialog.close();
}
function showJourney(target){
  if(!realmDialog.open)realmDialog.showModal();
  realmDialog.scrollTop=0;
  target?.focus({preventScroll:true});
}
function journeyButton(label,action,style=""){
  const btn=document.createElement("button");btn.className=style;
  btn.textContent=label;
  btn.onclick=()=>{if(realmDialog.open&&realmDialog.contains(btn))action()};
  $("#journeyActions").append(btn);
  return btn;
}
function loadoutStrip(f){
  const line=document.createElement("div");line.className="journeyKit";
  for(const side of ["left","right"]){
    const el=document.createElement("span"),type=f[side],rank=ranks[f.ranks[side]];
    el.innerHTML=`<canvas width="64" height="64" data-icon="${type}"></canvas><span><small>${side==="left"?"Left":"Right"} · ${rank.name}</small>${gloves[type].name}</span>`;
    el.style.setProperty("--tint",rank.color);
    drawIcon(el.firstChild);line.append(el);
  }
  if(f.pet>=0){
    const d=patrons[f.pet],el=document.createElement("span");
    el.style.setProperty("--tint",d.color);
    el.innerHTML=`<canvas width="96" height="96"></canvas><span><small>Spirit</small>${d.name}</span>`;
    patronIcon(el.firstChild,f.pet);line.append(el);
  }
  return line;
}
function stageTrack(){
  const el=document.createElement("div");el.className="stageTrack";
  const current=voyage.worlds.length-1;
  for(const [k,id] of voyage.plan.entries()){
    const stage=document.createElement("span");
    const zone=worlds[stageRegion(id)],done=k<current;
    stage.className=k===current?"here":done?"done":"";
    stage.style.setProperty("--tone",zone.color);
    stage.innerHTML=`<small>${done?"✓ ":""}Realm ${k+1}</small><strong>${zone.name}</strong><span></span>`;
    for(let leg=1;leg<=3;leg++){
      const step=document.createElement("i");
      step.className=done||k===current&&leg<voyage.leg?"past":k===current&&leg===voyage.leg?"active":"";
      step.title=["Use gate","Choose a boon","Boss"][leg-1];
      step.textContent=leg;
      stage.lastElementChild.append(step);
    }
    el.append(stage);
  }
  return el;
}
function showInheritance(){
  const prev=voyage,n=prev.worlds.length,w=prev.worlds.at(-1),next=prev.plan[n],pair=sealPair(w,prev.lord);
  const boss=lords[w][prev.lord],kit=packFighter(floorHeal());
  journeyPanel({world:w,lord:prev.lord,tag:"Realm "+n+" cleared  •  "+boss.base,
    title:"Choose a Soul Seal",note:"Keep the boss’s power for the rest of the run.",locked:true});
  const body=$("#journeyContent"),row=document.createElement("div");
  row.className="inheritance";body.append(row);
  const options=pair.map((id,k)=>{
    const btn=sealRow(id,true);btn.dataset.seal=id;
    btn.insertAdjacentHTML("beforeend",'<kbd>'+(k+1)+'</kbd>');
    btn.onclick=()=>select(k);row.append(btn);return btn;
  });
  body.append(loadoutStrip(kit));
  const note=document.createElement("p");note.className="journeyNote";
  note.textContent=`${player.hp} → ${kit.hp} HP   ·   ${kit.gold} gold   ·   ${kit.rage}% Rage   ·   ${kit.arts.length} manual${kit.arts.length===1?"":"s"}   ·   ${prev.gifts.length} blessing${prev.gifts.length===1?"":"s"}`;
  body.append(note);
  let selected=-1;
  function select(k){
    selected=k;
    options.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===k));
    go.disabled=false;
  }
  const go=journeyButton("Realm "+(n+1)+" · "+worlds[stageRegion(next)].name+"  →",()=>{
    if(mode!=="crossing"||voyage!==prev||selected<0)return;
    const route={...prev,leg:1,worlds:[...prev.worlds,stageRegion(next)],lord:stageLord(next),seed:realmSeed(),
      marks:[...prev.marks,pair[selected]],charge:[...prev.charge],gifts:[...prev.gifts],
      fighter:kit,time:playTime,hits};
    realmDialog.close();start(false,route);
  },"primary");
  go.id="nextStage";go.disabled=true;showJourney(options[0]);
}
// The defeated floor seeds the offers, so replaying a checkpoint keeps the roll.
function supportRoll(prev){
  const dice=randomizer(prev.seed^0x7152bd3);
  const books=shuffled(manuals.filter(a=>!player.arts.includes(a[0])),dice)
    .map(([key,,name,desc,color])=>({key,name,desc,color}));
  const blessings=shuffled(favors.map((f,id)=>({...f,id})).filter(f=>!prev.gifts.includes(f.id)),dice);
  const guaranteed=[books.pop(),blessings.pop()].filter(Boolean);
  return shuffled([...guaranteed,...shuffled([...books,...blessings],dice).slice(0,3-guaranteed.length)],dice);
}
function chooseSupport(route,commit){
  if(mode!=="crossing"||voyage.leg!==2||route.leg!==3||!room.portal?.boon)return;
  const prev=voyage,items=supportRoll(prev),w=prev.worlds.at(-1);
  route.gifts=[...prev.gifts];
  if(!items.length){commit(route);return}
  journeyPanel({world:w,lord:prev.lord,tag:worlds[w].name+"  •  Stage 2 cleared",
    title:"Choose a boon",note:"Manuals and blessings last until the run ends.",locked:true});
  const row=document.createElement("div");
  row.className="inheritance supportChoices";$("#journeyContent").append(row);
  let selected=null;
  const buttons=items.map((item,i)=>{
    const book=item.id===undefined,b=document.createElement("button");
    b.className="sealRow";b.dataset.support=item.key;
    b.setAttribute("aria-pressed","false");
    b.style.setProperty("--tone",item.color);
    b.innerHTML=`<span><b>${book?"Manual":"Blessing"}</b><strong>${item.name}</strong><small>${item.desc}</small></span><kbd>${i+1}</kbd>`;
    b.prepend(book?manualIcon(manuals.find(a=>a[0]===item.key)):statueIcon(item.id));
    b.onclick=()=>{
      selected=item;
      buttons.forEach(option=>option.setAttribute("aria-pressed",option===b));
      go.disabled=false;
    };
    row.append(b);return b;
  });
  const dest="Stage 3  ·  "+worlds[w].name;
  const go=journeyButton(dest+"  →",()=>{
    if(mode!=="crossing"||voyage!==prev||!selected)return;
    if(selected.id===undefined)route.fighter.arts.push(selected.key);
    else route.gifts.push(selected.id);
    commit(route);
  },"primary");
  go.id="nextStage";go.disabled=true;showJourney(buttons[0]);
}
function journeyInfo(){
  const w=voyage.worlds.at(-1);
  journeyPanel({world:w,lord:voyage.lord,tag:"Four Realms  •  "+stageName(),
    title:worlds[w].name,note:["Reach the gate » to enter stage 2.","Reach the Hall of Boons » to pick a boon.","Find the room marked ! and defeat "+lords[w][voyage.lord].base+"."][voyage.leg-1]});
  const body=$("#journeyContent");body.append(stageTrack(),loadoutStrip(packFighter()));
  const info=document.createElement("div");info.className="journeyLog";
  const group=(text)=>{
    const h=document.createElement("h3");h.textContent=text;info.append(h);
  };
  group("Soul Seals  ·  "+voyage.marks.length);
  for(const id of voyage.marks)info.append(sealRow(id));
  if(!voyage.marks.length)info.insertAdjacentHTML("beforeend","<p>Defeat the boss to choose one of two Soul Seals.</p>");
  group("Blessings  ·  "+voyage.gifts.length);
  for(const id of voyage.gifts)info.append(favorRow(id));
  if(!voyage.gifts.length)info.insertAdjacentHTML("beforeend","<p>Choose a blessing after stage 2.</p>");
  group("Manuals  ·  "+player.arts.length);
  const labels=document.createElement("p");labels.textContent=player.arts.map(key=>manuals.find(m=>m[0]===key)[2]).join("  ·  ")||"Choose a manual after stage 2.";
  info.append(labels);body.append(info);
  const text=document.createElement("p");text.className="journeyNote";
  text.textContent=journeyStorage?"Saved at stage start. The save expires when the run ends.":"Saved for this session only.";
  body.append(text);
  showJourney(journeyButton("Back",()=>realmDialog.close(),"primary"));
}
