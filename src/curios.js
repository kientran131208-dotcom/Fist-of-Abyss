// Every new glove contributes one move to each part of the school combo.
// The keys are stable across swapped hands. Reels use the existing scenery.
const relicArts=[
 ["Firebomb","Prime|Chain Blast|Detonate","rocket volley bombard","crater"],
 ["Bloodfang","Flank Bite|Rend|Devour","ambush crunch swallow","melt"],
 ["Jade Slime","Glue Shot|Bounce|Overflow","sling spiral flood","sea"],
 ["Cursed Doll","Needle|Unravel|Reap","bind reel cage","ink"],
 ["Time Sands","Mark|Reverse|Time Up","clock invert bell","sun"],
 ["Six Faces","Fortune|Roll|Sixfold","swing pack duel","punch"],
 ["Venom Lotus","Bind|Pollen|Death Bloom","snare spike eruption","bloom"],
 ["Mirror Image","Reflect|Split|Shatter","flash prism crystal","glass"],
 ["Magnetic Field","Reverse|Attract|Repel","well vortex divide","split"],
 ["Sea Demon","Lash|Vortex|Drown","reel carousel drown","sea"],
 ["Steel Wheel","Rip|Spin|Bisect","cross drill breach","split"],
 ["Lost Soul","Claw|Reap|Hellgate","ambush shadow eclipse","void"]
];
const relicActs=["snare orbit prison","upper sling drill","pyre rain ash","prism spike crystal","flash web storm","rift mallet crater","rise comet rebirth","well vortex singularity","ambush pack roar","rocket volley bombard","clock judgment sunrise","breachWave flood swallow"];
for(const [n,type] of Object.keys(curios).entries()){
  const [,labels,acts]=relicArts[n];
  relicActs.push(acts);
  const moves=labels.split("|").map((label,j)=>{
    const code=type+"_"+j;moveType[code]=type;moveLabels[code]=label;return code;
  });
  styles.push([type,...moves]);
}

function curioFX(type,t,extra={}){
  const duration=extra.echo?.31:curios[type].cool*.96;
  visual("curio",t.x,t.y-elevation(t)-10,duration,{type,target:t,color:curios[type].color,dx:player.fx,dy:player.fy,...extra});
}
function curioBurst(t,m,early){
  const {type,damage}=m,color=curios[type].color;
  if(t.rite||t.pendingDefeat)return;
  if(type==="hourglass"){
    if(!t.hp)return;
    if(t.kind!=="boss"&&freeRun(t,m,t.radius))position(t,m.x,m.y);
    hurtEnemy(t,damage,color);
    stunEnemy(t,.26);curioFX(type,t,{echo:true});return;
  }
  if(!early&&type!=="fuse")return;
  const r={magnet:62,voodoo:118,thorn:52,fuse:early?62:39}[type];
  const targets=around(t,r).filter(a=>!a.pendingDefeat&&!a.rite);
  for(const a of targets){
    if(type==="voodoo"&&t!==a)curioFX(type,a,{ox:t.x,oy:t.y-9,echo:true});
    const [dx,dy]=norm(a.x-player.x,a.y-player.y);
    hurtEnemy(a,Math.round(damage*(early&&type==="fuse"?1.55:1)),color);
    if(type==="magnet")recoil(a,dx,dy,204,16,.29);
    if(type==="thorn")a.venom=1.1;
  }
  if(type==="fuse")heavySound(true,.85);
  curioFX(type,t,{echo:true});
  ripples.push({x:t.x,y:t.y,life:.28,total:.28,radius:r,color});
}
function tickCurios(dt){
  if(player.reflect>0)player.reflect-=dt;
  for(const t of enemies)if(t.brand){
    const m=t.brand;
    m.life-=dt;
    if(m.life<=0||!t.hp){
      t.brand=null;
      if(t.hp||m.type==="fuse")curioBurst(t,m,false);
      if(currentRite())return;
    }
  }
}
function reflectShard(shot){
  if(player.chargedGlass>0)addRage(4);
  const t=foesInSight().filter(e=>!e.pendingDefeat&&!e.rite)[0];
  if(t){
    curioFX("mirror",t,{ox:shot.x,oy:shot.y,echo:true});
    hurtEnemy(t,player.reflectPower,curios.mirror.color);
  }
  burst(shot.x,shot.y,"#bfffff",5,41);
}
function curioStrike(type,t,dx,dy,side,scale,swap,moving){
  const color=curios[type].color;
  const hit=(a,v,react=true)=>{if(a.hp>0&&!a.rite&&!a.pendingDefeat)hurtEnemy(a,scale(v),color,react)};
  const mark=(life,base)=>{if(t.hp&&!t.rite)t.brand={type,life,total:life,side,x:t.x,y:t.y,damage:scale(base)}};
  const echo=(a,v,j)=>{hit(a,v,false);curioFX(type,a,{echo:true,j})};
  const ox=player.x,oy=player.y-11;
  const die=type==="dice"?(swap?6:1+Math.floor(Math.random()*6)):0;
  curioFX(type,t,{ox,oy,die});
  soundGlove(type,.57);
  switch(type){
    case "fuse":
      hit(t,16);mark(1.15,16);break;
    case "maw":{
      const hungry=t.hp<=t.maxHp*.35;
      hit(t,hungry?49:26);
      if(!t.hp)player.hp=Math.min(player.maxHp,player.hp+5);
      if(hungry)heavySound(true,.8);
      recoil(t,dx,dy,hungry?154:74);break;
    }
    case "slime":{
      hit(t,19);
      const used=new Set([t]);let prev=t;
      for(let j=1;j<=3;j++)schedule(.12*j,()=>{
        const next=j===3?t:around(prev,94).find(a=>!used.has(a)&&!a.pendingDefeat);
        if(!next||!next.hp||next.rite)return;
        used.add(next);
        curioFX(type,next,{ox:prev.x,oy:prev.y-9,echo:true});
        hit(next,next===t?10:15,false);next.venom=.73;prev=next;
      });break;
    }
    case "voodoo":hit(t,21);mark(1.35,18);break;
    case "hourglass":
      mark(.9,16);hit(t,16);recoil(t,dx,dy,115,11,.37);break;
    case "dice":
      hit(t,12+die*4);
      if(die===6){breakGuard(t,9);recoil(t,dx,dy,91,24,.45);addRage(5)}
      status("Lucky Die · Rolled "+die+(die===6?" · Critical":""));break;
    case "thorn":
      hit(t,17);stunEnemy(t,.67);t.venom=1.48;mark(1.35,12);
      for(let j=1;j<=3;j++)schedule(.36*j,()=>{if(t.hp&&!t.rite)echo(t,5,j)});
      break;
    case "mirror":
      hit(t,24);player.reflect=.6;player.reflectPower=scale(15);break;
    case "magnet":
      hit(t,22);mark(1.35,12);
      for(const a of around(t,87))if(a!==t&&a.kind!=="boss"){
        a.reel={x:t.x,y:t.y,time:.32,stop:10};a.vx=a.vy=a.bowling=0;stunEnemy(a,.4);
        curioFX(type,a,{ox:t.x,oy:t.y-9,echo:true});
      }
      break;
    case "kraken":
      hit(t,26);stunEnemy(t,.54);t.pulled=1;
      if(t.kind!=="boss"){t.reel={x:player.x,y:player.y,time:.24,stop:18};t.vx=t.vy=t.bowling=0}
      break;
    case "saw":
      hit(t,12);breakGuard(t,6);
      for(let j=1;j<(moving?5:3);j++)schedule(.068*j,()=>{
        if(!t.hp||t.rite||distance(t,player)>68)return;
        hit(t,6,false);breakGuard(t,4);burst(t.x,t.y-8,"#ffe88d",4,52);
        sound(147+j*42,.07,.04,"sawtooth",321);
      });break;
    case "wraith":
      hit(t,16);
      for(let j=1;j<=(swap?2:1);j++)schedule(.175*j,()=>{
        if(!t.hp||t.rite)return;
        echo(t,12,j);recoil(t,dx,dy,47);sound(331,.14,.034,"sine",82);
      });break;
  }
  return die;
}

// Draw on the game's pixel grid so moving marks share the same world space
// as a blow. The thin inner ellipse shows the initial position of a rewind.
function drawCurioMarks(){
  for(const t of enemies){
    const m=t.brand;
    if(!m||!t.hp)continue;
    const {type}=m,c=curios[type].color,r=13+2*Math.sin(m.life*11);
    if(type==="hourglass"){
      pixelOval(m.x,m.y,14,6,c);
      pixelLine([[m.x,m.y],[t.x,t.y]],"#ffd27363");
    }
    arcCut(t.x,t.y,0,r,0,TAU*m.life/m.total,c,2);
    const h=11+2*Math.sin(m.life*12);
    gloveKey(type,t.x+r,t.y-7-elevation(t),h+6,2*(1-m.life/m.total));
  }
  if(player.reflect>0){
    const {x,y}=player;
    pixelOval(x,y,35,16,"#adffff88");
    for(let j=0;j<5;j++){
      const a=ambient*6+j*TAU/5,u=x+32*Math.cos(a),v=y+15*Math.sin(a)-7;
      gloveKey("mirror",u,v,16,1.7+.44*Math.sin(a*3),1,a*.26,.86);
    }
  }
}
