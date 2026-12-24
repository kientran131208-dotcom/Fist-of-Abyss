const run=require("./browser.cjs"),assert=require("node:assert/strict");
run(async(p,shot)=>{
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.evaluate(()=>{
  soundOn=false;Math.random=randomizer(3916);
  window.chk=(ok,why)=>{if(!ok)throw Error(why+" @ "+[mode,voyage?.worlds.length,voyage?.leg,room?.id].join("/"))};
  window.step=t=>{for(let i=0;i<t;i++){advance(.02);advanceEffects(.02);hitStop=0;}};
  window.travel=goal=>{
    const visit=(node,prev)=>{
      if(node===goal)return [];
      for(const [dir,id] of Object.entries(node.links)){
        if(prev===id)continue;
        const path=visit(dungeon.cells[id],node.id);if(path)return [dir,...path];
      }
    };
    for(const dir of visit(room,-1)){
      const old=room,d=exits[dir];player.x=d.x;player.y=d.y;
      chk(walkThroughDoor(d.dx,d.dy)&&room===dungeon.cells[old.links[dir]],"locked "+dir);
    }
    updatePickup();render();
  };
  window.getRoom=kind=>dungeon.cells.find(c=>c.kind===kind);
  window.clearPack=()=>{
   const f=room;
   chk(f.kind==="fight"&&f.wave===1&&activeEnemies().length>0&&!f.cleared,"no opening wave");
   step(8);
   const n=f.nextWave.length,g=player.gold;
   const min=dungeon.curve.pack;
   chk([n,activeEnemies().length].every(k=>k===min||k===min+1),"wrong wave sizes");
   if(voyage.plan&&voyage.worlds.length===1&&voyage.leg===1&&f.id===0)
     chk(n===5&&activeEnemies().length===5&&!f.champion&&!f.ambush,"unsafe opening");
   for(const e of activeEnemies())hurtEnemy(e,e.maxHp+100,"#fb9");
   step(7);
   chk(!f.cleared&&f.incoming&&activeEnemies().length===0&&player.gold>g&&!f.drops.length,"early loot");
   const edge=exits[Object.keys(f.links)[0]];
   chk(!walkThroughDoor(edge.dx,edge.dy)&&room===f&&!realmDialog.open,"early door");
   roomWon();step(46);
   chk(activeEnemies().length===n&&!f.cleared&&f.wave===2&&f.nextWave===null&&!f.incoming,"no 2nd wave");
   for(const e of activeEnemies()){
     chk(!inObstacle(f,e.x,e.y,e.radius)&&Number.isFinite(e.x+e.y+e.hp+e.wind),e.kind+" stuck");
     hurtEnemy(e,e.maxHp+100,"#fb9");
   }
   step(12);chk(f.cleared&&activeEnemies().length===0&&!realmDialog.open,"not cleared");
   const drops=f.drops.length,after=player.gold;roomWon();step(3);
   chk(player.gold===after&&f.drops.length===drops&&room.cleared,"double loot");
  };
  window.fightLord=()=>{
   travel(getRoom("boss"));
   const b=enemies[0];chk(room.kind==="boss"&&voyage.leg===3&&b.kind==="boss"&&b.lord===voyage.lord&&b.phase===1&&b.maxHp===dungeon.curve.boss&&!room.wave,"wrong lord");
   player.invulnerable=12;step(115);
   hurtEnemy(b,b.maxHp/2,"#ffa");chk(currentRite(),"no rite");step(125);
   chk(b.phase===2&&b.hp>0,"no boss phase 2");hurtEnemy(b,b.maxHp+100,"#ffa");step(1);
   chk(!realmDialog.open||!realmDialog.querySelector("[data-support]"),"extra support after boss");
   return b.maxHp;
  };
 });
 for(const type of ["main","tam","tu"]){
 const report=await p.evaluate(type=>{
   const main=type==="main",total=main?4:3;
   start(false,main?null:{worlds:[1],leg:1,asura:type==="tu",marks:[],charge:Array(soulArts.length).fill(0),seed:488,fighter:null,time:0,hits:0});
   const read=main?readJourney:readFloor;
   if(main)chk(voyage.plan.length===4&&new Set(voyage.plan.map(stageRegion)).size===4,"route");
   let count=0,fights=0,choice=0,kit=null,awarded=0;
   const bosses=[];
   const buffs=()=>player.arts.length+voyage.gifts.length;
   const pick=()=>({left:player.left,rank:player.ranks.left,pet:player.blessing.index,max:player.maxHp,coins:player.gold});
   for(let w=1;w<=total;w++){
    const here=dungeon.world.biome,lord=voyage.lord;
    for(let leg=1;leg<=3;leg++){
      chk(mode==="fight"&&voyage.worlds.length===w&&voyage.leg===leg&&room.kind==="fight"&&room.id===0,"wrong entry");
      chk(here===dungeon.world.biome&&voyage.lord===lord&&voyage.marks.length===w-1,"wrong biome");
      const saved=read();chk(saved?.leg===leg&&saved.worlds.length===w&&saved.lord===lord,"invalid save");
      const cells=dungeon.cells;
      chk([5,6].includes(cells.length)&&getRoom("cache").altars.length===2&&getRoom("shop").drops.length===3,"missing room");
      chk(!!getRoom("gate")===(leg<3)&&!!getRoom("boss")===(leg===3),"wrong gate");
      chk(buffs()===w-1+Number(leg===3),"wrong passive count");
      if(kit)chk(JSON.stringify(kit)===JSON.stringify(pick())&&player.blessing.pet,"lost inventory");
      const fs=cells.filter(c=>c.kind==="fight");
      for(const f of fs){travel(f);clearPack();fights++}
      travel(getRoom("cache"));
      player.x=room.chest.x;player.y=room.chest.y;openChest();
      if(!kit){
        const a=room.altars[0];Object.assign(player,{x:a.x,y:a.y+20});updatePickup();$("#openChest").click();$("[data-pay=gold]").click();
        chk(player.blessing.index===a.id&&player.blessing.pet,"invalid pet");
        player.x=225;player.y=165;equip("left");chk(player.left===room.chest.type,"equip chest");
      }
      travel(getRoom("shop"));chk(room.kind==="shop","shop");
      if(leg<3){
        travel(getRoom("gate"));chk(room.portal.boon===(leg===2),"portal");
        travel(fs[0]);chk(room.cleared&&room.wave===2,"respawn");
        travel(getRoom("gate"));
        kit=pick();$("#openChest").click();
        if(leg===2){
          chk(mode==="crossing"&&realmDialog.open&&$("#nextStage").disabled&&buffs()===w-1,"bad support step");
          const buttons=[...document.querySelectorAll("[data-support]")];
          chk(buttons.length===3&&new Set(buttons.map(b=>b.dataset.support)).size===3,"not 3");
          const chosen=buttons.find(b=>b.querySelector("b").innerText.toLowerCase()===(w%2?"blessing":"manual"));
          chosen.click();const go=$("#nextStage");go.click();go.click();
          chk(hasFavor(chosen.dataset.support)||player.arts.includes(chosen.dataset.support),"lost support");choice++;
        }else chk(!realmDialog.open&&buffs()===w-1,"support too soon");
      }else{
        bosses.push(fightLord());kit=pick();
        if(w<total){
          chk(mode==="crossing"&&realmDialog.open&&document.querySelectorAll("[data-seal]").length===2,"wrong boss choice");
          const seal=$("[data-seal]");seal.click();$(main?"#nextStage":"#goRealm").click();
          chk(voyage.marks.includes(Number(seal.dataset.seal))&&buffs()===w&&!realmDialog.open,"bad award");awarded++;
        }
      }
      count++;
    }
   }
   chk(mode==="won"&&!read()&&new Set(voyage.worlds).size===total&&choice===total&&awarded===total-1,"failed to finish");
   return {type,count,fights,waves:fights*2,bosses,choice,awarded}
 },type);
 console.log(report);
 }
 await p.evaluate(()=>{start(true);nextDrill();step(3);render();chk(training&&room.kind==="boss"&&!room.wave,"practice");start();chk(player.blessing.index===-1&&player.arts.length===0&&voyage.leg===1,"new run");});
 assert.deepEqual(errors,[]);
 console.log("PASS all rooms, chapters, gates, purchases, upgrades, saves, training and victory");
},{viewport:{width:1366,height:768}}).catch(e=>{console.error(e);process.exitCode=1})
