// A technique is a sequence of committed hazards and body movements. Every
// marker, landing and hit uses the same arena coordinates and local clock.
function segmentDistance(p,x,y,u,v){
  const dx=u-x,dy=v-y,t=unit(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(p.x-x-t*dx,p.y-y-t*dy);
}
function arenaPoint(x,y){
  return {x:clamp(x,46,404),y:clamp(y,62,226)};
}
function offsetPoint(p,a,r){
  return {x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
}
function startRoutine(b,spell=chooseSpell(b)){
  const d=lordOf(b),second=b.phase===2;
  const n=spell+(second?3:0),kind=d.key;
  const B={x:b.x,y:b.y},P={x:player.x,y:player.y};
  const a=Math.atan2(P.y-B.y,P.x-B.x),turn=b.pattern%2?1:-1;
  const charge=(second?.91:.78)+(kind==="tusk"?.09:kind==="ronin"?-.1:0);
  const s=b.spellCast=b.cast={routine:true,spell,age:0,charge,events:[],turn,air:0,pose:null,end:charge+.39};
  b.windup=b.fullWindup=charge;b.moving=false;b.recovering=0;
  const mark=(type,o,delay,duration,hp,props={},warn=.55)=>{
    const at=charge+delay;
    const e={type,x:o.x,y:o.y,at,life:duration,hp,warn:delay===0?charge:warn,...props};
    s.events.push(e);s.end=Math.max(s.end,at+duration+.08);return e;
  };
  const nova=(o,r,t=0,hp=15,life=.21)=>mark("nova",o,t,life,hp,{r});
  const wave=(o,r,to,t,life,w=8)=>mark("ring",o,t,life,16,{r,to,w});
  const ray=(o,theta,len,w,t=0,life=.22,sweep=0,hp=16)=>mark("beam",o,t,life,hp,{theta,len,w,sweep});
  const cut=(o,theta,len,w,t=0)=>ray(offsetPoint(o,theta,-len),theta,2*len,w,t);
  const salvo=(o,theta,count,spread,speed,t=0)=>mark("salvo",o,t,.14,0,{theta,count,spread,speed});
  const whirl=(o,r,t=0,life=.38,inner=0)=>mark("whirl",o,t,life,16,{r,inner});
  const hop=(o,to,landing,r)=>{mark("jump",o,landing-.42,.42,0,{to},0);nova(to,r,landing,18)};
  const rush=(o,to,t=0,w=15,life=.25)=>mark("rush",o,t,life,17,{to,w});
  const pull=(o,power,t,duration)=>mark("pull",o,t,duration,0,{power},0);
  const trace=(o,to,num,r,t,step)=>{for(let k=1;k<=num;k++)nova({x:lerp(o.x,to.x,k/num),y:lerp(o.y,to.y,k/num)},r,t+step*(k-1),13)};
  const target=(theta,r)=>{const p=offsetPoint(P,theta,r);return arenaPoint(p.x,p.y)};
  const orbit=(center,r,count,fn)=>{for(let k=0;k<count;k++)fn(offsetPoint(center,a+k*TAU/count,r),k)};
  const toward=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x);
  const gap=Math.max(32,distance(B,P));
  let hint;
  if(d.variant!=null)hint=contenderArt(d,n,{a,B,P,turn,charge,gap,mark,nova,wave,ray,cut,salvo,whirl,hop,rush,pull,trace,target,orbit,toward});else switch(kind){
    case "elder":
      switch(n){
        case 0:
          for(const k of [-1,1])trace(target(a+k*1.57,99),P,4,18,0,.165);
          hint="Cross the two lines of roots at right angles";break;
        case 1:
          whirl(B,74,0,.34);rush(B,target(a,35),.53,19,.39);
          hint="Get out of reach, then sidestep";break;
        case 2:
          for(const k of [-1,0,1]){
            const t=target(a+1.57,k*67);
            nova(t,26,Math.abs(k)*.34,14,.55);salvo(t,a+k*.42,3,1.72,120,.37+Math.abs(k)*.34);
          }
          hint="Avoid seeds from three bamboo clusters";break;
        case 3:
          for(let k=0;k<4;k++){
            const T=target(a+k*1.57,102);
            trace(T,offsetPoint(P,a+k*1.57,-34),5,18,k*.38,.114);
          }
          hint="Roots strike the center from four sides";break;
        case 4:
          wave(P,116,27,0,1,10);nova(P,34,.94,18,.45);
          orbit(P,91,6,(o,i)=>salvo(o,toward(o,P),3,.74,115,.52+i*.095));
          hint="Escape the roots before the seeds fly in";break;
        case 5:{
          const to=target(a,29);hop(B,to,0,42);whirl(to,122,.48,.44,48);
          hop(to,target(a,-38),1.34,42);hint="Dodge the landing, close in, then retreat";break}
      }break;
    case "abyss":
      switch(n){
        case 0:
          for(const k of [-1,0,1])ray(B,a+.32*k,205,10,Math.abs(k)*.33,.32);
          hint="Dodge the middle prong and return to the gap";break;
        case 1:
          pull(B,-53,-charge,1.6);wave(B,29,211,0,1.32,14);
          hint="Dash inward through the crest";break;
        case 2:{
          const t=target(a,87);rush(B,t,0,19,.41);
          salvo(t,toward(t,P),5,1.3,140,.53);
          hint="Dodge the bite, then circle behind";break}
        case 3:
          pull(P,52,-charge,1.85);whirl(P,57,.22,1.31);
          for(const k of [-1,1])ray(P,a+k*1.57,127,10,0,1.53,turn*3.48);
          hint="Escape the vortex and dash through the waves";break;
        case 4:
          for(let i=0;i<3;i++){
            const center={x:i%2?418:32,y:clamp(P.y+turn*(i-1)*42,62,225)};
            wave(center,35,404,.44*i,1.68,10);
          }
          hint="Dodge three waves from both ends";break;
        case 5:
          for(let j=0;j<2;j++)for(let i=0;i<6;i++){
            if(i===(j?3:2))continue;
            const x=54+68*i;
            mark("boulder",{x,y:j?237:49},j*1.06,.93,17,{to:{x,y:j?49:237},w:26});
          }
          hint="Switch lanes through gaps in the current";break;
      }break;
    case "pharaoh":
      switch(n){
        case 0:
          pull(P,60,-charge,1.18);nova(P,41,.29,18,.56);
          hint="Escape the center of the quicksand";break;
        case 1:
          for(const k of [-1,1])mark("blade",B,k>0?.5:0,1.07,15,{to:target(a,44),bend:k*54,w:13});
          hint="The two sickles return at different times";break;
        case 2:
          orbit(P,66,3,(t,i)=>{nova(t,33,i*.24);ray(t,toward(t,P),146,10,.58+.17*i)});
          hint="Avoid where the three seals meet";break;
        case 3:
          for(let i=-2;i<=2;i++){
            const x=P.x+turn*i*54;
            if(x>23&&x<427)ray({x,y:44},1.57,200,18,.21*(i+2),.45);
          }
          cut(P,0,243,16,1.13);hint="Vertical beams lead into a horizontal sweep";break;
        case 4:
          for(const k of [-1,1])for(let j=0;j<3;j++)salvo(B,a+k*(1.21-j*.46),4,.69,152,j*.36);
          rush(B,target(a,65),1.11,22,.3);hint="Slip past the wing and dodge the beak";break;
        case 5:
          orbit(B,34,5,(o,i)=>ray(o,toward(B,o),265,10,0,1.47,turn*1.74));
          nova(B,45,.69);wave(B,36,160,.89,.86);
          hint="Follow the beams and dash through the sun wheel";break;
      }break;
    case "clockwork":
      switch(n){
        case 0:
          for(let i=0;i<3;i++)ray(B,a+i*turn*1.57,200,14,i*.4,.26);
          hint="The clock hand jumps a quarter turn at a time";break;
        case 1:{
          const t=target(a,61);rush(B,t,0,18,.23);rush(t,B,.66,19,.22);
          nova(B,44,.92);hint="Dodge both piston strokes";break}
        case 2:
          for(let i=0;i<2;i++)for(const k of [-1,1]){
            const y=clamp(P.y+(i?turn*57:0),68,221);
            ray({x:k<0?24:426,y},k<0?0:Math.PI,211,23,i*.64,.37);
          }
          hint="Switch rows between presses";break;
        case 3:
          ray(B,a,208,11,0,2.16,turn*TAU);
          ray(B,a+Math.PI,105,15,0,2.16,-turn*1.57);
          hint="The hands turn opposite ways at different speeds";break;
        case 4:
          for(let i=0;i<6;i++){
            const x=i%2?420:30,y=73+48*(i%4);
            mark("boulder",{x,y},i*.29,1.37,16,{to:{x:450-x,y},w:17});
          }
          hint="Step between the counter-rotating gears";break;
        case 5:
          orbit(P,86,12,(o,k)=>nova(o,22,k*.11,14,.28));
          hop(B,arenaPoint(P.x,P.y),1.34,58);
          wave(P,57,143,1.45,.66);hint="Exit the ring after the clock hand passes";break;
      }break;
    case "priestess":
      switch(n){
        case 0:
          for(let j=0;j<2;j++)salvo(B,a+.45*turn*(j?1:-1),6,1.45,129+j*35,j*.36);
          hint="Weave between the crossing fans";break;
        case 1:
          for(const k of [-1,1])mark("blade",B,.13,1.38,15,{to:target(a,48),bend:k*73,w:11});
          cut(P,a+1.57,89,8,.64);hint="Avoid where the returning fans meet";break;
        case 2:{
          const T=target(a+1.57,42),U=target(a-1.57,65);
          rush(B,T,0,12,.28);rush(T,U,.49,14,.2);whirl(U,53,.95);
          hint="Dodge the cross step and back away from the spin";break}
        case 3:
          for(let k=0;k<9;k++){
            const o=target(a+TAU*k/9,92);
            ray(o,toward(o,P),118,9,k*.165,.21).mirror=true;
          }
          hint="Nine fox shadows slash toward the center";break;
        case 4:
          for(const k of [-1,1]){
            const T=target(a+k*1.57,91);
            ray(T,toward(T,P),195,12,k<0?.22:.71,.36,turn*.52).mirror=true;
            salvo(T,toward(T,P),4,1.73,142,k<0?.57:1);
          }
          hop(B,arenaPoint(P.x,P.y),1.45,42);hint="Dodge two shadows, then watch for her landing";break;
        case 5:
          for(let j=0;j<5;j++){
            const t=target(a+j*2.4,j*23);
            nova(t,32,j*.21,14,.44);cut(t,a+j*.55,76,8,j*.21+.36);
          }
          hint="Petals open, then slash sideways";break;
      }break;
    case "lunar":
      switch(n){
        case 0:
          mark("flail",B,0,1.36,18,{theta:a,r:clamp(gap,42,115),w:19,sweep:turn*TAU});
          salvo(B,a,5,1.78,137,.77);
          hint="Slip into orbit and circle behind";break;
        case 1:
          for(let k=0;k<4;k++){
            const t=target(a+turn*.72,k*46);
            nova(t,30,k*.29);wave(t,20,66,k*.29+.16,.43,6);
          }
          hint="Run across the meteor trail";break;
        case 2:
          pull(B,57,-charge,.87);whirl(B,108,0,.45,36);
          wave(B,34,163,.59,.74);hint="Stay close, then dash through the moon ring";break;
        case 3:
          for(const k of [-1,1])mark("flail",B,0,2.04,18,{theta:a+k*1.57,r:k>0?95:46,w:17,sweep:k*TAU*1.24});
          nova(B,27,1);hint="Stand between the orbits";break;
        case 4:{
          const star=Array.from({length:5},(_,j)=>target(a+j*TAU*.4,92));
          star.forEach((o,j)=>{
            const t=star[(j+1)%5];nova(o,22,j*.25);ray(o,toward(o,t),distance(o,t),9,j*.25,.47);
          });
          nova(P,37,1.38);hint="Avoid the lines between stars";break}
        case 5:
          pull(P,39,-charge,1.54);
          for(let k=0;k<3;k++)wave(P,169,14,k*.49,1.04,8);
          hop(B,arenaPoint(P.x,P.y),2.03,48);hint="Dash out of all three rings before the slam";break;
      }break;
    case "yuki":
      switch(n){
        case 0: // Alternating fans with a safe lane on the return.
          salvo(B,a,5,1.52,133);salvo(B,a,4,1.12,171,.54);
          hint="Weave between both fan volleys";break;
        case 1:
          wave(P,85,16,0,.85);salvo(P,a,6,TAU,131,.94);
          hint="Escape the eye before it closes";break;
        case 2:{
          const T=target(a,48);rush(B,T,0,13,.31);whirl(T,54,.58);
          hint="Avoid the dash, then the spinning fan";break}
        case 3:
          for(const [i,o] of [{x:63,y:101},{x:387,y:101},{x:225,y:218}].entries()){
            const e=ray(o,toward(o,P),342,11,i*.39,.25);e.mirror=true;
          }
          hint="Three fox spirits slash your tracks in turn";break;
        case 4:{
          const left=P.x<225;
          for(let i=0;i<6;i++){
            const x=left?49+70*i:401-70*i;
            const y=clamp(P.y+Math.sin(i*1.8)*43,85,207);
            ray({x,y:46},Math.PI/2,y-46-27,13,i*.22,.45);
            ray({x,y:241},-Math.PI/2,241-y-27,13,i*.22,.45);
          }
          hint="Run through the gap in the snow tide";break}
        case 5:
          for(let i=0;i<4;i++)salvo(B,a+turn*(i-1.5)*.24,4,1.45,160,i*.32);
          wave(B,24,114,.37,.93,7);hint="Circle behind and dash through the wave";break;
      }break;
    case "tusk":
      switch(n){
        case 0: hop(B,arenaPoint(P.x,P.y),0,40);wave(P,35,90,.36,.5);
          hint="Leave the landing zone and dash through the aftershock";break;
        case 1: whirl(B,84,0,.49,27);nova(B,34,.62);
          hint="Move inside the mace swing, then back out";break;
        case 2: {
          const T=target(a,78);rush(B,T,0,21,.35);
          for(const k of [-1,1])ray(offsetPoint(B,a+k*Math.PI/2,32),a,gap+64,10,.52,.29);
          hint="Dodge sideways, then return between the tusks";break}
        case 3:
          for(const k of [-1,0,1])trace(B,offsetPoint(B,a+k*.63,158),5,19,.18*Math.abs(k),.13);
          hint="Run between cracks in the ice";break;
        case 4:
          wave(B,14,235,0,1.1,12);wave(B,235,18,1.21,1.02,12);
          hint="Time another dash for the returning wave";break;
        case 5:
          mark("flail",B,0,1.55,19,{theta:a,r:clamp(gap,48,106),w:23,sweep:turn*TAU*1.12});
          hint="Step inside the mace’s orbit";break;
      }break;
    case "ronin":
      switch(n){
        case 0:{
          const T=target(a,73);rush(B,T,0,12,.22);cut(P,a,120,10,.57);
          hint="Leave the blade’s path. The shadow strikes again";break}
        case 1:
          for(const k of [-1,1])mark("blade",B,0,1.17,14,{to:target(a,66),bend:k*48,w:12});
          hint="Both blades arc out and return";break;
        case 2: cut(P,a+.78,121,13);cut(P,a-.78,121,13,.49);
          hint="Dodge the two diagonal slashes in turn";break;
        case 3:
          for(let i=0;i<6;i++)ray(P,a+i*TAU/6,160,9,0,1.24,turn*1.1,15);
          hint="Follow the spin between the six blades";break;
        case 4:{
          let o=B;
          for(let i=0;i<3;i++){
            const t=target(a+i*2.74,94);
            rush(o,t,i*.54,15,.24);o=t;
          }
          hint="Dodge three changes of direction";break}
        case 5:
          orbit(P,57,6,(o,i)=>nova(o,26,i*.12));nova(P,39,.84,20);
          hint="Wait for the first petal to explode, then escape";break;
      }break;
    case "salamander":
      switch(n){
        case 0: ray(B,a-turn*1.16,94,19,0,.74,turn*3.75);
          hint="Back off or dash against the tail sweep";break;
        case 1: nova(P,31);orbit(P,58,4,(o,i)=>nova(o,27,.37+i*.14,14,.51));
          hint="Leave the center and weave between lava pools";break;
        case 2:
          mark("cone",B,0,.68,16,{theta:a,len:161,spread:.46});
          hint="Hug the flank to avoid the flames";break;
        case 3:
          for(const k of [-1,1])ray(B,a+k*.83,184,15,0,1.3,-k*1.18,17);
          hint="Two streams of fire close in and swap sides";break;
        case 4:
          for(const [i,o]of [P,target(a+1.57,71),target(a-1.57,71)].entries()){
            nova(o,29,i*.41,16,.68);salvo(o,a+i*.42,5,TAU,112,i*.41+.21);
          }
          hint="Keep away from the three craters";break;
        case 5:
          for(let i=0;i<4;i++)mark("boulder",{x:i%2?420:30,y:clamp(P.y+[0,36,-36,0][i],68,215)},i*.39,1.25,19,
            {to:{x:i%2?30:420,y:clamp(P.y+[0,-36,36,0][i],68,215)},w:20});
          hint="Move vertically to dodge rocks from both sides";break;
      }break;
    case "reaper":
      switch(n){
        case 0: pull(B,54,-charge,.86);whirl(B,68);hint="Run against the scythe’s pull";break;
        case 1: ray(B,a-turn*.95,137,16,0,.62,turn*2.31);
          hint="Dash through the scythe or slip behind";break;
        case 2: nova(P,34,0,15,.37);wave(P,30,99,.46,.7,7);
          hint="Dodge the mark and cross the death ring";break;
        case 3: wave(P,100,13,0,.85,10);wave(P,12,129,.93,.83,10);
          pull(P,36,.55,.92);hint="Watch for the soul ring to reverse";break;
        case 4:
          for(const k of [-1,1]){
            const o=target(a+k*1.57,83);
            const e=ray(o,toward(o,P)-k*.93,153,13,0,1.14,k*2.15);
            e.mirror=true;
          }
          hint="Avoid where the two reapers cross";break;
        case 5:{
          const T=target(a,40);hop(B,T,0,31);pull(T,51,.04,.81);
          whirl(T,131,.82,.48,32);hint="Dodge the landing, then stay at the Reaper’s feet";break}
      }break;
    case "weaver":
      switch(n){
        case 0: cut(P,a+1.57,102,9);salvo(B,a,3,.95,137,.22);
          hint="Avoid the thread and three poison darts";break;
        case 1: hop(B,arenaPoint(P.x,P.y),0,36);salvo(P,a,6,TAU,132,.32);
          hint="Leave the pounce zone before spikes fire";break;
        case 2: orbit(P,43,3,(o,i)=>nova(o,31,i*.29,13,.59));
          hint="Escape between the nests";break;
        case 3:
          for(let j=-1;j<=1;j++){
            cut({x:P.x+j*64,y:P.y},Math.PI/2,201,8,0);
            cut({x:P.x,y:P.y+j*53},0,414,8,.59);
          }
          hint="Vertical webs first, then horizontal";break;
        case 4:
          orbit(P,78,5,(o,i)=>mark("spider",o,0,.87,13,{to:P,w:14}));
          nova(P,40,.85,17,.8);hint="Escape the cocoon before the spiders close in";break;
        case 5:
          for(let i=0;i<5;i++){
            const o={x:i%2?398:52,y:70+35*i};
            const e=mark("spider",o,i*.24,1.04,15,{to:offsetPoint(o,toward(o,P),distance(o,P)+90),w:13});
            e.trail=true;
          }
          hint="Move once the swarm locks on";break;
      }break;
  }
  // A single beat may launch an entire fan. Group adjacent hits so a
  // multishot volley doesn't restart the attack pose every render frame.
  s.beats=s.events.filter(e=>e.type!=="jump"&&e.type!=="pull").sort((u,v)=>u.at-v.at)
    .reduce((out,e)=>{if(!out.length||e.at-out.at(-1).at>.135)out.push(e);return out},[]);
  status((second?d.spells:d.first)[spell]+" · "+hint);
  sound([590,243,410][room.biome%3],charge,.05,"triangle",100);
}

// The angular and projectile paths are shared by preview, contact and VFX.
function pathPoint(e,p){
  switch(e.type){
    case "flail":return offsetPoint(e,e.theta+e.sweep*p,e.r);
    case "beam":return offsetPoint(e,e.theta+e.sweep*p,e.len);
    case "blade":{
      const f=Math.sin(Math.PI*p),t=Math.atan2(e.to.y-e.y,e.to.x-e.x);
      const u=e.bend*Math.sin(TAU*p);
      return {x:lerp(e.x,e.to.x,f)+Math.sin(t)*u,y:lerp(e.y,e.to.y,f)-Math.cos(t)*u};
    }
    default:return {x:lerp(e.x,e.to.x,p),y:lerp(e.y,e.to.y,p)};
  }
}
function routineContact(e,p,target,prev=p){
  const dx=target.x-e.x,dy=target.y-e.y,r=Math.hypot(dx,dy/.76);
  switch(e.type){
    case "nova":return r<=e.r;
    case "whirl":return r<=e.r&&r>=e.inner;
    case "ring":return Math.abs(r-lerp(e.r,e.to,p))<=e.w;
    case "cone":return Math.hypot(dx,dy)<=e.len&&Math.cos(Math.atan2(dy,dx)-e.theta)>=Math.cos(e.spread);
    case "beam":{
      const pt=pathPoint(e,p);
      return segmentDistance(target,e.x,e.y,pt.x,pt.y)<=e.w;
    }
    case "jump":case "pull":case "salvo":return false;
    default:{
      const o=pathPoint(e,prev),v=pathPoint(e,p);
      return segmentDistance(target,o.x,o.y,v.x,v.y)<=e.w;
    }
  }
}
function routinePose(b,s,d){
  s.pose=null;s.reach=s.rise=0;
  if(s.age<s.charge)return;
  let beat,next;
  for(const e of s.beats){
    if(e.at>s.age){next=e;break}
    beat=e;
  }
  if(!beat)return;
  const time=s.age-beat.at,p=unit(time/beat.life);
  const sweep=beat.type==="flail"||beat.type==="whirl"||beat.sweep;
  const holds=beat.type==="cone"||beat.type==="beam"||beat.type==="ring";
  const gap=next?next.at-s.age:Infinity;
  const flight=beat.type==="rush";
  const span=flight?beat.life:Math.min(.44,Math.max(.28,beat.life+.09));
  if(d.key==="salamander"&&b.phase===2&&s.spell===0&&p<1){
    // Both heads remain visible during the double breath. Brace against
    // each exhale, then raise both necks as the streams die away.
    s.pose=19;
    const pulse=Math.sin(p*TAU*1.5)**2;
    s.reach=6-3.6*pulse;
    s.rise=1.8+2.6*pulse;
  }else if(sweep&&p<1){
    const arc=(beat.type==="flail"?p*2:p)%1;
    s.pose=sampleEnemy([20,.16,8,.48,20,.68,7,.85,19],arc);
    s.reach=4*Math.sin(arc*TAU);s.rise=1.9*Math.sin(arc*Math.PI);
  }else if(holds&&p<1){
    s.pose=sampleEnemy([8,.22,20,.38,8,.68,20,.84,8],p);
    s.reach=3+2*Math.cos(p*TAU*2);
    s.rise=(d.key==="yuki"||d.key==="reaper"?5:2)*Math.sin(p*Math.PI);
  }else if(gap<.16&&time>.09){
    s.pose=gap<.047?20:gap<.112?7:19;
    s.reach=-3*Math.sin(gap/.16*Math.PI);
  }else{
    const f=unit((time-(holds||sweep?beat.life:0))/span);
    s.pose=sampleEnemy([8,.28,20,.52,19,.74,17,.93,6],f);
    s.reach=5*(1-ramp(f,.14,.72))-1.4*Math.sin(Math.PI*ramp(f,.58,1));
    s.rise=d.key==="yuki"?3*Math.sin(Math.PI*f):0;
    if(f===1&&gap>.24)s.rise=1.2*Math.sin((time-span)*6)**2;
  }
}
function tickRoutine(b,dt){
  const s=b.spellCast,d=lordOf(b);
  s.age+=dt;s.air=0;
  routinePose(b,s,d);
  b.windup=Math.max(0,s.charge-s.age);
  if(!b.windup&&!s.released){s.released=true;bossVfx.release(b)}
  if(!b.windup){
    b.swingTime=s.end-s.charge;
    b.anim=Math.max(0,s.end-s.age);
  }
  for(const e of s.events){
    const t=s.age-e.at;
    if(e.follow&&t < -e.warn){e.x=player.x;e.y=player.y}
    if(t<0||t-dt>=e.life)continue;
    const p=unit(t/e.life);
    if(t>=e.life&&!e.settled){bossVfx.settle(b,e);e.settled=true}
    if(e.type==="pull"){
      const gap=distance(player,e);
      if(player.dashTime<=0&&gap>4){
        const [u,v]=norm(e.x-player.x,e.y-player.y);
        position(player,player.x+dt*u*e.power,player.y+dt*v*e.power);
      }
      continue;
    }
    if(e.type==="jump"||e.type==="rush"){
      const dest=pathPoint(e,p);
      const lastX=b.x,lastY=b.y;
      position(b,dest.x,dest.y);
      if(e.type==="rush"){
        e.bodyContact=segmentDistance(player,lastX,lastY,b.x,b.y)<e.w&&clearLine(room,b.x,b.y,player.x,player.y);
      }
      [b.fx,b.fy]=norm(e.to.x-e.x,e.to.y-e.y);
      if(Math.abs(e.to.x-e.x)>1)b.face=Math.sign(e.to.x-e.x);
      s.reach=s.rise=0;
      if(e.type==="jump"){
        s.air=Math.sin(p*Math.PI)*34;s.pose=sampleEnemy([19,.14,17,.31,7,.62,20,.83,8],p);continue;
      }
      s.pose=sampleEnemy([19,.12,16,.33,20,.59,8,.88,18],p);
      s.rise=2.5*Math.sin(p*Math.PI);
      if(!motionReduced)burst(b.x,b.y-8,d.ink,2,54);
    }
    if(!e.fired){
      e.fired=true;
      bossVfx.afterBeat(b,e);
      if(e.type==="salvo")fan(e.x,e.y,e.theta,e.count,e.spread,e.speed,regions[room.biome].element);
      if(e.type==="nova"){
        burst(e.x,e.y,d.ink,8,51);shake=Math.max(shake,.085);
      }
      // Treat simultaneous parallel beams as a single accent.
      if(s.lastBeat==null||s.age-s.lastBeat>.12){
        s.lastBeat=s.age;
        if(e.type==="nova"||e.type==="whirl")heavySound(true,.54);
        else sound([735,220,376][room.biome%3],.25,.062,"triangle",67);
      }
    }
    if(!e.hp||e.spent||!(e.type==="rush"?e.bodyContact:routineContact(e,p,player,unit((t-dt)/e.life)))||(player.invulnerable>0&&player.dashTime<=0))continue;
    const before=player.hp;
    e.spent=true;
    damagePlayer(e.hp,e.x,e.y);
    if(player.hp<before&&(room.biome===0||d.key==="weaver"))player.slow=.54;
  }
  if(s.age>=s.end){
    b.anim=b.windup=0;b.cast=b.spellCast=null;
    b.recovering=training?.69:b.phase===2?.4:.53;
  }
}
// Footwork between casts is specific to the weapon. A caster tries to
// recover its range, a duelist circles, a heavy moves in for the next hit.
function rivalFootwork(b,gap,dt){
  const key=lordOf(b).key,sign=b.pattern%2?1:-1;
  let forward=0,side=0;
  switch(key){
    case "elder":forward=gap>50?63:-18;side=sign*21;break;
    case "abyss":forward=gap>91?75:gap<47?-45:0;side=-sign*68;break;
    case "pharaoh":forward=gap>138?62:gap<86?-75:0;side=sign*37;break;
    case "clockwork":forward=gap>40?88:-22;break;
    case "priestess":forward=gap>103?57:gap<43?-41:0;side=sign*101;break;
    case "lunar":forward=gap>91?64:gap<78?-59:0;side=-sign*61;break;
    case "yuki":forward=gap<83?-72:gap>145?61:0;side=sign*54;break;
    case "tusk":forward=gap>33?83:gap<18?-34:0;break;
    case "ronin":forward=gap>56?78:gap<32?-41:0;side=sign*93;break;
    case "salamander":forward=gap>87?71:gap<46?-40:0;side=sign*26;break;
    case "reaper":forward=gap>65?79:gap<27?-39:0;side=-sign*48;break;
    default:{const d=lordOf(b);forward=gap>d.range+10?75:gap<d.range-11?-58:0;side=sign*d.side;break}
    case "weaver":forward=gap<75?-65:gap>142?66:0;side=-sign*83;break;
  }
  const x=b.x,y=b.y,step=dt*(b.phase===2?1.13:1);
  position(b,x+(forward*b.fx-side*b.fy)*step,y+(forward*b.fy+side*b.fx)*step);
  const moved=Math.hypot(b.x-x,b.y-y);
  b.moving=moved>.02;
  if(b.moving)actorStep(b,moved,forward<0);
}
