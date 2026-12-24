// Each form has two additional entries: a close exchange and an approach
// or spacing technique. The third entry is its existing signature.
const bossRepertoire=(()=>{
  function set(name,...moves){
    const d=lords.flat().find(d=>d.key===name);
    d.routes=[];d.attacks=[];
    for(let phase=0;phase<2;phase++){
      const free=[0,1,2].filter(k=>k!==d.duel.slots[phase]);
      d.routes.push(free);d.attacks.push([]);
      free.forEach((k,i)=>{
        const [label,build]=moves[phase*2+i];
        (phase?d.spells:d.first)[k]=label;d.attacks[phase][k]=build;
      });
    }
  }
  // Technique builders use absolute contact times, in local combat seconds.
  // A sampled follow-up chooses a branch only after the preceding hit resolves.
  function start(k,spell){
    const {s,b,d,run,two,sign,wing,rush,jump,mine,zone,shot,volley,stagger}=k;
    const {habit,side,gap}=s.read;
    const turn=habit==="orbit"?-side:sign;
    const cut=(time,r,style="",cfg={})=>wing(time,{r,style,arc:2.82,lead:.39,dir:turn,...cfg});
    const back=(time,r,style="",cfg={})=>cut(time,r,style,{dir:-turn,lead:.31,arc:3.86,...cfg});
    const spin=(time,r,style="",cfg={})=>cut(time,r,style,{arc:TAU,life:.55,lead:.48,...cfg});
    const step=(time,over=-21,cfg={})=>rush(time,{over,w:17,lead:.43,life:.29,...cfg});
    const hook=(time,dir=1,cfg={})=>step(time,-15,{life:.39,bend:dir*turn*45,lead:.48,...cfg});
    const leap=(time,r,style="smash",cfg={})=>jump(time,{r,style,height:49,duration:.48,lead:.64,...cfg});
    const blast=(time,r,cfg={})=>mine(time,r,{lead:.55,...cfg});
    const pulse=(time,end,cfg={})=>zone(time,{end,lead:.23,life:.64,...cfg});
    const bolt=(time,art,style="",cfg={})=>shot(time,{art,style,life:1.51,speed:183,lead:.43,...cfg});
    const fan=(time,art,count,span,cfg={})=>volley(time,count,span,{art,r:10,life:1.38,speed:176,lead:.41,...cfg});
    const after=(time,cb)=>run(time+.01,()=>{if(s.beat(time))cb(bossBrain.read(b))});
    const open=(from,to,n)=>stagger(from,to,n);
    const mark=(dir=0,n=41)=>()=>{const a=Math.atan2(player.y-b.y,player.x-b.x)+Math.PI/2;
      return {x:player.x+Math.cos(a)*dir*n,y:player.y+Math.sin(a)*dir*n}};
    const chase=(t,r,cfg={})=>after(t,h=>{
      if(h.gap>r+14)step(t+.48,-10,{style:"smash",counter:true,...cfg});
      else back(t+(h.habit==="dodge"?.57:.4),r,"smash",{counter:true,...cfg});
    });
    // Visible footwork instead of a teleport or a silent change of target.
    const slip=(t,dir=1,dist=47,reverse=18)=>{
      let from,a;
      run(t+.31,(u,dt)=>{
        if(u<t)return;
        if(!from){from={x:b.x,y:b.y};a=Math.atan2(player.y-b.y,player.x-b.x)}
        const f=unit((u-t)/.31),v=smooth(f),dx=Math.cos(a),dy=Math.sin(a);
        const old={x:b.x,y:b.y};
        position(b,from.x+v*(-dy*turn*dir*dist-dx*reverse),from.y+v*(dx*turn*dir*dist-dy*reverse));
        actorStep(b,distance(old,b));b.face=player.x<b.x?-1:1;
        s.pose=[0,1,2,3,4,5][Math.floor(f*5)];s.air=7*Math.sin(f*Math.PI);
      });
    };
    // If the player lands a punch during a stance, react to that hit only.
    const evade=(until,cb)=>{
      s.onBlow=()=>{if(s.age<until){s.onBlow=null;cb(s.age)}};
    };
    const build=d.attacks[two?1:0][spell];
    build({b,s,turn,habit,side,gap,cut,back,spin,step,hook,leap,blast,pulse,bolt,fan,after,open,mark,chase,slip,evade});
  }
  set("king",
    ["Avalanche Fists",({cut,back,step})=>{
      const jab=cut(.51,55,"slow",{hp:11});back(1.16,61,"launch",{counter:true});
      step(1.89,25,{when:()=>jab.hit,heavy:true,style:"smash"});
    }],
    ["Frostfang Chase",({step,blast,chase})=>{
      const ram=step(.58,44,{style:"slow",heavy:true});blast(1.45,34,{from:()=>ram.from,frost:true});chase(1.18,62);
    }],
    ["Dragon Reversal",({spin,leap,pulse,open})=>{
      spin(.58,72,"drag",{inner:23});leap(1.92,52,"launch",{frost:true});pulse(2.16,129,{style:"slow"});open(1.12,1.45);
    }],
    ["Arctic Flank",({fan,slip,bolt,hook})=>{
      fan(.58,"ice",4,1.23,{style:"slow"});slip(.69);bolt(1.49,"storm","slow",{counter:true});hook(2.21,-1,{style:"launch"});
    }]);
  set("yuki",
    ["Reverse Fan Cut",({cut,slip,back})=>{cut(.47,57);slip(.76,-1,42,-6);back(1.51,70,"slow",{counter:true})}],
    ["Butterfly Gale",({bolt,slip,hook})=>{bolt(.54,"fan","drag",{back:true,bend:24,life:1.64,counter:true});slip(.63);hook(1.6,1,{style:"smash"})}],
    ["Moonfox Flurry",({hook,cut,spin,slip})=>{hook(.53);cut(1.31,60,"slow");slip(1.59,-1,47,-9);spin(2.36,78,"launch",{counter:true,dir:-1})}],
    ["White Fox Snowfall",({bolt,slip,blast,mark})=>{bolt(.49,"fan","slow",{back:true,bend:46,life:2});slip(.58);bolt(1.42,"fan","drag",{back:true,bend:-32,life:1.29,counter:true});for(const i of [-1,1])blast(2.19,29,{frost:true,from:mark(i,36)})}]);
  set("tusk",
    ["Kneebreaker",({cut,leap})=>{cut(.65,81,"drag",{life:.43,inner:24});leap(1.82,44,"smash",{height:29,counter:true})}],
    ["Icebreaker Tusks",({step,back,blast})=>{const r=step(.72,62,{heavy:true,life:.42,style:"launch"});back(1.63,75,"smash");blast(1.97,29,{from:()=>r.from,frost:true})}],
    ["Double Frost Slam",({leap,pulse,after,cut})=>{leap(.78,45,"drag");pulse(1,98);after(1.21,h=>h.gap>64?leap(1.98,48,"launch"):cut(1.82,76,"smash",{counter:true}));pulse(2.34,147)}],
    ["Avalanche Surge",({step,fan,spin})=>{step(.62,-24,{heavy:true,w:25});fan(1.42,"ice",5,2.3,{style:"slow"});spin(2.22,91,"smash",{inner:27,life:.73})}]);
  set("bull",
    ["Magma Backfist",({cut,back,pulse})=>{cut(.56,55,"launch");back(1.33,65,"smash",{counter:true});pulse(1.61,102)}],
    ["Hellfire Pursuit",({leap,blast,chase})=>{leap(.77,42,"launch",{flame:true});blast(1.52,36,{flame:true,life:.69});chase(1.46,56)}],
    ["Four-Fist Clash",({cut,back,step})=>{cut(.46,50,"",{hp:10});back(.9,56,"drag",{lead:.18,life:.17});step(1.44,-24,{heavy:true,lead:.28});cut(2.06,59,"launch",{lead:.28,counter:true});back(2.77,64,"smash")}],
    ["Bullhorn Reversal",({hook,leap,fan})=>{hook(.66,1,{heavy:true,over:47,style:"smash"});hook(1.68,-1,{heavy:true,style:"launch"});leap(2.84,49,"smash",{flame:true});fan(3.06,"jet",6,4.5,{lead:.17,life:.86})}]);
  set("ronin",
    ["Flash Blade",({cut,back,hook})=>{cut(.44,59,"",{life:.18});back(.97,64,"",{counter:true});hook(1.71,-1,{over:51,w:13})}],
    ["Shadow Draw",({slip,step,back})=>{slip(.01,1,62);step(.83,68,{life:.21,w:14});back(1.52,71,"launch",{life:.31})}],
    ["Six-Blade Dance",({spin,slip,cut,back})=>{spin(.53,73,"drag",{life:.41});slip(.99,-1,48,-15);cut(1.65,63,"launch",{lead:.31});back(2.23,71,"smash",{counter:true});spin(2.96,79,"",{dir:-1,life:.4})}],
    ["Ember Flank",({step,hook,blast,back})=>{const v=hook(.6,1,{over:41});blast(1.47,36,{from:()=>v.from,flame:true});step(1.64,76,{counter:true,life:.21});back(2.46,79,"smash",{arc:5.41})}]);
  set("salamander",
    ["Firefang Trap",({step,cut,fan})=>{step(.54,-12,{style:"drag"});cut(1.19,53,"slow",{lead:.26});fan(1.88,"jet",3,1.18)}],
    ["Cinder Tail",({slip,bolt,hook})=>{slip(0,-1,37,42);bolt(.85,"meteor","smash",{counter:true,r:15});hook(1.64,1,{style:"drag"})}],
    ["Crossbite",({hook,back,spin})=>{hook(.54,-1,{style:"drag"});back(1.29,64,"launch");hook(2.15,1,{style:"smash",over:22});spin(3.07,72,"",{inner:21,weapon:"fire"})}],
    ["Crimson Lotus",({fan,slip,step,blast})=>{fan(.57,"jet",3,.76);slip(.68);fan(1.48,"jet",4,1.32);const r=step(2.23,45,{heavy:true});blast(3.02,41,{flame:true,from:()=>r.to})}]);

  set("queen",
    ["Blood Wings",({cut,slip,back})=>{cut(.58,58,"drag");slip(.88,1,53,-23);back(1.67,70,"steal",{counter:true})}],
    ["Dark Star Convergence",({bolt,hook,blast})=>{bolt(.5,"eclipse","drag",{counter:true});hook(1.23,-1,{over:42});blast(1.93,45,{style:"launch"})}],
    ["Soul Drain Dance",({spin,hook,back,open})=>{spin(.48,69,"drag",{life:.45});hook(1.43,1,{over:28});back(2.51,76,"steal",{life:.5,lead:.63,hp:24});open(1.83,2.4)}],
    ["Hunting Feathers",({slip,fan,step,bolt})=>{slip(0);fan(.74,"feather",5,1.89);step(1.34,42,{style:"drag"});bolt(2.13,"eclipse","steal",{life:1.29,back:true,bend:29,counter:true})}]);
  set("reaper",
    ["Soul Rend",({cut,spin})=>{cut(.55,77,"drag",{inner:21,life:.42});spin(1.52,71,"steal",{counter:true})}],
    ["Shadow Sweep",({hook,back,slip})=>{hook(.59,-1,{over:52,style:"slow"});back(1.48,81,"steal");slip(1.85,1,32,49)}],
    ["Heel Hook",({back,step,cut,spin})=>{back(.48,77,"drag");step(1.07,-14,{lead:.28});cut(1.68,69,"launch",{counter:true});spin(2.54,86,"steal",{inner:23})}],
    ["Dark Pursuit",({bolt,slip,hook,cut})=>{bolt(.53,"skull","slow",{r:15});slip(.65,1,57,-21);hook(1.46,-1,{style:"drag"});cut(2.33,82,"steal",{life:.46,counter:true})}]);
  set("weaver",
    ["Venom Pincer",({hook,cut,back})=>{hook(.48,1,{over:-24});cut(1.16,53,"slow",{lead:.23});back(1.78,58,"drag")}],
    ["Hunter Eggs",({bolt,blast,leap})=>{bolt(.45,"egg","slow",{life:1.16,counter:true});blast(1.48,33,{poison:true});leap(2.18,36,"drag")}],
    ["Eight-Leg Flurry",({leap,cut,hook,after})=>{const j=leap(.7,41,"slow");after(.96,()=>j.hit?cut(1.46,55,"steal"):hook(1.46,-1,{style:"drag"}));leap(2.53,46,"smash",{counter:true})}],
    ["Ankle Swarm",({fan,slip,step,spin})=>{fan(.56,"egg",3,1.05,{style:"slow"});slip(.66,-1,58);step(1.53,51,{style:"drag"});spin(2.41,64,"steal",{life:.45})}]);
  set("elder",
    ["Root Snare",({cut,blast,back})=>{cut(.56,60,"slow");blast(1.33,28,{style:"drag"});back(1.96,71,"smash",{counter:true})}],
    ["Timber Rush",({step,pulse,leap})=>{step(.77,24,{heavy:true,w:24,style:"smash"});pulse(1.35,95);leap(2.12,42,"launch")}],
    ["Root Claw Slam",({spin,cut,blast,mark})=>{spin(.6,72,"drag");cut(1.68,59,"launch",{counter:true});for(let j=-1;j<=1;j++)blast(2.38+.13*Math.abs(j),29,{from:mark(j,43),heavy:true})}],
    ["Rolling Mountain",({leap,step,back,pulse})=>{leap(.83,52,"launch");step(1.61,39,{heavy:true,style:"smash"});back(2.57,77,"drag",{life:.42});pulse(2.99,138)}]);
  set("abbot",
    ["Low Staff Sweep",({cut,back,step})=>{cut(.57,67,"slow",{life:.34});back(1.32,73,"launch",{life:.38});step(2.04,-12,{lead:.28,style:"smash"})}],
    ["Iron Headbutt",({step,spin,slip})=>{step(.68,49,{w:23,heavy:true,style:"smash"});spin(1.66,74,"launch",{inner:17});slip(2.24,-1,36,14)}],
    ["Pillar Breaker",({step,cut,back,leap})=>{step(.45,-18,{w:22,style:"drag"});cut(1.04,53,"",{hp:12,lead:.24});back(1.51,57,"launch",{lead:.15});leap(2.49,47,"smash",{height:37})}],
    ["Diamond Press",({hook,step,pulse,cut})=>{hook(.59,1,{heavy:true,w:22});step(1.47,-13,{heavy:true,style:"drag"});cut(2.26,66,"smash",{life:.35});pulse(2.58,123,{style:"launch"})}]);
  set("spore",
    ["Cap Rebound",({spin,slip,blast,evade})=>{spin(.51,59,"slow");slip(1.12,-1,36,38);blast(1.99,36,{poison:true,life:.69});evade(.36,t=>blast(t+.52,26,{poison:true}))}],
    ["Pollen Flank",({slip,fan,bolt})=>{slip(0,-1);fan(.79,"spore",5,1.81,{style:"slow"});bolt(1.63,"spore","launch",{r:16,counter:true})}],
    ["Leeching Moss",({step,spin,blast,back})=>{const r=step(.55,31,{style:"slow"});spin(1.39,63,"steal");blast(2.12,41,{from:()=>r.from,poison:true,life:.99});back(2.69,75,"drag",{counter:true})}],
    ["Spore Harvest",({blast,mark,fan,leap})=>{for(const k of [-1,1])blast(.72,32,{from:mark(k,42),poison:true,life:1.45});fan(1.31,"spore",3,.81,{style:"drag"});leap(2.46,49,"steal",{poison:true})}]);
  set("abyss",
    ["Reverse Trident",({step,slip,back})=>{step(.48,-8,{life:.21,w:13,style:"drag"});slip(.79,1,32,-8);back(1.52,71,"launch",{counter:true})}],
    ["Shark Step",({hook,pulse,step})=>{hook(.55,-1,{over:47});pulse(1.24,123,{style:"slow"});step(1.9,29,{w:15,style:"smash"})}],
    ["Wave Talon",({cut,hook,spin,leap})=>{cut(.52,68,"launch");hook(1.25,1,{style:"drag"});spin(2.15,74,"smash",{counter:true});leap(3.29,40,"launch")}],
    ["Dragon Tide",({bolt,hook,pulse,back})=>{bolt(.5,"wave","drag",{r:17});hook(1.22,-1,{over:54});pulse(1.94,130);back(2.45,79,"smash",{life:.47})}]);
  set("corsair",
    ["Blood Cutlass",({cut,slip,back})=>{cut(.49,58,"steal");slip(.81,-1,48,-18);back(1.55,68,"drag",{counter:true})}],
    ["Ink Switch",({bolt,hook,blast})=>{bolt(.51,"ink","slow",{r:14});hook(1.26,1,{over:38});blast(2.02,38,{poison:true,style:"slow"})}],
    ["Eight-Way Lash",({spin,back,leap,pulse})=>{spin(.56,78,"drag",{life:.57});back(1.61,71,"launch",{life:.36});leap(2.71,51,"smash");pulse(2.99,121)}],
    ["Deadly Broadside",({fan,slip,bolt,step})=>{fan(.55,"ink",3,.92);slip(.66);bolt(1.44,"meteor","smash",{r:17,counter:true});step(2.22,-16,{heavy:true,style:"drag"})}]);
  set("citadel",
    ["Shell Trip",({spin,step})=>{spin(.61,64,"smash",{life:.66});step(1.8,32,{style:"launch",w:24,heavy:true})}],
    ["Anchor Siege",({bolt,cut,pulse})=>{bolt(.61,"anchor","drag",{counter:true});cut(1.52,67,"smash",{life:.38});pulse(1.91,104)}],
    ["Shell Quake",({step,leap,pulse,back})=>{step(.69,26,{heavy:true,w:25});leap(1.75,51,"smash",{height:33});pulse(2.07,131);back(2.81,78,"launch",{counter:true})}],
    ["Twin Broadsides",({bolt,fan,step})=>{bolt(.57,"meteor","launch",{offset:-.15,r:14});bolt(1.1,"meteor","smash",{offset:.13,counter:true,r:15});step(1.83,-32,{heavy:true});fan(2.62,"wave",5,2.09)}]);

  set("pharaoh",
    ["Golden Sickle",({cut,back,slip})=>{cut(.57,69,"drag",{inner:19});back(1.27,65,"steal",{counter:true});slip(1.58,1,37,53)}],
    ["Hunting Sand",({blast,hook,bolt})=>{blast(.67,41,{style:"slow",life:.77});hook(1.25,-1,{over:42});bolt(2.09,"blade","drag",{back:true,bend:-32,life:1.26})}],
    ["Hawk Snatch",({hook,cut,leap,spin})=>{hook(.52,-1,{over:43});cut(1.33,61,"launch",{life:.19});leap(2.24,47,"drag",{height:64});spin(2.99,74,"smash",{counter:true})}],
    ["Scorching Wings",({fan,slip,blast,step})=>{fan(.63,"feather",5,1.82);slip(.74,-1,73);blast(1.59,39,{flame:true,life:.88});step(2.28,61,{life:.23,style:"launch"})}]);
  set("cobra",
    ["Serpent Choke",({cut,back,blast})=>{cut(.5,61,"drag");back(1.16,64,"slow",{life:.35,counter:true});blast(1.97,36,{poison:true})}],
    ["Venom Spit",({bolt,slip,fan})=>{bolt(.47,"venom","slow",{counter:true});slip(.61,1,68,-8);fan(1.43,"venom",4,1.12,{style:"slow"})}],
    ["Coil Crush",({spin,hook,back,cut})=>{spin(.46,70,"drag",{inner:18});hook(1.57,-1,{style:"slow"});back(2.31,65,"steal");cut(2.96,72,"launch",{counter:true})}],
    ["Three-Head Hunt",({fan,hook,bolt,blast})=>{fan(.53,"venom",3,1.19,{style:"slow"});hook(1.34,1,{over:36});bolt(2.23,"venom","drag",{r:18,counter:true});blast(2.96,42,{poison:true,life:.7})}]);
  set("djinn",
    ["Cyclone Palm",({cut,back,pulse})=>{cut(.57,59,"drag");back(1.32,69,"smash",{counter:true});pulse(1.68,145)}],
    ["Sandstorm Rush",({slip,bolt,step})=>{slip(0,-1,59);bolt(.77,"storm","drag",{r:18});step(1.59,34,{over:34,style:"launch"})}],
    ["Crossed Blades",({cut,back,spin,hook})=>{cut(.46,70,"",{life:.18});back(.97,67,"drag",{life:.22,lead:.25});spin(1.72,75,"launch",{counter:true});hook(2.71,-1,{over:42,style:"smash"})}],
    ["Divine Gale",({hook,spin,slip,fan})=>{hook(.54,1,{over:57});spin(1.4,77,"drag",{life:.48});slip(1.98,-1,62,13);fan(2.73,"blade",5,2.2)}]);
  set("clockwork",
    ["Piston Pincer",({step,cut,back})=>{step(.63,-18,{life:.19,w:21,heavy:true});cut(1.3,63,"drag");back(2.21,77,"smash",{lead:.6,counter:true})}],
    ["Pressure Valve",({blast,pulse,leap})=>{blast(.72,37,{flame:true});pulse(.95,129);leap(1.94,49,"launch",{height:31})}],
    ["Reverse Drill",({step,back,hook,cut})=>{step(.52,51,{life:.34,heavy:true,w:21});back(1.29,68,"launch");hook(2.05,-1,{heavy:true});cut(2.99,71,"smash",{counter:true,life:.41})}],
    ["Offset Gears",({bolt,slip,step,pulse})=>{bolt(.47,"gear","slow",{back:true,bend:30,life:1.96});slip(.59);bolt(1.35,"gear","drag",{back:true,bend:-26,life:1.36,counter:true});step(2.24,32,{heavy:true});pulse(2.83,133)}]);
  set("chemist",
    ["Poison Stock",({cut,slip,bolt})=>{cut(.48,54,"smash");slip(.82,1,41,29);bolt(1.61,"flask","slow",{r:15,counter:true})}],
    ["Twin Mists",({blast,hook,fan})=>{blast(.64,33,{poison:true,life:1.34});hook(1.21,-1,{over:44});fan(2.11,"venom",4,1.82)}],
    ["Bone Crusher",({step,cut,spin,blast})=>{step(.53,-24,{heavy:true});cut(1.23,68,"drag",{counter:true});spin(2.1,77,"smash",{life:.48});blast(2.96,40,{poison:true})}],
    ["Acid Jet",({leap,fan,slip,bolt})=>{leap(.72,44,"slow",{poison:true});fan(1.41,"venom",5,2.45);slip(1.57,-1,54,24);bolt(2.46,"flask","smash",{counter:true,r:19})}]);
  set("doll",
    ["Double Snip",({cut,back,slip,evade})=>{cut(.55,53,"drag",{life:.13});back(1.27,64,"launch",{counter:true,life:.15});evade(.48,t=>slip(t,-1,38,-12))}],
    ["Stitched Retreat",({hook,bolt,step})=>{hook(.52,1,{over:31});bolt(1.31,"needle","drag",{speed:219,counter:true});step(1.97,46,{life:.23,w:13})}],
    ["Dancing Shears",({hook,back,cut,spin})=>{hook(.57,-1,{over:39});back(1.29,65,"drag",{life:.16});cut(1.96,59,"slow",{life:.14});spin(2.8,72,"smash",{counter:true,life:.39})}],
    ["String Switch",({slip,fan,step,back})=>{slip(0,1,55);fan(.78,"needle",4,1.35);step(1.46,68,{life:.21});slip(1.73,-1,56,-8);back(2.55,72,"steal",{life:.19,counter:true})}]);
  set("priestess",
    ["Folding Fan Cut",({back,slip,cut})=>{back(.5,61,"slow",{life:.19});slip(.75,-1,53,-16);cut(1.54,66,"launch",{counter:true})}],
    ["Blossom Step",({bolt,hook,blast})=>{bolt(.49,"fan","drag",{back:true,bend:37,life:1.74});const r=hook(1.26,-1,{over:38});blast(2.18,41,{petals:true,from:()=>r.from})}],
    ["Triple Fox Claw",({hook,cut,back,leap})=>{hook(.49,1,{style:"drag"});cut(1.19,62,"slow",{life:.18});back(1.79,64,"launch",{life:.2,counter:true});leap(2.7,48,"smash",{petals:true})}],
    ["Mirage Swap",({slip,fan,hook,blast,mark})=>{slip(0,-1,64,-19);fan(.79,"flower",5,1.83);hook(1.57,1,{over:39,ghost:true});for(const k of [-1,0,1])blast(2.57+.19*k,33,{petals:true,from:mark(k,53)})}]);
  set("samurai",
    ["Gale Reversal",({cut,back,slip})=>{cut(.65,70,"",{arc:2.37,life:.26});back(1.36,74,"launch",{life:.28,counter:true});slip(1.76,-1,38,29)}],
    ["Flanking Draw",({slip,step,cut})=>{slip(.02,-1,54,-14);step(.88,37,{w:14,life:.18});cut(1.61,75,"smash",{arc:4.76,counter:true})}],
    ["Sickle Switch",({cut,back,hook,spin})=>{cut(.59,68,"drag",{life:.21});back(1.15,71,"launch",{life:.21,lead:.29});hook(1.94,1,{over:32});spin(2.85,78,"smash",{counter:true,life:.45})}],
    ["Sky Cleaver",({step,leap,back,open})=>{step(.63,59,{life:.21});leap(1.78,51,"launch",{height:66});back(2.86,78,"smash",{lead:.61,life:.25,hp:23});open(2.04,2.65)}]);
  set("drummer",
    ["Counterbeat",({cut,back,pulse})=>{cut(.48,51,"drag");pulse(.72,79);back(1.49,61,"smash",{counter:true});pulse(1.76,114)}],
    ["Beat Breaker",({leap,pulse,step})=>{leap(.76,42,"launch",{height:38});pulse(1.02,121);step(1.77,-11,{heavy:true,w:21,style:"smash"})}],
    ["Offbeat Drums",({cut,back,pulse,spin})=>{cut(.53,59,"slow");back(1.05,57,"drag",{lead:.24,life:.18});pulse(1.43,88,{life:1.26});spin(2.34,71,"smash",{life:.35,counter:true});pulse(2.69,143,{life:.56})}],
    ["Red Thunder March",({step,hook,leap,pulse})=>{step(.56,-16,{heavy:true});pulse(1.12,85);hook(1.57,1,{style:"drag"});leap(2.74,47,"launch");pulse(3.03,151,{style:"smash"})}]);
  set("lunar",
    ["Crescent Reaper",({cut,spin,slip})=>{cut(.54,67,"drag",{inner:20});spin(1.43,77,"steal",{counter:true});slip(2.04,-1,63,19)}],
    ["Shifting Starfall",({bolt,slip,blast})=>{bolt(.48,"star","drag",{back:true,bend:25,life:1.76});slip(.57,-1,72);blast(1.54,36,{style:"launch"});bolt(2.12,"star","slow",{counter:true})}],
    ["Void Wings",({hook,cut,back,leap})=>{hook(.57,1,{over:48});cut(1.39,72,"drag");back(2.13,65,"launch",{life:.34,counter:true});leap(3.22,50,"smash",{height:62})}],
    ["Nebula Descent",({fan,slip,bolt,blast})=>{fan(.6,"star",5,1.79,{speed:137});slip(.69,1,66,-11);bolt(1.52,"eclipse","drag",{counter:true,r:17});blast(2.21,48,{style:"launch"});blast(2.82,39,{style:"smash"})}]);
  set("rabbit",
    ["Jade Switch",({cut,leap,pulse})=>{cut(.57,63,"drag",{life:.37});leap(1.7,46,"smash",{height:32});pulse(1.98,99)}],
    ["Moon Leap",({leap,hook,back})=>{leap(.68,34,"slow",{height:55});hook(1.47,-1,{over:36});back(2.19,66,"launch",{counter:true})}],
    ["Triple Mallet",({leap,cut,back,pulse})=>{leap(.74,42,"launch");cut(1.49,62,"drag",{lead:.38,life:.27});back(2.52,77,"smash",{lead:.64,life:.36,counter:true});pulse(2.94,149)}],
    ["Lunar Rebound",({slip,bolt,leap,spin})=>{slip(.01,1,46);bolt(.83,"mace","smash",{back:true,bend:22,r:14,counter:true,life:1.87});leap(1.94,42,"launch");spin(2.81,74,"drag",{life:.53})}]);
  set("umbra",
    ["Black Fist",({cut,step,back})=>{cut(.45,56,"drag");step(1.17,43,{style:"launch"});back(1.96,71,"steal",{counter:true})}],
    ["Reverse Corona",({bolt,slip,pulse})=>{bolt(.53,"eclipse","drag",{r:17,back:true,life:1.97,bend:32,counter:true});slip(.63,-1,52,12);pulse(1.59,163,{life:.92,style:"smash"})}],
    ["Broken Horizon",({spin,step,cut,pulse})=>{spin(.58,79,"drag",{life:.62});step(1.73,-19,{heavy:true,style:"launch"});cut(2.54,69,"smash",{counter:true});pulse(2.86,158,{style:"slow"})}],
    ["Star Eater",({fan,leap,bolt,blast})=>{fan(.52,"star",4,1.43,{style:"slow"});leap(1.68,45,"drag",{height:57});bolt(2.42,"eclipse","steal",{r:18,counter:true});blast(3.11,53,{style:"launch",heavy:true})}]);
  return {start};
})();
