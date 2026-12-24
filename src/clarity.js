// Only presentation uses this clock. Pet hits, the queued R input and the
// duration of a finisher all stay on the existing combat timeline.
function spiritAfterglow(){
  const s=player.blessing;
  return !!s.cast||playTime-s.lastStrikeAt<.72;
}
function spotlight(){
  return !!(ultimate||spiritAfterglow()||soulCasts.length);
}

// Build the silhouette once per atlas pose at its native resolution. A dark
// outside edge separates it from the flash, a one-pixel rim catches its top.
const combatEdges=new WeakMap();
function paintEdge(key,src,u,v,w,h,x,y,hero=false){
  let edge=combatEdges.get(key);
  if(!edge){
    edge=document.createElement("canvas");
    edge.width=w+8;edge.height=h+8;
    const g=edge.getContext("2d");
    const mask=document.createElement("canvas");
    mask.width=w;mask.height=h;
    const m=mask.getContext("2d");
    m.drawImage(src,u,v,w,h,0,0,w,h);
    m.globalCompositeOperation="source-in";
    m.fillStyle="#0a061c";m.fillRect(0,0,w,h);
    for(const [dx,dy] of [[-3,0],[3,0],[0,3],[0,-3],[-2,-2],[2,-2],[2,2],[-2,2]]){
      g.drawImage(mask,4+dx,4+dy);
    }
    m.fillStyle=hero?"#9afffb":"#ffcc91";m.fillRect(0,0,w,h);
    g.globalAlpha=hero?.95:.67;
    g.drawImage(mask,hero?3:4,hero?2:3);
    combatEdges.set(key,edge);
  }
  ctx.drawImage(edge,x-2,y-2,edge.width/2,edge.height/2);
}

// A soft shadow is applied to the effects, never painted over a combatant.
const fightShade=document.createElement("canvas");
fightShade.width=fightShade.height=128;
{
  const g=fightShade.getContext("2d"),shade=g.createRadialGradient(64,64,0,64,64,64);
  shade.addColorStop(0,"#09051abc");shade.addColorStop(.47,"#0d07248c");
  shade.addColorStop(.78,"#0d072436");shade.addColorStop(1,"#0d072400");
  g.fillStyle=shade;g.fillRect(0,0,128,128);
}
function shadeCombatants(visible){
  ctx.save();
  const target=ultimate?.focus||player.blessing.cast?.target;
  function shade(a,h,w,alpha){
    ctx.globalAlpha=alpha;
    ctx.drawImage(fightShade,a.x-w,a.y-elevation(a)-h*1.42,2*w,h*1.84);
  }
  for(const t of visible){
    const h=foeHeight(frameOf(t));
    shade(t,h,t.kind==="boss"?h*.95:32,target===t ? .97 : .65);
  }
  shade(player,43,38,.94);
  ctx.restore();
}

// Find space near the hit, using the actual zoom and the airborne positions.
// Keep the first clear spot as the label rises instead of swapping columns.
const popupLanes=new WeakMap();
function combatLabels(visible){
  const view=ctx.getTransform();
  const left=(6-view.e)/view.a,right=(canvas.width-6-view.e)/view.a;
  const top=(6-view.f)/view.d,bottom=(canvas.height-6-view.f)/view.d;
  const reserved=[];
  function block(a,w,h){
    const foot=a.y-elevation(a);
    reserved.push([a.x-w,foot-h-9,a.x+w,foot+3]);
  }
  block(player,18,44);
  for(const a of visible)block(a,a.kind==="boss"?34:17,foeHeight(frameOf(a)));
  const target=ultimate?.focus||player.blessing.cast?.target;
  const labels=popups.slice().sort((a,b)=>Number(b.id===target?.id)-Number(a.id===target?.id));
  ctx.save();
  for(const p of labels){
    const small=p.gold||(labels.length>2&&p.id!==target?.id);
    const size=small?1:2;
    const w=String(p.damage).length*4*size+(p.gold?9:0),h=5*size;
    let labelRect;
    function place(dx,dy){
      const x=clamp(Math.round(p.x-w/2+dx),left,right-w);
      const y=clamp(Math.round(p.y-10+dy),top,bottom-h);
      if(reserved.some(([l,t,r,b])=>x+w+2>l&&x-2<r&&y+h+2>t&&y-2<b))return false;
      labelRect=[x,y,x+w,y+h];return true;
    }
    const lane=popupLanes.get(p);
    if(!lane||!place(...lane)){
      const sign=p.x<player.x?-1:1;
      for(const row of [0,-12,-24,12,-36,24,-48]){
        for(const step of [0,20,-20,38,-38,58,-58]){
          if(place(step*sign,row)){popupLanes.set(p,[step*sign,row]);break}
        }
        if(labelRect)break;
      }
    }
    if(!labelRect)continue;
    reserved.push(labelRect);
    const x=labelRect[0]+(p.gold?9:0),y=labelRect[1];
    ctx.globalAlpha=Math.min(1,p.life*4);
    pixelText(ctx,p.damage,x+1,y+1,"#090518",size);
    pixelText(ctx,p.damage,x,y,p.color,size);
    if(p.gold){
      ellipse(x-5,y+3,3,3,"#efa22a");
      ring(x-5,y+3,2.5,2.5,"#ffe96a");
    }
  }
  ctx.restore();
}

// During a pet-to-ultimate transition, keep the arena visible for the full
// wind-up. Anchor the strip at the emptier edge, including aerial targets.
function spiritIntro(u){
  const t=unit(u.age/u.reel.intro),ink=u.partner.color;
  const show=motionReduced?1:ramp(t,0,.15)*(1-ramp(t,.78,1));
  if(!show)return;
  const x=225,y=u.bannerY;
  ctx.save();
  ctx.globalAlpha=show;
  ctx.translate(x,y);
  const crest=[[-146,-17],[154,-17],[144,17],[-156,17]];
  panelPath(crest);
  ctx.save();ctx.clip();
  realmTile(u.reel.id,-157,-90,314,182);
  box(ctx,-157,-18,314,36,"#0a071bcc");
  ctx.save();
  panelPath([[95,-17],[154,-17],[144,17],[81,17]]);ctx.clip();
  drawFace(ctx,u.hero,80,-18,75,36,true);ctx.restore();
  pixelLine([[95,-17],[81,17]],fighters[u.hero].color,1.5);
  const size=motionReduced?44:39+7*fanOut(t*2);
  ctx.drawImage(guardianSprites[u.partner.index][2],-116-size/2,-size/2,size,size);
  ctx.restore();
  box(ctx,-146,-17,300,1,ink);
  box(ctx,-156,16,300,1,fighters[u.hero].color);
  if(!motionReduced){
    gleam(-146+300*t,-17,3,"#fff6c3");
    gleam(144-300*t,16,3,"#fff6c3");
  }
  comicText(u.partner.name.toUpperCase()+"   ×   "+u.form.title.toUpperCase(),-3,-3,10,ink,"center",2);
  comicText(u.pair.title.toUpperCase(),-3,11,15,"#fff4db","center",2);
  ctx.restore();
}
