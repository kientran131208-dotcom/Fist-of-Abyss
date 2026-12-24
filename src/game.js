const gloves = {
  ...specialGear,
  hook: { name: "Hook Glove", desc: "Pull enemies into punching range.", color: "#8ce4be", reach: 52 },
  launch: { name: "Spring Glove", desc: "Knock enemies into walls or each other.", color: "#ffae77", reach: 29 },
  spark: { name: "Storm Glove", desc: "Chains lightning to nearby enemies.", color: "#ffe288", reach: 34 },
  frost: { name: "Ice Glove", desc: "Slows enemies. Two hits freeze them.", color: "#b0e7ff", reach: 34 },
  ember: { name: "Fire Drake Glove", desc: "Burns enemies for damage over time.", color: "#ff9366", reach: 31 },
  quake: { name: "Quake Glove", desc: "Deals area damage and shatters ice.", color: "#d9bdf8", reach: 28 }
};
const enemyStats = {
  ...eliteStats, ...mobBook,
  brawler: { hp: 64, speed: 38, reach: 18, damage: 11, wind: .53, radius: 8 },
  runner: { hp: 48, speed: 53, reach: 16, damage: 9, wind: .41, radius: 7 },
  spitter: { hp: 56, speed: 36, reach: 99, damage: 10, wind: .66, radius: 8 },
  brute: { hp: 95, speed: 30, reach: 23, damage: 17, wind: .64, radius: 10 },
  boss: { hp: 610, radius: 17 }
};

const moveCodes = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const playCodes = new Set([...moveCodes, "KeyJ", "KeyK", "Space"]);
const keys = new Set();
const movementTaps=new Set();
const fingers = new Map();
const swipes = [];
const motes = [];
const popups = [];
const ripples = [];
const shots = [];
const pickup = $("#pickup");
const overlay = $("#overlay");
const dialog = $("#dialog");
const hud = {
  hp: $("#hp"), health: $("#health"), healthTrack: $(".health-track"),
  foes: $("#foes"), time: $("#time"), dash: $("#dash"), status: $("#status"),
  pause: $("#pause"), sound: $("#sound")
};
let player;
let enemies = [];
let dungeon;
let room;
let playTime = 0;
let mode = "intro";
let hits = 0;
let shake = 0;
let ambient = 0;
let nextEnemy = 0;
let lastDefeat = null;
let bufferedAttack = null;
let soundOn = true;
let audio;

function sound(frequency, duration = .12, volume = .1, wave = "triangle", end = frequency * .4) {
  if (!soundOn) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(16, end), now + duration);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + .009);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(now + duration + .025);
  } catch {
    // Audio availability does not affect the game.
  }
}

function clamp(n, low, high) {
  return Math.max(low, Math.min(n, high));
}

function norm(x, y) {
  const length = Math.hypot(x, y);
  return length ? [x / length, y / length] : [0, 0];
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function position(actor, x, y) {
  const left = bounds.left + actor.radius;
  const right = bounds.right - actor.radius;
  const top = bounds.top + actor.radius / 2;
  const bottom = bounds.bottom - actor.radius / 2;
  const dx = x - actor.x;
  const dy = y - actor.y;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 5));
  let collided = false;
  for (let i = 0; i < steps; i++) {
    const rawX = actor.x + dx / steps;
    const rawY = actor.y + dy / steps;
    const nextX = clamp(rawX, left, right);
    const nextY = clamp(rawY, top, bottom);
    if (nextX !== rawX || nextY !== rawY) collided = true;
    if (inObstacle(room, nextX, actor.y, actor.radius)) collided = true;
    else actor.x = nextX;
    if (inObstacle(room, actor.x, nextY, actor.radius)) collided = true;
    else actor.y = nextY;
  }
  return collided;
}

function activeEnemies() {
  return enemies.filter((enemy) => enemy.hp > 0);
}

function setLabel(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function status(message) {
  setLabel(hud.status, message);
  battleUI.notice(message);
}

function asTime(seconds) {
  const two = (number) => String(number).padStart(2, "0");
  return two(Math.floor(seconds / 60)) + ":" + two(Math.floor(seconds % 60));
}

function updateHud() {
  updateFighter();
  updateBlessingHUD();
  updateRage();
  setLabel($("#coins"),String(player.gold));
  updateBossBar();
  setLabel(hud.hp, Math.ceil(player.hp) + " / " + player.maxHp);
  hud.health.style.width = (100*player.hp/player.maxHp) + "%";
  if(hud.healthTrack.getAttribute("aria-valuemax")!==String(player.maxHp))hud.healthTrack.setAttribute("aria-valuemax",String(player.maxHp));
  if(hud.healthTrack.getAttribute("aria-valuenow")!==String(Math.ceil(player.hp)))hud.healthTrack.setAttribute("aria-valuenow",String(Math.ceil(player.hp)));
  $("#pickRival").disabled=$("#phaseDrill").disabled=!!ultimate||!!currentRite();
  setLabel(hud.foes,String(room.incoming?.spawns.length??activeEnemies().length));
  const wave=$("#waveBadge"),fight=!training&&room.kind==="fight"&&!room.cleared;
  wave.hidden=!fight&&(training||room.kind!=="boss");
  if(!wave.hidden){
    setLabel(wave,fight?"Wave "+(room.incoming?2:room.wave)+"/2":"Realm "+voyage.worlds.length+" · Stage 3");
    wave.classList.toggle("warning",!!room.incoming);
  }
  setLabel(hud.time, asTime(playTime));
  battleUI.update();
}

function updateGear() {
  updateRage();
  for (const [side, type] of [["left", player.left], ["right", player.right]]) {
    const card = $("#" + side + "Glove");
    card.dataset.type = type;
    card.style.setProperty("--glove",gloves[type].color);
    const rarity = ranks[player.ranks[side]];
    card.style.setProperty("--rarity",rarity.color);
    setLabel(card.querySelector(".grade"),rarity.name + " · " + Math.round(rarity.power*100) + "%");
    card.querySelector("canvas").dataset.icon = type;
    const strike=$(side==="left"?"#attackLeft":"#attackRight");
    strike.querySelector("canvas").dataset.icon=type;
    strike.style.setProperty("--tint",gloves[type].color);
    strike.style.setProperty("--grade",player.ranks[side]?rarity.color:"");
    strike.title=gloves[type].name+" · "+rarity.name+" · "+gloves[type].desc;
    strike.setAttribute("aria-label",(side==="left"?"Left hand":"Right hand")+" · "+gloves[type].name);
    setLabel(card.querySelector(".glove-name"), gloves[type].name);
    setLabel(card.querySelector(".glove-desc"), gloves[type].desc);
  }
  linkUI.loadout();
  drawIcons();
}

function resetPlayer() {
  player = {
    hero:selectedHero,form:newForm(),active:null,skillCd:0,blessing:newBlessing(),maxHp:100,
    kind: "player", x: 225, y: 204, fx: 0, fy: -1, hp: 100, radius: 8,
    stride:0, settle:0, facing:1, axis:false, slow:0, punchX:0, punchY:-1, moving: false, anim: 0, flash: 0, invulnerable: 0, attackCooldown: 0,
    dashCooldown: 0, dashTime: 0, dx: 0, dy: 0, left: "hook", right: "launch", punchSide: "right", gold: 0, ranks:{left:0, right:0},
    arts:[],strikes:0,revived:false,style:0,heat:0,flare:0,slowWorld:0,
    rage:0, lastHand:null, chain:0, chainTime:0, counterTime:0, perfect:false
  };
}

function updateRoomInfo() {
  setLabel($("#explored"), dungeon.cells.filter((cell) => cell.visited).length + " / " + dungeon.cells.length);
  setLabel($("#worldName"), dungeon.world.name);
  document.body.style.setProperty("--world", dungeon.world.color);
  setLabel($("#roomName"), room.name);
  setLabel($("#roomState"),room.cleared?"Doors open":room.incoming?"Wave 2 incoming":room.wave?"Wave "+room.wave+"/2":"Doors locked");
  const end=dungeon.cells.find(c=>c.kind==="gate"),legend=$("#gateLegend");
  legend.classList.toggle("portal",!!end);
  setLabel(legend.querySelector("b"),end?"»":"!");
  setLabel(legend.querySelector("i"),end?.portal.boon?"Boons":end?"Gate":"Boss");
  $("#minimap").setAttribute("aria-label", "Dungeon map with " + dungeon.cells.length + " rooms. You are in " + room.name);
  paintMap(dungeon, room);
  battleUI.location();
}

function makeEnemy({kind,x,y,lord=0}, i) {
  const stats = realmStats(kind);
  return {
    kind, lord, phase:kind==="boss"?1:0, stride:0, clock:0, face:0, landing:0, stagger:null, ...stats, maxHp: stats.hp, x, y, fx: 0, fy: 1, vx: 0, vy: 0, moving: false,
    anim: 0, flash: 0, stun: 0, windup: 0, strikeX: 0, strikeY: 0, recovering: training ? .75+i*.08 : .54+i*.15+Math.max(0,.55-.10*dungeon.curve.index),
    pulled: 0, bowling: 0, collided: new Set(), id: ++nextEnemy, pattern: 0,
    chill: 0, chillTime: 0, frozen:0, freezeGuard:0, burnTicks: 0, burnClock: 0, detour: (i % 2) * 2 - 1
  };
}

function enterRoom(next,entry) {
  player.rooted=0;player.tide=null;
  room = next;
  clearBattle();
  resetSoulArts();
  player.form=newForm();
  player.active=null;
  if(training)player.skillCd=0;
  player.airBonus=0;
  player.chain = player.chainTime = player.counterTime = 0;
  const door = entry && exits[entry];
  Object.assign(player, {
    x: door ? door.x - door.dx * 23 : 225, y: door ? door.y - door.dy * 23 : 205,
    fx: door ? -door.dx : 0, fy: door ? -door.dy : 1, dashTime: 0,
    stride:0, settle:0, facing:1, axis:false, slow:0, attackCooldown: 0, invulnerable: .6, flash: 0, anim: 0, moving: false
  });
  if (!room.visited) {
    room.visited = true;
    room.enemies = room.spawns.map(makeEnemy);
  }

  enemies = room.enemies;
  armAmbush();
  lastDefeat = null;
  for (const effects of [swipes, motes, popups, ripples, shots, hazards, shockwaves, ghosts]) effects.length = 0;
  bufferedAttack = null;
  pickup.hidden = true;
  placePet();
  paintDungeon(room);
  updateRoomInfo();
  showManuals();
  updateHud();
  if (mode === "fight") {
    let note = room.cleared ? "Choose a door to continue" : "Defeat all enemies to unlock the doors";
    if (!room.cleared && room.traps?.length) note=regions[room.biome].trap+" · "+(regions[room.biome].hint||"Lure enemies into traps and dash away");
    if (room.kind === "shop") note = "Approach a glove · Q or E to buy and equip";
    if (room.kind === "cache" && !room.chest.opened) note = "Approach a chest and press F";
    if(room.altars&&room.offered==null)note="Approach a statue and tap to bond";
    if (room.portal) note = room.name;
    if (room.kind === "boss") note = lordOf(enemies[0]).base;
    status(room.name + " · " + note);

    if (entry) sound(170, .14, .06, "triangle", 310);
  }
}

function walkThroughDoor(movementX, movementY) {
  if (!room.cleared) return false;
  for (const [direction, id] of Object.entries(room.links)) {
    const door = exits[direction];
    const forward = movementX * door.dx + movementY * door.dy;
    const across = Math.abs(door.dx ? player.y - door.y : player.x - door.x);
    const along = Math.abs(door.dx ? player.x - door.x : player.y - door.y);
    if (forward > .25 && across < 15 && along <= (door.dx ? player.radius + 1 : player.radius / 2 + 1)) {
      enterRoom(dungeon.cells[id], door.back);
      return true;
    }
  }
  return false;
}

function nearestItem() {
  if (!room.cleared || mode !== "fight") return null;
  if(room.portal)return room.portal;
  if (room.chest && !room.chest.opened && distance(player,room.chest) <= 35) return room.chest;
  const possible=room.drops.filter(drop=>drop.kind==="glove"&&distance(player,drop)<=30&&
    clearLine(room,player.x,player.y,drop.x,drop.y));
  if(room.offered==null)for(const a of room.altars||[])if(distance(player,a)<=37)possible.push(a);
  return possible.sort((a,b)=>distance(player,a)-distance(player,b))[0];
}

function updatePickup() {
  const drop = nearestItem();
  pickup.hidden = !drop;
  if (!drop) return;
  const chest=drop===room.chest,interaction=drop.kind==="altar",passage=drop.kind==="portal";
  $("#openChest").hidden = !(chest||interaction||passage);
  $("#equipButtons").hidden = chest||interaction||passage;
  pickup.classList.toggle("atStatue",interaction);
  pickup.classList.toggle("atPortal",passage);
  pickup.classList.toggle("top",passage?room.links.s!=null&&!room.links.n:!interaction&&player.y>170);
  $("#openChest kbd").hidden=interaction;
  if(passage){passagePrompt(drop);return}
  if(interaction){specialPickup(drop);return}
  setLabel($("#interactLabel"),"Open chest");
  if (chest) {
    setLabel($("#lootName"),"Mystery Chest");
    setLabel($("#lootEffect"),"Gloves, gold and healing potions");
    pickup.style.setProperty("--loot","#ffcf65");
    return;
  }
  const rank = ranks[drop.rank];
  const price = drop.price ? " · " + drop.price + " gold"+(drop.blood?" / "+drop.blood+" HP":"") : "";
  const poor = player.gold < (drop.price || 0)&&!(drop.blood&&player.hp>drop.blood);
  pickup.style.setProperty("--loot",rank.color);
  setLabel($("#lootName"),(drop.fromChampion?"Elite · ":"")+gloves[drop.type].name + " · " + rank.name + price);
  setLabel($("#lootEffect"),poor ? (drop.blood?"Not enough gold or HP":"Need " + (drop.price-player.gold) + " gold") : gloves[drop.type].desc);
  for (const button of pickup.querySelectorAll("[data-equip]")) {
    const hand = button.dataset.equip;
    linkUI.preview(button,hand,drop.type);
    button.disabled = poor || (player[hand] === drop.type && player.ranks[hand] === drop.rank);
    setLabel(button.querySelector("span"), (drop.price ? "Buy · " : "") + (hand === "left" ? "Left hand" : "Right hand"));
  }
}

function equip(side) {
  if(ultimate)return;
  if(training){rotatePractice(side);return;}
  const drop = nearestItem();
  if (!drop || drop.kind !== "glove") return;
  if (drop.type === player[side] && drop.rank === player.ranks[side]) return;
  if(drop.blood){offerPayment(drop,side);return}
  if (drop.price > player.gold) { status("Not enough gold · Come back later"); return; }
  player.gold -= drop.price||0;
  wearGlove(side,drop);
}
function wearGlove(side,drop){
  const price=drop.price;
  delete drop.blood;
  delete drop.fromChampion;
  [player[side], drop.type] = [drop.type, player[side]];
  [player.ranks[side], drop.rank] = [drop.rank, player.ranks[side]];
  delete drop.price;
  updateGear();
  updateHud();
  updatePickup();
  status((price ? "Bought " : "Picked up ") + gloves[player[side]].name + (side === "left" ? " for the left hand" : " for the right hand"));
  impact(drop.x,drop.y,player[side],18);
  burst(drop.x,drop.y-4,ranks[player.ranks[side]].color,14,44);
  sound(360,.18,.075,"triangle",620);
}

function openChest() {
  const item=nearestItem();
  if(item?.kind==="portal"){enterPassage();return}
  if(item?.kind==="altar")return;
  const chest = room.chest;
  if (!chest || chest.opened || nearestItem() !== chest) return;
  chest.opened = true;
  player.gold += chest.gold;
  room.drops.push({kind:"glove",type:chest.type,rank:chest.rank,x:225,y:165},{kind:"heal",x:269,y:153});
  burst(chest.x,chest.y-10,"#ffda54",32,89);
  impact(chest.x,chest.y,"spark",40,.62);
  status("+" + chest.gold + " gold · " + ranks[chest.rank].name + " " + gloves[chest.type].name);
  sound(370,.35,.14,"triangle",990);
  updateHud();
  updatePickup();
}



function checkHeal() {
  if (!room.cleared || player.hp >= player.maxHp) return;
  const index = room.drops.findIndex((drop) => drop.kind === "heal" && distance(player, drop) < 16);
  if (index < 0) return;
  const healed = Math.min(voyage?.asura?12:18, player.maxHp - player.hp);
  player.hp += healed;
  room.drops.splice(index, 1);
  burst(player.x, player.y - 7, "#a3e8a6", 12);
  status("Restored " + healed + " HP");
  sound(261, .24, .075, "triangle", 552);
}

function changeMode(nextMode, html) {
  const previousMode = mode;
  mode = nextMode;
  battleUI.resetStick();
  showManuals();
  if(room)updateRage();
  document.body.classList.toggle("title-screen",mode === "intro");
  keys.clear();
  movementTaps.clear();
  fingers.clear();
  bufferedAttack = null;
  pickup.hidden = true;
  overlay.hidden = !html;
  if (html) {
    dialog.innerHTML = html;
    if(!training&&mode!=="paused"){
      const finished=mode==="won"||mode==="lost";
      const menu=document.createElement("div");
      menu.className="runChoices";
      function choice(label,onClick){
        const button=document.createElement("button");
        button.className="quiet";button.textContent=label;
        if(typeof onClick==="string")button.dataset.action=onClick;
        else button.addEventListener("click",onClick);
        menu.append(button);return button;
      }
      if(finished&&voyage&&!voyage.plan){
        const retry=dialog.querySelector(".cta");
        retry.dataset.action="realm";retry.textContent="Retry Three Realms";
        choice("Four Realms","start");
      }else{
        choice(voyage&&!finished?"View journey  [T]":"Three Realms  [T]",openRealm);
      }
      choice("Training","practice");
      const pets=choice("Spirit Codex",openShrine);
      pets.id="nextChoice";
      if(finished)choice("Switch fighter  [C]",openDojo);
      else choice("Schools  [C]",openDojo);
      dialog.append(menu);
    }
    if(mode==="paused")battleUI.pauseTools();
    if(["paused","won","lost"].includes(mode)){
      const primary=dialog.querySelector(".cta");
      const actions=$("#homeAction").content.firstElementChild.cloneNode(true);
      primary.replaceWith(actions);
      actions.prepend(primary);
    }
    drawIcons();
    if (previousMode !== "intro") dialog.querySelector("button")?.focus({ preventScroll: true });
  } else {
    document.activeElement?.blur();
  }
  hud.pause.disabled = mode !== "fight" && mode !== "paused";
  hud.pause.title = mode === "paused" ? "Resume · Esc" : "Pause · Esc";
  setLabel(hud.pause.querySelector("span"), mode === "paused" ? "Resume" : "Pause");
}

// A dungeon can stay frozen behind the main menu until another game starts.
// Its persistent save remains the stage entrance, even during a boss attack.
function homeRun(){
  return mode==="intro" ? voyage : null;
}
function goHome(){
  if(!["paused","won","lost"].includes(mode))return;
  cancelAnimationFrame(gameFrame);
  if(mode!=="paused"||training){
    clearBattle();
    showPractice(false);
    voyage=null;
    room=null;
    enemies=[];
    resetPlayer();
  }
  changeMode("intro");
  document.body.classList.remove("inJourney","surgeReady");
  $("#titleAudio .frame").append(hud.sound);
  dialog.replaceChildren();
  heroBadge($("#pickHero"),selectedHero);
  stageTitle();
  $("#titleScreen").hidden=false;
  $(voyage&&!voyage.plan?"#realmButton":"#begin").focus({preventScroll:true});
}
function leaveTitle(){
  $("#titleScreen").hidden=true;
  if(mode!=="intro")return;
  lastFrame=performance.now();
  gameFrame=requestAnimationFrame(frame);
}
function resumeHomeRun(){
  if(!homeRun())return;
  realmDialog.close();
  leaveTitle();
  document.body.classList.toggle("inJourney",!!voyage.plan);
  changeMode("fight");
  updateHud();
  updatePickup();
  status(room.name+" · Resumed");
}

// Android Back dismisses the innermost panel first. Required choices
// (boons and seals) can veto cancellation just as they do with Escape.
function handleAppBack(){
  const panel=[$("#guide"),shrine,dojo,realmDialog,huntBook,$("#pack")].find(el=>el.open);
  if(panel){
    if(panel.dispatchEvent(new Event("cancel",{cancelable:true})))panel.close();
    return true;
  }
  if(mode==="intro")return false;
  if(mode==="fight"||mode==="paused")pause();
  else if(mode==="won"||mode==="lost")goHome();
  return true;
}

function start(practice=false,route=null) {
  if (!stepFrames[0]) return;
  battleUI.close();
  if(practice!==true&&!route)route=newJourney();
  if(route)route.leg??=1;
  voyage=route;
  document.body.classList.toggle("inJourney",!!route?.plan);
  playTime = 0;
  hits = 0;
  nextEnemy = 0;
  if (route) dungeon=generateDungeon(route.seed,-1,route.worlds.at(-1),route.asura,route);
  else if (mode !== "intro") dungeon = nextDungeon(dungeon.world.biome);
  if(practice!==true)try { localStorage.setItem("qstd-last-region",String(dungeon.world.biome)); } catch {}
  $("#guide").close();
  leaveTitle();
  resetPlayer();
  if(route)placeAltars(dungeon,route);
  if(practice!==true)selectLord(dungeon,route);
  if(route)restoreFloor();
  changeMode("fight");
  showPractice(practice===true);
  if(!training)enterRoom(dungeon.cells[0]);
  if(route)status(route.leg===3?"Stage 3 · Find the boss room !":route.leg===2?"Stage 2 · Find the Hall of Boons »":"Stage 1 · Reach the gate »");
  updateGear();
  sound(164, .22, .14, "triangle", 368);
}

function pause() {
  if (mode === "fight") {
    changeMode("paused", `<h2>Pause</h2><p>${room.name}  ·  ${asTime(playTime)}</p>
      <button class="cta" data-action="resume">Resume</button>`);
    status("Paused");
  } else if (mode === "paused") {
    changeMode("fight");
    status(room.name + " · Keep exploring");
  }
}

function roomWon() {
  if(training){
    if (!room.finished) {
      room.finished=true;
      shots.length=hazards.length=0;
      schedule(.78,nextDrill);
      status("Victory · Next opponent incoming!");
    }
    return;
  }
  if(room.cleared||room.incoming)return;
  if(room.kind==="fight"&&room.wave===1){
    warnSecondWave();
    return;
  }
  room.cleared = true;
  room.ambush=null;
  hazards.length = 0;
  shots.length = 0;
  updateRoomInfo();
  if (room.kind === "boss") {
    updateHud();completeFloor();return;
  }
  const reward=rewardRoom(room);
  const baseHeal=voyage?.asura?0:dungeon.curve.heal;
  player.hp=Math.min(player.maxHp,player.hp+baseHeal+(learned("spring")?6:0)+(hasFavor("heal")?5:0));
  updateHud();
  status("Doors open · "+reward);
  sound(215, .32, .11, "triangle", 470);
}

function lose() {
  if(restoreSoul())return;
  if(training) {drillEnemySet();return;}
  if(voyage?.plan)saveJourney(null);else if(voyage)forgetFloor();
  changeMode("lost", `<h2>Defeated</h2><p>${voyage?stageName()+" · ":""}${room.name} · ${hits} ${hits===1?"enemy":"enemies"} defeated in ${asTime(playTime)}.</p>
    <button class="cta" data-action="start">New run&nbsp; ↻</button>`);
  status("Run over");
  sound(130, .38, .11, "triangle", 38);
}

function act(action) {
  if (action === "home") goHome();
  if (action === "realm") openRealm();
  if (action === "start") requestJourney();
  if (action === "resume") pause();
  if (action === "practice") start(true);
}

function pressed(code) {
  return keys.has(code) || movementTaps.has(code) || [...fingers.values()].some(held=>held===code || Array.isArray(held) && held.includes(code));
}

function direction() {
  const right = pressed("KeyD") || pressed("ArrowRight");
  const left = pressed("KeyA") || pressed("ArrowLeft");
  const down = pressed("KeyS") || pressed("ArrowDown");
  const up = pressed("KeyW") || pressed("ArrowUp");
  return norm(Number(right) - Number(left), Number(down) - Number(up));
}

function burst(x, y, color, count = 10, strength = 46) {
  const limit = motionReduced ? Math.ceil(count / 3) : count;
  for (let i = 0; i < limit; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = strength * (.35 + .65 * Math.random());
    motes.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: .2 + .28 * Math.random(), size: Math.random() > .7 ? 2 : 1, color });
  }
}

function hurtEnemy(enemy, damage, color, react=true) {
  if (enemy.hp <= 0) return;
  if(enemy.kind==="boss"&&hasFavor("slayer"))damage=Math.round(damage*1.15);
  if(enemy.crack>0)damage=Math.round(damage*1.2);
  if(enemy.broken>0)damage=Math.round(damage*1.35);
  damage=gateBossDamage(enemy,damage);
  if(!damage)return;
  enemy.hp = Math.max(0, enemy.hp - damage);
  enemy.flash = react?.12:.053;
  if(react&&!ultimate&&(!enemy.stagger||enemy.stagger.age>.036)){
    const [dx,dy]=norm(enemy.x-player.x,enemy.y-player.y);
    enemyHit(enemy,dx,dy,damage>=27);
  }
  const last=popups.find(p=>p.id===enemy.id && p.life>.44);
  if(last) {last.damage+=damage;last.life=.62;last.color=color;}
  else popups.push({id:enemy.id,x:enemy.x+5,y:enemy.y-elevation(enemy)-(enemy.kind==="boss"?53:38),life:.62,damage,color});
  burst(enemy.x, enemy.y - 9, color, 4);
  if (enemy.hp === 0) {
    if(enemy.champion)championDefeat(enemy);
    endBlow(enemy,color);
    hits++;
    listenBlessing("kill",enemy);
    if(learned("blood"))player.hp=Math.min(player.maxHp,player.hp+2);
    const gold=killGold(enemy);
    if(!training) player.gold += gold;
    if(!training)popups.push({x:enemy.x+7,y:enemy.y-14,life:.88,damage:gold,color:"#ffda59",gold:true});
    lastDefeat = { x: enemy.x, y: enemy.y };
    enemy.moving = false;
    enemy.bowling = 0;
    ripples.push({ x: enemy.x, y: enemy.y, life: .35, total: .35, radius: 16, color });
    burst(enemy.x, enemy.y - 5, "#ff8b64", 15, 60);
    sound(112, .16, .08, "triangle", 43);
  }
}

function stunEnemy(enemy, duration) {
  // The boss commits to telegraphed strikes, even when a punch connects.
  if (enemy.kind === "boss") {
    return;
  }
  enemy.stun = Math.max(enemy.stun, duration*(training?1:eliteStats[enemy.kind]?.64:.83));
  enemy.recovering = Math.max(enemy.recovering, .21);
  if(enemy.champion)enemy.champion.cast=null;
  enemy.windup=enemy.anim=0;enemy.stepIn=enemy.hunt=null;
}

function throwEnemy(enemy, x, y, speed, bowlingTime) {
  if (enemy.hp <= 0 || enemy.kind === "boss") return;
  enemy.vx = x * speed;
  enemy.vy = y * speed;
  enemy.bowling = bowlingTime;
  enemy.collided.clear();
}

function swipe(x, y, dx, dy, reach, color, type) {
  swipes.push({ x, y, angle: Math.atan2(dy, dx), reach, life: .25, color, type });
}

function acquire(reach) {
  let target = null;
  let best = Infinity;
  for (const enemy of activeEnemies()) {
    const range = distance(player, enemy);
    if (range > reach + enemy.radius * .6 || !clearLine(room, player.x, player.y, enemy.x, enemy.y)) continue;
    const [x, y] = norm(enemy.x - player.x, enemy.y - player.y);
    const facing = x * player.fx + y * player.fy;
    if (facing < -.2 && player.moving && range > 20) continue;
    const score = range - facing * 12 - enemy.pulled * 8;
    if (score < best) { target = enemy; best = score; }
  }
  return target;
}

function pull(enemy, dx, dy, damage) {
  hurtEnemy(enemy, damage, gloves.hook.color);
  if (enemy.hp <= 0) return;
  enemy.pulled = .95;
  stunEnemy(enemy, .57);
  if (enemy.kind === "boss") return;
  enemy.reel={x:player.x,y:player.y,stop:16,time:.125};
  enemy.vx=enemy.vy=enemy.bowling=0;
}

function queueAttack(side) {
  if(currentRite())return;
  if(ultimate||player.active&&!(player.hero===5&&player.active.beat))return;
  const entry={side,expires:playTime+.74,next:null};
  if(bufferedAttack&&bufferedAttack.expires>=playTime){
    if(!bufferedAttack.next)bufferedAttack.next=entry;
  }else bufferedAttack=entry;
  consumeAttack();
}
function consumeAttack(){
  if(!bufferedAttack||player.active||player.form.wind||player.pursuit||player.dashTime>0||duetFighting.busy())return;
  const {side,expires,next}=bufferedAttack;
  if(playTime>expires){bufferedAttack=next;return}
  if((player.form.anim?.age??1)<.103)return;
  duetFighting.clear();
  if(!tryPursuit(side)){
    if(player.attackCooldown>0)return;
    attack(side);
  }
  bufferedAttack=next;
  if(next)next.expires=playTime+.83;
}
function attack(side,follow=null){
  requestStrike(side,follow);
}
function resolveStrike(w,enemy) {
  // Guard and flanking reactions require an actual punch landing on the boss.
  const boss=room.kind==="boss"&&enemies[0],duel=boss?.spellCast;
  if(boss?.follow&&enemy===boss)bossBrain.interruptStep(boss);
  if(duel?.signature&&boss.hp>0){
    if(duel.punch?.(w.side,enemy===boss))enemy=null;
    else if(enemy===boss)duel.onBlow?.(w.side);
  }
  const {side}=w,follow=w.chasing&&w.target===enemy;
  const type=player[side],{reach,color}=gloves[type];
  const juggle=!!enemy?.air && elevation(enemy)>2;
  const power = beginForm(side,enemy,w.path)*(hasFavor("force")?1.15:1)*ranks[player.ranks[side]].power * (player.counterTime>0?1.5:1) * (juggle?(learned("breaker")?1.6875:1.35):1)*(follow?(learned("gust")?1.56:1.2):1);
  const scaled = base => Math.round(base*power);
  let [dx,dy] = [player.fx,player.fy];
  if (enemy && distance(player,enemy) > .01) {
    [dx,dy] = norm(enemy.x-player.x,enemy.y-player.y);
    player.fx = dx;
    player.fy = dy;
  }
  player.punchX=dx;
  player.punchY=dy;
  player.punchSide = side;
  player.anim = w.duration;
  player.attackCooldown = gloves[type].cool || (type==="hook"?.28:type==="quake"?.44:.35);
  if(player.blessing.haste>0)player.attackCooldown*=.7;
  if(player.hero===2)player.attackCooldown*=1.22;
  else player.attackCooldown=Math.max(.145,player.attackCooldown-w.delay);
  const length = enemy ? Math.min(reach,distance(player,enemy)+4) : reach*.81;
  const fist=handPosition(player,movingPose(player),side);
  const tx=player.x+dx*length,ty=player.y-15+dy*length-(enemy?elevation(enemy):0);
  // Begin the elemental trail on the striking limb.
  const startX=fist.x-dx*5, startY=fist.y-dy*5;
  const [ux,uy]=norm(tx-startX,ty-startY);
  if(!specialGear[type])swipe(startX,startY,ux,uy,Math.max(7,Math.hypot(tx-startX,ty-startY)),color,type);
  if (!enemy) {
    gloveLinks.cancel();
    impactRoute(w,null);
    sound(130,.10,.05,"triangle",49);
    return;
  }
  const heavy=!!(player.hero===2 || w.path || player.counterTime || juggle || type==="launch" || type==="quake" || type==="rocket" || type==="phoenix" || (type==="solar" && player.suns===2));
  enemy.launchSide=side;
  const swap=handleBlow(enemy,type,side,dx,dy,juggle,!!follow);
  contact(enemy,dx,dy,type,heavy||!!follow);
  if(follow)status("Pursuit · Close the gap");
  if(!follow&&oneOf(type,"phoenix launch rocket quake"))offerPursuit(enemy,side);
  if(juggle) {
    player.airBonus=.86;
    status(follow?"Aerial pursuit · Bonus damage":learned("breaker")?"Guard Crusher · Stronger air attacks":"Air combo · Damage ×1.35");
  }
  player.chain++;
  player.chainTime = 1.35;
  if (player.counterTime > 0) {
    impact(enemy.x,enemy.y-8,"spark",36);
    player.counterTime = 0;
  }
  gloveLinks.share(enemy);
  const old=enemy.brand;
  const replaces=oneOf(type,"fuse voodoo thorn hourglass magnet");
  const trigger=old&&old.side!==side&&old.type!=="hourglass";
  if(old&&(trigger||replaces))enemy.brand=null;
  let die=0;
  if(curios[type])die=curioStrike(type,enemy,dx,dy,side,scaled,swap,w.moving||w.travel>=4);
  else resolveGlove(type,enemy,dx,dy,side,scaled,color);
  if(old&&(trigger||replaces))curioBurst(enemy,old,trigger);
  endForm(enemy,side,dx,dy);
  impactRoute(w,enemy);
  gloveLinks.punch(side,enemy,dx,dy,die,w);
}
function resolveGlove(type,enemy,dx,dy,side,scaled,color){
  const hit = (target, base) => hurtEnemy(target, scaled(base), color);
  shake = type === "hook" ? .06 : .13;
  if (specialGear[type]){
    spiritAttack(type,enemy,dx,dy,scaled,side);
    return;
  }
  impact(enemy.x,enemy.y-9-elevation(enemy),type,type==="quake"?36:22);
  if (type === "hook") {
    pull(enemy,dx,dy,scaled(16));
    sound(285,.16,.08,"triangle",89);
    return;
  }
  if (type === "launch") {
    const combo = enemy.pulled > 0;
    enemy.pulled = 0;
    const damage = scaled((combo ? 37 : 23) + shatter(enemy));
    if (enemy.hp <= damage && enemy.kind !== "boss") {
      enemy.pendingDefeat = true;
      if (enemy.hp > 1) hurtEnemy(enemy,enemy.hp-1,color);
    } else hurtEnemy(enemy,damage,color);
    stunEnemy(enemy,.58);
    toss(enemy,combo?31:19,combo?.52:.4,color);
    throwEnemy(enemy,dx,dy,combo?255:196,.65);
    if (combo) status("Hook → Spring · Knockback!");
    sound(129,.18,.085,"square",36);
    return;
  }
  const steam = (type === "frost" && enemy.burnTicks > 0) || (type === "ember" && enemy.chill > 0);
  if (steam) {
    enemy.burnTicks = enemy.chill = enemy.frozen = enemy.chillTime = 0;
    impact(enemy.x,enemy.y-10,"steam",48,.64);
    for (const target of around(enemy,48)) {
      hit(target,target === enemy ? 44 : 24);
      stunEnemy(target,.46);
      const [u,v]=target===enemy?[dx,dy]:norm(target.x-enemy.x,target.y-enemy.y);
      recoil(target,u,v,126,18);
    }
    status("Thermal shock · Steam blast!");
    sound(470,.36,.085,"triangle",43);
    return;
  }
  if (type === "frost") {
    enemy.chill = Math.min(2,enemy.chill+1);
    enemy.chillTime = 3.6;
    if (enemy.chill === 2 && enemy.freezeGuard <= 0) {
      freeze(enemy);
      status("Frozen · Shatter with a heavy hit");
    }
    hit(enemy,18);
    if(!enemy.frozen) recoil(enemy,dx,dy,56);
    sound(620,.2,.078,"triangle",1090);
    return;
  }
  if (type === "ember") {
    hit(enemy,21);
    recoil(enemy,dx,dy,93);
    ignite(enemy,scaled(6));
    sound(195,.17,.063,"sawtooth",51);
    return;
  }
  if (type === "quake") {
    const magma = enemy.burnTicks > 0;
    const targets = around(enemy,39);
    for (const target of targets) {
      hit(target,(target === enemy ? 29 : 18) + shatter(target) + (magma ? 8 : 0));
      stunEnemy(target,.38);
      const [u,v]=target===enemy?[dx,dy]:norm(target.x-enemy.x,target.y-enemy.y);
      recoil(target,u,v,136,16);
      if (magma) ignite(target,scaled(5));
    }
    if (magma) {
      impact(enemy.x,enemy.y,"ember",39,.6);
      status("Hellfire · Flame eruption!");
    }
    sound(121,.22,.17,"triangle",25);
    return;
  }
  const spreadFire = enemy.burnTicks > 0;
  const spreadIce = enemy.chill > 0;
  const chain = new Set();
  let last = enemy;
  for (let i=0; i<4; i++) {
    chain.add(last);
    hit(last,(i ? 16 : 24) + (spreadFire ? 7 : spreadIce ? 10 : 0));
    stunEnemy(last,.28);
    if (!last.frozen) recoil(last,dx,dy,i?39:78);
    if (spreadFire && i) ignite(last,scaled(5));
    if (spreadIce && i) {
      last.chill = 1;
      last.chillTime = 3;
      if (last.freezeGuard <= 0) freeze(last);
    }
    if (i === 3) break;
    const next = around(last,74).filter(e=>!chain.has(e)).sort((a,b)=>distance(a,last)-distance(b,last))[0];
    if (!next) break;
    const [ax,ay] = norm(next.x-last.x,next.y-last.y);
    swipe(last.x,last.y-12,ax,ay,distance(last,next),color,"spark");
    last = next;
  }
  if (spreadFire) status("Firestorm · Lightning spreads the burn!");
  else if (spreadIce) status("Froststorm · Lightning spreads ice!");
  else if (chain.size>1) status("Chain lightning · Hit " + chain.size + " targets");
  sound(348,.16,.065,"sawtooth",79);
}

function around(origin,radius) {
  return activeEnemies().filter(target => distance(origin,target)<=radius &&
    clearLine(room,origin.x,origin.y,target.x,target.y));
}

function freeze(enemy) {
  if(enemy.kind==="boss")enemy.follow=null;
  const frozenFrame=combatFrame(enemy);
  enemy.icePose=frozenFrame.key;
  enemy.iceOffset={x:frozenFrame.x-enemy.x,y:frozenFrame.y-enemy.y+elevation(enemy)};
  enemy.frozen = enemy.kind === "boss" ? (training?.6:.34) : training?1.42:1.1;
  enemy.freezeGuard = enemy.frozen + 1.2;
  enemy.chill = 2;
  enemy.chillTime = 3;
  enemy.vx = enemy.vy = 0;
  if (enemy.kind !== "boss") {enemy.windup=0;enemy.stepIn=enemy.hunt=null;}
  impact(enemy.x,enemy.y,"frost",28,.44);
}

function ignite(enemy, damage) {
  if (enemy.hp <= 0) return;
  if (!enemy.burnTicks) enemy.burnClock = .42;
  enemy.burnTicks = 4;
  enemy.burnDamage = damage;
}

function shatter(enemy) {
  if (enemy.chill <= 0) return 0;
  const bonus = enemy.chill === 2 ? 28 : 14;
  enemy.chill = enemy.chillTime = enemy.frozen = 0;
  burst(enemy.x,enemy.y-9,gloves.frost.color,19,92);
  impact(enemy.x,enemy.y-7,"frost",38);
  status("Shatter · Heavy hits deal extra damage!");
  return bonus;
}


function dodge() {
  if(currentRite())return;
  if(ultimate||player.active)return;
  if (player.dashCooldown > 0 || player.dashTime > 0) return;
  const [x, y] = direction();
  player.dx = x || y ? x : player.fx;
  player.dy = x || y ? y : player.fy;
  player.fx = player.dx;
  player.fy = player.dy;
  player.dashTime = .22;
  listenBlessing("dash");
  player.pursuit=null;
  player.flight=null;
  player.perfect = false;
  player.rooted=0;player.tide=null;
  player.dashCooldown = (learned("gust")?.546:.84)*(hasFavor("dash")?.8:1);
  schoolDodge();
  ripples.push({ x: player.x, y: player.y, life: .26, total: .26, radius: 13, color: "#84d9b9" });
  sound(281, .16, .065, "triangle", 62);
}

function wallHit(enemy) {
  const [dx,dy]=norm(enemy.vx,enemy.vy);
  gloveLinks.collide(enemy);
  blowUp(enemy);
  visual("hit",enemy.x,enemy.y-12,.17,{dx,dy,color:"#ffc06c",heavy:true});
  enemy.bowling = 0;
  enemy.vx *= -.19;
  enemy.vy *= -.19;
  hurtEnemy(enemy, 12, "#ffc48c");
  enemyHit(enemy,dx,dy,true);
  shake = .16;
  sound(88, .18, .11, "triangle", 37);
  wallBreak(enemy);
  status("Enemy slammed into rock!");
}

function bowlingHit(enemy, other) {
  gloveLinks.collide(enemy);
  blowUp(enemy);
  if(!enemy.hp || !other.hp)return;
  enemy.collided.add(other.id);
  other.collided.add(enemy.id);
  const [x, y] = norm(other.x - enemy.x || .001, other.y - enemy.y);
  const speed = Math.hypot(enemy.vx, enemy.vy);
  other.vx += x * Math.max(88, speed * .76);
  other.vy += y * Math.max(88, speed * .76);
  other.bowling = .42;
  enemy.vx *= .61;
  enemy.vy *= .61;
  hurtEnemy(enemy, 8, "#ffe0a3");
  hurtEnemy(other, 19, "#ffe0a3");
  enemyHit(other,x,y,true);
  stunEnemy(other, .44);
  shake = .17;
  status("Collision · Knockdown!");
  sound(162, .16, .13, "square", 48);
}

function damagePlayer(amount, x, y) {
  if (player.dashTime > 0) {
    if (!player.perfect) {
      player.perfect = true;
      player.counterTime = 1.6;
      player.attackCooldown = 0;
      impact(player.x,player.y,"spark",26);
      sound(570,.15,.088,"triangle",1046);
      perfectStep();
    }
    return;
  }
  if (player.invulnerable > 0) return;
  if(player.blessing.shield){
    player.blessing.shield=false;
    player.invulnerable=.56;
    sound(412,.29,.08,"triangle",1104);
    bloomAt(player.x,player.y,1,72,player.blessing.def.color,1);
    status("Black Tortoise · Hit blocked");
    return;
  }
  if(wardSoul())return;
  if(!training){
    amount=Math.max(1,Math.round(amount*dungeon.curve.damage));
    if(voyage?.asura)amount=Math.round(amount*1.5);
    if(hasFavor("armor"))amount=Math.max(1,amount-2);
  }
  player.chain = player.chainTime = 0;
  player.hp = Math.max(0, player.hp - amount);
  gloveLinks.cancel();
  duetFighting.clear();
  listenBlessing("damage");
  player.style=player.heat=0;player.chase=null;
  clearRoute();
  player.form.wind=player.form.air=player.form.anim=bufferedAttack=null;
  player.anim=0;
  player.invulnerable = training ? .68 : (voyage?.asura ? .43 : .53) + (hasFavor("guard") ? .18 : 0);
  player.flash = .2;
  const [dx, dy] = norm(player.x - x, player.y - y);
  position(player, player.x + dx * 8, player.y + dy * 8);
  burst(player.x, player.y - 11, "#ff826b", 15, 53);
  shake = .23;
  status("Hit taken · Dodge on the orange warning");
  sound(91, .19, .15, "triangle", 29);
}

function enemyStrike(enemy) {
  enemy.anim=enemy.swingTime=({runner:.2,brawler:.257,brute:.36,spitter:.28,shardling:.31,cinder:.34,harpy:.29})[enemy.kind];
  attackAccent(enemy);
  enemy.recovering = enemy.kind==="spitter" ? 1.08 : eliteStats[enemy.kind] ? 1.35 : .74;
  if(!training){
    enemy.recovering*=voyage?.asura?.62:.74;
    // Every other attack is a feint followed by a quick second lunge.
    if((enemy.kind==="runner"||enemy.kind==="brawler")&&enemy.pattern%2===1){
      enemy.recovering=enemy.swingTime+.07;
    }
    if(enemy.kind==="harpy"){
      circleDanger(enemy.strikeX,enemy.strikeY,26,.74,"void",11);
    }
    if(enemy.kind==="cinder")circleDanger(enemy.x,enemy.y,31,.69,"ember",13);
  }
  if (enemy.kind==="spitter" || enemy.kind==="shardling") {
    shootEnemy(enemy);
    return;
  }
  if(enemy.kind==="brute"&&!training){
    // Aftershock remains where the fists hit. Even slow characters can walk out.
    for(let i=0;i<3;i++){
      const u=enemy.strikeX+enemy.fx*i*34,v=enemy.strikeY+enemy.fy*i*34;
      if(!openLane(u,v)||!clearLine(room,enemy.x,enemy.y,u,v))break;
      circleDanger(u,v,24,.56+.17*i,regions[room.biome].element,12);
    }
  }
  if (enemy.kind==="cinder" || enemy.kind==="harpy") {
    if (enemy.kind==="cinder") {
      enemy.strikeX=enemy.x;
      enemy.strikeY=enemy.y;
    }
    impact(enemy.strikeX,enemy.strikeY,regions[room.biome].element,enemy.strikeRadius,.46);
    sound(enemy.kind==="harpy"?380:112,.18,.075,"triangle",55);
  }
  const radius = enemy.strikeRadius;
  ripples.push({ x: enemy.strikeX, y: enemy.strikeY, life: .25, total: .25, radius, color: "#f79a65" });
  if (Math.hypot(player.x - enemy.strikeX, (player.y - enemy.strikeY) / .72) < radius + 4 &&
      clearLine(room, enemy.x, enemy.y, player.x, player.y)) {
    damagePlayer(enemy.damage, enemy.strikeX, enemy.strikeY);
  }
}

function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i];
    if(shot.delay>0){shot.delay-=dt;continue}
    if(shot.muzzle)shot.muzzle=Math.max(0,shot.muzzle-dt);
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if(!ultimate&&player.reflect>0&&distance(player,shot)<35){
      shots.splice(i,1);reflectShard(shot);
      if(currentRite())return;
      continue;
    }
    const hit = distance(player, shot) < player.radius + 3;
    if (hit && !ultimate) damagePlayer(shot.damage, shot.x - shot.vx * .06, shot.y - shot.vy * .06);
    if (hit || shot.life <= 0 || inObstacle(room, shot.x, shot.y, 1) || shot.x < bounds.left ||
        shot.x > bounds.right || shot.y < bounds.top || shot.y > bounds.bottom) {
      if(shot.elite!=null&&!motionReduced)sentinelFX.pop(shot.elite,shot.x,shot.y,13,shot.heading,.22);
      if(shot.royal&&!motionReduced)bossVfx.echo(enemies[0],"rim",shot.x,shot.y,5,.19);
      shots.splice(i, 1);
      burst(shot.x, shot.y, dungeon.world.light, 5, 26);
    }
  }
}

function moveEnemy(enemy, dt, retreat) {
  const speed = enemy.speed * (enemy.recovering > 0 ? .69 : 1) * (enemy.chill > 0 ? .66 : 1) * (enemy.venom>0?.6:1);
  if(!retreat&&enemy.fx*(player.x-enemy.x)+enemy.fy*(player.y-enemy.y)>1){
    const n=enemyCorner(enemy);
    if(n){
      const x=enemy.x,y=enemy.y,t=Math.min(1,speed*dt/distance(n,enemy));
      position(enemy,lerp(x,n.x,t),lerp(y,n.y,t));
      const travel=Math.hypot(x-enemy.x,y-enemy.y);
      if(travel>.01){
        if(Math.abs(n.x-x)>1)enemy.face=Math.sign(n.x-x);
        actorStep(enemy,travel);enemy.moving=true;return;
      }
    }
  }
  const sign = retreat ? -1 : 1;
  const fx = enemy.fx * sign;
  const fy = enemy.fy * sign;
  const check = enemy.radius + 10;
  const forwardClear = clearLine(room,enemy.x,enemy.y,enemy.x+fx*check,enemy.y+fy*check,enemy.radius);
  // Prefer diagonal detours. If both intersect the wall, slide along its face.
  const directions = forwardClear ? [0,enemy.detour,-enemy.detour] : [enemy.detour,-enemy.detour];
  const candidates = directions.map(turn => ({
    turn, direction:norm(fx * (turn ? .38 : 1) - fy * turn, fy * (turn ? .38 : 1) + fx * turn)
  })).filter(({direction:[x,y]})=>!inObstacle(room,enemy.x+x*check*.7,enemy.y+y*check*.7,enemy.radius));
  for (const turn of [enemy.detour,-enemy.detour]) {
    candidates.push({turn,direction:[-fy*turn,fx*turn]});
  }
  for (const {turn,direction:[x,y]} of candidates) {
    const beforeX = enemy.x;
    const beforeY = enemy.y;
    position(enemy, enemy.x + x * speed * dt, enemy.y + y * speed * dt);
    if (Math.hypot(enemy.x - beforeX, enemy.y - beforeY) < .02) continue;
    actorStep(enemy,Math.hypot(enemy.x-beforeX,enemy.y-beforeY),retreat);
    enemy.moving = true;
    if (turn) enemy.detour = turn;
    return;
  }
}

function updateEnemy(enemy, dt) {
  tickReaction(enemy,dt);
  if(!enemy.frozen)enemy.clock+=dt;
  if(enemy.air)fall(enemy,dt);
  if(enemy.venom>0)enemy.venom=Math.max(0,enemy.venom-dt);
  if(enemy.crack>0)enemy.crack=Math.max(0,enemy.crack-dt);
  for (const timer of ["flash", "stun", "pulled", "anim", "recovering", "bowling"]) {
    enemy[timer] = Math.max(0, enemy[timer] - dt);
  }
  enemy.freezeGuard = Math.max(0,enemy.freezeGuard-dt);
  enemy.frozen = Math.max(0,enemy.frozen-dt);
  enemy.chillTime = Math.max(0, enemy.chillTime - dt);
  if (enemy.chillTime === 0) enemy.chill = 0;
  if (enemy.burnTicks > 0) {
    enemy.burnClock -= dt;
    if (enemy.burnClock <= 0) {
      enemy.burnTicks--;
      enemy.burnClock += .52;
      hurtEnemy(enemy, enemy.burnDamage, gloves.ember.color,false);
    }
  }
  if (enemy.hp <= 0) return;
  if (enemy.pendingDefeat && enemy.bowling === 0) {
    hurtEnemy(enemy, enemy.hp, "#ffc388");
    return;
  }
  enemy.moving = false;
  if(enemy.broken>0){enemy.broken=Math.max(0,enemy.broken-dt);return}
  if(enemy.braced>0)enemy.braced=Math.max(0,enemy.braced-dt);
  if (enemy.frozen > 0) return;
  if (enemy.kind === "boss") { if(!enemy.rite)updateBoss(enemy,dt); return; }
  if(enemy.reel){
    const pull=enemy.reel;
    const [u,v]=norm(pull.x-enemy.x,pull.y-enemy.y);
    const step=Math.max(0,distance(enemy,pull)-pull.stop)*Math.min(1,dt/pull.time);
    position(enemy,enemy.x+u*step,enemy.y+v*step);
    pull.time-=dt;
    if (pull.time<=0)enemy.reel=null;
    return;
  }
  if (Math.hypot(enemy.vx, enemy.vy) > 4) {
    const hitWall = position(enemy, enemy.x + enemy.vx * dt, enemy.y + enemy.vy * dt);
    if (hitWall && enemy.bowling > 0) wallHit(enemy);
    const damping = Math.exp(-dt * (enemy.bowling > 0 ? 2.1 : 7.5));
    enemy.vx *= damping;
    enemy.vy *= damping;
  }
  if (enemy.hp <= 0 || enemy.stun > 0 || enemy.dummy) return;

  if(enemy.champion){updateChampion(enemy,dt);return}
  if(mobBook[enemy.kind]){updateRivalMob(enemy,dt);return}
  if (enemy.windup > 0) {
    enemyLunge(enemy,dt);
    if (enemy.kind==="cinder" && enemy.windup<=.3*enemy.fullWindup) {
      const step=Math.min(1,dt/enemy.windup);
      position(enemy, enemy.x+(enemy.strikeX-enemy.x)*step,enemy.y+(enemy.strikeY-enemy.y)*step);
      if(!motionReduced) burst(enemy.x,enemy.y-4,"#ffb236",1,14);
    }
    enemy.windup -= dt;
    if (enemy.windup <= 0) enemyStrike(enemy);
    return;
  }
  // Release frames are grounded. Restore pathfinding after the foot plant.
  if(enemy.anim>0||enemy.landing>.065||enemy.stagger?.age<.092)return;
  const range = distance(enemy, player);
  [enemy.fx, enemy.fy] = norm(player.x - enemy.x, player.y - enemy.y);
  if(Math.abs(enemy.fx)>.14)enemy.face=Math.sign(enemy.fx);
  const reach=(packReach[room.biome][enemy.kind]??enemy.reach+3)+
    (training?0:enemy.kind==="runner"?17:enemy.kind==="spitter"||enemy.kind==="shardling"?38:6);
  const clear = clearLine(room, enemy.x, enemy.y, player.x, player.y);
  if (range <= reach && clear && enemy.recovering === 0) {
    beginEnemySwing(enemy,range);
    return;
  }
  if (["spitter","shardling","harpy"].includes(enemy.kind) && range < 48 && clear) moveEnemy(enemy, dt, true);
  else if (range > reach - 3 || !clear) moveEnemy(enemy, dt, false);
}

function separate(list) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (b.hp <= 0) continue;
      const range = distance(a, b);
      const overlap = (a.radius + b.radius) * .9 - range;
      if (overlap <= 0) continue;
      if (a.bowling > 0 && a.collided.has(b.id) === false && Math.hypot(a.vx, a.vy) > 36) bowlingHit(a, b);
      else if (b.bowling > 0 && b.collided.has(a.id) === false && Math.hypot(b.vx, b.vy) > 36) bowlingHit(b, a);
      const [dx, dy] = norm(b.x - a.x || .001, b.y - a.y);
      position(a, a.x - dx * overlap * .42, a.y - dy * overlap * .42);
      position(b, b.x + dx * overlap * .42, b.y + dy * overlap * .42);
    }
  }
}

function advanceEffects(dt) {
  shake = Math.max(0, shake - dt);
  if(camKick && (camKick.life-=dt)<=0)camKick=null;
  for (const list of [explosions, swipes, motes, popups, ripples, ghosts, shockwaves,fxTracks]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      item.life -= dt;
      if (item.life <= 0) list.splice(i, 1);
      else if (list === motes) { item.x += item.vx * dt; item.y += item.vy * dt; }
      else if (list === popups) item.y -= 17 * dt;
    }
  }
}

function advance(dt) {
  if(currentRite()&&!ultimate){tickAscension(enemies[0],dt);return}
  stepBattle(dt);
  followPet(dt);
}

function stepBattle(dt) {
  playTime += dt;
  if(ultimate){advanceUltimate(dt);return;}
  tickSoulArts(dt);
  if(currentRite())return;
  tickBlessing(dt);
  if(ultimate)return;
  tempoStep(dt);
  const beforeContact=hitStop;
  gloveLinks.step(dt);
  if(currentRite())return;
  tickCurios(dt);
  if(currentRite())return;
  advanceMoves(dt);
  for (const timer of ["airBonus","rooted","slow","flash", "anim", "attackCooldown", "dashCooldown", "invulnerable"]) {
    player[timer] = Math.max(0, player[timer] - dt);
  }
  player.chainTime = Math.max(0,player.chainTime-dt);
  if (!player.chainTime) player.chain=0;
  player.counterTime = Math.max(0,player.counterTime-dt);
  styleStep(dt);
  const [x, y] = direction();
  if ((x||y) && !duetFighting.busy() && !player.active && !player.form.wind && player.dashTime <= 0) { player.fx = x; player.fy = y; }
  if (pressed("Space")) dodge();
  movementTaps.clear();
  const dashing = player.dashTime > 0;
  if(player.tide&&!dashing){
    const {dx,dy,left}=player.tide,len=Math.min(dt,left)*230*left/.23;
    position(player,player.x+dx*len,player.y+dy*len);
    if((player.tide.left-=dt)<=0)player.tide=null;
  }
  if(player.active||player.form.wind||duetFighting.busy()||hitStop>beforeContact){player.moving=false}
  else if(player.pursuit){pursuitStep(dt)}else if (dashing) {
    if (!motionReduced && (!ghosts.length || distance(ghosts.at(-1),player) > 6)) {
      ghosts.push({x:player.x,y:player.y,kind:"player",left:player.left,right:player.right,state:movingPose(player),life:.17});
    }
    schoolDashStep(dt);
    shatterWard(player.dx,player.dy,24);
    if (Math.random() < .62) burst(player.x - player.dx * 7, player.y - player.dy * 7, "#8addab", 1, 8);
  } else {
    movePlayer(x,y,dt);
    consumeAttack();
    const left = pressed("KeyJ");
    const right = pressed("KeyK");
    if (left && right) attack(player.punchSide === "left" ? "right" : "left");
    else if (left || right) attack(left ? "left" : "right");
  }
  if (!player.active&&!player.form.wind&&!duetFighting.busy()&&walkThroughDoor(dashing ? player.dx : x, dashing ? player.dy : y)) return;
  checkHeal();
  if (hitStop>beforeContact||currentRite()) {updateHud();return;}
  const list = activeEnemies();
  if(room.kind==="boss"&&list[0]?.kind==="boss")bossBrain.note(list[0],dt);
  const worldStep=dt*(player.slowWorld>0?.22:1);
  list.forEach((enemy) => updateEnemy(enemy, worldStep));
  separate(list);
  updateShots(worldStep);
  updateHazards(worldStep);
  if(activeEnemies().length){updateTraps(worldStep);stepAmbush(worldStep)}
  player.dashTime = Math.max(0, player.dashTime - dt);
  updateHud();
  if (player.hp <= 0) lose();
  else if(room.incoming)arriveSecondWave(dt);
  else if (!room.cleared && activeEnemies().length === 0) roomWon();
  updatePickup();
}

function telegraph(enemy) {
  if(mobBook[enemy.kind]){warnRivalMob(enemy);return}
  const progress = 1 - enemy.windup / enemy.fullWindup;
  const x = enemy.strikeX;
  const y = enemy.strikeY;
  const radius = enemy.strikeRadius;
  if (enemy.kind==="spitter" || enemy.kind==="shardling") {
    enemyAim(enemy,progress);
    return;
  }
  if(enemy.stepIn&&enemy.kind==="runner"){
    const s=enemy.stepIn;
    for(const k of [-1,1]){
      const u=k*enemy.fy*5,v=-k*enemy.fx*5;
      pixelLine([[s.x+u,s.y+v],[x+u,y+v]],progress>.73?"#ffce72":"#ea654c",1);
    }
  }
  const elite=!!eliteStats[enemy.kind];
  const color=elite ? dungeon.world.color : "#ff9d58";
  pixelOval(x,y,radius,radius*.72,"#ff492533",true);
  pixelOval(x,y,radius*progress,radius*progress*.72,"#ff4c3975",true);
  pixelOval(x,y,radius,radius*.72,progress>.79?"#fff6ab":color);
  if (elite) {
    for(let i=0;i<4;i++) {
      const angle=i*Math.PI/2+progress*1.57;
      const dx=Math.cos(angle),dy=Math.sin(angle)*.72;
      pixelLine([[x+dx*(radius+3),y+dy*(radius+3)],[x+dx*(radius-5),y+dy*(radius-5)]],color,2);
    }
  }
  pixelText(ctx, "!", enemy.x-1, enemy.y-((armyFrames[frameOf(enemy)]?.[4]||36)+20), "#ffe284", 2);
}

document.addEventListener("keydown", (event) => {
  if (battleUI.open || event.metaKey || event.ctrlKey || event.altKey || $("#guide").open || shrine.open || dojo.open || realmDialog.open || huntBook.open || event.defaultPrevented) return;
  if((event.code==="KeyI"||event.code==="KeyM")&&(mode==="fight"||mode==="paused")){
    event.preventDefault();
    if(!event.repeat)battleUI.show(event.code==="KeyI"?"gearPage":training?"sparring":"routePage");
    return;
  }
  if(event.code==="KeyT"&&!training&&((mode!=="fight")||voyage)){
    event.preventDefault();if(!event.repeat)openRealm();return;
  }
  if(event.code==="KeyC"){event.preventDefault();if(!event.repeat)openDojo();return}
  if(event.code==="KeyB"&&training){
    event.preventDefault();if(!event.repeat)openShrine();return;
  }
  if(event.code==="KeyG"&&training){
    event.preventDefault();if(!event.repeat)testPatron();return;
  }
  if(mode==="fight"&&(event.code==="KeyL"||event.key?.toLowerCase()==="l")){
    event.preventDefault();
    if(!event.repeat)useSkill();
    return;
  }
  if (mode==="fight" && (event.code==="KeyR" || event.key?.toLowerCase()==="r")) {
    event.preventDefault();
    if(!event.repeat)tryUltimate();
    return;
  }
  if (event.code==="KeyN" && training && !event.repeat) {nextDrill();return;}
  if (mode==="fight" && event.code === "KeyF" && !event.repeat) { openChest(); return; }
  if (event.code === "Escape") { event.preventDefault(); if (!event.repeat) pause(); return; }
  if (event.code === "Enter" && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
    if (["intro", "won", "lost"].includes(mode)) { event.preventDefault(); if(voyage&&!voyage.plan)openRealm();else requestJourney(); }
    else if (mode === "paused") { event.preventDefault(); pause(); }
  }
  if (mode === "fight" && !event.repeat && ["KeyQ", "KeyE"].includes(event.code)) {
    event.preventDefault();
    equip(event.code === "KeyQ" ? "left" : "right");
    return;
  }
  if (mode !== "fight" || !playCodes.has(event.code)) return;
  event.preventDefault();
  if (!event.repeat && event.target instanceof HTMLButtonElement) event.target.blur();
  if(!event.repeat&&(event.code==="KeyJ"||event.code==="KeyK")&&bossDuels.counter(event.code==="KeyJ"?"left":"right"))return;
  keys.add(event.code);
  if (!event.repeat && moveCodes.has(event.code)) movementTaps.add(event.code);
  if (!event.repeat && event.code === "Space") dodge();
  if (!event.repeat && event.code === "KeyJ") queueAttack("left");
  if (!event.repeat && event.code === "KeyK") queueAttack("right");
});
document.addEventListener("keyup", (event) => keys.delete(event.code));
// Pointer-down uses the currently displayed combat frame, not the release
// after a long press. The same strike buttons still work on touch screens.
canvas.addEventListener("pointerdown",event=>{
  if(battleUI.open||mode!=="fight"||event.button!==0||shrine.open||dojo.open||realmDialog.open||huntBook.open||$("#guide").open||ultimate||currentRite())return;
  event.preventDefault();
  if(touchPassage(event)||touchStatue(event))return;
  const side=player.punchSide==="left"?"right":"left";
  if(!bossDuels.counter(side))queueAttack(side);
});
window.addEventListener("blur", () => { if (mode === "fight"&&!battleUI.open&&!shrine.open&&!dojo.open&&!realmDialog.open&&!huntBook.open) pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "fight"&&!battleUI.open&&!shrine.open&&!dojo.open&&!realmDialog.open&&!huntBook.open) pause(); });
overlay.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button) act(button.dataset.action);
});
pickup.addEventListener("click", (event) => {
  const button = event.target.closest("[data-equip]");
  if (!button) return;
  equip(button.dataset.equip);
  button.blur();
});
$("#openChest").addEventListener("click",()=>{
  const item=nearestItem();
  if(item?.kind==="altar")offerPayment(item);
  else openChest();
});
$("#begin").addEventListener("click",()=>requestJourney());
$("#help").addEventListener("click",()=>$("#guide").showModal());
$("#guideClose").addEventListener("click",()=>$("#guide").close());
hud.pause.addEventListener("click", pause);
hud.sound.addEventListener("click", () => {
  hud.sound.blur();
  soundOn = !soundOn;
  hud.sound.setAttribute("aria-pressed", String(soundOn));
  if (soundOn) sound(320, .11, .07, "triangle", 510);
});
document.querySelectorAll("[data-hold]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (mode !== "fight" || event.button!==0) return;
    button.setPointerCapture(event.pointerId);
    const code = button.dataset.hold;
    if((code==="KeyJ"||code==="KeyK")&&bossDuels.counter(code==="KeyJ"?"left":"right"))return;
    fingers.set(event.pointerId, code);
    if (code === "Space") dodge();
    if (code === "KeyJ") queueAttack("left");
    if (code === "KeyK") queueAttack("right");
  });
  button.addEventListener("click",event=>{
    if(event.detail||mode!=="fight")return;
    const code=button.dataset.hold;
    if(code==="Space")dodge();
    else {
      const side=code==="KeyJ"?"left":"right";
      if(!bossDuels.counter(side))queueAttack(side);
    }
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(name, (event) => fingers.delete(event.pointerId));
  }
});

function nextDungeon(excluded) {
  return generateDungeon(crypto.getRandomValues(new Uint32Array(1))[0],excluded);
}
let lastRegion = -1;
try { lastRegion = Number(localStorage.getItem("qstd-last-region") ?? -1); } catch {}
dungeon = nextDungeon(lastRegion);
resetPlayer();
drawIcons();

let lastFrame = performance.now(), gameFrame=0;
function frame(now) {
  let dt = Math.min(.04, Math.max(0,(now - lastFrame) / 1000));
  lastFrame = now;
  if (mode === "intro") return;
  if(battleUI.open||shrine.open||dojo.open||realmDialog.open||huntBook.open){gameFrame=requestAnimationFrame(frame);return}
  if (mode==="fight" && hitStop>0) {
    const held=Math.min(hitStop,dt);
    hitStop-=held;dt-=held;
  }
  if(mode!=="paused" && dt>0){
    ambient+=dt;
    if(mode==="fight") advance(dt);
    if(hitStop<=0 || mode!=="fight")advanceEffects(dt);
  }
  render();
  gameFrame=requestAnimationFrame(frame);
}

