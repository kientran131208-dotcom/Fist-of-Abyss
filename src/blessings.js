// A blessing belongs to the run and listens to combat events, independently of rage.
const patrons=[
 {id:"long",name:"Sky Dragon",title:"Dragon Fist",color:"#52f9c5",type:"Combo",max:4,cool:4,
  cue:"4 alternating hits",rule:"Land 4 hits, switching hands each time.",effect:"The dragon charges along your punch, dealing 48 damage and knocking back an entire line of enemies."},
 {id:"flame",name:"Vermilion Bird",title:"Fire Dance",color:"#ff9965",type:"Speed",max:3,cool:4.5,
  cue:"3 hits in 2s",rule:"Land 3 hits in 2 seconds.",effect:"Three blasts erupt around the target. Each deals 13 damage and applies burn."},
 {id:"shell",name:"Black Tortoise",title:"Golden Shell",color:"#6cdbff",type:"Defense",max:2,cool:6,
  cue:"Take hits or perfect dodge twice",rule:"Take a hit or perform a perfect dodge twice in total.",effect:"Blocks the next hit, clears nearby shots and knocks back nearby enemies."},
 {id:"bolt",name:"Storm Tiger",title:"Chain Lightning",color:"#ffce58",type:"Shock",max:3,cool:4,
  cue:"3 hits with one hand",rule:"Land 3 consecutive hits with the same hand.",effect:"Pounces for 32 damage. Lightning chains to up to 3 more enemies, stunning them and dealing 20 damage each."},
 {id:"fox",name:"Nine-Tails",title:"Fox Shadows",color:"#ff8dc6",type:"Counter",max:1,cool:3,
  cue:"Dodge at the last instant",rule:"Dash through an attack just before it hits.",effect:"Three fox spirits strike in succession for 19 damage each. They switch targets if an enemy falls."},
 {id:"ice",name:"Frost Wolf",title:"Ice Fang",color:"#98c6ff",type:"Control",max:1,cool:4,
  cue:"Dash and hit within 1s",rule:"Land a hit within 1 second of starting a dash.",effect:"Dives for 22 area damage and freezes the group. Heavy hits can shatter the ice."},
 {id:"stone",name:"Stone Ape",title:"Mountain Quake",color:"#ff7956",type:"Heavy strike",max:1,cool:4.5,
  cue:"Pursuit, wall hit or guard break",rule:"Land a pursuit hit, slam an enemy into a wall or break a boss’s guard.",effect:"Slams the ground for 40 damage, launches enemies and damages boss guard."},
 {id:"crow",name:"Black Raven",title:"Soul Reap",color:"#ce94ff",type:"Hunt",max:4,cool:3.5,
  cue:"1 kill or 4 hits",rule:"Defeat an enemy or land 4 hits.",effect:"Hunts the weakest enemy for 36 damage, or 60 if below half HP. Grants 12 Rage."},
 {id:"light",name:"Qilin",title:"Spirit Spring",color:"#ffe594",type:"Healing",max:5,cool:5,
  cue:"5 hits without losing HP",rule:"Land 5 hits without losing HP.",effect:"Restores 14 HP, clears slow and reduces attack cooldown by 30% for 4 seconds."}
];
let practicePet=0;
const shrine=$("#shrine");
const guardianSprites=[];
function newBlessing(index=-1){
  return {index,def:patrons[index]||null,pet:null,n:0,last:null,cd:0,window:0,haste:0,shield:false,cast:null,queued:false};
}
function resetPatronRoom(){
  const s=player.blessing;
  if(training){player.blessing=newBlessing(s.def?s.index:practicePet);return}
  if(!s.def)return;
  s.cast=null;s.queued=false;s.window=0;s.lastStrikeAt=-Infinity;
  if(s.def.id==="flame")s.n=0;
}
function foesInSight(from=player){
  return activeEnemies().filter(t=>clearLine(room,from.x,from.y,t.x,t.y,1)).sort((a,b)=>distance(a,from)-distance(b,from));
}
function patronTargets(d){
  const foes=foesInSight();
  return d.id==="crow"?foes.sort((a,b)=>a.hp-b.hp):foes;
}
function listenBlessing(event,t=null,side=null){
  const s=player.blessing,d=s.def;
  if(!d||ultimate||mode!=="fight"||room.cleared||s.cd>0||s.cast||player.hp<=0)return;
  switch(d.id){
    case "long":
    case "bolt":
      if(event!=="punch")return;
      s.n=(s.last && (side!==s.last)===(d.id==="long"))?s.n+1:1;
      s.last=side;break;
    case "flame":
      if(event!=="punch")return;
      if(!s.n)s.window=2;
      s.n++;break;
    case "shell":
      if(event!=="damage"&&event!=="evade"||s.shield)return;
      s.n++;break;
    case "fox":
      if(event!=="evade")return;
      s.n=1;break;
    case "ice":
      if(event==="dash"){s.window=1;return}
      if(event!=="punch"||s.window<=0)return;
      s.n=1;break;
    case "stone":
      if(!["pursuit","wall","break"].includes(event))return;
      s.n=1;break;
    case "crow":
      if(event==="kill")s.n=d.max;
      else if(event==="punch")s.n++;
      else return;
      break;
    case "light":
      if(event==="damage"){s.n=0;return}
      if(event!=="punch")return;
      s.n++;break;
  }
  if(s.n>=d.max)invokePatron(t);
}
function invokePatron(target=null){
  const s=player.blessing,d=s.def;
  if(!d||ultimate||s.cast||mode!=="fight"||room.cleared)return;
  const foes=patronTargets(d);
  if(!target?.hp||d.id==="crow")target=foes[0];
  const origin={x:player.x,y:player.y};
  const aim=target||origin;
  const sign=aim.x<origin.x?-1:aim.x>origin.x?1:player.fx<0?-1:1;
  s.n=0;s.cd=d.cool;s.last=null;s.window=0;
  s.cast={origin,sign,target,x:aim.x,y:aim.y,age:0,beat:0,marks:[],events:
    d.id==="fox"?[.2,.42,.64]:d.id==="flame"?[.27,.46,.65]:[d.id==="stone"?.43:.34]};
  if(d.id==="shell")s.shield=true;
  if(d.id==="crow")addRage(12);
  status(d.name+" · "+d.title);
  const root=[196,261,110,220,392,329,82,146,440][s.index];
  sound(root,.28,.083,"triangle",root*2);
  sound(root*1.5,.49,.048,"sine",root*3);
  updateBlessingHUD();
}
function patronStrike(s,f,beat){
  s.lastStrikeAt=playTime;
  const d=s.def,ink=d.color;
  const foes=patronTargets(d);
  const t=foes.includes(f.target)?f.target:foes[0];
  const victim=t||{x:f.x,y:f.y};
  const {x,y}=victim;
  f.target=t;f.x=x;f.y=y;
  function strike(e,damage,force=0,z=0,from=player){
    const [mx,my]=norm(e.x-from.x||f.sign*.1,e.y-from.y);
    hurtEnemy(e,damage,ink);
    if(force)recoil(e,mx,my,force,z,.42);
    f.marks.push({x:e.x,y:e.y-14,t:f.age});
  }
  switch(d.id){
    case "long":{
      const [dx,dy]=norm(x-f.origin.x||f.sign*.1,y-f.origin.y);
      for(const e of foes){
        const u=e.x-f.origin.x,v=e.y-f.origin.y;
        const inPath=Math.abs(u*dy-v*dx)<=30+e.radius&&u*dx+v*dy>=-5&&u*dx+v*dy<=183;
        if((e===t||inPath)&&clearLine(room,f.origin.x,f.origin.y,e.x,e.y,1)){
          strike(e,48,206,24,f.origin);breakGuard(e,14);
        }
      }
      bloomAt(x,y,2,90,ink,2,0,f.sign);
      break;
    }
    case "flame":{
      const dx=[-22,21,0][beat]*f.sign;
      bloomAt(x+dx,y+2,0,87+beat*12,ink,2,0,f.sign);
      for(const e of around(victim,54)){
        strike(e,13);ignite(e,4);
      }
      break;
    }
    case "shell":
      for(let i=shots.length-1;i>=0;i--)if(distance(player,shots[i])<116)shots.splice(i,1);
      for(const e of around(player,86)){strike(e,22,198,13);stunEnemy(e,.61)}
      ripples.push({x:player.x,y:player.y,life:.41,total:.41,radius:98,color:ink});
      break;
    case "bolt":{
      const linked=new Set();let e=t;
      while(e&&linked.size<4){
        linked.add(e);strike(e,linked.size===1?32:20);stunEnemy(e,.68);
        bloomAt(e.x,e.y,2,linked.size===1?92:56,ink,1,linked.size*.035);
        e=foesInSight(e).find(q=>!linked.has(q)&&distance(q,e)<112);
      }
      break;
    }
    case "fox":
      if(t){strike(t,19,beat===2?100:0,beat===2?14:0);stunEnemy(t,.34)}
      bloomAt(x,y,3,63,ink,1);break;
    case "ice":
      for(const e of around(victim,65)){strike(e,22);if(e.hp>0)freeze(e)}
      bloomAt(x,y,1,104,ink,2);break;
    case "stone":
      for(const e of around(victim,78)){
        strike(e,40,128,36,victim);breakGuard(e,27);
      }
      bloomAt(x,y,0,115,ink,2).crater=true;
      break;
    case "crow":
      if(t)strike(t,t.hp<t.maxHp*.5?60:36,90);
      bloomAt(x,y,3,86,ink,1);break;
    case "light":{
      const gain=Math.min(player.maxHp-player.hp,14);
      player.hp+=gain;player.slow=0;s.haste=4;
      if(gain>0)popups.push({x:player.x,y:player.y-42,life:.76,damage:"+"+gain,color:"#a7ffc7"});
      sound(697,.39,.072,"sine",1394);
      ripples.push({x:player.x,y:player.y,life:.45,total:.45,radius:66,color:ink});
      break;
    }
  }
  const heavy=["long","bolt","stone"].includes(d.id);
  if(d.id!=="light"){
    heavySound(heavy,heavy?1.13:.65);
    if(f.marks.length){
      camKick={life:.135,dx:f.sign,dy:d.id==="stone"?.91:.23,power:heavy?4:1.9};
      hitStop=Math.max(hitStop,motionReduced?.014:heavy?.057:.028);
    }
  }
  burst(d.id==="light"||d.id==="shell"?player.x:x,d.id==="light"||d.id==="shell"?player.y-14:y-14,ink,16,88);
}
function tickBlessing(dt){
  const s=player.blessing;
  // The blossom arena also grants haste to fighters without a pet.
  s.haste=Math.max(0,s.haste-dt);
  if(!s.def)return;
  for(const key of ["cd","window"])s[key]=Math.max(0,s[key]-dt);
  if(s.def.id==="flame"&&!s.window)s.n=0;
  if(!s.cast)return;
  const f=s.cast;
  // A lethal punch can defeat the chosen target before the first frame.
  if((!f.beat||s.def.id==="fox")&&f.target&&!f.target.hp){
    f.target=patronTargets(s.def)[0];
    if(f.target){
      f.x=f.target.x;f.y=f.target.y;
      f.sign=Math.sign(f.x-f.origin.x)||f.sign;
    }
  }
  f.age+=dt;
  while(f.beat<f.events.length&&f.age>=f.events[f.beat])patronStrike(s,f,f.beat++);
  if(f.age>=.93 || (s.queued && f.beat===f.events.length && f.age>f.events.at(-1)+.045)){
    s.cast=null;
    if(s.queued){
      s.queued=false;
      if(canSurge())tryUltimate();
    }
  }
}
function testPatron(){
  if(!training||mode!=="fight"||ultimate||player.blessing.cast||shrine.open)return;
  invokePatron();
}
