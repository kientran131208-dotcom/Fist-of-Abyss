// Each glove combination specifies the brief opening panel, three footwork
// and impact cues, and a final chord. Tempo is given in centiseconds.
const reels=new Map();
const scriptBook=`
hook hook 0 shutter snare:46 orbit:67 seal:91 ink
hook launch 3 slash reel:55 sling:69 breach:82 split
hook ember 5 iris bind:56 pyre:44 drag:98 melt
hook frost 6 split carousel:60 frost:57 prison:76 glass
hook spark 7 flash swing:57 flash:39 bell:95 thunder
hook quake 2 iris rift:55 snare:48 divide:97 split
hook phoenix 1 slash swing:65 wings:47 comet:93 bloom
hook gravity 2 shutter seal:50 well:68 swallow:94 void
hook tiger 6 split reel:40 pack:68 cross:84 ink
hook rocket 5 slash rocket:46 snare:60 anchor:90 crater
hook solar 3 flash clock:71 bind:43 judgment:88 sun
hook shark 4 iris carousel:62 flood:55 drown:89 sea
launch launch 3 shutter upper:44 spike:47 barrage:96 punch
launch ember 1 slash pyre:53 upper:49 spear:87 melt
launch frost 0 split frost:53 bounce:54 mallet:87 glass
launch spark 7 flash flash:43 upper:49 rail:96 thunder
launch quake 5 split upper:42 spike:57 divide:90 crater
launch phoenix 1 slash vault:64 wings:47 spiral:99 bloom
launch gravity 2 iris well:56 invert:79 swallow:79 void
launch tiger 6 slash ambush:42 upper:45 pounce:94 ink
launch rocket 3 flash spiral:55 rocket:42 cannons:89 punch
launch solar 5 iris bounce:51 clock:55 mallet:96 sun
launch shark 4 shutter flood:57 vault:56 breachWave:96 sea
ember ember 1 iris rain:67 pyre:50 inferno:84 melt
ember frost 0 split frost:60 pyre:54 fault:92 glass
ember spark 7 flash flash:50 rain:59 storm:96 thunder
ember quake 5 shutter rift:54 eruption:54 volcano:86 crater
ember phoenix 1 iris ash:71 rebirth:59 comet:91 bloom
ember gravity 2 iris well:62 pyre:46 eclipse:97 void
ember tiger 5 slash ambush:42 pyre:54 pack:100 ink
ember rocket 1 slash volley:62 rain:54 fusillade:82 melt
ember solar 3 flash clock:55 pyre:54 sunrise:101 sun
ember shark 4 shutter flood:68 rain:50 leviathan:90 sea
frost frost 0 shutter frost:48 pillars:53 crystal:104 glass
frost spark 7 split frost:64 storm:53 cage:96 thunder
frost quake 6 slash pillars:55 frost:53 avalanche:100 split
frost phoenix 0 iris wings:51 frost:66 rebirth:91 bloom
frost gravity 2 flash well:52 pillars:51 supernova:107 void
frost tiger 6 split pack:62 frost:59 ambush:96 ink
frost rocket 7 shutter frost:55 volley:56 rail:90 glass
frost solar 3 iris frost:56 clock:62 prism:98 sun
frost shark 4 slash vortex:71 pillars:48 breachWave:90 glass
spark spark 7 flash flash:43 cage:58 thunderGod:98 thunder
spark quake 5 split flash:40 rift:66 storm:89 crater
spark phoenix 1 slash rise:53 flash:38 thunderBird:99 bloom
spark gravity 2 iris cage:57 well:62 thunderGod:99 void
spark tiger 7 flash flash:38 cross:47 pack:94 ink
spark rocket 3 shutter rocket:42 cage:59 rail:96 punch
spark solar 0 iris clock:61 storm:53 sword:100 sun
spark shark 4 split flood:54 cage:54 typhoon:98 sea
quake quake 5 shutter rift:58 pillars:53 avalanche:103 crater
quake phoenix 1 slash rise:56 comet:52 divide:96 bloom
quake gravity 2 iris rain:66 well:64 meteor:91 crater
quake tiger 6 split cross:45 ambush:53 roar:96 split
quake rocket 3 slash rocket:48 rift:53 drill:97 punch
quake solar 5 iris pillars:47 spike:49 sunrise:104 sun
quake shark 4 split rift:53 flood:66 trench:96 sea
phoenix phoenix 1 iris wings:70 rise:51 twin:101 bloom
phoenix gravity 2 shutter well:64 wings:51 meteor:96 void
phoenix tiger 6 slash ambush:41 rise:52 duel:102 ink
phoenix rocket 1 flash rise:53 rocket:42 reentry:99 melt
phoenix solar 3 shutter wings:54 judgment:56 rebirth:101 sun
phoenix shark 4 split vortex:61 rise:51 duel:96 sea
gravity gravity 2 iris rain:56 well:61 crunch:110 void
gravity tiger 6 shutter well:58 pack:67 shadow:98 ink
gravity rocket 2 slash rain:60 rocket:40 singularity:101 void
gravity solar 0 iris clock:70 well:69 eclipse:106 sun
gravity shark 4 split well:55 vortex:64 swallow:98 sea
tiger tiger 6 slash ambush:45 cross:42 parade:113 ink
tiger rocket 3 flash rocket:43 ambush:43 cross:96 punch
tiger solar 5 iris pack:64 clock:61 roar:88 sun
tiger shark 4 split breachWave:56 ambush:43 duel:108 sea
rocket rocket 1 shutter rocket:41 volley:67 bombard:104 crater
rocket solar 3 iris volley:59 clock:65 orbital:101 sun
rocket shark 4 slash rocket:41 flood:60 torpedo:94 sea
solar solar 3 flash clock:56 judgment:51 palm:105 sun
solar shark 4 iris clock:66 vortex:65 judgment:85 sea
shark shark 4 shutter flood:61 leviathan:53 drown:105 sea
`.trim().split("\n");
const hitCue={reel:.33,bind:.42,snare:.39,upper:.34,sling:.62,breach:.53,clock:.41,ambush:.54,pack:.58,volley:.59,rocket:.38,flash:.36,cross:.44,spike:.48,reentry:.6,comet:.57,mallet:.56,anchor:.54,prism:.53,sunrise:.6,seal:.5,well:.35,crunch:.61,meteor:.6,roar:.5,duel:.63,parade:.64,rebirth:.51,palm:.53,crystal:.58,eclipse:.57,shadow:.61,ash:.36,eruption:.43,rain:.51,bell:.58,cage:.52,storm:.49,divide:.54,swallow:.57,prison:.57,spiral:.48,swing:.38,vault:.48,carousel:.57,rise:.39,drill:.52,vortex:.43,sword:.57,typhoon:.57,judgment:.49,torpedo:.51,bombard:.6,orbital:.59,volcano:.53,supernova:.57};
scriptBook.forEach((row,id)=>{
  const [a,b,face,opening,...rest]=row.split(" ");
  const finish=rest.pop();
  const beats=rest.map(word=>{
    const [act,d]=word.split(":");
    return {act,duration:Number(d)/100,at:hitCue[act]??.45};
  });
  const pair=fusionBook.get(pairCode(a,b));
  if(!pair||reels.has(pair.key)||beats.length!==3)throw Error("Invalid cutscene "+id);
  const intro=motionReduced?.21:.36;
  reels.set(pair.key,{id,face:Number(face),opening,finish,beats,intro});
});
if(reels.size!==fusionBook.size)throw Error("Missing cutscene");
