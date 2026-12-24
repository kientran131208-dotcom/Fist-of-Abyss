// Frontier entries share the encounter and animation clocks with the old
// regions. Sanctuary rooms have their own tile index and never spawn a pack.
const wildRealms=[
  ["Bamboo Grove", "Firefly Path|Ancient Roots|Jade Spring", "#a5ff65","#246e41","#f5ffb6",
    "Woodland King","Ancient Forest God","Sows thorn walls, roots you and brings down a giant fist.",
    "Deep Roots|Wooden Claw|Bamboo Shade","Forest Rising|Thorn Ring|Mountain God","Grasping Roots","Dash to break free of the roots"],
  ["Sea Palace","Coral Wharf|Pearl Bay|Whale Graveyard","#47f5e5","#12688e","#c5fffd",
    "Shark King","Abyssal Sea Dragon","Thrusts a trident and drives you into the undertow.",
    "Trident|Rising Tide|Shark Hunt","Waterspout|Undertow|Floodgate","Rip Current","Dash upstream to hold your ground"],
  ["Golden Desert","Stone Tomb|Scarab Hall|Dusk Dunes","#ffcd50","#a34f1a","#fff7be",
    "Tomb King","Sun Hawk","Sets quicksand traps and summons pillars of sunlight.",
    "Quicksand|Twin Sickles|Tomb Seal","Sunbeam|Hawk Wings|Solar Array","Quicksand","Run from the center before the sand closes in"],
  ["Clock Tower","Steamworks|Gearworks|Belfry","#ffa75e","#8d4724","#abfcff",
    "Bronze Sentinel","Doomsday Engine","Crushes everything in its path with pistons and clock hands.",
    "Tick Tock|Piston|Hydraulic Press","Minute Hand|Assembly Line|Midnight","Sawblade","Dodge off the rails as the saw rises"],
  ["Cherry Shrine","Petal Path|Fox Shrine|Vermilion Gate","#ff83ac","#ac1d4c","#ffe6ea",
    "Scarlet Priestess","Nine-Tailed Blossom","Hides slashes behind her fan and feints with fox spirits.",
    "Fan Dance|Red Leaves|Silk Steps","Nine Tails|Mirror Bloom|Cherry Rain","Twin Blossom","Dodge the second slash too"],
  ["Observatory","Star Bridge|Moon Steps|Galactic Hall","#c1a0ff","#593ca2","#fff4a5",
    "Moon Knight","Nebula Angel","Spins a crescent blade and steers falling stars.",
    "Crescent|Meteor|Milky Way","Twin Orbit|Falling Stars|Endless Night","Star Ring","Stay in the center or cross the glowing ring"]
];
const wildPacks=[
  [["mantis","Mantis","Cuts twice on a diagonal with a delay."],["moth","Jade Moth","Spreads a fan of toxic pollen."],["lionstone","Stone Lion","Pounces and raises a line of spikes."]],
  [["finspear","Reef Guard","Thrusts a spear to push you back."],["jelly","Pearl Jellyfish","Fires two waves of bubbles."],["conch","Shell Boxer","Clamps both sides and sends out a wave."]],
  [["stinger","Scorpion","Stings and leaves venom on the sand."],["scarab","Sun Scarab","Focuses three beams into a fan."],["mummy","Mummy","Pulls you into punching range."]],
  [["sawbot","Sawyer","Plows straight through you."],["rotor","Flying Cannon","Fires a burst in a straight line."],["roller","Steamroller","Rolls past and vents steam on both sides."]],
  [["tengu","Tengu","Vaults over you and slashes back."],["lantern","Ghost Lantern","Marks two spots for detonation."],["ogre","Red Oni","Slams a club to send out three shockwaves."]],
  [["starwolf","Star Wolf","Pounces and leaves a trail of stars."],["orbit","Star Eye","Fires eight beams in a circle."],["moonstag","Moon Stag","Knocks enemies off the star ring."]]
];
const wildKeys=["elder","abyss","pharaoh","clockwork","priestess","lunar"];
const wildMobKinds={};
const wildZone=i=>i>=3&&i<9;
for(const [z,[name,rooms,color,ink,light,boss,form,style,first,second,trap,hint]] of wildRealms.entries()){
  const biome=z+3;
  worlds.push({name,rooms:rooms.split("|"),boss,color,ink,light,biome});
  const bossDef=rival(wildKeys[z],boss,form,color,light,ink,style,[first,second]);
  bossDef.frontier=true;
  lords.push([bossDef]);
  const group=wildPacks[z].map(([key,title,info],role)=>{
    wildMobKinds[key]=z*3+role;
    const reach=[[47,137,87],[73,124,51],[63,162,70],[103,160,116],[85,141,61],[82,119,91]][z][role];
    const stats={name:title,hint:info,bounty:[9,10,13][role],hp:[52,43,82][role]+z%3*3,speed:[51,38,33][role]+z%2*3,
      damage:[11,9,14][role],radius:[8,7,10][role],reach,wind:[.7,.8,.9][role]};
    mobBook[key]=stats;
    return key;
  });
  newMobs.push(group);
  regions.push({elite:group[2],element:["void","frost","ember","ember","void","void"][z],
    trap,hint,radius:[24,25,28,15,26,39][z],period:[4.2,4.7,4.6,4.4,5,4.9][z],damage:[9,10,12,13,9,12][z]});
}

const wildTextures=new WeakMap();
const wildSheets=["wildChiefs","wildForms","wildFangs","wildWings","wildGuards"].map(id=>$("#"+id));
function wildBackdrop(g,i,w,h,banner=false){
  const im=$("#wildHalls"),n=i-3,u=n%2*661+2,v=Math.floor(n/2)*397+2;
  if(banner){g.drawImage(im,u,v,657,150,0,0,w,h);return}
  // Match the collision rectangle to the back wall and the walkable tiles.
  const top=h*46/270;
  g.drawImage(im,u,v,657,104,0,0,w,top);
  g.drawImage(im,u,v+104,657,287,0,top,w,h-top);
}
// Source drawings sit inside a six-column atlas. Isolate each silhouette
// once on load, align the feet and retain one scale for all six exposures.
function wildCell(sheet,l,t,r,b,columns=1){
  const c=document.createElement("canvas"),g=c.getContext("2d",{willReadFrequently:true});
  const w=c.width=r-l,h=c.height=b-t;
  g.drawImage(sheet,l,t,w,h,0,0,w,h);
  const a=g.getImageData(0,0,w,h),pixels=a.data;
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  const parts=Array.from({length:columns},()=>({x0:w,x1:0,y0:h,y1:0}));
  for(let j=0;j<w*h;j++){
    if(seen[j]||pixels[j*4+3]<98)continue;
    queue[0]=j;seen[j]=1;
    let len=1,central=false,sumX=0;
    for(let k=0;k<len;k++){
      const p=queue[k],x=p%w,y=Math.floor(p/w);
      sumX+=x;
      const u=x*columns/w%1;
      if(u>.11&&u<.89&&y>h*.12&&y<h*.88)central=true;
      for(let side=0;side<4;side++){
        const i=side===0?p-w:side===1?p+w:side===2?(x?p-1:-1):(x<w-1?p+1:-1);
        if(i<0||i>=w*h||seen[i]||pixels[i*4+3]<98)continue;
        queue[len++]=i;seen[i]=1;
      }
    }
    if(!central||len<48)continue;
    // Let a staff, wing or tail cross the grid without clipping. Assign
    // the connected silhouette to the column containing its centre.
    const slot=Math.floor(sumX*columns/(w*len)),part=parts[slot];
    for(let k=0;k<len;k++){
      const p=queue[k],x=p%w,y=Math.floor(p/w);
      seen[p]=slot+2;
      part.x0=Math.min(part.x0,x);part.x1=Math.max(part.x1,x);
      part.y0=Math.min(part.y0,y);part.y1=Math.max(part.y1,y);
    }
  }
  const row=parts.map(({x0,x1,y0,y1},slot)=>{
    const tile=document.createElement("canvas");
    const width=tile.width=x1-x0+1,height=tile.height=y1-y0+1;
    const dest=tile.getContext("2d"),data=dest.createImageData(width,height);
    const rgba=new Uint32Array(data.data.buffer),src=new Uint32Array(pixels.buffer);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const p=y*w+x;
      if(seen[p]===slot+2)rgba[(y-y0)*width+x-x0]=src[p];
    }
    dest.putImageData(data,0,0);
    return {c:tile,x:0,y:0,w:width,h:height};
  });
  return columns===1?row[0]:row;
}
function prepareFrontier(){
  const cuts=[[0, 209, 416, 627, 836, 1027, 1254],
    [0, 209, 415, 627, 832, 1028, 1254],
    [0, 209, 418, 627, 829, 1045, 1254],
    [0, 208, 418, 624, 836, 1043, 1254],
    [0, 209, 418, 627, 836, 1045, 1254],
    [0, 209, 418, 627, 836, 1045, 1254],
    [0, 209, 418, 627, 835, 1036, 1254],
    [0, 209, 415, 627, 836, 1043, 1254],
    [0, 209, 418, 627, 836, 1040, 1254]];
  const sizes=[[63,62,65,60,63,64],[77,74,77,73,68,77],[33,33,27,34,34,30],[26,28,25,25,26,26],[39,36,42,37,41,39]];
  const borders=[0,229,456,684,910,1139,1374];
  for(const [z,key] of wildKeys.entries()){
    const keys=[key,key+"II",...newMobs[z+3],...lords[z+3].slice(1).flatMap(d=>[d.key,d.id])];
    for(const [j,src] of [...wildSheets,...dynastySheets].entries()){
      const row=wildCell(src,0,cuts[j][z],src.naturalWidth,cuts[j][z+1],6);
      const boss=j<2||j>=5,size=j>=5?contenders[z+6*Math.floor((j-5)/2)][9+(j-5)%2]:sizes[j][z],scale=size*2/row[0].h;
      const cells=row.map(({c,x,y,w,h},k)=>{
        const tile=document.createElement("canvas");
        const width=tile.width=Math.round(w*scale),height=tile.height=Math.round(h*scale);
        const g=tile.getContext("2d");g.imageSmoothingQuality="high";
        g.drawImage(c,x,y,w,h,0,0,width,height);
        const anchor=k===4&&j!==3?.39:.5;
        const a=[0,0,width,height,-Math.round(width*anchor)];wildTextures.set(a,tile);return a;
      });
      const name=keys[j],fly=j===3||j>=7&&[2,3,5].includes(z)||z===5&&j<2||z===4&&j===0;
      const heavy=j===4||(j<2||j===5||j===6)&&(z===3||z===0)||j>=7&&(z===1||z===4);
      const stride=fly?[0,1,1,0,2,2]:[1,1,0,2,2,0];
      foeCells[name]=[...stride,0,3,4,5,5,3,0,3,4,5,1,0,2,3,4,5].map(k=>cells[k]);
      rivalHeights[name]=size;
      enemyGaits[name]=gait(heavy?37:fly?25:30,fly?[2,4,3,1,0,0]:[0,1,2,0,1,3],fly?[]:[0,3],
        boss?heavy?2.45:1.78:heavy?1.56:fly?.74:.93,fly?4:0);
      const wind=action([6,.19,17,.33,7,.93,20],[8,.36,19,.65,17,.86,6],heavy?6:4,heavy?6:4,fly?4:0);
      enemyActions[name]=boss?[wind,action([6,.24,1,.46,19,.89,20],[8,.4,1,.75,6],3,7,3),
        action([6,.22,19,.74,2,.93,8],[8,.33,2,.54,7,.74,6],5,6,4)]:wind;
    }
    for(const [k,name] of ["seal"+(18+z*2),"seal"+(19+z*2),"rocks"+(z+3),"gate"+(z+3),"bars"+(z+3)].entries()){
      const {c,x,y,w,h}=wildCell($("#wildRelics"),229*k,borders[z],229*(k+1),borders[z+1]);
      const el=document.createElement("canvas");el.width=w;el.height=h;
      el.getContext("2d").drawImage(c,x,y,w,h,0,0,w,h);frames.set(name,el);
    }
  }
}
