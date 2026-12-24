// The book uses the same textures and definitions as the actual encounter.
const huntBook=$("#huntBook");
function huntPortrait(el,base,hero=false,frame=hero?6:12,zoom=null){
  const g=el.getContext("2d"),w=el.width,h=el.height;
  const cell=foeCells[base][frame], [x,y,width,height]=cell;
  g.clearRect(0,0,w,h);
  const size=zoom??Math.min(w*.94/width,h*.96/height);
  g.imageSmoothingEnabled=false;
  g.drawImage(foeSheet(base,cell),
    x,y,width,height,(w-width*size)/2,h-height*size,width*size,height*size);
}
// Hover or focus a portrait to rehearse its stride and first strike. No
// combat state or random numbers are consumed while browsing the book.
function animatePlate(tile,el,base,evolved=false){
  if(motionReduced)return;
  const original=evolved&&!rivalHeights[base];
  const frames=foeMotion.preview(base)??(base.startsWith("sentinel")?[0,1,2,3,4,5,6,24,25,7,26,8,27,24,6]:original?[0,1,2,3,4,0,6,6,27,28,28,29,30,30,29,27,6,6]:
    [0,1,2,3,4,5,6,6,13,7,7,14,8,8,14,13,6,6]);
  // Fit two walk drawings in the original 100 ms slot. Keep the
  // timing of the attack and recoil at the end of the preview.
  const seq=foeMotion.sequences[base],extra=seq?seq.walk.length-seq.steps:0;
  const zoom=Math.min(...frames.map(n=>Math.min(el.width*.94/foeCells[base][n][2],el.height*.96/foeCells[base][n][3])));
  let loop=0;
  function stop(){
    cancelAnimationFrame(loop);loop=0;
    huntPortrait(el,base,evolved);
  }
  function play(){
    if(loop)return;
    const start=performance.now();
    let last=-1;
    function draw(now){
      if(!huntBook.open||!tile.isConnected){stop();return}
      const tick=(Math.max(0,now-start)/100)%(frames.length-extra);
      const index=tick<extra?Math.floor(2*tick):Math.floor(tick)+extra;
      if(last!==index){last=index;huntPortrait(el,base,evolved,frames[index],zoom)}
      loop=requestAnimationFrame(draw);
    }
    loop=requestAnimationFrame(draw);
  }
  tile.addEventListener("pointerenter",play);
  tile.addEventListener("pointerleave",stop);
  tile.addEventListener("focusin",play);
  tile.addEventListener("focusout",stop);
}
function paintTrialSeal(){
  const el=$("#trialSeal"),id=trialPool.marks[0];
  el.hidden=id==null;
  if(id==null)return;
  const def=soulArts[id],count=def.limit?trialPool.charge[id]+"/"+def.limit:id===3&&!player.iceWard?"Used":"";
  if(el.dataset.mark!==String(id)){
    el.dataset.mark=id;el.title=def.cue+" · "+def.desc;
    el.innerHTML='<canvas width="80" height="80"></canvas><span>'+def.name+'</span><b></b> ›';
    drawSeal(el.firstChild,id);
  }
  setLabel(el.querySelector("b"),count);
}
$("#trialSeal").onclick=openHuntBook;
function showTrialMark(){
  const slot=$("#trialInfo"),id=trialPool.marks[0],art=soulArts[id];
  for(const b of huntBook.querySelectorAll("[data-trial]"))b.setAttribute("aria-pressed",Number(b.dataset.trial)===id);
  slot.replaceChildren();
  if(!art){
    slot.textContent="Try a Soul Seal, then choose an opponent or return to the arena.";
    return;
  }
  slot.innerHTML='<canvas width="112" height="112"></canvas><div><strong>'+art.name+' · '+art.cue+'</strong><span>'+art.desc+'</span></div><button>Unequip seal</button>';
  drawSeal(slot.firstChild,id);
  slot.lastChild.onclick=()=>wearTrial(id);
}
function wearTrial(id){
  if(!training||!huntBook.open)return;
  trialPool.marks=hasSoul(id)?[]:[id];
  resetSoulArts();
  showTrialMark();
  status(trialPool.marks.length?"Try · "+soulArts[id].name:"Soul Seal removed");
}
function huntRegion(i){
  huntBook.style.setProperty("--tone",worlds[i].color);
  const deck=$("#huntDeck"),mob=$("#huntMobs");
  huntBook.classList.toggle("wildBook",wildZone(i));
  deck.replaceChildren();mob.replaceChildren();
  for(const tab of huntBook.querySelectorAll("[data-place]"))tab.setAttribute("aria-pressed",Number(tab.dataset.place)===i);
  function enter(lord,boss,phaseTwo,opener){
    if(!training||mode!=="fight")return;
    huntBook.close();$("#pickRival").blur();
    practiceWave=practiceRoster.findIndex(d=>d.i===i&&d.boss===boss&&d.lord===lord);
    if(phaseTwo)awakenedDrill();else drillEnemySet();
    if(boss){enemies[0].rehearse=true;enemies[0].drillStart=opener}
    render();
    const panel=$(".machine");
    if(panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:"start"});
  }
  for(const [k,d] of lords[i].entries()){
    const tile=document.createElement("article");
    tile.innerHTML=`<div class="huntScene">
        <canvas class="huntBg" width="540" height="290"></canvas>
        <canvas class="huntBig" width="332" height="280"></canvas>
        <canvas class="huntSmall" width="212" height="192"></canvas>
        <b>0${k+1}</b></div>
      <div class="huntCaption"><h3>${d.base}</h3>
      <strong>II ◆ ${d.name}</strong>
      <p><b class="duelTitle">${d.duel.title} → ${d.duel.evolved}</b>${d.duel.tip}</p>
      <label class="opener">Opening move<select aria-label="Opening move for ${d.base}"><option value="-1">Signature move</option><option value="0">Approach</option><option value="1">Pursuit</option></select></label>
      <div><button>Phase I</button><button>Phase II</button></div></div>`;
    const g=tile.querySelector(".huntBg").getContext("2d");
    if(wildZone(i))wildBackdrop(g,i,540,290);
    else g.drawImage($("#realmLand"),100+k*340,341*i+6,573,307,0,0,540,290);
    huntPortrait(tile.querySelector(".huntSmall"),d.key);
    huntPortrait(tile.querySelector(".huntBig"),d.id,true);
    animatePlate(tile,tile.querySelector(".huntSmall"),d.key);
    animatePlate(tile,tile.querySelector(".huntBig"),d.id,true);
    const select=tile.querySelector("select");
    const refresh=()=>{
      const type=Number(select.value);
      const names=[d.first,d.spells].map((list,p)=>list[type<0?d.duel.slots[p]:d.routes[p][type]]);
      tile.querySelector(".duelTitle").textContent=names.join(" → ");
      tile.querySelector(".huntCaption p").lastChild.textContent=type<0?d.duel.tip:
        type===0?"Fight up close. Slip past the shoulder during a swing. Perfect dodge to break the chain.":
        "Keep your distance, bait a lock-on, then turn. Watch for a follow-up after the dash.";
    };
    select.onchange=refresh;
    for(const [stage,btn]of [...tile.querySelectorAll("button")].entries()){
      btn.title=(stage?d.spells:d.first).join(" · ");
      btn.setAttribute("aria-label","Fight "+(stage?d.name+" phase II":d.base+" phase I"));
      btn.onclick=()=>enter(k,true,!!stage,Number(select.value)<0?d.duel.slots[stage]:d.routes[stage][Number(select.value)]);
    }
    const pair=document.createElement("div");
    pair.className="huntSeals";
    for(const id of sealPair(i,k)){
      const btn=document.createElement("button"),art=soulArts[id];
      btn.dataset.trial=id;btn.title=art.cue+" · "+art.desc;
      btn.innerHTML='<canvas width="128" height="128"></canvas><span>'+art.name+'</span>';
      drawSeal(btn.firstChild,id);
      btn.onclick=()=>wearTrial(id);
      pair.append(btn);
    }
    tile.querySelector(".huntCaption").append(pair);
    deck.append(tile);
  }
  const guide=document.createElement("p");
  guide.className="duelGuide";
  guide.innerHTML="<b>Counter at "+worlds[i].name+"　◆　"+bossDuels.rewards[i][0]+"</b><span>Click the arena or press J / K when the gold edge flashes.</span>";
  deck.prepend(guide);
  if(wildZone(i)){
    const note=document.createElement("p");note.className="wildTip";
    note.innerHTML='<span><b>Trap · '+regions[i].trap+'</b>　'+regions[i].hint+'</span><button>Full room</button>';
    note.lastChild.onclick=()=>{
      if(!training||!huntBook.open)return;
      huntBook.close();
      practiceWave=practiceRoster.findIndex(d=>d.i===i&&!d.boss);
      dungeon=generateDungeon(realmSeed(),-1,i);
      const arena=dungeon.cells[0];
      arena.links={};arena.drill=true;
      player.hp=player.maxHp;player.dashCooldown=0;
      enterRoom(arena);
      setLabel($("#sparringName"),"Dodge drill · "+worlds[i].name);
      status(regions[i].trap+" · "+regions[i].hint);render();
    };
    deck.append(note);
  }
  showTrialMark();
  const elites=$("#huntElites");
  elites.replaceChildren();
  for(let j=0;j<2;j++){
    const tile=document.createElement("button"),d=champions[2*i+j];
    tile.innerHTML=`<canvas width="140" height="124"></canvas><span><strong>${d.name}</strong><small>${d.moves.map(m=>m.name).join(" · ")}</small></span><b>›</b>`;
    huntPortrait(tile.firstChild,d.key);animatePlate(tile,tile.firstChild,d.key);
    tile.onclick=()=>enter(10+j,false,false);elites.append(tile);
  }
  for(const [k,kind] of newMobs[i].entries()){
    const tile=document.createElement("button"),d=mobBook[kind];
    tile.innerHTML=`<canvas width="140" height="124"></canvas><span><strong>${d.name}</strong><small>${d.hint}</small></span><b>›</b>`;
    huntPortrait(tile.firstChild,kind);animatePlate(tile,tile.firstChild,kind);tile.onclick=()=>enter(k+1,false,false);mob.append(tile);
  }
}
function openHuntBook(){
  if(!training||mode!=="fight"||ultimate||currentRite()||dojo.open||shrine.open||huntBook.open)return;
  keys.clear();movementTaps.clear();fingers.clear();bufferedAttack=null;
  huntBook.innerHTML=`<header><div><small>Arena　 /　 Training</small><h2 id="huntHeading">Bestiary</h2></div>
   <nav aria-label="Realm">${worlds.map((w,i)=>'<button data-place="'+i+'">'+w.name+'</button>').join("")}</nav>
   <button aria-label="Close" id="huntClose">×</button></header>
   <div id="trialInfo" aria-live="polite"></div><div id="huntDeck"></div><h4>Duel an elite</h4><div id="huntElites"></div><h4>Duel an enemy</h4><div id="huntMobs"></div>`;
  huntBook.querySelectorAll("[data-place]").forEach((el,i)=>el.onclick=()=>huntRegion(i));
  $("#huntClose").onclick=()=>huntBook.close();
  huntRegion(room.biome);
  huntBook.showModal();huntBook.scrollTop=0;
  huntBook.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
huntBook.addEventListener("close",()=>{lastFrame=performance.now()});
$("#pickRival").onclick=openHuntBook;
