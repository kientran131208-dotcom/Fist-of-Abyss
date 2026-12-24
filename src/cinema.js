const lerp=(a,b,p)=>a+(b-a)*p;
const smooth=t=>t*t*(3-2*t);
const ramp=(p,a,b)=>smooth(phase(p,a,b));
const oneOf=(a,list)=>list.split(" ").includes(a);
const toneBook={ink:147,split:104,melt:110,glass:247,thunder:196,void:73,crater:82,punch:165,sun:220,sea:131,bloom:175};
function openingChord(reel){
  const root=toneBook[reel.finish];
  sound(root,.46,.092,"sine",root*.5);
  sound(root*3,.46,.042,"triangle",root*(reel.face%2?6:2));
}
function cueSound(a,step){
  if(oneOf(a,"shutter cross pounce ambush pack flash rocket spike sling spear"))sound(550,.135,.042,"sawtooth",33);
  else if(oneOf(a,"well crunch swallow invert eclipse singularity"))sound(280,.53,.096,"sine",27);
  else if(oneOf(a,"clock bell bind snare frost crystal prison prism sword")){
    for(const f of [654,986,1311])sound(f,.38,.032,"sine",f*.997);
  }else sound(55,.33,.09,"triangle",step===2?537:214);
}
function strikeChord(act,fin,reel){
  const root=toneBook[reel.finish];
  if(fin){
    sound(102,.58,.17,"sine",22);
    sound(root*2,.57,.063,"triangle",root*.66);
    sound(root*5,.74,.028,"sine",root*3);
  }else if(oneOf(act,"flash cage thunderGod storm rail"))sound(742,.16,.045,"sawtooth",75);
}
function panelPath(pts){
  ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
  ctx.closePath();
}
function comicText(text,x,y,size,color="#fff6cd",align="center",edge=0){
  ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.12,1,0,0);
  ctx.font="800 "+size+"px 'Barlow Condensed',sans-serif";
  ctx.textAlign=align;ctx.lineJoin="round";
  if(edge){ctx.lineWidth=edge;ctx.strokeStyle="#0e0717";ctx.strokeText(text,0,0,410)}
  ctx.fillStyle=color;ctx.fillText(text,0,0,410);ctx.restore();
}
function realmTile(id,x,y,w,h) {
  id=id%78;
  const src=$("#realms"+Math.floor(id/16));
  const row=Math.floor(id%16/4),col=id%4;
  ctx.drawImage(src,384*col+4,256*row+5,376,246,Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
// One short reveal before footwork starts. Movement and contact stay in the room.
function shortIntro(u){
  if(u.partner){spiritIntro(u);return}
  const {reel:r,pair}=u,t=unit(u.age/r.intro);
  const a=gloves[player.left].color,b=gloves[player.right].color;
  const open=motionReduced?1:Math.min(ramp(t,0,.16),1-ramp(t,.78,1));
  if(open<=0)return;
  ctx.save();
  ctx.globalAlpha=open;
  const slope={shutter:0,iris:5,split:-9,flash:10,slash:14}[r.opening];
  const d=50*open;
  const strip=[[0,126-d+slope],[450,126-d-slope],[450,126+d-slope],[0,126+d+slope]];
  panelPath(strip);
  ctx.save();ctx.clip();
  realmTile(r.id,0,-20,450,300);
  box(ctx,0,42,450,176,"#09051782");
  ctx.save();
  panelPath([[0,30],[268,30],[160,216],[0,216]]);ctx.clip();
  drawFace(ctx,player.hero,-28,45,273,156,true);
  ctx.restore();
  const shade=ctx.createLinearGradient(170,0,345,0);
  shade.addColorStop(0,"#09031400");shade.addColorStop(.36,"#090314be");shade.addColorStop(1,"#0903141a");
  box(ctx,170,46,280,167,shade);
  pixelLine([[268,30],[160,216]],a,2);
  ctx.restore();
  const edge=ctx.createLinearGradient(10,0,440,0);
  edge.addColorStop(0,a);edge.addColorStop(.50,"#fffad3");edge.addColorStop(1,b);
  panelPath(strip);ctx.lineWidth=2;ctx.strokeStyle=edge;ctx.stroke();
  ctx.globalAlpha=unit(open*1.9-.9);
  const title=pair.title.toUpperCase();
  ctx.font="800 28px 'Barlow Condensed',sans-serif";
  const size=Math.min(28,218*28/Math.max(1,ctx.measureText(title).width));
  const y=124-slope*.48;
  comicText(title,325,y+15,size,b,"center",5);
  comicText(title,324,y+13,size,"#fffade","center",2);
  comicText(u.form.title.toUpperCase(),325,y+32,14,fighters[u.hero].color,"center",3);
  drawFrame(ctx,player.left,303,y-4,24);drawFrame(ctx,player.right,346,y-4,24);
  comicText("×",324,y-11,15,"#ffec98","center",2);
  ctx.restore();
}
