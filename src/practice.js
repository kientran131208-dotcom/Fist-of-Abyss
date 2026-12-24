let practiceSide="left";
const practiceRoster=Array.from({length:18},(_,j)=>({i:Math.floor(j/2)%3,lord:Math.floor(j/6),boss:!!(j%2)}));
for(let i=3;i<9;i++){
  for(let k=0;k<newMobs[i].length;k++)practiceRoster.push({i,lord:k+1,boss:false});
  for(let lord=0;lord<lords[i].length;lord++)practiceRoster.push({i,lord,boss:true});
}
for(let form=0;form<champions.length;form++)
  practiceRoster.push({i:form>>1,lord:10+form%2,boss:false,form});
function drillEnemySet() {
  $("#targetKeys").hidden=true;
  setLabel($("#putTarget"),"Combo Drill");
  const {i,boss,lord,form}=practiceRoster[practiceWave];
  const opponents=form!=null?[newMobs[i][0]]:lord?[newMobs[i][lord-1]]:["brawler","runner","spitter","brute",regions[i].elite];
  const points=[[195,138],[272,136],[105,93],[336,163],[228,84]];
  const spawns=boss?[{kind:"boss",lord,x:225,y:122}]:opponents.map((kind,j)=>({kind,x:lord?257:points[j][0],y:lord?133:points[j][1]}));
  const cell={kind:boss?"boss":"fight",biome:i,spawns,obstacles:boss?bossCover(practiceWave+35):[],links:{},drops:[],x:0,y:0,id:0,
    visited:false,cleared:false,seed:practiceWave+35,name:form!=null?champions[form].name:boss?lords[i][lord].base:lord?mobBook[opponents[0]].name:"Arena · "+worlds[i].name};
  dungeon={world:worlds[i],cells:[cell],lord};
  player.hp=player.maxHp;player.dashCooldown=0;player.gold=0;
  enterRoom(cell);
  if(form!=null){
    awakenChampion(enemies[0],{form,reward:null});
    enemies[0].x=306;enemies[0].y=139;
    player.x=142;player.y=145;placePet();
    updateHud();
  }
  status("Training · Q / E switch gloves · N next enemy");
  setLabel($("#sparringName"),cell.name);
}
function nextDrill() {
  if(ultimate || !training || mode!=="fight")return;
  practiceWave=(practiceWave+1)%practiceRoster.length;
  drillEnemySet();
}
function setPracticeHand(hand) {
  practiceSide=hand;
  for(const b of document.querySelectorAll("[data-hand]")) b.setAttribute("aria-pressed",b.dataset.hand===hand);
  for(const b of document.querySelectorAll("[data-option]")){
    b.setAttribute("aria-pressed",player[hand]===b.dataset.option);
    b.dataset.equipped=player.left===b.dataset.option?(player.right===b.dataset.option?"J K":"J"):player.right===b.dataset.option?"K":"";
  }
}
function fitPractice(type,side=practiceSide) {
  if(ultimate||!training||mode!=="fight")return;
  player[side]=type;
  setPracticeHand(side);
  updateGear();
  status((side==="left"?"Left":"Right")+" · "+gloves[type].name+" · "+gloves[type].desc);
  sound(527,.115,.052,"triangle",846);
}
const allTypes=[...spiritTypes,"hook","launch","ember","frost","spark","quake"];
function rotatePractice(side) {
  fitPractice(allTypes[(allTypes.indexOf(player[side])+1)%allTypes.length],side);
}
function showPractice(on) {
  training=on;
  trialPool.marks.length=0;
  $("#trialSeal").hidden=true;
  document.body.classList.toggle("practicing",on);
  $(".map-panel").hidden=on;
  $("#sparring").hidden=!on;
  if(!on)return;
  player.blessing=newBlessing(practicePet);
  practiceSide="left";
  practiceWave=0;
  player.left="phoenix";player.right="rocket";
  $(".practiceGrid").replaceChildren();
  for(const type of allTypes) {
    const b=document.createElement("button");
    b.dataset.option=type;
    b.setAttribute("aria-label",gloves[type].name);
    b.title=gloves[type].name+" · "+gloves[type].desc;
    const icon=document.createElement("canvas");
    icon.width=64;icon.height=64;icon.dataset.icon=type;b.append(icon);
    b.addEventListener("click",()=>{fitPractice(type);b.blur()});
    $(".practiceGrid").append(b);
  }
  setPracticeHand("left");
  drillEnemySet();
}
for (const b of document.querySelectorAll("[data-hand]")) b.addEventListener("click",()=>{setPracticeHand(b.dataset.hand);b.blur()});
$("#practice").addEventListener("click",()=>start(true));
$("#nextDrill").addEventListener("click",()=>{nextDrill();$("#nextDrill").blur()});
$("#endDrill").addEventListener("click",()=>requestJourney());

// The training target takes regular elemental, airborne and wall reactions.
// It never starts an attack. Replacing it resets the skill and the spacing.
function putTarget(){
  if(mode!=="fight"||!training||ultimate||dojo.open||shrine.open)return;
  drillEnemySet();
  const dummy=makeEnemy({kind:wildZone(room.biome)?newMobs[room.biome][2]:"brute",x:247,y:160},0);
  Object.assign(dummy,{hp:9999,maxHp:9999,fx:-1,fy:0,dummy:true});
  room.kind="fight";room.name="Training dummy";
  enemies.splice(0,enemies.length,dummy);
  // Keep a fresh practice target in reach of both hands, including Quake.
  Object.assign(player,{x:dummy.x-25,y:dummy.y,fx:1,fy:0});
  setLabel($("#sparringName"),"Training dummy · "+fighters[player.hero].school);
  setLabel($("#putTarget"),"Reset dummy");
  $("#targetKeys").hidden=false;
  $("#targetKeys").innerHTML=schools[player.hero].paths.map(([seq,name])=>
    '<div><b>'+[...seq].join(' ')+'</b>'+name+'</div>').join("");
  status("Dummy · Follow the combo cues · N to fight enemies");
  updateHud();render();
  const stage=$(".machine");
  if(stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:"start"});
}
$("#putTarget").addEventListener("click",()=>{putTarget();$("#putTarget").blur()});

function awakenedDrill(){
  drillEnemySet();
  const b=enemies[0];
  b.x=294;b.y=164;b.face=-1;b.fx=-1;b.fy=0;
  player.x=145;player.y=164;player.fx=1;player.fy=0;player.facing=1;
  placePet();
  hurtEnemy(b,Math.ceil(b.maxHp/2),dungeon.world.light);
  updateHud();
}
$("#phaseDrill").addEventListener("click",()=>{
  if(!training||mode!=="fight"||ultimate||currentRite()||shrine.open||dojo.open||huntBook.open)return;
  if(enemies[0]?.phase===2)practiceWave=(practiceWave+1)%practiceRoster.length;
  while(!practiceRoster[practiceWave].boss)practiceWave=(practiceWave+1)%practiceRoster.length;
  awakenedDrill();
  $("#phaseDrill").blur();
  const machine=$(".machine"),area=machine.getBoundingClientRect();
  if(area.top<0||area.bottom>innerHeight){
    machine.scrollIntoView({block:"center",behavior:"instant"});
  }
});
