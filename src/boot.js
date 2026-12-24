$("#guide").addEventListener("close",()=>{if(mode==="intro")$("#begin").focus({preventScroll:true})});
$("#guideKeys").append($(".controls").cloneNode(true));
if (!motionReduced) {
  const sparkLayer = $(".sparks");
  for (let i=0;i<48;i++) {
    const spark=document.createElement("i");
    spark.style.left = Math.floor(Math.random()*100)+"%";
    spark.style.animationDuration = (4+Math.random()*10)+"s";
    spark.style.animationDelay = -Math.random()*15+"s";
    sparkLayer.append(spark);
  }
}
const startupImages=[$("#insteps"),$("#cadence"),$("#sentinels"),...relicVFX,...wildSheets,...dynastySheets,$("#dynastyIcons"),$("#wildHalls"),$("#wildRelics"),$("#dojorun0"),$("#dojorun1"),$("#dojorun2"),$("#dojorun3"),$("#dojorun4"),$("#dojokataA"),$("#dojokataB"),$("#dojokataC"),$("#dojolegends"),gearSheet,castSheet,halls,$("#terrain"),$("#awaken"),$("#celestials"),$("#wildGuardians"),$("#cataclysm"),$("#relics"),foeAtlas,evolvedArt,rivalAtlas,strideAtlas,$("#bossShears"),$("#bossWeapons"),$("#bossImpacts"),$("#spellAtlas"),$("#echoCoins"),$("#realmCoins"),$("#realmLand"),$("#fxSheet"),$("#realms0"),$("#realms1"),$("#realms2"),$("#realms3"),$("#realms4"),$("#ultraBursts"),$("#ultraBeasts"),$("#arsenal")];
let decodedImages=0;
Promise.all(startupImages.map(async asset=>{
  await asset.decode();
  const percent=Math.floor(++decodedImages*100/startupImages.length);
  if($("#begin").disabled)setLabel($("#begin"),"Loading "+percent+"%");
})).then(()=>{
  cacheFrames($("#terrain"),terrainFrames);
  cacheFrames(gearSheet,itemFrames);
  cacheFrames(castSheet,castFrames);
  prepareActors();
  prepareFrontier();
  prepareDynasty();
  prepareSentinels();
  foeMotion.prepare();
  prepareGloveVFX();
  bossPixels.prepare();
  bossBursts.prepare();
  loadEffects();
  initKinetics();
  initEruptions();
  loadStrikes();
  loadSteps();
  prepareAttackKeys();
  initDojo();
  initPatrons();
  initRealm();
  battleUI.init();
  stageTitle();
  $("#practice").disabled=false;
  $("#begin").disabled=false;
  drawIcons();
}).catch((error)=>{
  console.error(error);
  $("#begin").textContent="Reload game";
  $("#begin").disabled=false;
  $("#begin").removeEventListener("click",start);
  $("#begin").addEventListener("click",()=>location.reload());
});
