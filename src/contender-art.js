// Every script schedules its own geometry in the same attack clock that
// drives the warning, body poses and damage. A late event can follow the
// player until its warning starts, never afterwards.
function contenderArt(d,n,{a,B,P,turn,charge,gap,mark,nova,wave,ray,cut,salvo,whirl,hop,rush,pull,trace,target,orbit,toward}){
  const pi=Math.PI,right=pi/2,center={x:225,y:145};
  const track=e=>{e.follow=true;return e};
  const disc=(o,to,bend,delay=0,w=12,time=1.12)=>mark("blade",o,delay,time,16,{to,bend,w});
  const orb=(o,to,w,delay=0,time=1.16)=>mark("boulder",o,delay,time,16,{to,w});
  const spin=(o,r,t=0,period=1.4,start=a,arc=turn*TAU,w=18)=>mark("flail",o,t,period,16,{theta:start,r,w,sweep:arc});
  const cone=(o,theta,spread,t=0,life=.56)=>mark("cone",o,t,life,15,{theta,len:152,spread});
  const pool=(o,t=0,r=24,life=.94)=>nova(o,r,t,13,life);
  const opposite=k=>target(a+k*right,70);
  const fork=(count,cb)=>{for(let j=0;j<count;j++)cb(j,j-(count-1)/2)};
  const twins=cb=>{for(const k of [-1,1])cb(k)};
  const T=arenaPoint(P.x,P.y);
  switch(d.key){
    case "abbot":
      switch(n){
        case 0:ray(B,a-1.34*turn,119,11,0,.56,turn*2.92);ray(B,a,166,9,.83);return "Slip past the staff, then dodge the thrust";
        case 1:{const u=target(a,64);rush(B,u,0,17,.28);wave(u,18,95,.39,.57);return "Dodge the charge, then dash through the wave"; }
        case 2:fork(5,j=>orb(B,target(a+(j-2)*.38,82),11,j*.18,.8));return "Beads split behind you";
        case 3:twins(k=>nova(opposite(k),36,k<0?0:.36));nova(P,40,.69);track(nova(P,31,1.42,18));return "Left, right, center, then a tracking punch";
        case 4:whirl(B,135,0,.46,46);pull(B,56,-charge,1.44);wave(B,24,159,.54,.94);return "Get close to the Arhat, then dash out";
        case 5:fork(4,j=>{const o=target(j*right,124);ray(o,toward(o,P),151,13,j*.32,.27).mirror=true});hop(B,T,1.56,43);return "Four fists hit the center before the abbot lands";
      }break;
    case "corsair":
      switch(n){
        case 0:disc(B,target(a,54),18);pull(B,74,.31,.87);whirl(B,52,1.14);return "Run diagonally as the anchor returns";
        case 1:trace(B,target(a,58),5,17,0,.16);track(pool(P,1.34,33));return "Leave the ink trail and dodge the last pool";
        case 2:twins(k=>salvo(B,a+k*.98,5,1.33,164,k<0?.31:0));rush(B,target(a,60),.61);return "Both sides fire before the ship charges";
        case 3:orbit(P,97,8,(o,j)=>ray(o,toward(o,P),97,13,(j%2)*.64,.36));wave(P,24,121,1.12,.8);return "Weave through two waves of tentacles";
        case 4:pull(P,62,-charge,2);wave(P,154,33,0,1.16,14);salvo(P,a,9,TAU,113,.81);nova(P,41,1.28);return "Cross the pull ring before the ink erupts";
        case 5:fork(4,j=>{const o={x:j%2?408:42,y:70+j*44};salvo(o,toward(o,P),3,.56,144,j*.33);orb(o,P,16,j*.33,.86)});return "Avoid cluster shots from both sides";
      }break;
    case "cobra":
      switch(n){
        case 0:salvo(B,a,3,.61,158);pool(P,.37);return "Venom lingers after the first volley";
        case 1:spin(B,clamp(gap,49,96),0,1.09,a+pi,turn*TAU,20);pull(B,32,.22,.71);return "Stay inside the tail sweep";
        case 2:twins(k=>disc(B,target(a+k*.68,73),46*k));salvo(B,a,3,.72,176,.53);return "Dodge curved scales, then the center beam";
        case 3:fork(3,(j,k)=>{const o=offsetPoint(B,a+right,k*26);cone(o,a+k*.73,.29,k?0:.65,.58)});return "Dodge the outer heads, then the middle one";
        case 4:hop(B,opposite(turn),0,31);pool(B,.24,47,1.48);track(pool(P,.94,33));track(pool(P,1.68,33));return "Avoid the shed skin and both venom marks";
        case 5:fork(5,j=>{const o=target(a+j*TAU/5,112);orb(o,P,14,j*.18,.78);salvo(o,toward(o,P),2,.88,130,j*.18+.34)});return "Pass the fangs before the ring closes";
      }break;
    case "chemist":
      switch(n){
        case 0:cone(B,a,.58,0,.95);pool(target(a,-20),.71);return "Escape the spray and lingering gas";
        case 1:pool(P,0,29);track(pool(P,.71,28));track(pool(P,1.42,24));return "Each of the three acid flasks takes fresh aim";
        case 2:fork(5,(j,k)=>pool(target(a+right,k*41),.19*j,26,.61));return "Run across the line of breaking flasks";
        case 3:twins(k=>{const o=opposite(k);pool(o,.26,41,1.13);salvo(o,toward(o,P),3,.96,138,.85)});rush(B,target(a,77),0,19,.34);return "Dodge the rush, then the sludge on both sides";
        case 4:wave(B,18,173,0,1.07,10);orbit(B,82,6,(o,j)=>pool(o,.43+.13*j,29,1.22));whirl(B,45,1.34);return "Cross the wave and slip between the six flasks";
        case 5:fork(4,(j,k)=>{const u={x:clamp(P.x+k*62,51,400),y:48};ray(u,right,202,11,j*.24,.31);pool({x:u.x,y:P.y},j*.24+.34,27,.91)});track(nova(P,31,1.85));return "Cross the rain and watch for the last flask";
      }break;
    case "samurai":
      switch(n){
        case 0:cut(P,a,216,9,.21);rush(B,target(a,97),.22,13,.16);return "Wait for the draw, then dodge sideways";
        case 1:cut(P,a+right,97,13);cut(P,a+right,152,10,.81);return "Wait before stepping back into a slash";
        case 2:whirl(B,87,0,.28,31);twins(k=>disc(B,target(a+k*.53,91),k*22,.35));return "Move inside the spin and dodge the returning blade";
        case 3:twins(k=>{const o=opposite(k);ray(o,toward(o,P)-k*.96,128,12,k<0?0:.4,.65,1.96*k).mirror=true});cut(P,a,187,12,1.21);return "Dodge the shadows, then clear the middle";
        case 4:{const u=target(a,89);rush(B,u,0,14,.24);trace(B,u,6,17,.32,.14);rush(u,B,1.25,15,.23);return "The sword returns after six blood trails"; }
        case 5:fork(5,(j,k)=>cut(P,a+pi*k/5,213,8,j*.255));track(nova(P,40,1.74,20));return "Leave the center of the five cuts";
      }break;
    case "rabbit":
      switch(n){
        case 0:hop(B,T,0,31);nova(P,56,.74);return "The second hammer slam hits a wider area";
        case 1:{const o=opposite(turn);hop(B,o,0,30);hop(o,T,.58,38);return "The first hop is a feint. The second targets you"; }
        case 2:wave(B,15,141,0,.76);wave(B,140,34,.79,.64);salvo(B,a,3,.81,145,1.17);return "Dodge the returning ring and three jade shards";
        case 3:{const u=opposite(1),v=opposite(-1);hop(B,u,0,39);hop(u,v,.59,43);hop(v,T,1.23,53);wave(T,35,125,1.39,.66);return "The hammer hits both sides, then the center"; }
        case 4:fork(4,(j,k)=>{const x=clamp(P.x+k*55,45,404);ray({x,y:j%2?235:49},j%2?-right:right,137,12,j*.24,.63)});whirl(T,64,1.41,.44,28);return "Slip through the gate into the moon’s center";
        case 5:disc(B,target(a,73),69*turn,0,21,1.57);nova(target(a,73),42,.82);wave(B,30,149,1.63,.72);return "Avoid the mallet and its return wave";
      }break;
    case "spore":
      switch(n){
        case 0:orbit(P,51,3,(o,j)=>{pool(o,.36*j,24);salvo(o,toward(o,P),3,1,110,.36*j+.27)});return "Leave the triangle before the spores burst";
        case 1:cone(B,a,.82);salvo(B,a,6,2.2,96,.67);return "Slip behind her as the spores spread";
        case 2:nova(P,24);wave(P,26,75,.18,.69,12);track(pool(P,1.18,20));return "The next mushroom grows where you stood";
        case 3:orbit(center,91,7,(o,j)=>{pool(o,j*.22,34,1.34);salvo(o,toward(o,center),2,.67,122,j*.22+.42)});return "Take the first gap through the garden";
        case 4:fork(4,j=>track(pool(P,j*.61,26-j*2,1.49)));return "Cluster the mushrooms to leave an escape route";
        case 5:pull(B,42,-charge,2);orbit(B,81,4,(o,j)=>salvo(o,toward(o,B),5,1.49,168,j*.19));whirl(B,79,1.2,.62);return "Resist the pull before the harvest";
      }break;
    case "citadel":
      switch(n){
        case 0:whirl(B,64,0,.82);salvo(B,a,8,TAU,137,.67);return "Move away from the shell before spikes fire";
        case 1:orb(B,target(a,46),19,0,.68);nova(target(a,46),48,.68);pull(target(a,46),40,.34,.54);return "Stay clear of the anchor drop";
        case 2:{const o=target(a,46);rush(B,o,0,23,.54);cone(o,toward(o,P),.87,.74,.38);return "Dash past the shield and get behind him"; }
        case 3:fork(3,j=>twins(k=>{const o=offsetPoint(B,a+right,29*k);orb(o,target(a+k*.5,73),14,j*.51,.71);salvo(o,a+.25*k,2,.64,134,j*.51+.16)}));return "Find gaps in three cannon volleys";
        case 4:fork(6,j=>{const x=50+68*j,v=j%2?145:100;ray({x,y:48},right,v-48,19,.19*j,.81);ray({x,y:240},-right,194-v,19,.19*j,.81)});wave(B,28,193,1.09,.92);return "Thread the coral and dash through the wave";
        case 5:fork(3,j=>{const o={x:67+j*157,y:j===1?214:74};ray(o,toward(o,P),245,18,j*.58,.35).mirror=true;salvo(o,toward(o,P),5,1.7,133,j*.58+.36)});return "Avoid three forts and their spreading shots";
      }break;
    case "djinn":
      switch(n){
        case 0:pull(B,-87,0,.73);salvo(B,a,5,1.12,163);wave(B,49,140,.44,.58);return "Dash into the wind to fight the push";
        case 1:pull(P,57,-charge,1.4);spin(P,49,0,1.31);nova(P,31,1.18);return "Avoid the eye and the orbiting blades";
        case 2:fork(3,j=>salvo(B,a+turn*j*.31,5,1.56,122+j*21,j*.37));return "Three waves of sand turn sideways";
        case 3:fork(4,j=>{const o=target(j*right,82);disc(o,target((j+2)*right,32),turn*31,j*.27,13,.97)});return "Avoid where the four curved blades cross";
        case 4:pull(center,89,-charge,1.51);wave(center,138,26,0,.74);pull(center,-111,.74,1.27);wave(center,27,198,.78,1.24);return "Turn when the whirlwind reverses";
        case 5:fork(3,j=>{const o=target(a+j*TAU/3,99);ray(o,toward(o,P)-.53,159,9,j*.39,.7,1.2).mirror=true;salvo(o,toward(o,P),4,1.2,129,j*.39+.48)});track(nova(P,41,1.98));return "Dodge the illusion and dash away from the lamp";
      }break;
    case "doll":
      switch(n){
        case 0:spin(B,62,0,1.25,a,turn*TAU,12);spin(B,62,0,1.25,a+pi,turn*TAU,12);wave(B,25,73,1.15,.45);return "Slip between the dancing arms";
        case 1:twins(k=>{const o=opposite(k);ray(o,toward(o,T)-k*.52,157,8,0,.55,k*1.04)});nova(T,22,.57);return "Avoid where the shears cross";
        case 2:fork(3,(j,v)=>salvo(B,a+v*.22,3,.23,205,j*.23));return "Run sideways to dodge three needle volleys";
        case 3:fork(4,j=>{const o=target(j*right+.54,105);disc(o,target(j*right+.54+pi,105),0,j*.19,10,.68)});track(nova(P,29,1.47));return "Dodge four snips and the final thrust";
        case 4:{const o=arenaPoint(450-B.x,290-B.y);ray(o,toward(o,T),201,10,0,.39).mirror=true;ray(B,a,201,10,.33,.39);twins(k=>disc(k>0?B:o,k<0?B:o,45,.76));return "Stand off center and weave between the shears";}
        case 5:fork(3,j=>{const x=89+136*j;ray({x,y:49},right,206,11,.21*j,.57)});twins(k=>ray({x:37,y:145+49*k},0,373,9,.89,.61));hop(B,P,1.54,49);return "Dodge vertical wires, horizontal wires, then the landing";
      }break;
    case "drummer":
      switch(n){
        case 0:wave(B,22,161,0,1.02);wave(B,22,161,.58,.83);return "Dash through both beats";
        case 1:fork(4,j=>track(nova(P,29,j*.44)));return "Keep moving through all four beats";
        case 2:hop(B,T,.45,52);salvo(T,a,9,5.8,116,.56);return "Dodge the stomp and weave through the shots";
        case 3:fork(9,j=>nova({x:92+133*(j%3),y:75+70*Math.floor(j/3)},36,(j%3)*.31+Math.floor(j/3)*.28));wave(B,24,198,1.33,.82);return "Cross the nine drums diagonally";
        case 4:wave(B,22,178,0,1.39);wave(B,22,175,.42,.53);track(nova(P,39,1.33));wave(B,176,23,1.45,.47);return "Fast beats overtake slow ones. Watch for echoes";
        case 5:fork(3,j=>{const o=target(a+TAU*j/3,85);nova(o,35,j*.37);ray(o,toward(o,P),172,10,j*.37+.24,.46)});track(nova(P,48,1.79));return "Leave the center and dodge three red lines";
      }break;
    case "umbra":
      switch(n){
        case 0:pull(P,119,-charge,1.14);nova(P,39,.44);wave(P,22,119,.61,.61);return "Dash out of the gravity well";
        case 1:twins(k=>{const o=opposite(k);orb(o,T,24,k>0?.45:0,.39);nova(T,32,k>0?.84:.39)});return "Dodge both flanking fists";
        case 2:spin(B,52,0,1.37,a,turn*TAU);spin(B,93,0,1.37,a+pi,-turn*TAU);return "Stay between the opposing orbits";
        case 3:pull(center,88,-charge,1.76);wave(center,185,51,0,1.13);pool(center,.03,31,1.37);wave(center,48,190,1.25,.74);return "Dash through the dark sun’s shrinking rim";
        case 4:twins(k=>{const o=opposite(k);spin(o,44,0,1.41,a,turn*k*TAU);pull(o,95,k>0?.6:-charge,.81);nova(o,33,k>0?1.41:.6)});return "Avoid two alternating gravity wells";
        case 5:fork(5,j=>{const o=target(a+j*TAU/5,113);orb(o,T,20,j*.17,.84);nova(o,27,j*.17)});pull(T,120,0,1.54);nova(T,64,1.56);wave(T,52,203,1.68,.76);return "Leave the focal point and dodge the blast wave";
      }break;
  }
}

