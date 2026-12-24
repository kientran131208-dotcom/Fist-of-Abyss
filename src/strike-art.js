// Each action is anticipation, contact, follow-through. Coordinates in atlas
// space: pivot at the floor, lead and rear hand, contact point if not the fist.
// A null hand means it is hidden behind the body, or holding the gourd.
const strikeSockets=[
 [
  [134,238,185,101,131,119],[389,238,411,104,0,0,459,99],[654,238,700,102,655,120],
  [893,238,917,100,883,122],[1145,238,1164,97,1118,114,1276,95],[1420,238,1471,109,1448,113],
  [134,490,159,294,137,289],[382,473,448,344,0,0,439,365],[642,491,650,485,676,438],
  [891,491,964,366,838,389],[1143,433,1176,330,1124,344,1259,309],[1414,492,1444,484,0,0]
 ],[
  [142,727,0,0,42,674],[377,727,478,688,334,617],[627,728,702,618,612,612],
  [879,725,938,621,806,718],[1136,725,0,0,1044,718,1277,663],[1392,727,1491,668,1419,652],
  [115,999,213,986,140,938],[370,999,462,806,301,917],[632,999,672,790,605,790],
  [901,999,0,0,808,916],[1152,998,0,0,1075,937],[1399,998,1495,891,1309,884]
 ],[
  [135,234,179,140,102,145],[382,233,494,107,349,144],[648,233,695,144,607,144],
  [889,233,951,132,892,123],[1155,234,0,0,1111,118,1215,110],[1411,232,0,0,1368,134],
  [121,493,203,351,90,357],[395,493,431,427,344,431,455,490],[641,493,706,356,599,366],
  [887,492,918,359,868,357],[1150,493,1253,350,1218,350],[1416,490,1445,372,1398,369]
 ],[
  [142,738,195,731,75,657],[379,737,502,638,335,649],[638,738,0,0,605,629],
  [897,737,966,658,864,658],[1155,737,0,0,1058,640,1273,596],[1401,738,1471,732,1381,652],
  [126,953,0,0,51,868],[380,989,0,0,291,833,478,982],[630,1003,654,997,0,0],
  [909,1003,910,862,0,0],[1155,1003,1159,858,0,0],[1404,1002,1471,873,1427,875]
 ],[
  [132,239,201,147,48,130],[377,239,481,101,321,151],[643,239,688,135,642,131],
  [911,239,956,74,932,84],[1160,239,1199,189,1182,196],[1414,239,1474,233,1444,234],
  [118,498,205,431,125,493],[391,498,453,285,325,412],[656,498,705,374,582,405],
  [902,498,932,363,905,361],[1153,497,1239,341,1070,357],[1408,498,1492,393,1359,395]
 ],[
  [122,752,117,747,0,0],[380,752,420,538,356,619],[626,716,687,586,593,629],
  [889,722,948,614,892,612],[1144,694,1182,614,1078,628,1263,618],[1411,730,1460,611,1411,616],
  [128,1001,0,0,70,899],[373,998,429,916,337,866,450,981],[624,1002,646,998,0,0],
  [885,1002,946,943,900,946],[1148,1002,1212,797,1080,799],[1400,1001,1507,856,1475,857]
 ]
];
const strikeFrames=[];
function loadStrikes(){
  for(const [id,entries] of strikeSockets.entries()){
    const sheet=$("#dojokata"+"ABC"[id>>1]);
    const scale=[.219,.214,.244,.211,.219,.209][id];
    const cut=[228,216,155][id>>1];
    strikeFrames.push(entries.map(([pivot,floor,x1,y1,x2,y2,hx=x1,hy=y1],i)=>{
      const row=(id%2)*2+Math.floor(i/6),col=i%6;
      const x=col*256,y=row*256;
      const cell=[x,y,x+256,y+256,pivot,x1,y1,x2,y2];
      const pose=poseTexture(sheet,id,i,cell,floor,scale,cut);
      pose.name="art"+id+"."+i;
      pose.martial=true;
      pose.contact={x:(hx-pivot)*scale,y:(hy-floor)*scale+pose.adjust};
      pose.left=x1?pose.left:null;
      pose.right=x2?pose.right:null;
      return pose;
    }));
  }
}
function techniquePose(id,frame,sign,side,drive=0,lift=0,tilt=0){
  return {pose:strikeFrames[id][frame],mirror:sign<0,side,dx:sign,dy:0,punch:false,dash:false,drive,lift,tilt};
}
// Each row is a move in that fighter's repertoire. The contact drawing
// stays authoritative for both hit detection and the attached effect.
// Keys: load, chamber, extend, recover, return. Fast attacks skip load.
const attackKeys=[];
function prepareAttackKeys(){
  for(let id=0;id<6;id++){
    const a=strikeFrames[id],b=transitionFrames[id],g=stepFrames[id];
    const paths=[
      ()=>[ // elbow, round kick, jumping knee, spinning kick
        [g[4],a[0],b[0],a[2],g[4]], [b[2],a[3],b[3],b[3],a[5]],
        [g[3],a[6],b[4],b[4],a[8]], [a[9],b[4],b[3],b[3],a[11]]
      ],()=>[
        [b[0],a[0],b[1],b[1],a[2]], [b[2],a[3],b[3],b[3],a[5]],
        [b[4],a[6],b[5],a[8],b[0]]
      ],()=>[
        [g[4],b[0],g[5],b[1],a[2]], [b[2],a[3],b[3],a[5],b[2]],
        [b[2],a[6],b[4],b[5],a[8]], [g[3],a[9],b[1],a[11],a[2]]
      ],()=>[
        [g[3],b[0],a[0],b[1],a[2]], [a[3],b[2],b[3],b[3],a[5]],
        [a[6],b[4],b[5],a[8],b[0]]
      ],()=>[
        [g[4],b[0],a[0],b[1],a[2]], [g[3],a[3],b[2],b[3],a[5]],
        [g[3],b[4],a[6],b[5],a[8]]
      ],()=>[
        [b[0],a[0],b[1],a[2],b[2]], [b[2],a[3],b[3],b[3],a[5]],
        [b[2],a[6],b[4],b[5],a[8]]
      ]
    ];
    attackKeys.push(paths[id]());
  }
}
function chamber(id,move,t,delay){
  const keys=attackKeys[id][move];
  if(delay>.092&&t<.29)return keys[0];
  return keys[t<(delay>.092?.69:.54)?1:2];
}
function withdraw(id,move,t){
  return attackKeys[id][move][t<.43?3:4];
}
// Short preparatory step, weight transfer, the authored point of impact,
// then a withdrawal into guard. All durations use the combat clock so hit
// stop, buffered inputs and the on-screen limb stay in step.
function strikePose(id,h,pre,t,walking=false,air=false){
  const {move,sign,side,dx,dy}=h,profile=schools[id].attacks[move];
  const start=move*3,frames=stepFrames[id];
  const rising=profile.lift&&!air?profile.lift:0;
  const fist=profile.fist;
  const hold=profile.stay*.78,settle=.84;
  let pose,drive,lift;
  if(pre){
    const release=ramp(t,.31,1);
    const load=Math.sin(Math.PI*ramp(t,0,.83));
    pose=chamber(id,move,t,h.delay);
    drive=h.drive*.79*release-(id===2?2:1)*load;
    lift=rising*.67*release;
  }else{
    if(walking&&t>=hold+.2&&!rising)return;
    const recoil=ramp(t,profile.stay*.65,.96);
    pose=t<hold?strikeFrames[id][start+1]:withdraw(id,move,phase(t,hold,settle));
    if(!air&&t>=settle)pose=frames[3];
    drive=(1-recoil)*h.drive+Math.sin(Math.PI*unit(t/profile.stay))*.85;
    lift=rising*(.67+.33*ramp(t,0,.21))*(1-ramp(t,.22,settle));
  }
  return {pose,mirror:sign<0,side,dx,dy,drive,lift,tilt:0,
    reachHand:fist&&(pre||t<settle),punch:fist&&!pre&&t<hold};
}
function formPose(a){
  if(a.active)return specialPose(a.active);
  if(a===player&&duetFighting.get())return duetFighting.pose();
  const h=a.form.wind||a.form.anim;
  if(!h||a.pursuit||a.dashTime)return;
  const pre=!!a.form.wind;
  const t=pre?unit(1-h.time/h.delay):unit(h.age/h.duration);
  return strikePose(a.hero,h,pre,t,a.moving,!!a.air);
}
function limbPoint(a,s){
  const tip=s.pose.contact;
  const co=Math.cos(s.tilt),si=Math.sin(s.tilt);
  return {x:a.x+s.dx*s.drive+(s.mirror?-1:1)*(co*tip.x-si*tip.y),
          y:a.y+s.dy*s.drive+co*tip.y+si*tip.x-s.lift-elevation(a)};
}
