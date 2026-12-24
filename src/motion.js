// Six drawings per stride. Distance, not the clock, drives the contacts.
const footStep=7.5;
function movingPose(actor) {
  return (actor.form&&formPose(actor))||walkingPose(actor);
}

function drawHero(actor,state,ghost=false) {
  const {pose,mirror,punch,dash,dx,dy}=state;
  const {texture,origin}=pose;
  const drive=state.drive||0;
  // Quantize once at the internal canvas resolution, including the jump.
  const x=Math.round((actor.x+dx*drive)*2)/2;
  const y=Math.round((actor.y+dy*drive-(state.lift||0))*2)/2;
  ctx.save();
  ctx.translate(x,y);
  if(mirror)ctx.scale(-1,1);
  if(state.tilt)ctx.rotate(state.tilt);
  if(!ghost&&(spotlight()||bossVfx.active())){
    ctx.imageSmoothingEnabled=false;
    paintEdge(texture,texture,0,0,texture.width,texture.height,origin.x,origin.y,true);
  }
  if(state.shade)ctx.filter="brightness(1.22) saturate(1.7) hue-rotate(-14deg)";
  ctx.imageSmoothingEnabled=false;
  if(!ghost&&actor.flash>0)ctx.filter="brightness(1.7)";
  ctx.drawImage(texture,origin.x,origin.y,texture.width/2,texture.height/2);
  ctx.filter="none";
  const lead=state.reachHand&&state.side?state.side:mirror?"right":"left";
  for(const hand of [lead==="left"?"right":"left",lead]){
    const socket=heroJoint(state,hand);
    if(!socket)continue;
    const type=actor[hand],art=frames.get(type);
    const striking=punch&&hand===lead;
    const size=(spiritTypes.includes(type)?11:9.5)+(striking?3:0);
    const width=Math.round(size*art.width/art.height*2)/2;
    ctx.save();
    ctx.translate(socket.x,socket.y+(state.guard||0));
    // Keep the cuff aligned with the forearm when a hand passes the waist.
    ctx.scale(hand===lead||socket.x>=-2?1:-1,1);
    ctx.rotate(striking?.74:dash?.96:1.17);
    if(!ghost)glow(0,0,6,gloves[type].color,striking?.47:.16);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(art,-width/2,-size/2,width,size);
    ctx.restore();
  }
  ctx.restore();
}
function drawPlayer() {
  const {x,y}=player;
  ellipse(x,y,15,5,"#05041b99");
  pixelOval(x,y+1,15,5,player.counterTime>0 ? "#ffe852" : fighters[player.hero].color);
  if (player.counterTime>0) glow(x,y-15,27,"#ffb524",.48);
  if(player.rooted>0)wildGlyph(3,x,y-3,17,ambient);
  if (player.slow>0) {
    pixelOval(x,y,18,7,"#90deff");
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3+ambient*3;
      gleam(x+Math.cos(a)*17,y+Math.sin(a)*6,2,"#90deff");
    }
  }
  const z=elevation(player);
  ctx.save();
  ctx.translate(0,-Math.round(z));
  drawHero(player,movingPose(player));
  ctx.restore();
  if (player.left==="solar" || player.right==="solar") {
    for(let i=0;i<3;i++) {
      box(ctx,x-7+i*6,y+8,4,3,"#3b2b29");
      box(ctx,x-7+i*6,y+8,3,2,i<player.suns?"#ffed8e":"#83602c");
    }
  }
  const markY=Math.max(3,y-z-(player.dashTime>0 ? 47 : 54));
  for (let i=0;i<4;i++) box(ctx,x-3+i,markY+i,7-i*2,1,"#b9ffed");
}

function movePlayer(x,y,dt) {
  const beforeX=player.x, beforeY=player.y;
  const speed = player.rooted>0?0:(player.slow>0 ? 66 : 96)*fighters[player.hero].speed*(hasFavor("speed")?1.13:1)*(player.form.wind?.24:1);
  const increment=speed*dt;
  const blocked=position(player,player.x+x*increment,player.y+y*increment);
  if (blocked && (x || y) && !(x && y) && beforeX===player.x && beforeY===player.y) {
    // Round shallow corners, without crossing walls or steering around a full obstruction.
    for (let gap=1;gap<=7;gap++) {
      let free=false;
      for(const side of [-1,1]) {
        const sx=side*y, sy=side*x;
        const nearX=beforeX+sx*gap, nearY=beforeY+sy*gap;
        if (nearX<bounds.left+player.radius || nearX>bounds.right-player.radius ||
            nearY<bounds.top+player.radius/2 || nearY>bounds.bottom-player.radius/2) continue;
        if(inObstacle(room,nearX+x*5,nearY+y*5,player.radius) ||
           inObstacle(room,nearX,nearY,player.radius)) continue;
        position(player,beforeX+sx*Math.min(increment,gap),beforeY+sy*Math.min(increment,gap));
        free=true;
        break;
      }
      if(free) break;
    }
  }
  const travelled=Math.hypot(player.x-beforeX,player.y-beforeY);
  const wasMoving=player.moving;
  player.moving=travelled>.001;
  if(Math.abs(x)>.18)player.facing=Math.sign(x);
  if (!player.moving) {
    if(wasMoving)player.settle=.064;
    else player.settle=Math.max(0,player.settle-dt);
    if(!player.settle)player.stride=0;
    return;
  }
  player.axis=Math.abs(x)<.52;
  player.settle=0;
  const previous=Math.floor(player.stride/footStep);
  player.stride=(player.stride+travelled)%(6*footStep);
  const step=Math.floor(player.stride/footStep);
  if (step!==previous && step%3===1 && !motionReduced) {
    const heel=step===4?5:-5;
    const dust=room.biome===9 ? "#e7c981" : dungeon.world.light;
    burst(player.x-5*x+heel*y,player.y-4*y-heel*x,dust,3,12);
  }
}

function handPosition(actor,state,hand) {
  if(state.pose.martial)return limbPoint(actor,state);
  const {pose,mirror}=state;
  const socket=heroJoint(state,hand)||pose.left||pose.right||{x:0,y:-19};
  return {x:actor.x+(mirror?-1:1)*socket.x,y:actor.y+socket.y};
}
