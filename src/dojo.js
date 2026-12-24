const dojo=$("#dojo");
let heroDraft=0,dojoMode="select",previewLoop=0;
function heroBadge(b,id){
  const h=fighters[id];
  b.style.setProperty("--tint",h.color);
  b.dataset.hero=id;
  if(b.id==="pickHero"){
    const art=$("#heroCover");art.hidden=!id;
    if(id)drawFace(art.getContext("2d"),id,0,0,504,504);
    $("#titleScreen").classList.toggle("customHero",!!id);
  }
  drawFace(b.querySelector("canvas").getContext("2d"),id,0,0,96,96,true);
  setLabel(b.querySelector("strong"),h.school);
  b.title=h.name+" · "+h.school+" · "+h.desc;
}
function updateFighter(){
  const b=$("#viewHero");
  if(b.dataset.hero!==String(player.hero))heroBadge(b,player.hero);
  setLabel($("#fighterCue"),schoolCue());
  updateSkillHUD();
}
function initDojo(){
  for(const [i,h] of fighters.entries()){
    const b=document.createElement("button");
    b.dataset.fighter=i;
    b.style.setProperty("--tint",h.color);
    b.innerHTML='<canvas width="320" height="320" aria-hidden="true"></canvas><b aria-hidden="true">'+(i+1)+'</b><small>'+h.name+'</small><strong>'+h.school+'</strong>';
    drawFace(b.firstElementChild.getContext("2d"),i,0,0,320,320);
    b.addEventListener("click",()=>showFighter(i));
    $("#roster").append(b);
  }
  heroBadge($("#pickHero"),selectedHero);
  $("#pickHero").disabled=false;
}
function previewFighter(){
  const g=$("#dojoSprite").getContext("2d");
  const start=performance.now(),id=heroDraft;
  cancelAnimationFrame(previewLoop);
  const paint=()=>{
    if(!dojo.open||id!==heroDraft)return;
    const age=(performance.now()-start)/1000;
    const n=motionReduced?0:age%4.8;
    const route=schools[id].paths[n<2.4?0:1];
    const m=n%2.4-.39,beat=Math.floor(m/.56),p=m/.56-beat;
    let pose=guardFrame(id,age),drive=0,lift=0;
    if(m>=0&&beat<=2){
      const move=beat===2?route[2]:routeMove(id,route[0].slice(0,beat),route[0][beat]);
      const h={move,side:route[0][beat]==="J"?"left":"right",sign:1,dx:1,dy:0,drive:3,delay:.14};
      const pre=p<.29;
      ({pose,drive,lift}=strikePose(id,h,pre,pre?p/.29:(p-.29)/.71));
    }
    const {texture,origin}=pose;
    g.clearRect(0,0,250,250);g.save();
    g.translate(121,226);
    g.scale(3.95,3.95);
    g.imageSmoothingEnabled=false;
    g.translate(drive,-lift);
    g.drawImage(texture,origin.x,origin.y,texture.width/2,texture.height/2);
    g.restore();
    if(!motionReduced)previewLoop=requestAnimationFrame(paint);
  };
  paint();
}
function showFighter(i){
  heroDraft=i;
  const h=fighters[i];
  dojo.style.setProperty("--tint",h.color);
  for(const b of $("#roster").children)b.setAttribute("aria-pressed",Number(b.dataset.fighter)===i);
  setLabel($("#fighterName"),h.name);
  setLabel($("#schoolName"),h.school);
  setLabel($("#formName"),h.move);
  const skill=schools[i];
  setLabel($("#formKeys"),"J  "+skill.attacks[0].label+"   ·   K  "+skill.attacks[1].label);
  $("#routes").innerHTML=skill.paths.map(([keys,name,,effect])=>
    '<div class="chain-row"><div>'+Array.from(keys,k=>'<kbd>'+k+'</kbd>').join("")+'</div><div><strong>'+name+'</strong><small>'+effect+'</small></div></div>'
  ).join("");
  setLabel($("#activeName"),skill.title);
  setLabel($("#activeTime"),skillCooldown(i,dojoMode==="info")+"s cooldown");
  setLabel($("#activeDesc"),skill.desc);
  setLabel($("#formDesc"),h.desc);
  setLabel($("#draftFinisher"),schoolSupers[i].title);
  setLabel($("#draftSteps"),schoolSupers[i].summary);
  drawFace($("#dojoFace").getContext("2d"),i,0,0,504,504);
  previewFighter();
}
function openDojo(){
  if(dojo.open||shrine.open||$("#guide").open||$("#pickHero").disabled)return;
  if(ultimate&&mode!=="intro"){status("View schools after the attack");return}
  const live=mode==="fight"||mode==="paused";
  dojoMode=live?(training?"training":"info"):mode==="intro"?"select":"next";
  keys.clear();movementTaps.clear();fingers.clear();bufferedAttack=null;
  const info=dojoMode==="info";
  setLabel($("#dojoTitle"),info?"Current fighter":dojoMode==="training"?"Switch fighter":"Choose fighter");
  setLabel($("#dojoRule"),info?fighters[player.hero].name+" · Fighter locked for this run.":dojoMode==="training"?"Switching resets the wave but keeps both gloves.":"Your school lasts the entire run. Choose gloves and spirits separately.");
  setLabel($("#dojoChoose"),({select:"Choose fighter",training:"Enter arena",info:"Back",next:"Enter Dungeon"})[dojoMode]);
  $("#dojoTry").hidden=live;
  dojo.showModal();
  showFighter(live?player.hero:selectedHero);
  $("#roster").children[heroDraft].focus({preventScroll:true});
  dojo.scrollTop=0;
}
function confirmFighter(trial=false){
  if(!dojo.open)return;
  dojo.close();
  if(dojoMode==="info")return;
  selectedHero=heroDraft;
  try{localStorage.setItem("qstd-fighter",String(selectedHero))}catch{}
  heroBadge($("#pickHero"),selectedHero);
  if(dojoMode==="training"){
    if(selectedHero!==player.hero){
      player.hero=selectedHero;
      if(enemies.some(t=>t.dummy))putTarget();else drillEnemySet();
      updateGear();render();
    }
  }else if(trial)start(true);
  else if(dojoMode==="next")requestJourney();
  else $("#begin").focus({preventScroll:true});
  sound(414,.13,.062,"triangle",825);
}
$("#pickHero").addEventListener("click",openDojo);
$("#viewHero").addEventListener("click",openDojo);
$("#dojoChoose").addEventListener("click",()=>confirmFighter());
$("#dojoTry").addEventListener("click",()=>confirmFighter(true));
$("#dojoClose").addEventListener("click",()=>dojo.close());
dojo.addEventListener("close",()=>{
  cancelAnimationFrame(previewLoop);
  lastFrame=performance.now();
  if(mode==="fight")document.activeElement?.blur();
});
dojo.addEventListener("keydown",e=>{
  const dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.code];
  if(dir||/^Digit[1-6]$/.test(e.code)){
    e.preventDefault();showFighter(dir?(heroDraft+dir+6)%6:Number(e.code.slice(-1))-1);
    $("#roster").children[heroDraft].focus({preventScroll:true});
  }else if(e.code==="Enter"&&e.target.closest("#roster")){
    e.preventDefault();confirmFighter();
  }
});

function updateSkillHUD(){
  const b=$("#schoolSkill"),id=player.hero,s=schools[id];
  const remaining=player.skillCd,cooldown=skillCooldown(id);
  if(b.dataset.hero!==String(id)||b.dataset.cooldown!==String(cooldown)){
    b.dataset.hero=id;b.dataset.cooldown=cooldown;
    b.title=s.title+" · "+s.desc+" · Cooldown "+cooldown+" seconds";
    b.setAttribute("aria-label",s.title+" · L");
    b.style.setProperty("--tint",fighters[id].color);
    setLabel(b.querySelector("span"),s.title);
    const tile=b.querySelector("canvas"),g=tile.getContext("2d");
    const texture=strikeFrames[id][[4,7,1,4,7,1][id]].texture;
    const scale=76/Math.max(texture.width,texture.height);
    const w=texture.width*scale,h=texture.height*scale;
    g.clearRect(0,0,72,72);
    g.drawImage(texture,(72-w)/2,(72-h)/2,w,h);
  }
  battleUI.cooldown(b,remaining,cooldown);
}
$("#schoolSkill").addEventListener("click",()=>{useSkill();$("#schoolSkill").blur()});
