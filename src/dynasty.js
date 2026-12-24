// Order matches the six rows in dynastyA/B (lord 1) and dynastyC/D (lord 2).
const contenders=[
 ["abbot","Bamboo Monk","Four-Armed Arhat","#93f154","#fff199","#326339","Sweeps low with a staff and follows with four fists.",
  "Bamboo Staff|Iron Head|Prayer Beads","Arhat Fist|Diamond Formation|Thousand Buddhas",67,73,48,27],
 ["corsair","Octopus Pirate","Kraken King","#ff695a","#ffe6ac","#7e1640","Hooks you into reach of its tentacles.",
  "Anchor Hook|Ink Trail|Broadside","Eight Arms|Burial at Sea|Deep Cannon",61,71,98,-43],
 ["cobra","Serpent Queen","Three-Headed Serpent","#f8c750","#99fff9","#72332c","Spits trails of poison and blocks exits with three heads.",
  "Venom|Tail Drag|Gold Scales","Triple Breath|Molting|Ring of Fangs",64,71,120,53],
 ["chemist","Mad Alchemist","Toxic Colossus","#bcff47","#fcffe0","#245c2a","Shatters flasks to leave pools of poison.",
  "Toxic Gas|Acid Flask|Chain Reaction","Sludge Bite|Forbidden Trial|Acid Rain",58,72,116,45],
 ["samurai","Golden Horn Ronin","Crimson Sword Demon","#ff4962","#ffdf8e","#90153b","Delays the draw, then slashes back at your last position.",
  "Single Cut|Return Slash|Fading Wind","Shadow Sickles|Blood Road|Sky Splitter",64,73,47,86],
 ["rabbit","Jade Rabbit","Lunar War God","#81baff","#fdffec","#324caa","Hops in succession and hammers waves toward the center.",
  "Jade Pound|Rabbit Hop|Moon Bounce","Triple Mallet|Moon Gate|Hammer Recall",59,71,66,-73],
 ["spore","Mother Mushroom","Spore Queen","#f182ff","#edffa2","#7641ae","Mushrooms sprout in your tracks and burst in toxic clusters.",
  "Seed Scatter|Pollen|Bloom","Poison Garden|Parasite|Harvest",59,70,109,-38],
 ["citadel","Turtle General","Ocean Fortress","#4ef5fa","#ffe586","#185baf","Hides in its shell and fires cannons from both flanks.",
  "Shell Spin|Heavy Anchor|Shield Rush","Twin Cannons|Coral Wall|Ghost Fleet",59,69,38,19],
 ["djinn","Genie","Sandstorm Sultan","#ff9e32","#fff1be","#a04d18","Reverses sandstorms and attacks with four blades.",
  "Hot Wind|Twister|Flying Sand","Four Blades|Reverse Gale|Arabian Nights",62,74,82,62],
 ["doll","Clockwork Doll","Queen of Shears","#ffa6a1","#fffac7","#785050","Dances on wires and cuts across your path with steel shears.",
  "Clockwork Waltz|Thread Cutter|Needle","Four Shears|Mirror Puppet|Final Act",58,68,74,-84],
 ["drummer","Drum Demon","Thunder God","#ff6950","#fff069","#902940","Changes the beat to mix slow waves with quick blasts.",
  "Double Beat|Drumroll|Stomp","Nine Drums|Offbeat|Red Thunder",63,72,51,28],
 ["umbra","Black Sun Knight","Singularity Titan","#b07dff","#ffbe73","#592c88","Creates two black holes that take turns pulling you out of orbit.",
  "Singularity|Dark Fist|Corona","Event Horizon|Binary Stars|Collapse",63,73,75,-29]
];
const dynastySheets=["A","B","C","D"].map(s=>$("#dynasty"+s));
for(const [n,row] of contenders.entries()){
  const [key,base,title,ink,rim,dark,style,first,second,h1,h2,range,side]=row;
  const d=rival(key,base,title,ink,rim,dark,style,[first,second]);
  Object.assign(d,{frontier:true,variant:n,palette:["#190f29",dark,ink,rim,"#fffada"],h:h2,range,side});
  lords[n%6+3].push(d);
}

function prepareDynasty(){
  const sheet=$("#dynastyIcons"),gear=Object.keys(curios);
  const rows=[0,212,421,632,842,1046,1254];
  for(let i=0;i<36;i++){
    const j=i%6,k=Math.floor(i/6),name=i<24?"seal"+(30+i):gear[i-24];
    const {c,x,y,w,h}=wildCell(sheet,209*j,rows[k],209*(j+1),rows[k+1]);
    const tile=document.createElement("canvas");tile.width=w;tile.height=h;
    tile.getContext("2d").drawImage(c,x,y,w,h,0,0,w,h);frames.set(name,tile);
    if(i>=24)itemFrames[name]=[0,0,w,h];
  }
}
// Small animated sigils shared by a boss's charge, projectiles and inherited spells.
function lordGlyph(d,x,y,r,t,g=ctx){
  if(d.variant==null)wildGlyph(room.biome,x,y,r,t,g);
  else dynastyGlyph(d,x,y,r,t,g);
}
function dynastyGlyph(d,x,y,r,t,g){
  const {ink,rim,dark}=d,a=motionReduced?0:t*3;
  const line=(pts,col=ink,w=2)=>pixelLine(pts,col,w,g);
  const at=(i,h=1)=>[x+r*Math.cos(i)*h,y+r*Math.sin(i)*h];
  const orb=(p,h,col)=>pixelOval(...p,Math.max(1,r*h),Math.max(1,r*h),col,true,g);
  const center=[x,y],v=Math.sin(a)*r*.24;
  switch(d.key){
    case "abbot":
      for(let j=0;j<7;j++){const p=at(a+j*TAU/7,.74);orb(p,.26,ink);orb(p,.1,rim)}
      line([at(a+Math.PI,.52),at(a,.52)],rim);
      break;
    case "corsair":
      line([at(a),at(a+Math.PI)],ink,3);orb(at(a),.25,rim);
      line([at(a+1.67),at(a+2.27,.7),at(a+Math.PI),at(a-2.27,.7),at(a-1.67)],rim);
      break;
    case "cobra":
      for(const k of [-1,1])shape(g,[[x+k*r*.8,y-r*.5],[x+k*r*.37,y-r*.55],[x+k*r*.28,y+r+v]],rim);
      orb(center,.29,ink);break;
    case "chemist":
      orb(center,.73,dark);orb([x,y+r*.16],.57,ink);
      for(let j=0;j<3;j++)orb(at(j*2.1+a,.66),.21,rim);
      break;
    case "samurai":
      for(let j=0;j<3;j++){const p=a+j*TAU/3;shape(g,[center,at(p),at(p+.7,.83),at(p+.24,.56)],j?ink:rim)}
      break;
    case "rabbit":
      for(const k of [-1,1])line([[x,y+r*.41],[x+k*r*.31,y-r*.35],[x+k*r*.56+v,y-r]],ink,3);
      orb([x,y+r*.45],.44,rim);break;
    case "spore":
      line([[x,y],[x-v,y+r]],rim,3);
      pixelOval(x,y-r*.22,r,r*.55,ink,true,g);
      for(let j=-1;j<=1;j++)orb([x+j*r*.56,y-r*.24+j*v],.16,rim);break;
    case "citadel":
      for(let j=0;j<6;j++)line([at(a+j*TAU/6),at(a+(j+1)*TAU/6)],ink,3);
      orb(center,.54,rim);orb(center,.31,dark);break;
    case "djinn":
      for(let j=0;j<4;j++)pixelOval(x+v*Math.sin(j+a),y+(j-1.5)*r*.46,r*(1-j*.21),r*.21,j%2?rim:ink,false,g);
      break;
    case "doll":
      for(const k of [-1,1]){orb([x+k*r*.48,y+r*.54],.29,ink);line([[x+k*r*.48,y+r*.54],[x-k*(r*.6+v),y-r]],rim)}
      break;
    case "drummer":
      orb(center,.88,dark);
      line([[x+r*.37+v,y-r],[x-r*.39,y],[x+r*.4,y],[x-r*.27-v,y+r]],rim,Math.ceil(r*.23));break;
    case "umbra":
      orb(center,.94,ink);orb(center,.79,rim);orb([x+v*.5,y],.74,"#100825");
      pixelOval(x,y+v,r*1.24,r*.24,rim,false,g);break;
  }
}
