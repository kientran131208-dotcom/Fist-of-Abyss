// Dash to a stance at real glove range, never through a wall. With only a few
// rectangular pillars per room, a corner visibility graph stays tiny.
function legalFoot(x,y,r=player.radius){
  return x>=bounds.left+r && x<=bounds.right-r && y>=bounds.top+r*.5 &&
    y<=bounds.bottom-r*.5 && !inObstacle(room,x,y,r);
}
function freeRun(a,b,r=player.radius){
  if(!legalFoot(b.x,b.y,r))return false;
  for(const wall of room.obstacles){
    const pad=r*.75;
    let from=0,to=1;
    for(const [base,delta,l,h] of [[a.x,b.x-a.x,wall.x-r,wall.x+wall.w+r],
                                     [a.y,b.y-a.y,wall.y-pad,wall.y+wall.h+pad]]){
      if(Math.abs(delta)<1e-7){
        if(base<=l||base>=h){to=-1;break}
      }else{
        const t1=(l-base)/delta,t2=(h-base)/delta;
        from=Math.max(from,Math.min(t1,t2));
        to=Math.min(to,Math.max(t1,t2));
      }
    }
    if(to>from+1e-7)return false;
  }
  return true;
}
function approachRoutes(start,radius=player.radius) {
  const nodes=[{x:start.x,y:start.y,cost:0,via:null}];
  const pad=radius+2;
  for(const wall of room.obstacles){
    for(const x of [wall.x-pad,wall.x+wall.w+pad])
    for(const y of [wall.y-pad,wall.y+wall.h+pad])
      if(legalFoot(x,y,radius))nodes.push({x,y,cost:Infinity,via:null});
  }
  for(let j=0;j<nodes.length;j++){
    let best;
    for(const n of nodes)if(!n.seen&&n.cost<(best?.cost??Infinity))best=n;
    if(!best)break;
    best.seen=true;
    for(const n of nodes){
      if(n.seen)continue;
      const len=best.cost+distance(best,n);
      if(len<n.cost && freeRun(best,n,radius)){n.cost=len;n.via=best}
    }
  }
  return nodes;
}
function footwork(focus,style,flip,limb,beat) {
  const dest=focus;

  const fistX=limb.x+focus.radius*.43;
  const fistY=limb.h;
  const h=contactHeight(focus,style);
  const baseline=beat.plant?0:Math.max(0,fistY-h)+(beat.lift||0);
  const prev=focus.x-player.x<0?-1:1;
  const prefer=flip?-prev:prev;
  const options=[];
  for(const sign of [prefer,-prefer]){
    // Aim the actual foot, knee, elbow or fist at the near edge of the target.
    for(const scale of [1,.86,1.15,.66,.44]){
      for(const offset of [baseline,0,4,8,12,16,-4,-10,-16,21,-21]){
        const x=dest.x-sign*Math.min(36,fistX*scale),y=dest.y+offset;
        const [dx,dy]=norm(dest.x-x,dest.y-y);
        if(distance({x,y},dest)>37.5||!legalFoot(x,y)||!clearLine(room,x,y,dest.x,dest.y,1))continue;
        let space=0;
        for(;space<56;space+=7)if(!legalFoot(dest.x+dx*(space+7),dest.y+dy*(space+7),focus.radius))break;
        const reach=Math.hypot(fistX*(1-scale),Math.max(0,fistY-h-offset));
        const cost=(sign===prefer?0:flip?75:22)+Math.abs(offset-baseline)*2.8+
                    reach*6+Math.max(0,reach-4)*20+(56-space)*1.08+
                    Math.min(16,Math.abs(player.y-y)*.26);
        options.push({x,y,dx,dy,sign,cost});
      }
    }
  }
  const graph=approachRoutes(player);
  let best=Infinity,goal,origin;
  for(const n of graph){
    if(!Number.isFinite(n.cost))continue;
    for(const v of options){
      const length=n.cost+distance(n,v);
      const score=v.cost+length*.36;
      if(score<best&&freeRun(n,v)){best=score;goal=v;origin=n}
    }
  }
  if(!goal)return null;
  const track=[goal];
  while(origin){track.unshift(origin);origin=origin.via}
  let span=0;
  for(let i=1;i<track.length;i++)span+=distance(track[i-1],track[i]);
  const sideSwitch=(goal.x-dest.x)*(player.x-dest.x)<0 && distance(player,dest)<92;
  return {track,goal,span,sideSwitch};
}
function followRoute(k,distanceLeft) {
  const nodes=k.route.track;
  while(distanceLeft>1e-5 && k.cursor<nodes.length){
    const next=nodes[k.cursor],delta=distance(player,next);
    const amount=Math.min(distanceLeft,delta);
    const step=delta<1e-5?1:amount/delta;
    const x=lerp(player.x,next.x,step),y=lerp(player.y,next.y,step);
    const x0=player.x,y0=player.y;
    position(player,x,y);
    const travel=Math.hypot(x0-player.x,y0-player.y);
    k.travel+=travel;player.stride+=travel;
    if(travel>.001){
      player.fx=(player.x-x0)/travel;player.fy=(player.y-y0)/travel;
    }
    if(delta<=amount+.001)k.cursor++;
    distanceLeft-=amount;
    if(delta>amount+.001)break;
  }
}

// Reuse the corner graph when pursuing a fighter behind cover. Cache
// just the next waypoint, not a route to a stale player position.
function enemyCorner(a){
  const r=a.radius;
  if(!room.obstacles.length||clearLine(room,a.x,a.y,player.x,player.y,r)){
    a.corner=null;return null;
  }
  if(a.corner&&a.clock<a.repath&&distance(a,a.corner)>1.8&&freeRun(a,a.corner,r))return a.corner;
  let goal,best=Infinity;
  for(const n of approachRoutes(a,r)){
    if(!n.via||!Number.isFinite(n.cost))continue;
    const cost=n.cost+distance(n,player)+(clearLine(room,n.x,n.y,player.x,player.y,r)?0:
      clearLine(room,n.x,n.y,player.x,player.y,1)?60:650);
    if(cost<best){best=cost;goal=n}
  }
  while(goal?.via?.via)goal=goal.via;
  if(!goal||distance(a,goal)<.55)return null;
  a.repath=a.clock+.33;
  return a.corner={x:goal.x,y:goal.y};
}
