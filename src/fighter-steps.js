// Atlas coordinates: waist axis, far fist, near fist. Missing hands are behind
// the body. The last two rows of each sheet are measured in the same space.
// 0–2 breath, 3 brace, 4 coil, 5 extend, 6–11 side, 12–14 south, 15–17 north.
const stepJoints=[
 [
  [111,155,101,104,108],[322,364,104,317,105],[532,572,102,523,106],
  [740,785,116,728,120],[949,1003,106,944,120],[1156,1220,103,1157,117],
  [108,160,315,95,325],[315,369,316,312,324],[528,583,305,518,308],
  [735,0,0,782,324],[941,981,329,958,307],[1154,0,0,1209,307],
  [111,151,520,88,520],[322,362,519,306,516],[530,568,519,518,514],
  [728,686,521],[937,895,521],[1147,1101,520]
 ],[
  [112,155,735,105,734],[323,364,731,321,724],[531,577,730,533,717],
  [740,785,750,721,753],[950,1003,738,938,754],[1156,1221,732,1146,746],
  [108,160,945,92,944],[317,371,948,315,944],[529,592,930,513,926],
  [738,791,957,726,953],[942,0,0,978,960],[1154,0,0,1215,929],
  [112,154,1154,96,1152],[323,366,1158,304,1150],[530,571,1149,514,1146],
  [728,689,1151],[936,895,1152],[1146,1102,1144]
 ],[
  [116,177,106,101,116],[322,376,101,305,110],[524,583,98,518,106],
  [730,790,116,704,123],[934,998,127,912,124],[1136,1221,100,1121,129],
  [105,183,309,68,311],[322,394,308,266,309],[526,593,291,493,306],
  [732,807,303,682,295],[939,982,327,959,318],[1149,1226,285,1210,301],
  [111,157,520,81,518],[316,358,518,276,519],[520,551,523,472,511],
  [731,673,514],[934,887,521],[1144]
 ],[
  [119,170,731,113,739],[324,375,724,325,734],[530,576,724,524,727],
  [729,791,750,720,749],[935,991,752,922,758],[1137,1222,735,1130,758],
  [108,180,950,97,944],[319,382,951,289,935],[531,592,928,524,932],
  [732,808,935,735,941],[939,986,960,945,953],[1150,1219,927,1185,930],
  [115,144,1142,106,1157],[321,349,1138,302,1154],[529,556,1147,519,1154],
  [730],[934],[1145,0,0,1194,1146]
 ],[
  [112,155,108,102,111],[321,363,105,314,103],[529,570,99,529,107],
  [739,785,118,721,112],[947,990,127,924,128],[1155,1222,110],
  [106,166,324,103,329],[320,370,331,331,341],[524,583,313,516,317],
  [731,0,0,791,324],[942,989,329,953,336],[1149,0,0,1207,314],
  [107,148,537,79,535],[320,340,535,301,521],[527,545,542,503,535],
  [730,689,528],[938,905,529,969,527],[1147]
 ],[
  [111,152,730,103,727],[319,364,725,314,722],[527,570,722,527,714],
  [739,784,745,726,736],[947,993,749,926,750],[1155,1221,730],
  [105,166,942,104,946],[317,366,946,332,952],[525,580,929,526,935],
  [730,0,0,790,946],[942,987,951,958,958],[1151,0,0,1210,931],
  [107,136,1150,86,1158],[317,339,1149,293,1155],[526,553,1151,504,1148],
  [727,687,1148],[937,906,1146],[1149]
 ]
];
// 18–20 front guard and opposing knees, 21–23 rear view. Separate
// drawings keep the scarf, hair, gourd and shoulder armour on their side.
const turnJoints=[
 [[115,155,110,102,116],[325,357,109,277,123],[525,566,107,504,113],[740,705,125,777,124],[944,0,0,995,124],[1153,0,0,1202,118]],
 [[116,165,312,101,326],[327,372,304,286,319],[528,576,313,521,303],[737,689,315],[944,0,0,1001,314],[1156,1125,315,1207,321]],
 [[109,163,521,78,522],[317,369,498,284,505],[525,576,511,479,504],[741],[941,886,514],[1154,1101,515]],
 [[116,165,730,105,744],[327,368,720,305,726],[522,566,722,509,740],[732,686,731,762,742],[948,0,0,993,742],[1154]],
 [[114,162,939,94,950],[324,361,934,293,942],[525,564,936,504,944],[735],[945,0,0,1001,949],[1155]],
 [[114,141,1138,102,1137],[324,353,1128,307,1126],[522,558,1153,508,1134],[735,696,1149,764,1149],[943],[1155]]
];
// Additional keys between chamber and extension, and on the way back.
const transitionJoints=[
 [[114,167,108,101,80],[335,410,112],[533,579,86,533,100],[736,762,105,712,112],[950,1000,79,914,99],[1154,1208,132,1157,149]],
 [[126,153,303,110,323],[327,425,326,321,336],[531,538,405],[734,778,349,680,387],[949,1010,376,957,403],[1159,1215,277,1132,336]],
 [[108,165,535,80,533],[317,428,504,297,536],[532,601,510,531,535],[734,804,554,743,537],[942,1012,475,929,498],[1161,1217,549,1132,571]],
 [[105,177,825,114,782],[318,432,755],[530,0,0,539,724],[725,0,0,712,735],[947,1000,709],[1156,1187,750,1122,733]],
 [[111,166,949,69,926],[323,411,946],[540,553,855,530,854],[741,784,1005,764,1003],[943,0,0,957,1026],[1161,1205,879]],
 [[101,156,1185,106,1196],[319,369,1116,328,1156],[524,570,1116,532,1122],[730,0,0,695,1132],[939,0,0,940,1120],[1152,1181,1160,1144,1144]]
];
const stepFrames=[],transitionFrames=[];
function bodyKey(sheet,id,i,joints,scale,cut=162){
  const col=i%6,wide=sheet.id==="dojorun4";
  // Extended toes and fists sometimes pass the nominal grid line.
  const edges=wide?[0,209,446,627,850,1045,1254]:[0,209,418,627,836,1045,1254];
  const row=i<18&&!wide?(id%2)*3+Math.floor(i/6):id;
  const y=209*row;
  const [pivot,x1,y1,x2,y2]=joints;
  const cell=[edges[col],y,edges[col+1],y+209,pivot,x1,y1,x2,y2];
  const pose=poseTexture(sheet,id,i,cell,null,scale,cut);
  pose.name=(wide?"link":"step")+id+"."+i;
  pose.stepping=true;
  if(!x1)pose.left=null;
  if(!x2)pose.right=null;
  return pose;
}
function loadSteps(){
  for(const [id,entries] of stepJoints.entries()){
    const sheet=$("#dojorun"+(id>>1));
    const scale=[.257,.24,.277,.237,.256,.237][id];
    const turnScale=[.249,.234,.253,.215,.224,.23][id];
    const linkScale=[.242,.222,.247,.211,.234,.215][id];
    const keys=entries.map((v,i)=>bodyKey(sheet,id,i,v,scale));
    keys.push(...turnJoints[id].map((v,i)=>bodyKey($("#dojorun3"),id,i+18,v,turnScale)));
    stepFrames.push(keys);
    transitionFrames.push(transitionJoints[id].map((v,i)=>bodyKey($("#dojorun4"),id,i,v,linkScale)));
  }
}
function guardFrame(id,seconds){
  if(motionReduced)return stepFrames[id][0];
  const phase=(seconds/[1.48,1.91,2.05,1.38,1.58,1.62][id])%1;
  return stepFrames[id][phase<.28?0:phase<.49?1:phase<.72?2:phase<.9?1:0];
}
function runFrame(id,dist,dx,dy,dash=false){
  const stride=dist/footStep;
  const phase=Math.floor(stride)%6;
  const vertical=Math.abs(dx)<.52;
  const up=dy<0;
  const leg=phase%3;
  const keys=up?[15,16,22,15,17,23]:[12,13,19,12,14,20];
  const idx=vertical?keys[dash?2:phase]:6+(dash?3:phase);
  // Air time in the extended stride is drawn higher for the two sprinters.
  const suspension=[2.5,3,1.5,4.5,3,3.5][id];
  const rise=dash?1:vertical?[0,.5,1][leg]:[.75,0,.5,suspension,0,.5][phase];
  return {pose:stepFrames[id][idx],mirror:!vertical&&dx<0,
    lift:motionReduced?0:rise,dx,dy,dash,punch:false,drive:0};
}
function walkingPose(a){
  const dash=a.dashTime>0;
  const dx=dash?a.dx:a.fx,dy=dash?a.dy:a.fy;
  if(a.air&&!dash&&!a.pursuit){
    const p=unit(a.air.time/a.air.total);
    const tuck=transitionFrames[a.hero][[4,5,4,4,5,2][a.hero]];
    const pose=p>.84?stepFrames[a.hero][3]:tuck;
    return {pose,dx,dy,drive:0,mirror:Math.abs(dx)<.15?a.facing<0:dx<0};
  }
  if(dash||a.moving||a.pursuit){
    return runFrame(a.hero,a.stride,dx,dy,dash||!!a.pursuit);
  }
  if(Math.abs(dx)<.52&&a.axis){
    const phase=ambient*4+a.hero;
    return {pose:stepFrames[a.hero][dy<0?21:18],mirror:false,dx,dy,drive:0,
      guard:motionReduced?0:Math.round(Math.sin(phase)*1.35)/2};
  }
  const settle=a.settle>0&&!motionReduced;
  const pose=settle?stepFrames[a.hero][3]:guardFrame(a.hero,ambient);
  return {pose,dx,dy,mirror:Math.abs(dx)<.12?a.facing<0:dx<0,drive:0};
}
