// A beat binds an area or trajectory to a concrete hit reaction. The same
// data produces the short, ordered instructions in the bag and the dojo.
const duetArts=(()=>{
  const paths={
    A:"raise a pillar",B:"throw and recall",C:"chain through three enemies",D:"plant a fuse",E:"send out a wave",
    F:"fire a spread",G:"close a ring",H:"pounce on the weakest",I:"set three traps",J:"bounce back to the first mark",
    K:"slash diagonally",L:"pierce a line",M:"hit both marked targets",N:"sweep back to your hand",O:"circle the enemy",
    P:"emit two rings",Q:"hit three points in turn",R:"sweep to the first mark",S:"pursue three times",
    T:"slam down",U:"pinch both flanks",V:"split left and right",W:"create a pool that hits three times",X:"split in two",
    Y:"hunt the farthest enemy",Z:"strike both marks in reverse",0:"link damage",1:"absorb shots and burst",
    2:"rewind enemy positions",3:"detonate fallen enemies",4:"mark the next hit",
    5:"strike in three waves",6:"strike once per pip",7:"set tripwires",8:"spin out in five directions",9:"flank with two shadows"
  };
  const detail={
    "frost/quake":"Freeze a cone of enemies, then shatter the ice with a wave for extra damage.",
    "quake/frost":"Crack armor in a line, then unleash three waves of falling ice.",
    "saw/saw":"Recall a flying saw, slash diagonally and close a ring of blades to shred armor.",
    "saw/saw*":"Cut an X, saw through a line, then fan out five blades to shred armor.",
    "phoenix/gravity":"Fiery wings launch enemies, circle the prey and draw the group in.",
    "gravity/phoenix":"Gather enemies in a black hole. Three phoenix dives launch and burn them.",
    "thorn/tiger":"Snare the group with thorn vines. The tiger pounces on the weakest.",
    "tiger/thorn":"Pounce three times, then plant three snaring traps.",
    "slime/launch":"A slime pool slows enemies. A pillar launches those in the center.",
    "launch/slime":"Slam down, then bounce slime through the crowd to slow enemies on its return.",
    "kraken/shark":"Tentacles pin enemies for a shark charge. Bites hit low-HP targets harder.",
    "shark/kraken":"A shark circles the prey. Two tentacles drag enemies to the center.",
    "hook/hook":"Two hooks pull enemies back. A closing ring gathers them together.",
    "hook/hook*":"Pull enemies along the first hook’s path, then fling them to both sides.",
    "ember/ember":"Ignite the floor for three hits, then rain down three waves of fire.",
    "ember/ember*":"Fire spreads to three enemies. Kills trigger explosions and plant more bombs.",
    "frost/frost":"Freeze from the outside in, plant ice traps and shatter the center.",
    "frost/frost*":"Tripwires freeze enemies. Five spinning blades shatter the ice for extra damage.",
    "gravity/gravity":"A closing black hole absorbs up to four shots. Each one boosts the blast.",
    "gravity/gravity*":"Two vortices pull enemies in before a shockwave pushes them out.",
    "hourglass/hourglass":"Mark enemy positions, pull them back and strike both marks in reverse.",
    "hourglass/hourglass*":"Shadows hit both ends, rewind enemies and mark them. Strike again to cut cooldown.",
    "dice/dice":"The first roll determines hits and Rage. Strike the mark to reduce skill cooldown.",
    "dice/dice*":"Place three Rage traps. The die bounces back and splits the hits by pip count.",
    "mirror/mirror":"Block shots to boost the blast. A diagonal slash activates reflection on hit.",
    "mirror/mirror*":"Split the mirror and trap enemies between two images. Hits reflect shots.",
    "wraith/wraith":"Two shadows flank the punch marks, then phantom fists pursue three times.",
    "wraith/wraith*":"Hit the mark to detonate it. Phantom fists pursue and kills explode."
  };
  const hints={
    "0v":"link three enemies to share damage",
    "2r":"rewind enemies for damage based on distance traveled",
    "4v":"hit the cursed enemy again to trigger a blast",
    "4q":"hit the mark to reduce skill cooldown",
    "4z":"hit the mark to summon a shadow strike",
    "6d":"deal hits and gain Rage based on your roll",
    "1j":"absorb shots to boost the blast and reflect on hit",
    "1g":"absorb shots to boost the blast, then pull enemies in",
    "1s":"absorb shots to boost the blast and heal on hit"
  };
  function summary(key,beats){
    if(detail[key])return detail[key];
    const groups=[];
    for(const {path,trait} of beats){
      const extra=hints[path+trait],last=groups.at(-1);
      if(!extra&&last?.trait===trait&&!last.extra)last.moves.push(paths[path]);
      else groups.push({trait,extra,moves:[paths[path]]});
    }
    const parts=groups.map(({trait,extra,moves})=>{
      const action=moves.length>1?moves.slice(0,-1).join(", ")+", then "+moves.at(-1):moves[0];
      const text=extra||action+" to "+traits[trait][1];
      return text[0].toUpperCase()+text.slice(1)+".";
    });
    return parts.join(" ");
  }
  const traits={
    h:["hook","pull enemies back"],u:["launch","launch enemies"],b:["ember","burn enemies"],
    i:["frost","freeze enemies"],e:["spark","stun enemies"],c:["quake","crack armor"],
    p:["phoenix","launch and burn enemies"],g:["gravity","draw enemies in"],t:["tiger","add a claw strike"],
    k:["rocket","send enemies flying"],s:["solar","heal"],f:["shark","rend weakened enemies"],
    x:["fuse","plant bombs"],m:["maw","drain weakened enemies"],l:["slime","slow enemies"],
    v:["voodoo","share damage"],r:["hourglass","rewind enemies"],d:["dice","gain Rage"],
    n:["thorn","root enemies"],j:["mirror","reflect shots"],a:["magnet","knock enemies back"],
    w:["kraken","pin enemies in the center"],y:["saw","shred armor"],z:["wraith","summon phantom fists"],
    o:["frost","shatter ice"],q:["hourglass","reduce cooldown"]
  };
  function compile(originals){
    const routes=new Map();
    const add=(key,name,desc,beats)=>{
      if(routes.has(key))throw Error("Duplicate glove route "+key);
      const [a,b]=key.replace("*","").split("/");
      routes.set(key,{key,a,b,name,desc,beats,unique:true});
    };
    for(const [key,[name,desc]] of Object.entries(originals))add(key,name,desc);
    let head;
    for(const line of duetPages.trim().split("\n")){
      if(line.startsWith("#")){head=line.slice(1);continue}
      const k=line.indexOf(" "),other=line.slice(0,k);
      for(const [reverse,text] of line.slice(k+1).split("|").entries()){
        const key=reverse?other+"/"+head+(head===other?"*":""):head+"/"+other;
        const [score,name]=text.split(" = "),beats=[];
        const glovesHere=[head,other];
        for(const code of score.split(" ")){
          const [path,trait]=code;
          const [source]=traits[trait];
          // A launch, gravity pull or shatter may belong to several gloves.
          // Keep its art on the equipped pair even for a borrowed reaction.
          const choices={u:["launch","quake"],g:["gravity","magnet","hook"],k:["rocket","launch"],
            a:["magnet","gravity"],o:["quake","saw","fuse","frost"],q:["hourglass","dice"]};
          const type=head===other?head:(choices[trait]||[source]).find(t=>glovesHere.includes(t));
          if(!type||!paths[path])throw Error("Unknown duet beat "+key+" "+code);
          beats.push({path,trait,type});
        }
        if(beats.length<2||!name||!glovesHere.every(t=>beats.some(b=>b.type===t)))throw Error("Bad duet "+text);
        add(key,name,summary(key,beats),beats);
      }
    }
    return routes;
  }

  function perform(route,combat){
    const {first,target,o,origin,hand,dx,dy,weight,die,later,fx,harm,valid,
      near,point,pos,clear,drawTo,heal,hpOrder}=combat;
    const pips=first.die||die||1;
    const old=new Map(near(o,140).map(t=>[t,pos(t)]));
    old.set(first.target,origin);
    const focus=()=>valid(target)?target:near(o,88)[0];
    let restored=0,rolled=false,spent=false,broken=0;
    const pressure=(t,n)=>{
      if(t.kind!=="boss"||broken>=9)return;
      const give=Math.min(9-broken,n);broken+=give;breakGuard(t,give);
    };
    const pull=(t,p,delay=.2,stop=8)=>{
      if(t.kind==="boss")pressure(t,4);
      else drawTo(t,p,delay,stop);
    };
    function recover(n){
      const portion=Math.min(n,3-restored);
      heal(portion);restored+=portion;
    }
    const at=(dt,fn)=>dt?later(dt,fn):fn();
    const series=(n,delay,fn,start=0)=>{
      for(let j=0;j<n;j++)at(start+j*delay,()=>fn(j));
    };
    function beat({path,trait,type},index){
      if(currentRite()||ultimate)return;
      const final=index===route.beats.length-1;
      const force=final?7:route.beats.length===2?5:4;
      const mark=focus(),center=index&&mark?pos(mark):o;
      const color=gloves[type].color,accent=gloves[final?route.a:route.b].color;
      const art=(style,p,q,r,span,extra={})=>fx(style,p,q,r,span,type,
        {beat:path,trait,ink:color,rim:accent,pips,...extra});
      const stamp=(p,r=25,style="bloomHit",span=.32,follow=null)=>
        art(style,p,p,r,span,{follow});
      const hits=new Set(),tagged=new Set();
      // A status, lifesteal or delayed proc can only be applied once to
      // each victim in this beat, even on overlapping projectiles.
      function apply(t,power){
        const low=t.hp<=t.maxHp*.5;
        switch(trait){
          case "h":pull(t,player,.21,17);t.pulled=1;break;
          case "u":toss(t,27,.44,color);pressure(t,3);break;
          case "b":case "p":
            if(trait==="p")toss(t,21,.38,color);
            if(!t.burnTicks)ignite(t,2);
            break;
          case "i":
            if(t.freezeGuard<=0)freeze(t);
            else {t.chill=Math.max(t.chill,1);t.chillTime=2.2}
            break;
          case "o":
            if(t.chill>0){
              t.chill=t.chillTime=t.frozen=0;power+=6;stamp(t,36,"shatter");
            }
            break;
          case "e":stunEnemy(t,.39);pressure(t,4);break;
          case "c":t.crack=Math.max(t.crack||0,1.1);pressure(t,4);break;
          case "g":pull(t,center,.24);break;
          case "t":case "z":{
            const ghost=trait==="z";
            later(ghost?.24:.105,()=>{
              if(!valid(t))return;
              fx(ghost?"shade":"claw",t,t,ghost?24:18,.24,type,{ink:color});
              harm(t,ghost?5:3);
            });break;
          }
          case "k":
            if(t.kind==="boss")pressure(t,5);
            else if(!t.bowling){t.reel=null;throwEnemy(t,dx,dy,165,.25)}
            break;
          case "s":recover(1);break;
          case "f":if(low)power+=6;break;
          case "x":{
            const last=pos(t);
            fx("bomb",t,t,14,.34,"fuse",{follow:t,ink:color});
            later(.34,()=>{
              const p=t.hp?t:last;
              stamp(p,33,"burstHit");
              for(const e of near(p,33).slice(0,4))harm(e,4);
            });break;
          }
          case "m":if(low){recover(2);power+=3}break;
          case "l":t.venom=Math.max(1.4,t.venom||0);break;
          case "v":{
            const peer=near(t,94).find(e=>e!==t);
            if(peer){fx("thread",t,peer,12,.23,type);harm(peer,3)}
            else power+=2;
            break;
          }
          case "r":{
            const past=old.get(t)||pos(t);
            later(.29,()=>{
              if(!valid(t)||!clear(t,past))return;
              art("returnTime",t,past,18,.21);
              if(freeRun(t,past,t.radius))pull(t,past,.16,0);
              harm(t,2);
            });break;
          }
          case "d":if(!rolled){addRage(pips);rolled=true}break;
          case "n":stunEnemy(t,.62);pressure(t,3);break;
          case "j":
            player.reflect=Math.max(player.reflect||0,.68);
            player.reflectPower=Math.max(player.reflectPower||0,Math.round(15*weight));
            break;
          case "a":{
            const [x,y]=distance(t,center)<2?[dx,dy]:norm(t.x-center.x,t.y-center.y);
            if(t.kind==="boss")pressure(t,3);
            else if(!t.bowling)recoil(t,x,y,166,9);
            break;
          }
          case "w":pull(t,center,.19,6);t.pulled=1.25;stunEnemy(t,.47);break;
          case "y":t.crack=Math.max(t.crack||0,.86);pressure(t,8);break;
          case "q":
            if(!spent){player.skillCd=Math.max(0,player.skillCd-.75);spent=true}
            break;
        }
        return power;
      }
      function hit(t,power=force,repeat=false){
        if(!valid(t)||currentRite()||hits.has(t)&&!repeat)return;
        hits.add(t);
        if(!tagged.has(t)){tagged.add(t);power=apply(t,power)}
        harm(t,power);
      }
      function area(p,r,n=force,repeat=false){
        for(const t of near(p,r).slice(0,5))hit(t,n,repeat);
      }
      // Moving attacks test the same swept segments as the visible heads.
      function ray(a,b,style="spear",span=.21,r=14,n=force,repeat=false){
        if(!clear(a,b))return;
        const from=pos(a),to=pos(b),touched=new Set();
        art(style,from,to,r,span);
        const count=Math.max(3,Math.ceil(distance(from,to)/16));
        let last=from;
        series(count,span/count,j=>{
          const u=(j+1)/count;
          const p={x:lerp(from.x,to.x,u),y:lerp(from.y,to.y,u)};
          for(const t of near(p,r+27)){
            if(touched.has(t)||segmentDistance(t,last.x,last.y,p.x,p.y)>r+t.radius*.5)continue;
            touched.add(t);hit(t,n,repeat);
          }
          last=p;
        },span/count);
      }
      function strike(p,r=36,style="bloomHit",n=force,repeat=false){
        stamp(p,r,style);area(p,r,n,repeat);
      }
      const offset=(d,w=0)=>point(center,d,w);
      const sides=fn=>{for(const sign of [-1,1])fn(sign)};
      const list=(range=97)=>near(center,range);
      const live=()=>valid(mark)?mark:center;
      const half=Math.ceil(force*.55);
      switch(path){
        case "A":
          stamp(center,39,"lift",.42);
          later(.085,()=>area(center,39));break;
        case "B":{
          const tip=offset(77);
          ray(hand,tip,"outbound",.21,17,half);
          later(.215,()=>ray(tip,player,"inbound",.23,18,half,true));
          break;
        }
        case "C":case "J":{
          const bounce=path==="J",visited=new Set();
          let last=hand;
          series(3,.128,i=>{
            if(!i&&!clear(last,center))last=center;
            const t=!i?mark:near(last,87).find(t=>!visited.has(t));
            if(t&&clear(last,t)){
              visited.add(t);
              art(bounce?"leap":"relay",last,t,16,.13);
              last=pos(t);later(.124,()=>{if(valid(t)){stamp(t,17);hit(t)}});
            }else if(!i)strike(center);
          });
          if(bounce)later(.4,()=>{
            if(clear(last,origin))art("leap",last,origin,17,.16);
            later(.15,()=>strike(origin,35,"bloomHit",half,true));
          });
          break;
        }
        case "D":
          stamp(center,23,"countdown",.38,mark);
          later(.38,()=>strike(live(),53,"burstHit",force+2));break;
        case "E":
          stamp(center,77,"waveFront",.34);
          series(7,.044,j=>area(center,11*(j+1)));break;
        case "F":
          for(const sign of [-1,0,1])ray(center,offset(79,sign*55),"fan",.23,13);
          break;
        case "G":
          stamp(center,73,"collapse",.34);
          series(5,.052,j=>{
            for(const t of list(73))if(distance(t,center)>=56-14*j)hit(t);
          });break;
        case "H":{
          const victim=list(114).sort(hpOrder)[0]||center;
          const src=point(victim,-29,dx>0?-27:27);
          art("pounce",src,victim,32,.2,{aim:victim});
          later(.19,()=>strike(victim,27,"bite",force+3));break;
        }
        case "I":{
          for(const p of [center,offset(24,-37),offset(24,37)]){
            let armed=true;
            const trap={};
            art("mine",p,p,24,.78,{trap});
            series(10,.07,j=>{
              if(!armed||j!==9&&!near(p,23).length)return;
              trap.spent=true;armed=false;strike(p,31,"burstHit");
            },.115);
          }break;
        }
        case "K":
          sides(v=>ray(offset(-36,42*v),offset(47,-42*v),"slash",.2,16));
          break;
        case "L":ray(hand,offset(103),"spear",.26,20);break;
        case "M":
          for(const e of new Set([first.target,target])){
            const p=valid(e)?e:e===first.target?origin:o;
            stamp(p,26,"brand",.29,p);
            later(.14,()=>strike(p,31,"bloomHit",first.target===target?force+2:force));
          }break;
        case "N":
          for(const v of [-1,0,1])ray(offset(49,v*51),player,"haul",.24,14);
          break;
        case "O":
          stamp(center,48,"satellite",.51,mark);
          series(2,.237,()=>area(live(),48,half,true),.085);break;
        case "P":
          stamp(player,60,"guardRing",.54,player);
          series(2,.29,()=>area(player,60,half,true));break;
        case "Q":
          series(3,.115,j=>{
            const p=offset(j*34);
            stamp(p,26,"lift",.32);later(.065,()=>area(p,28));
          });break;
        case "R":
          ray(center,origin,"haul",.19,20);
          later(.19,()=>{
            stamp(origin,34,"reelHit");
            for(const t of near(origin,38))hit(t,half,true);
          });break;
        case "S":
          series(3,.128,j=>{
            const t=focus()||center;
            const q=point(t,j===1?38:-33,j===0?26:-26);
            art("jab",q,t,21,.135,{aim:t});
            later(.12,()=>strike(t,21,"bite",Math.ceil(force/3),true));
          });break;
        case "T":{
          const wait=clamp(mark?.air?.time||.17,.12,.29);
          stamp(center,44,"drop",wait,mark);
          later(wait,()=>{
            const p=live();
            for(const t of near(p,47)){
              if(t.air){t.air=null;t.landing=.16}
              stunEnemy(t,.23);
            }
            strike(p,47,"crater",force+1);
          });break;
        }
        case "U":sides(v=>ray(offset(10,v*64),center,"pinch",.18,19));break;
        case "V":sides(v=>ray(center,offset(7,v*80),"split",.23,19));break;
        case "W":
          stamp(center,44,"poolPulse",.73);
          series(3,.232,()=>area(center,44,Math.ceil(force/3),true));break;
        case "X":{
          const ends=list(105).filter(t=>t!==mark);
          const far=ends.pop(),close=ends.shift();
          ray(center,far||offset(51,43),"fork",.196,15);
          ray(center,close||offset(51,-43),"fork",.196,15);break;
        }
        case "Y":{
          const t=list(117).at(-1)||center;
          art("pounce",center,t,29,.24,{aim:t});
          later(.22,()=>strike(t,34,"bite",force+1));break;
        }
        case "Z":
          stamp(center,37,"dial",.42);
          area(center,37);
          later(.18,()=>{
            if(clear(center,origin))art("returnTime",center,origin,22,.18);
            later(.18,()=>strike(origin,41,"dial",half,true));
          });break;
        case "0":{
          const family=list(96).slice(0,3);
          const root={family,fx,harm};
          for(const t of family){
            t.linkRoot=root;
            art("stitch",center,t,18,.52,{aim:t});
            hit(t);
          }
          if(!family.length)stamp(center,26,"brand");
          later(1.35,()=>{for(const t of family)if(t.linkRoot===root)t.linkRoot=null});
          break;
        }
        case "1":{
          let count=0;
          stamp(center,65,"barrier",.56);
          series(9,.055,()=>{
            for(let i=shots.length-1;i>=0&&count<4;i--){
              const s=shots[i];
              if(s.delay>0||distance(s,center)>65||!clear(s,center))continue;
              art("siphon",s,center,11,.11);shots.splice(i,1);count++;
            }
          });
          later(.54,()=>strike(center,59,"burstHit",force+count*2));
          break;
        }
        case "2":{
          const memoir=list(68).slice(0,5).map(t=>[t,pos(t)]);
          stamp(center,68,"dial",.51);
          for(const [t,p] of memoir)stamp(p,15,"footprint",.45);
          later(.41,()=>{
            for(const [t,p] of memoir){
              if(!valid(t)||!clear(t,p))continue;
              const boost=distance(t,p)>20?4:0;
              art("returnTime",t,p,24,.22);
              hit(t,force+boost);
              if(freeRun(t,p,t.radius))pull(t,p,.16,0);
            }
          });break;
        }
        case "3":{
          const condemned=list(61).sort(hpOrder).slice(0,3);
          if(!target.hp)condemned.unshift(target);
          stamp(center,61,"harvest",.46);
          for(const t of condemned){
            hit(t);
            let fired=false;
            series(8,.108,()=>{
              if(fired||t.hp>0||t.pendingDefeat)return;
              fired=true;strike(t,52,"burstHit",force+2,true);
            },.08);
          }
          break;
        }
        case "4":{
          const chosen=mark||center;
          stamp(chosen,24,"brand",.95,chosen);
          // A genuine next punch can cash out the mark early. The bonus
          // uses this link's existing budget; it cannot prime another link.
          if(mark){
            harm(mark,half);
            if(!valid(mark)||currentRite())break;
            const seal=()=>{
              if(mark.linkSeal!==seal)return;
              mark.linkSeal=null;
              strike(mark,49,"burstHit",force+3,true);
            };
            mark.linkSeal=seal;
            later(.96,()=>{if(mark.linkSeal===seal)mark.linkSeal=null});
          }
          break;
        }
        case "5":{
          const spots=[];
          for(const t of list(106)){
            if(!spots.some(p=>distance(t,p)<27))spots.push(pos(t));
            if(spots.length===3)break;
          }
          for(const p of [center,offset(28,33),offset(28,-33)])if(spots.length<3)spots.push(p);
          series(3,.105,j=>{
            const p=spots[j];stamp(p,27,"rain",.22);
            later(.2,()=>strike(p,29,"crater"));
          });break;
        }
        case "6":{
          const count=clamp(pips,1,6);
          stamp(center,43,"wager",.55);
          series(count,.062,i=>{
            const pool=list(),t=pool[i%pool.length]||center;
            const angle=TAU*i/count;
            const p=point(t,49*Math.cos(angle),49*Math.sin(angle));
            art("pip",p,t,16,.16,{aim:t});
            later(.15,()=>strike(t,18,"bite",Math.ceil(force/count)+1,true));
          });break;
        }
        case "7":{
          const p=offset(0,-68),q=offset(0,68);
          art("snare",p,q,14,.69);
          series(10,.063,()=>{
            for(const t of list(84)){
              if(hits.has(t)||segmentDistance(t,p.x,p.y,q.x,q.y)>t.radius+10)continue;
              stamp(t,21,"reelHit");hit(t,force+1);
            }
          });break;
        }
        case "8":{
          stamp(center,70,"petals",.46);
          area(center,23);
          series(8,.046,j=>{
            const f=(j+1)/8;
            for(let k=0;k<5;k++){
              const a=TAU*k/5+f*2.1;
              area(offset(66*f*Math.cos(a),66*f*Math.sin(a)),16);
            }
          },.045);break;
        }
        case "9":{
          for(const [i,p] of [origin,center].entries()){
            const from=point(p,i?41:-41,i?-22:22);
            at(i*.15,()=>{
              art("clone",from,p,33,.21);
              later(.18,()=>strike(p,33,"bite",half,true));
            });
          }break;
        }
        default:throw Error("Missing duet path "+path);
      }
    }
    // A wind-up and a late impact should not invert the two parts of a
    // move. Long traps can remain live while the next beat takes over.
    const holds={1:.56,2:.43,D:.4,T:.31,G:.25,J:.31,C:.29,Q:.28,Y:.24,Z:.39,S:.32};
    let clock=0;
    route.beats.forEach((b,i)=>{
      if(combat.physical)clock=Math.max(clock,combat.physical.times[i]);
      at(clock,()=>beat(b,i));
      clock+=holds[b.path]??(route.beats.length===3?.172:.23);
    });
  }
  return {compile,perform};
})();
