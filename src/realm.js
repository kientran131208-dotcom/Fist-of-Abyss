// Each mode stores a separate checkpoint at the floor entrance, never a
// snapshot of in-flight combat, monsters or DOM objects.
const realmDialog=$("#realmDialog");
const realmKey="qstd-realm-v1",bestRealmKey="qstd-realm-time-v2";
let voyage=null,volatileSave=null,storageOK=true;
const isIndex=(i,a)=>Number.isInteger(i)&&i>=0&&i<a.length;
const realmSeed=()=>Math.floor(Math.random()*0x100000000);
const travelFields=["hero","left","right","hp","maxHp","gold","rage","revived","strikes"];
function validFloor(s,journey=false){
  const past=journey?s?.archived??[]:[];
  if(!s||![1,2,3].includes(s.leg)||typeof s.asura!=="boolean"||!Array.isArray(s.worlds)||!Array.isArray(s.marks)||s.worlds.length<1||s.worlds.length>(journey?stageCount:3)||
    !s.worlds.every(id=>isIndex(id,worlds)&&(journey||id<3))||(!journey&&(s.plan!=null||new Set(s.worlds).size!==s.worlds.length))||
    s.marks.length!==past.length+s.worlds.length-1||!s.marks.every((id,i)=>isIndex(id,soulArts)&&(journey||sealRegion(id)===s.worlds[i]))||
    !Array.isArray(s.charge)||s.charge.length!==soulArts.length||!s.charge.every(n=>Number.isInteger(n)&&n>=0&&n<5)||
    !Number.isInteger(s.seed)||!Number.isFinite(s.time)||s.time<0||!Number.isInteger(s.hits)||s.hits<0)return false;
  if(s.lord!=null&&!isIndex(s.lord,lords[s.worlds.at(-1)]))return false;
  if(s.gifts!==undefined&&(!Array.isArray(s.gifts)||s.gifts.length>s.marks.length+Number(s.leg===3)||
      new Set(s.gifts).size!==s.gifts.length||s.gifts.some(id=>!isIndex(id,favors))))return false;
  const f=s.fighter;
  return !!f&&isIndex(f.hero,fighters)&&(f.pet===-1||isIndex(f.pet,patrons))&&
    Number.isFinite(f.hp)&&f.hp>0&&f.hp<=f.maxHp&&[100,100-petLife].includes(f.maxHp)&&
    Number.isInteger(f.gold)&&f.gold>=0&&Number.isFinite(f.rage)&&f.rage>=0&&f.rage<=100&&
    Number.isInteger(f.strikes)&&typeof f.revived==="boolean"&&
    ["left","right"].every(side=>allTypes.includes(f[side])&&isIndex(f.ranks?.[side],ranks))&&
    Array.isArray(f.arts)&&new Set(f.arts).size===f.arts.length&&f.arts.every(key=>manuals.some(row=>row[0]===key));
}
// Slots 0..5 keep the original meanings, including saved combo counts.
function expandCharge(s){
  if(Array.isArray(s?.charge)&&[6,18,30].includes(s.charge.length))s.charge.push(...Array(soulArts.length-s.charge.length).fill(0));
}
function readFloor(){
  try{
    const s=JSON.parse(storageOK?localStorage.getItem(realmKey):volatileSave);
    if(s)s.leg??=1;
    expandCharge(s);
    if(validFloor(s))return s;
  }catch{}
  return null;
}
function saveFloor(){
  volatileSave=JSON.stringify(voyage);
  try{localStorage.setItem(realmKey,volatileSave);storageOK=true}catch{storageOK=false}
}
function forgetFloor(){
  volatileSave=null;
  try{localStorage.removeItem(realmKey)}catch{storageOK=false}
}
function packFighter(heal=0){
  const f=Object.fromEntries(travelFields.map(k=>[k,player[k]]));
  f.hp=Math.min(player.maxHp,player.hp+heal);
  return {...f,ranks:{...player.ranks},arts:[...player.arts],pet:player.blessing.index};
}
function restoreFloor(){
  expandCharge(voyage);
  voyage.gifts??=[];
  if(!voyage.fighter)voyage.fighter=packFighter();
  const f=voyage.fighter;
  for(const key of travelFields)player[key]=f[key];
  player.arts=[...f.arts];
  player.ranks={left:f.ranks.left,right:f.ranks.right};
  player.blessing=newBlessing(f.pet);
  playTime=voyage.time;hits=voyage.hits;
  if(voyage.plan)saveJourney(voyage);else saveFloor();
}
function realmStats(kind){
  const stats=enemyStats[kind];
  if(training)return stats;
  return stageStats(kind,stats,dungeon.curve);
}
const floorHeal=()=>voyage?.asura?10:Math.max(15,25-Math.floor(dungeon.curve.index*1.25));
function enterFloor(route){
  realmDialog.close();
  start(false,route);
  status((route.asura?"Asura":"Three Realms")+" · "+stageName()+" · "+dungeon.world.name+
    (storageOK?" · Saved at stage start":" · Saved for this session only"));
}
function completeFloor(){
  if(voyage.leg!==3||room.kind!=="boss")return;
  if(voyage.plan){completeStage();return}
  sound(292,.57,.13,"triangle",740);
  if(voyage.worlds.length<3){
    changeMode("crossing");
    status("Victory · Choose a Soul Seal");
    openRealm();
    return;
  }
  forgetFloor();
  const bestKey=bestRealmKey+(voyage.asura?"-asura":"");
  let best=playTime;
  try{
    best=Math.min(playTime,Number(localStorage.getItem(bestKey))||Infinity);
    localStorage.setItem(bestKey,String(best));
  }catch{}
  const path=voyage.worlds.map(i=>worlds[i].name).join(" → ");
  changeMode("won",`<h2>Cleared ${voyage.asura?"Asura":"Three Realms"}!</h2>
    <p>${path}<br>${fighters[player.hero].name} · ${hits} enemies · ${asTime(playTime)}<br>
    ${voyage.marks.map(i=>soulArts[i].name).join(" + ")}<br>
    ${best===playTime?"New record":"Best time"} · ${asTime(best)}</p>
    <button class="cta" data-action="start">Four Realms</button>`);
  status("Three Realms · All three bosses defeated");
}
function drawSeal(el,id){
  const g=el.getContext("2d"),w=el.width;
  g.save();g.beginPath();g.arc(w/2,w/2,w/2,0,Math.PI*2);g.clip();
  g.imageSmoothingQuality="high";
  if(id>=18){
    const icon=frames.get("seal"+id);
    g.drawImage(icon,0,0,w,w);
    g.restore();return;
  }
  if(id>=6){
    g.drawImage($("#echoCoins"),id%3*256,Math.floor((id-6)/3)*256,256,256,0,0,w,w);
    g.restore();return;
  }
  const cx=[256,768,1280][id%3],cy=id<3?250:767;
  g.drawImage($("#realmCoins"),cx-239,cy-239,478,478,0,0,w,w);
  g.restore();
}
function paintVoyageHud(){
  if(training)paintTrialSeal();
  const hud=$("#voyageHud");
  hud.hidden=!voyage;
  if(!voyage)return;
  hud.classList.toggle("journeyHud",!!voyage.plan);
  if(voyage.plan){
    const key="journey/"+stageName()+"/" +(voyage.gifts.length+player.arts.length);
    if(hud.dataset.state!==key){
      hud.dataset.state=key;
      hud.classList.remove("asura");
      hud.setAttribute("aria-label","View Four Realms and active powers");
      hud.innerHTML='<b>'+stageName()+'</b><span>Seals '+voyage.marks.length+' · Boons '+(voyage.gifts.length+player.arts.length)+'</span><kbd>T</kbd>';
    }
    return;
  }
  hud.setAttribute("aria-label","View Three Realms journey");
  const key=[voyage.asura,voyage.worlds.length,voyage.leg,...voyage.marks,...voyage.charge,player.iceWard].join("/");
  if(key===hud.dataset.state)return;
  hud.dataset.state=key;
  hud.classList.toggle("asura",voyage.asura);
  hud.innerHTML='<b>'+stageName()+'</b>';
  if(!voyage.marks.length)hud.insertAdjacentHTML("beforeend",voyage.asura?"<span>Asura</span>":"<span>Three Realms</span>");
  for(const id of voyage.marks){
    const art=soulArts[id],span=document.createElement("span");
    const n=art.limit?voyage.charge[id]+"/"+art.limit:id===3&&!player.iceWard?"–":"";
    span.innerHTML='<canvas width="64" height="64"></canvas>'+n;
    drawSeal(span.firstChild,id);span.title=art.name+" · "+art.cue;
    hud.append(span);
  }
  hud.insertAdjacentHTML("beforeend","<kbd>T</kbd>");
}
function realmBanner(i,known){
  const w=worlds[i],b=document.createElement("button");
  b.className="realmBanner";b.dataset.region=i;
  b.style.setProperty("--tone",known==null?w.color:lords[i][known].ink);
  b.innerHTML=`<canvas width="1080" height="248" aria-hidden="true"></canvas>
    <span><strong>${w.name}</strong><small>${known==null?"1 of 3 bosses":lords[i][known].base}</small></span><i></i>`;
  const g=b.firstChild.getContext("2d");
  g.imageSmoothingQuality="high";
  if(wildZone(i))wildBackdrop(g,i,1080,248,true);
  else g.drawImage($("#realmLand"),34,6+341*i,1468,329,0,0,1080,248);
  g.imageSmoothingEnabled=false;
  g.shadowColor="#090318";g.shadowBlur=12;
  for(const j of known==null?[1,2,0]:[known]){
    const base=lords[i][j].key;
    const [x,y,width,height]=foeCells[base][12];
    const z=Math.min((known==null&&j?176:222)/height,(known==null?226:317)/width);
    const u=known==null?[804,634,979][j]:833;
    g.drawImage(foeSheet(base,foeCells[base][12]),x,y,width,height,u-width*z/2,240-height*z,width*z,height*z);
  }
  return b;
}
function sealRow(id,selectable=false){
  const a=soulArts[id],el=document.createElement(selectable?"button":"div");
  el.className="sealRow";el.style.setProperty("--tone",sealLord(id).ink);
  el.innerHTML=`<canvas width="160" height="160" aria-hidden="true"></canvas>
    <span><strong>${a.name}</strong><b>${a.cue}</b><small>${a.desc}</small></span>`;
  drawSeal(el.firstChild,id);
  return el;
}
function initRealm(){
  const b=$("#realmButton");
  drawSeal(b.firstChild,2);
  b.addEventListener("click",openRealm);b.disabled=false;
  $("#voyageHud").addEventListener("click",openRealm);
  realmDialog.addEventListener("cancel",e=>{if(mode==="crossing")e.preventDefault()});
  realmDialog.addEventListener("close",()=>{lastFrame=performance.now()});
  realmDialog.addEventListener("keydown",e=>{
    if(!e.repeat&&e.code==="KeyT"&&realmDialog.querySelector(".journeyLog")){
      e.preventDefault();realmDialog.close();return;
    }
    if(!e.repeat&&e.code==="Enter"&&mode==="crossing"&&$("#nextStage")&&e.target.getAttribute("aria-pressed")==="true"){
      e.preventDefault();$("#nextStage").click();return;
    }
    if(e.target instanceof HTMLSelectElement||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!/^Digit[123]$/.test(e.code))return;
    const btn=realmDialog.querySelectorAll(mode==="crossing"?"button.sealRow":"button.realmBanner")[Number(e.code.slice(-1))-1];
    if(btn){e.preventDefault();btn.click();btn.focus({preventScroll:true})}
  });
}
function openRealm(selectMode=false){
  if(realmDialog.open||shrine.open||dojo.open||$("#guide").open||$("#realmButton").disabled||training)return;
  const live=mode==="fight"||(mode==="paused"&&selectMode!==true),cross=mode==="crossing";
  if(live&&mode==="fight"&&!voyage)return;
  if((live||cross)&&voyage?.plan){if(cross)showInheritance();else journeyInfo();return}
  realmDialog.classList.remove("journey","offering");
  const info=live&&!!voyage,first=!cross&&!info;
  const parked=homeRun()&&!voyage.plan;
  const saved=parked?{...voyage,fighter:packFighter(),time:playTime}:first?readFloor():null;
  const visited=first?[]:voyage.worlds,here=visited.at(-1);
  const choices=worlds.slice(0,3).map(w=>w.biome).filter(i=>!visited.includes(i));
  const pair=first?null:sealPair(here,voyage.lord);
  let region=choices[0],seal=pair?.[0],preview=0,confirmNew=false;
  keys.clear();movementTaps.clear();fingers.clear();bufferedAttack=null;
  const school=first?'<select id="realmHero" aria-label="Choose fighter">'+fighters.map((f,i)=>
    '<option value="'+i+'"'+(i===selectedHero?' selected':'')+'>'+f.school+'</option>').join("")+'</select>':
    fighters[player.hero].school+(voyage.asura?" · Asura":"");
  const cap=first?"3 realms · 9 stages":info?stageName():lords[here][voyage.lord].base+" defeated";
  const title=cross?"Choose a Soul Seal":"Three Realms";
  const subtitle=first?"Choose your first realm. Pick a boon after stage 2. Fight the boss in stage 3.":info?
    "Gloves, spirits and manuals carry over throughout your run.":"Restored "+floorHeal()+" HP. Choose a Soul Seal and your next realm.";
  realmDialog.innerHTML=`<div class="realmTop">
    <div class="realmKicker">${cap} <em>◆</em> ${school}</div>
    <h2 id="realmTitle">${title}</h2>
    <p>${subtitle}</p>${cross?"":'<button class="realmClose" aria-label="Close">×</button>'}
    ${first?`<label id="pact"><input type="checkbox" id="asura">
      <span><strong>Asura</strong><small>More elites and 50% more damage taken. Clearing rooms no longer heals you. Gloves drop one rarity higher.</small></span></label>`:""}
    </div><div id="realmBoard">
      <section class="regionCol"><h3>${first?"Start":info?"Route":"Choose realm "+(visited.length+1)}</h3><div id="regionList"></div>
      <div id="travelNote"></div></section>
      <section class="sealCol"><h3 id="sealTitle"></h3><div id="sealList"></div></section>
    </div><div id="realmFoot"><div id="saveNote"></div><button id="goRealm"></button></div>`;
  const go=$("#goRealm"),list=$("#regionList"),note=$("#travelNote"),seals=$("#sealList");
  const saveNote=$("#saveNote");
  const close=()=>realmDialog.close();
  if(!cross)realmDialog.querySelector(".realmClose").onclick=close;
  if(first){
    for(const option of [$("#asura"),$("#realmHero")])option.onchange=()=>{confirmNew=false;refresh()};
  }
  const order=info?[...visited,...choices]:choices;
  for(const i of order){
    const b=realmBanner(i,info&&i===here?voyage.lord:null);
    if(info){
      b.disabled=true;
      b.querySelector("i").textContent=i===here?"◆":visited.includes(i)?"✓":"";
    }else b.onclick=()=>{if(region!==i)preview=0;region=i;confirmNew=false;refresh()};
    list.append(b);
  }
  function refresh(){
    for(const b of list.children)b.setAttribute("aria-pressed",Number(b.dataset.region)===(info?here:region));
    seals.replaceChildren();
    if(info){
      $("#sealTitle").textContent="Soul Seal · "+voyage.marks.length+"/2";
      for(const id of voyage.marks)seals.append(sealRow(id));
      if(!voyage.marks.length){
        $("#sealTitle").textContent="Soul Seal · "+lords[here][voyage.lord].base;
        for(const id of pair)seals.append(sealRow(id));
      }
      go.textContent="Back";
      saveNote.textContent=storageOK?"Saved at the start of stage "+voyage.leg+". The save expires when the run ends.":"Saved for this session only.";
      return;
    }
    const i=cross?here:region;
    const heading=$("#sealTitle");
    if(cross)heading.textContent="Choose a seal · "+lords[i][voyage.lord].base;
    else{
      heading.textContent="Preview seals";
      const select=document.createElement("select");
      select.id="sealPreview";select.setAttribute("aria-label","Browse Soul Seals by boss");
      for(const [k,d] of lords[i].entries())select.add(new Option(d.base,k,false,k===preview));
      select.onchange=()=>{preview=Number(select.value);refresh();$("#sealPreview").focus({preventScroll:true})};
      heading.append(select);
    }
    for(const id of pair||sealPair(i,preview)){
      const el=sealRow(id,cross);
      if(cross){
        el.dataset.seal=id;
        el.setAttribute("aria-pressed",seal===id);
        el.onclick=()=>{
          seal=id;
          for(const row of seals.children)row.setAttribute("aria-pressed",Number(row.dataset.seal)===id);
        };
      }
      seals.append(el);
    }
    if(cross){
      note.innerHTML=`<strong>${player.hp} → ${Math.min(player.maxHp,player.hp+floorHeal())} HP</strong> · ${player.gold} gold · ${player.arts.length} manual${player.arts.length===1?"":"s"}
      <br>Next realm · ${curveFor({leg:3,asura:voyage.asura,worlds:[...visited,region]}).boss} boss HP`;
      saveNote.textContent="Autosaves when you enter realm "+(visited.length+1)+".";
    }else if(!saved){
      saveNote.textContent="Autosaves at stage start. The save expires when the run ends.";
    }
    const hard=first?$("#asura").checked:voyage.asura;
    go.classList.toggle("asura",hard);
    go.textContent=cross?worlds[region].name+"  →":confirmNew?"Replace saved run":(saved?"New run":hard?"Asura":"Enter")+" · "+worlds[region].name;
    if(saved)$("#resumeInfo").hidden=confirmNew;
    if(saved)$("#replaceInfo").hidden=!confirmNew;
  }
  if(saved){
    saveNote.innerHTML=`<button id="resumeInfo"><strong>Continue · ${saved.asura?"Asura ":""}${saved.worlds.length}–${saved.leg} · ${worlds[saved.worlds.at(-1)].name}</strong><small>${fighters[saved.fighter.hero].school} · ${saved.fighter.hp} HP · ${asTime(saved.time)}</small></button>
      <button id="replaceInfo" hidden>Keep saved run</button>`;
    if(parked){
      $("#resumeInfo strong").textContent="Resume "+(voyage.asura?"Asura ":"")+voyage.worlds.length+"–"+voyage.leg+" · "+room.name;
      $("#resumeInfo").onclick=resumeHomeRun;
    }else $("#resumeInfo").onclick=()=>{saved.lord??=0;enterFloor(saved)};
    $("#replaceInfo").onclick=()=>{confirmNew=false;refresh()};
  }
  go.onclick=()=>{
    if(info){close();return}
    if(saved&&!confirmNew){confirmNew=true;refresh();return}
    if(first)selectedHero=Number($("#realmHero").value);
    const route={leg:1,gifts:cross?[...voyage.gifts]:[],asura:first?$("#asura").checked:voyage.asura,worlds:[...visited,region],seed:realmSeed(),marks:cross?[...voyage.marks,seal]:[],
      fighter:cross?packFighter(floorHeal()):null,charge:cross?[...voyage.charge]:Array(soulArts.length).fill(0),
      time:cross?playTime:0,hits:cross?hits:0};
    enterFloor(route);
  };
  refresh();
  realmDialog.showModal();realmDialog.scrollTop=0;
  const focus=saved?$("#resumeInfo"):cross?seals.firstChild:info?go:list.firstChild;
  focus.focus({preventScroll:true});
}
