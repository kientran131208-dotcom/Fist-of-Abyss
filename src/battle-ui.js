// The live HUD and the pause menu share the same equipment, map and controls.
// All measurements are in CSS pixels. The combat canvas stays at 900 × 540.
const battleUI=(()=>{
  const layer=$("#battleHUD"),pack=$("#pack"),stick=$("#stick"),knob=stick.querySelector("span");
  const flag=$("#regionFlag"),note=$("#flashNote"),cue=$("#fighterCue");
  const left=$("#attackLeft"),right=$("#attackRight"),dash=hud.dash.parentElement;
  const touch=matchMedia("(any-pointer:coarse),(max-width:650px)");
  const streak=$("#streak"),trap=$("#trapAlert"),chain=$("#chainAlert"),boons=$("#boons");
  const gradeText=streak.querySelector("b"),hitsText=streak.querySelector("span");
  let stickId=null,stickBounds,lastNotice=0;

  // Icons are drawn on a 16px grid so they keep their edges at small sizes.
  function drawGlyph(el){
    const p={x:"#160e23",w:"#fff7cc",y:"#ffdf61",g:"#ffa927",o:"#db5d20",b:"#733433",
      r:"#ff4844",m:"#b11849",s:"#ffaaa0",t:"#51f5ff",a:"#4b9afe",v:"#5147b3",d:"#9a7695",n:"#f0c7ac"};
    const icons={
      heart:[
        "...xxx....xxx...", "..xssrx..xrrmx..",".xswssrxxrrrmmx.",".xwsrrrrrrrrmmx.",
        ".xsrrrrrrrrrmmx.",".xrrrrrrrrrrmmx.",".xrrrrrrrrrmmmx.","..xrrrrrrrmmmx..",
        "...xrrrrrmmmx...","....xrrrmmmx....",".....xrmmmx.....","......xmmx......",".......xx......."
      ],
      flame:[
        "........x.......",".......xgx......","......xygx......","......xyggx.....",
        "...x.xywwgx.xx..","..xgxywyyggxgx..","..xgywyyggggrx..",".xgyyyygggggrrx.",
        ".xgyyyggwwggorx.",".xgggggwwygorxx.",".xroggywwyyorx..","..xrooywwyyrx...",
        "...xrrgyygrx....","....xxrrrxx.....","......xxx......."
      ],
      coin:[
        ".....xxxxxx.....","...xxwwwwyyxx...","..xwwygggggyyx..",".xwwggboooogygx.",
        ".xwyobgggggogyx.","xwygbggywyggogox","xwygbgwywgggogox","xyggbggywggoogox",
        "xyggbggywgoogoxx","xgggbgyyyyogogox","xggyboogggooggox",".xgygoobbbogyox.",
        ".xogyygggggygox.","..xogyyyyyygox..","...xxooooooxx...",".....xxxxxx....."
      ],
      foe:[
        ".....xxxxxx.....","...xxwwwwwwxx...","..xwwwwwwwwwwx..",".xwwwwwwwwwwwnx.",
        ".xwwwwwwwwwwwnx.",".xwnwwwwwwwwnnx.",".xnxxxnwwnxxxnx.",".xnxrrxxxxrrxnx.",
        ".xnxxxxnnxxxxdx.",".xdnxxnxxnxxndx.","..xdwwnxxnwwdx..","...xxnwwwwnxx...",
        "....xnwnnwnx....","....xdxddxdx....",".....xxxxxx....."
      ],
      bag:[
        ".....xxxxxx.....","....xyggggyx....","...xxgxxxxgxx...","..xyyyyyyyggox..",
        ".xywggggggggbox.",".xygggogooggbbx.",".xygggyyygggbbx.",".xbyygwwwgyybbx.",
        "xxbbbgwywgbbbxx.","xgbxxxyyyxxxobgx","xyxgyyyyyyygoxgx","xgxwwgggggggoxox",
        "xoxybggggggboxbx",".xxoobbbbbboox..","..xbbggggggbbx..","...xxxxxxxxxx..."
      ],
      dash:[
        "..taa....taa....","...wwta...wwta..","...twwta..twwta.","....twwta..twwta",
        ".ttttwwwatttwwwa","tttwwwwtttwwwwta","..aawwwaaawwwta.","...twwta..wwta..",
        "..twwta..wwta...",".twwta..wwta....","twwta..wwta.....","tta...tta.......","a....a.........."
      ]
    };
    const grid=icons[el.dataset.glyph],g=el.getContext("2d");
    grid.forEach((row,y)=>[...row].forEach((key,x)=>{
      if(p[key])box(g,x,y+Math.floor((16-grid.length)/2),1,1,p[key]);
    }));
  }
  function resetStick(){
    if(stickId!==null)fingers.delete(stickId);
    stickId=null;
    stick.classList.remove("engaged");
    knob.style.transform="";
  }
  function moveStick(e){
    if(e.pointerId!==stickId)return;
    const {x,y,width}=stickBounds,r=width/2,dx=e.clientX-x-r,dy=e.clientY-y-r;
    const dist=Math.hypot(dx,dy),scale=Math.min(1,.6*r/(dist||1));
    knob.style.transform="translate("+dx*scale+"px,"+dy*scale+"px)";
    const dirs=[];
    if(dist>.14*r){
      if(Math.abs(dx)>.38*dist)dirs.push(dx>0?"ArrowRight":"ArrowLeft");
      if(Math.abs(dy)>.38*dist)dirs.push(dy>0?"ArrowDown":"ArrowUp");
    }
    fingers.set(stickId,dirs);
  }
  stick.addEventListener("pointerdown",e=>{
    if(stickId!==null||mode!=="fight"||e.button!==0)return;
    e.preventDefault();
    stickBounds=stick.getBoundingClientRect();
    stickId=e.pointerId;
    stick.setPointerCapture(stickId);
    stick.classList.add("engaged");
    moveStick(e);
    for(const dir of fingers.get(stickId))movementTaps.add(dir);
  });
  stick.addEventListener("pointermove",moveStick);
  for(const name of ["pointerup","pointercancel","lostpointercapture"])
    stick.addEventListener(name,e=>{if(e.pointerId===stickId)resetStick()});
  window.addEventListener("resize",resetStick);
  window.addEventListener("blur",resetStick);
  document.addEventListener("keydown",e=>{
    if(moveCodes.has(e.code)&&!e.repeat&&mode==="fight"&&!pack.open)layer.classList.add("keyboard");
  });
  window.addEventListener("pointerdown",e=>{
    if(e.pointerType==="touch")layer.classList.remove("keyboard");
  },true);

  function onTouch(){return touch.matches&&!layer.classList.contains("keyboard")}
  function close(){
    if(pack.open)pack.close();
  }
  function show(id){
    if(mode!=="fight"&&mode!=="paused")return;
    if(id==="routePage"&&training||id==="sparring"&&(!training||mode!=="fight"))return;
    keys.clear();fingers.clear();movementTaps.clear();bufferedAttack=null;resetStick();
    for(const tab of pack.querySelectorAll("[data-tab]")){
      const name=tab.dataset.tab;
      tab.hidden=name==="routePage"?training:name==="sparring"?!training||mode!=="fight":false;
      tab.setAttribute("aria-pressed",String(name===id));
      $("#"+name).hidden=name!==id;
    }
    setLabel($("#packPet b"),player.blessing.def?.name||"Spirit");
    if(id==="gearPage"||id==="sparring")linkUI.entries();
    if(!pack.open)pack.showModal();
    pack.querySelector(".packContent").scrollTop=0;
    pack.querySelector("[aria-pressed=true][data-tab]").focus({preventScroll:true});
  }
  pack.addEventListener("click",e=>{
    const tab=e.target.closest("[data-tab]");
    if(tab)show(tab.dataset.tab);
    if(e.target===pack||e.target.closest("#packClose"))close();
  });
  // Dismiss before delegating to the original actions (some open another dialog).
  pack.addEventListener("click",e=>{
    if(e.target.closest("#endDrill,#nextDrill,#fillDrill,#phaseDrill,#pickRival,#trialSeal,#callPatron,#putTarget"))close();
  },true);
  pack.addEventListener("keydown",e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    const dest=e.code==="KeyI"?"gearPage":e.code==="KeyM"?(training?"sparring":"routePage"):null;
    if(!dest)return;
    e.preventDefault();e.stopPropagation();
    if($("#"+dest).hidden)show(dest);else close();
  });
  pack.addEventListener("close",()=>{
    lastFrame=performance.now();
    if(mode==="fight"&&!document.querySelector("dialog[open]"))document.activeElement?.blur();
  });
  $("#packHelp").onclick=()=>$("#guide").showModal();
  $("#gameScreen").addEventListener("click",e=>{
    const button=e.target.closest("[data-page]");
    if(button)show(button.dataset.page);
  });
  flag.onclick=()=>training?show("sparring"):openRealm();
  function pauseTools(){
    const controls=$("#pauseTools").content.cloneNode(true);
    const row=controls.querySelector(".pauseTools"),run=controls.querySelector(".changeRun");
    row.append(hud.sound);
    if(!training){
      for(const [name,open] of [["Journey",openRealm],["School",openDojo],["Spirit",openShrine]]){
        const btn=document.createElement("button");
        btn.textContent=name;
        if(open===openShrine)btn.id="nextChoice";
        btn.onclick=open;row.append(btn);
      }
      if(!voyage?.plan)run.firstElementChild.textContent="Four Realms";
      run.lastElementChild.removeAttribute("data-action");
      run.lastElementChild.onclick=()=>openRealm(true);
    }else{
      run.replaceChildren(run.firstElementChild);
      run.firstElementChild.textContent="Enter Dungeon";
    }
    dialog.append(controls);
  }
  function location(){
    paintMap(dungeon,room,$("#mapToggle canvas"),true);
    const zone=training?"Arena":voyage?stageName():"";
    setLabel(flag.firstElementChild,zone);
    setLabel(flag.lastElementChild,dungeon.world.name);
    flag.title=training?"Training · M":"Journey · T";
    $("#mapToggle").title=room.name+" · "+$("#roomState").textContent+" · M";
    note.hidden=true;lastNotice=0;
  }
  function cooldown(button,remaining,duration){
    const amount=remaining>0?Math.max(.1,Math.ceil(10*remaining)/10).toFixed(1):"";
    const label=button.querySelector("b");
    if(label.textContent===amount)return;
    setLabel(label,amount);
    button.classList.toggle("cooling",!!amount);
    button.style.setProperty("--charge",Math.max(0,100-100*remaining/duration)+"%");
  }
  function notice(text){
    // Most attacks already have an in-world label. Reserve the bottom centre
    // for short, actionable notifications and loot, never a rolling log.
    if(mode!=="fight"||ultimate||currentRite()||text.startsWith(room.name+" · ")||
       /^(Realm |Stage |Training ·|Three Realms ·|Asura ·|Hit taken ·|Perfect dodge ·|Phase II ·)/.test(text))return;
    const b=enemies[0],s=b?.spellCast;
    if(s){
      const d=lordOf(b),name=(b.phase===2?d.spells:d.first)[s.spell];
      if(name&&text.includes(name)){
        // The top bar already names the attack. A combat tip may follow it.
        text=text.slice(text.indexOf(name)+name.length).replace(/^\s*·\s*/,"");
        if(!text||text==="Approach"||text==="Pursuit"){lastNotice=0;return}
      }
    }
    const first=text.split(" · ")[0];
    setLabel(note,text.length>42?first:text);
    lastNotice=ambient+1.55;
  }
  // One hint strip, with urgent attacks and counters ahead of combo tips.
  function signals(){
    const art=room.ambush?.art,pet=player.blessing;
    trap.hidden=!art||room.cleared;
    if(!trap.hidden){
      const d=deathtrapTypes[art.id];
      setLabel(trap,(art.counter?"Retaliation · ":"")+d.name+" · "+d.hint);
    }
    streak.hidden=player.heat<=0||room.cleared;
    if(!streak.hidden){
      const rank=grade();
      setLabel(gradeText,rankTiers[rank]);
      setLabel(hitsText,player.chain>0?player.chain+(player.chain===1?" HIT":" HITS"):player.counterTime>0?"Perfect dodge":"Flurry");
      streak.style.color=tierColors[rank];
      gradeText.style.transform="skewX(-9deg) scale("+(motionReduced?1:1+player.flare*.45)+")";
      streak.style.setProperty("--heat",Math.round(100*unit(player.heat/2.65))+"%");
    }
    function follow(text,time,color){
      setLabel(chain,text);
      chain.hidden=false;
      chain.style.color=color;
      chain.style.setProperty("--time",Math.round(100*unit(time))+"%");
    }
    const c=player.chase;
    if(!room.cleared&&player.counterTime>0)follow("Counter ×1.5",player.counterTime/1.6,"#5cffe8");
    else if(!room.cleared&&c?.target.hp){
      let keys=c.buttons?.join(" / ")||(c.side==="left"?"J":"K");
      if(onTouch())keys=keys.replaceAll("J","Left").replaceAll("K","Right");
      const act=c.sky&&!(c.buttons?.length>1)?(c.side==="left"?"Slam":"Airborne"):"Pursuit";
      follow(keys+" · "+act,c.time/(c.sky?.74:.66),"#fff7a8");
    }else if(!room.cleared&&player.airBonus>0)follow(learned("breaker")?"Guard Crusher":"Air hit ×1.35",player.airBonus/.86,"#8ef7ff");
    else chain.hidden=true;
    const urgent=!chain.hidden||!trap.hidden;
    const school=cue.textContent!==fighters[player.hero].hint;
    if(school&&onTouch()&&player.form.sequence&&!player.active&&!player.form.finish)
      setLabel(cue,cue.textContent.replace(/\bJ\b/g,"Left").replace(/\bK\b/g,"Right"));
    cue.hidden=urgent||!school;
    if(pet.cast&&!urgent&&!school){
      cue.hidden=false;
      setLabel(cue,pet.def.title);
    }
    note.hidden=urgent||!cue.hidden||ambient>=lastNotice;
    boons.hidden=!sealNotice;
    if(sealNotice){
      const token=sealNotice.ids.join("/");
      if(boons.dataset.icons!==token){
        boons.dataset.icons=token;
        boons.replaceChildren();
        for(const id of sealNotice.ids){
          if(!sealBadges[id]){
            const badge=document.createElement("canvas");
            badge.width=badge.height=64;
            drawSeal(badge,id);sealBadges[id]=badge;
          }
          boons.append(sealBadges[id]);
        }
        if(sealNotice.ids.length===1)boons.append(soulArts[sealNotice.ids[0]].name);
      }
    }
  }
  function update(){
    cooldown(dash,player.dashCooldown,.84);
    const busy=!!(ultimate||currentRite());
    layer.classList.toggle("noCount",room.cleared||room.kind==="boss"||training);
    layer.classList.toggle("cinematic",busy);
    layer.classList.toggle("danger",player.hp<=player.maxHp*.25);
    layer.classList.toggle("nearKeys",player.x>310&&player.y>185);
    layer.classList.toggle("nearTools",player.x<123&&player.y>185);
    layer.classList.toggle("nearFace",player.x<126&&player.y<97);
    layer.classList.toggle("nearMap",player.x>335&&player.y<97);
    layer.classList.toggle("nearGate",player.y<92&&player.x>157&&player.x<293);
    left.classList.toggle("swing",player.anim>0&&player.punchSide==="left");
    right.classList.toggle("swing",player.anim>0&&player.punchSide==="right");
    if(!busy)signals();
    linkUI.hud(left,right,busy);
  }
  function init(){
    for(const icon of layer.querySelectorAll("[data-glyph]"))drawGlyph(icon);
    drawSeal($("#touchUltimate canvas"),1);
    backdrop.id="roomBack";
    backdrop.setAttribute("aria-hidden","true");
    $("#gameScreen").prepend(backdrop);
    const observer=new MutationObserver(()=>{
      if(document.querySelector("dialog[open]"))resetStick();
    });
    for(const dlg of document.querySelectorAll("dialog"))observer.observe(dlg,{attributes:true,attributeFilter:["open"]});
  }
  return {init,onTouch,location,update,notice,pauseTools,cooldown,show,close,resetStick,get open(){return pack.open}};
})();
