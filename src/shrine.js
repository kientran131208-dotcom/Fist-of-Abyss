const petPrice=25,petLife=20;
let patronDraft=0,petMenu="book";
function patronIcon(tile,index){
  const g=tile.getContext("2d");
  g.clearRect(0,0,tile.width,tile.height);g.imageSmoothingQuality="high";
  g.drawImage(guardianSprites[index][2],0,0,tile.width,tile.height);
}
function initPatrons(){
  loadGuardianPoses();
  prepareFollowers();
  drawFrame($("#sealWheel").getContext("2d"),"mandala",144,288,288);
  const grid=$("#patronGrid");
  for(const [i,d] of patrons.entries()){
    const b=document.createElement("button");
    b.style.setProperty("--tint",d.color);
    b.dataset.patron=String(i);
    b.innerHTML='<canvas width="168" height="168" aria-hidden="true"></canvas><span>'+d.name+'</span>';
    patronIcon(b.firstElementChild,i);
    b.addEventListener("click",()=>showPatron(i));grid.append(b);
  }
  patronIcon($("#pickPatron canvas"),0);
  $("#pickPatron").disabled=false;
}
function showPatron(index){
  patronDraft=index;
  const d=patrons[index];
  shrine.style.setProperty("--tint",d.color);
  for(const b of $("#patronGrid").children){
    const id=Number(b.dataset.patron);
    b.setAttribute("aria-pressed",id===index);
    b.dataset.current=String(petMenu==="owned"&&player.blessing.index===id);
  }
  patronIcon($("#patronArt"),index);
  setLabel($("#patronName"),d.name+" · "+d.title);
  setLabel($("#patronType"),d.type+"   /   Cooldown "+d.cool.toLocaleString("en")+"s");
  setLabel($("#patronRule"),d.rule);
  setLabel($("#patronEffect"),d.effect);
  setLabel($("#patronAccept"),petMenu==="training"?"Try "+d.name:"Back");
}
// This is a field guide. Only the practice arena allows a direct selection.
function openShrine(){
  if(shrine.open||$("#pickPatron").disabled||$("#guide").open)return;
  if(ultimate&&mode!=="intro"){status("View your spirit after the attack");return}
  const live=mode==="fight"||mode==="paused";
  petMenu=live&&training?"training":live&&player.blessing.def?"owned":"book";
  keys.clear();movementTaps.clear();fingers.clear();bufferedAttack=null;
  const title={book:"Spirit Codex",owned:"Spirit companion",training:"Try spirit"};
  const note={
    book:"Visit the Vault ◆ and tap one of the two statues to bond with the spirit it depicts.",
    owned:(player.blessing.def?.name||"")+" is with you. Visit another statue in a later stage to switch spirits.",
    training:"Switch spirits freely in Training. Press G to try their skills."
  };
  setLabel($("#shrineTitle"),title[petMenu]);setLabel($("#shrineNote"),note[petMenu]);
  showPatron(live&&player.blessing.def?player.blessing.index:0);
  shrine.showModal();
  $("#patronGrid").children[patronDraft].focus({preventScroll:true});
  shrine.scrollTop=0;
}
function adoptPet(index){
  player.blessing=newBlessing(index);
  placePet(true);
  updateHud();
  status(patrons[index].name+" · "+patrons[index].cue);
  sound(390,.18,.05,"triangle",780);sound(586,.35,.06,"sine",1172);
  render();
}
function acceptPatron(){
  if(!shrine.open)return;
  if(petMenu==="training"&&training){
    practicePet=patronDraft;
    if(player.blessing.index!==practicePet)adoptPet(practicePet);
  }
  shrine.close();
}
$("#pickPatron").addEventListener("click",openShrine);
$("#viewPatron").addEventListener("click",openShrine);
$("#callPatron").addEventListener("click",()=>{testPatron();$("#callPatron").blur()});
$("#shrineClose").addEventListener("click",()=>shrine.close());
$("#patronAccept").addEventListener("click",acceptPatron);
shrine.addEventListener("close",()=>{
  lastFrame=performance.now();
  if(mode==="fight")document.activeElement?.blur();
  if(mode==="intro")$("#begin").focus({preventScroll:true});
});
shrine.addEventListener("keydown",e=>{
  const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-3,ArrowDown:3}[e.code];
  if(delta||/^Digit[1-9]$/.test(e.code)){
    e.preventDefault();
    showPatron(delta?(patronDraft+delta+patrons.length)%patrons.length:Number(e.code.slice(-1))-1);
    $("#patronGrid").children[patronDraft].focus({preventScroll:true});
  }else if(e.code==="Enter"&&e.target.closest("#patronGrid")){
    e.preventDefault();
    acceptPatron();
  }
});
function updateBlessingHUD(){
  const s=player.blessing,d=s.def,b=$("#spiritWidget");
  if(!guardianSprites.length)return;
  const tag=s.index+"-"+training;
  if(b.dataset.patron!==tag){
    b.dataset.patron=tag;
    b.hidden=!d;
    $("#viewPatron kbd").hidden=!training;
    b.style.setProperty("--tint",d?.color||"#ffcf71");
    if(d)patronIcon($("#viewPatron canvas"),s.index);
    setLabel($("#viewPatron strong"),d?.name||"Spirit");
    $("#viewPatron").title=d?d.rule+" "+d.effect:"";
  }
  $("#callPatron").disabled=!!(ultimate||s.cast||mode!=="fight");
  if(!d){
    setLabel($("#patronCue"),"Bond at a statue in the Vault ◆");
    return;
  }
  let cue=d.cue;
  if(s.queued)cue=d.title+" · R queued";
  else if(s.cast)cue=d.title;
  else if(s.shield)cue="Shield ready · Blocks 1 hit";
  else if(s.haste>0)cue="Attack speed ↑  "+s.haste.toFixed(1)+"s";
  else if(s.cd>0)cue="Cooldown · "+s.cd.toFixed(1)+"s";
  else if(s.last){
    const left=(s.last==="left")===(d.id==="bolt");
    cue=(d.id==="bolt"?"Same hand":"Switch hands")+(left?" · Left (J)":" · Right (K)")+"   "+s.n+"/"+d.max;
  }else if(s.window>0)cue=(d.id==="flame"?(d.max-s.n)+" more hit"+(d.max-s.n===1?"":"s"):"Strike now")+" · "+s.window.toFixed(1)+"s";
  setLabel($("#patronCue"),cue);
  const meter=$("#patronGauge"),filling=s.cd>0&&!s.cast&&!s.shield;
  const n=filling?1:d.max,k=s.cast||s.shield?1:filling?1-s.cd/d.cool:s.n/d.max;
  const progress=n+"/"+Math.round(k*100);
  if(meter.dataset.progress!==progress){
    meter.dataset.progress=progress;
    meter.style.setProperty("--pips",n);
    meter.style.setProperty("--full",Math.round(k*100)+"%");
    meter.setAttribute("aria-label",Math.round(k*100)+"%");
  }
}
