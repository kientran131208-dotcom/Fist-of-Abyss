// All elite marks, missile silhouettes and impacts share the cast's form.
// Coordinates are on the combat pixel grid. No timers outside the room clock.
const sentinelFX=(()=>{
 const colors=[
  ["#1854ab","#58dbff","#ebffff"],["#4564b4","#a5dfff","#ffffff"],
  ["#953123","#ff7023","#ffe672"],["#d61524","#ff990d","#fffd8c"],
  ["#820e25","#ff3643","#ffd8ae"],["#70128b","#ff44ec","#ffe7ff"],
  ["#28663a","#96df2d","#f6ffb5"],["#b3313f","#ffb498","#fffaff"],
  ["#104ba2","#28dcff","#ffffff"],["#41105f","#a950ff","#ffbcff"],
  ["#a04718","#ffaf3f","#fff0a9"],["#73382d","#ffcc3a","#fffad3"],
  ["#854235","#ff9d37","#ffefb0"],["#735220","#ffce21","#fcffff"],
  ["#9b1638","#ff435f","#ffebce"],["#a61362","#ff69ac","#ffefed"],
  ["#3341ba","#54efff","#daffff"],["#7733c6","#db77ff","#fff8a5"]
 ];
 // Tapered sweep with a shaded inner band and a hot leading edge.
 function sweep(x,y,r,h,angle,length,w,id){
   const c=colors[id],n=20;
   const edge=(j,z)=>{
     const a=angle-length*(1-j/n),t=Math.sin(Math.PI*j/n)**.76;
     return [x+Math.cos(a)*(r-w*z*t),y+Math.sin(a)*(h-w*z*t*.7)];
   };
   for(const [size,color] of [[1.4,c[0]],[1,c[1]],[.38,c[2]]]){
     const pts=[];
     for(let j=0;j<=n;j++)pts.push(edge(j,0));
     for(let j=n;j>=0;j--)pts.push(edge(j,size));
     shape(ctx,pts,color);
   }
 }
 // Each sigil is drawn at its own attack heading, also used at small scale
 // for the live projectile. Frames advance with the actual flight time.
 function sign(id,x,y,r,a,t){
   const [shadow,mid,lit]=colors[id],cs=Math.cos(a)*r,sn=Math.sin(a)*r;
   const pt=(u,v)=>[Math.round(x+cs*u-sn*v),Math.round(y+sn*u+cs*v)];
   const poly=(c,...points)=>shape(ctx,points.map(([u,v])=>pt(u,v)),c);
   const line=(c,n,...points)=>pixelLine(points.map(([u,v])=>pt(u,v)),c,n);
   const dot=(u,v,s,c)=>pixelOval(...pt(u,v),Math.max(1,r*s),Math.max(1,r*s),c,true);
   const wave=Math.sin(t*13);
   switch(id){
    case 0: // faceted ice fang
      poly(shadow,[-.65,-.53],[1.55,0],[-.65,.52],[-1,0]);
      poly(mid,[-.9,0],[1.55,0],[-.65,.43]);
      poly(lit,[-.65,-.4],[1.55,0],[-.5,-.06],[-.9,0]);break;
    case 1: // two crescents of compressed breath
      for(const k of [0,1])sweep(x-k*cs*.74,y-k*sn*.74,r*.92,r*1.18,a+1.38,2.76,r*(k?.26:.48),id);
      break;
    case 2: // cracked obsidian
      poly(shadow,[-1,0],[-.5,-.82],[.45,-.91],[1,.1],[.5,.79],[-.65,.64]);
      poly("#3c253b",[-.78,-.06],[-.47,-.7],[.32,-.71],[.9,.06],[.23,.6],[-.51,.44]);
      line(mid,2,[-.3,-.74],[-.1,-.04],[.45,.14],[.28,.68]);
      line(lit,1,[-.84,.05],[-.1,-.04],[.44,-.65]);break;
    case 3: // breathing fire
      for(const [s,c] of [[1,shadow],[.79,mid],[.47,lit]]){
        poly(c,[.86*s,0],[0,-s],[-1.8*s,-s*(.57+.3*wave)],[-s,-.16*s],[-2.45*s,.3*s*wave],[-s,.5*s],[-1.3*s,.93*s],[.1*s,.78*s]);
        dot(.08,0,s*.83,c);
      }break;
    case 4: // twin bloody axe cuts
      sweep(x,y,r,r,a+1.5,3.4,r*.5,id);
      sweep(x,y,r*.55,r*.62,a+1.02,2.45,r*.16,id);break;
    case 5: // opening eye
      pixelOval(x,y,r,r*.78,shadow,true);pixelOval(x,y,r*.88,r*(.48+.08*wave),lit,true);
      pixelOval(x,y,r*.45,r*.54,mid,true);pixelOval(x,y,r*.16,r*.45,"#230a36",true);
      box(ctx,x-2,y-r*.31,2,2,"#ffffff");break;
    case 6: // bamboo shoots with joint rings
      poly(shadow,[-.95,-.36],[.58,-.34],[1.35,0],[.55,.34],[-1,.35]);
      poly(mid,[-.95,-.2],[.52,-.24],[1.35,0],[-1,.11]);
      for(const u of [-.4,.35])line(lit,1,[u,-.31],[u,.31]);
      poly(mid,[-.45,.18],[.38,.9],[-.25,.65]);break;
    case 7: // crane pinion
      poly(shadow,[-1.45,0],[-.1,-.5],[1.1,0],[0,.59]);
      poly(lit,[-1.34,-.05],[-.15,-.41],[1.1,0],[-.35,.2],[-.2,.02],[-.96,.2]);
      line(mid,1,[-1.5,0],[.71,0]);break;
    case 8: // rolling surf
      sweep(x,y,r,r,a+1.05,4.5,r*.68,id);
      dot(.7,-.4,.33,lit);dot(.2,-.69,.28,lit);dot(.06,.07,.28,mid);break;
    case 9: // ink glob with trailing feelers
      for(const k of [-1,1])line(mid,2,[-.32,k*.36],[-1.1,k*(.28+.18*wave)],[-1.8,k*.7]);
      dot(0,0,.94,mid);dot(-.1,0,.72,shadow);dot(.2,-.34,.24,lit);dot(-.5,.27,.12,lit);break;
    case 10: // inward teeth
      for(const k of [-1,1]){
        poly(shadow,[-1,k*.6],[.8,k*.48],[1.2,0],[.34,k*.93]);
        poly(lit,[-.7,k*.56],[.34,k*.59],[.68,0],[.2,k*.76]);
      }break;
    case 11: // sun disk
      for(let i=0;i<8;i++){
        const b=i*TAU/8+t*4;
        shape(ctx,[pt(.55*Math.cos(b),.55*Math.sin(b)),pt(1.18*Math.cos(b+.4),1.18*Math.sin(b+.4)),pt(.62*Math.cos(b+.92),.62*Math.sin(b+.92))],i%2?mid:lit);
      }
      dot(0,0,.71,shadow);dot(0,0,.46,mid);dot(0,0,.23,lit);break;
    case 12: // bronze flywheel
      for(let i=0;i<8;i++){
        const b=i*TAU/8+t*5;
        line(mid,Math.max(2,Math.round(r*.37)),[.5*Math.cos(b),.5*Math.sin(b)],[Math.cos(b),Math.sin(b)]);
      }
      dot(0,0,.81,mid);dot(0,0,.59,shadow);dot(0,0,.36,lit);dot(0,0,.18,"#281c30");break;
    case 13: // barbed clock hand
      poly(shadow,[1.68,0],[-.48,.56],[-.28,.2],[-1.6,.18],[-1.6,-.2],[-.36,-.21],[-.49,-.6]);
      poly(mid,[1.68,0],[-.41,-.53],[-.18,.1],[-.48,.39]);
      line(lit,1,[-1.43,0],[1.3,0]);break;
    case 14: // iaido
      sweep(x,y,r*1.06,r,a+1.26,2.63,r*.34,id);
      sweep(x,y,r*.79,r*.82,a+1.28,1.5,r*.1,id);break;
    case 15: // notched cherry petals
      poly(mid,[-1,0],[-.19,-.52],[.82,-.48],[.47,0],[1,.28],[.05,.65]);
      poly(lit,[-.87,0],[.8,-.42],[.44,-.03],[.91,.3],[.2,.23]);break;
    case 16: // comet and orbiting stars
      poly(shadow,[-2.7,0],[0,-.66],[.62,0],[0,.68]);
      poly(mid,[-2.42,0],[.2,-.46],[.5,.05],[.12,.3]);
      gleam(x,y,r*.73,lit);dot(-1.18,wave*.73,.22,lit);break;
    case 17: // magic star
      for(const [s,c] of [[1.28,shadow],[1,lit],[.43,mid]]){
        const pts=Array.from({length:10},(_,i)=>{
          const b=i*TAU/10+t*3,l=(i%2?.43:1)*s;
          return pt(l*Math.cos(b),l*Math.sin(b));
        });
        shape(ctx,pts,c);
      }break;
   }
 }
 function shot(s,x,y){
   const id=s.elite,t=2.55-s.life,a=s.heading,c=colors[id];
   glow(x,y,13,c[1],.58);
   if(!motionReduced){
     const [dx,dy]=norm(s.vx,s.vy);
     for(let i=1;i<=4;i++){
       const b=i*Math.sin(t*21+i*1.3)*.7;
       box(ctx,x-dx*i*3.7-dy*b,y-dy*i*3.7+dx*b,5-i,5-i,c[1]+"99");
     }
   }
   sign(id,x,y,id===14||id===7?8:6.5,a,t);
 }
 function zone(z){
   const {elite:id,x,y,radius:r}=z,c=colors[id],p=unit(1-z.life/z.total);
   pixelOval(x,y,r,r*.76,c[0]+"72",true);
   pixelOval(x,y,r,r*.76,"#ff6572");
   const h=r*(1-p*.8);
   for(const k of [-1,1])sweep(x,y,h,h*.76,k*Math.PI/2+p*3.1,2.6,2.4,id);
   sign(id,x,y,6+p*6,id===6?-1.57:p*.9,p);
 }
 function prime(a,s,p){
   const id=a.champion.form,[,c,hot]=colors[id];
   if(s.style==="fan"){
     const span=({1:1.44,3:.72,5:0,7:.84,8:2.3,9:1.25,11:TAU,13:TAU,14:1.6,16:1.86,17:TAU})[id];
     const n=span===0?1:span===TAU?6:3;
     for(let i=0;i<n;i++){
       const b=s.angle+(n===1?0:span===TAU?i*TAU/n:span*(i/(n-1)-.5)),r=30+p*13;
       sign(id,a.x+Math.cos(b)*r,a.y+Math.sin(b)*r,3+p*3,b,p);
     }
   }else if(s.style==="rush"){
     const h=s.angle+Math.PI/2;
     for(const k of [-1,1]){
       const x=lerp(a.x,s.x,p)+k*19*Math.cos(h),y=lerp(a.y,s.y,p)+k*19*Math.sin(h);
       sign(id,x,y,4+3*p,s.angle,p);
     }
   }else{
     const n=s.style==="slam"?4:3,r=s.style==="slam"?s.range:24;
     for(let j=0;j<n;j++){
       const b=s.angle+TAU*j/n+p*1.25;
       sign(id,s.x+Math.cos(b)*r,s.y+Math.sin(b)*r*.76,4+p*3,b,p);
     }
   }
   if(p<.34||motionReduced)return;
   const height=a.champion.h;
   for(let j=0;j<6;j++){
     const k=(j/6+p*1.7)%1,side=j%2?1:-1;
     const x=a.x+side*(height*.47+6)*(1-k*.4),y=a.y-4-k*height;
     box(ctx,x,y,2,2,k<.35?c:hot);
   }
 }
 // Trail samples stay in world space, so the tail follows the actual
 // charge even when a pillar stops it short.
 function trail(a,s){
   if(motionReduced)return;
   const id=a.champion.form,last=s.lastTrail;
   if(last&&distance(a,last)<12)return;
   const x=a.x,y=a.y;
   s.lastTrail={x,y};
   const life=id===14?.23:.29;
   shockwaves.push({elite:id,x,y,angle:s.angle,life,total:life,trail:true,side:s.side=-s.side});
 }
 function wake(f,p){
   const {x,y,angle:a,elite:id,side}=f,b=a+side*Math.PI/2;
   const offset=(6+p*13)*Math.sin((id+2)*.55),u=x+Math.cos(b)*offset,v=y+Math.sin(b)*offset;
   const z=(1-p)*9;
   ctx.globalAlpha*=(1-p);
   switch(id){
     case 0:sign(id,u,v-6,z*1.6,-1.57+side*.39,p);break;
     case 2:sign(id,u,v-8*p,z*.8,side*p*4,p);break;
     case 4:sweep(x,y-9,16,12,a+1.1,2.5,5,id);break;
     case 7:sign(id,u,v-9-p*13,7-p*4,b+p*3,p);break;
     case 8:sweep(x,y-5,17+p*7,9+p*8,a+2*side,side*1.68,7,id);break;
     case 10:for(let j=0;j<3;j++)pixelOval(u+j*4,v-3-j*2-7*p,3+z*.38,3+z*.3,colors[id][j],true);break;
     case 12:sign(id,u,v-9,z,a,p);break;
     case 13:sign(id,x,y-8,z,a,p);break;
     case 14:case 15:sign(15,u,v-12*p,z*.9,b+p*5,p);break;
     case 16:gleam(u,v-6-14*p,z*.69,colors[id][1]);break;
   }
 }
 function pop(id,x,y,r,angle=0,total=.44){
   shockwaves.push({elite:id,x,y,radius:r,angle,life:total,total});
 }
 function bloom(f){
   const {elite:id,x,y,radius:r,angle}=f,c=colors[id],p=unit(1-f.life/f.total);
   ctx.save();
   if(f.trail){wake(f,p);ctx.restore();return}
   const q=1-(1-p)**3,z=Math.sin(Math.PI*Math.sqrt(p)),reach=r*q;
   ctx.globalAlpha*=(1-ramp(p,.48,1))*(motionReduced?.54:1);
   glow(x,y-4,r*.85,c[1],.46*(1-p));
   const radial=(n,fn)=>{
     for(let j=0;j<n;j++){
       const a=angle+TAU*j/n,t=reach*(j%2?.92:.73);
       fn(x+Math.cos(a)*t,y+Math.sin(a)*t*.71,a,j);
     }
   };
   const spin=(n,b,w)=>{
     for(let j=0;j<n;j++)sweep(x,y,reach,reach*.73,angle+TAU*j/n+b,5/n,Math.min(w,reach*.5),id);
   };
   switch(id){
     case 0:case 6:
       radial(id===6?5:7,(u,v,a,j)=>{
         const h=(j%2?.6:1)*Math.min(r,30)*z;
         sign(id,u,v-h*.36,Math.max(1,h*.53),-1.57+.46*Math.cos(a),p);
       });break;
     case 1:spin(3,q*2,5);spin(2,-p*3,2);break;
     case 2:case 3:
       radial(5,(u,v,a,j)=>sign(id,u,v-z*(7+j*2),r*.26*z,a+p*2,p));
       pixelOval(x,y,reach,reach*.7,c[1]);break;
     case 4:sweep(x,y-7,reach,reach*.86,angle+q*2.1,3.78,11*z,id);
       sweep(x,y-7,reach*.71,reach*.65,angle+q,2.86,6*z,id);break;
     case 5:sign(id,x,y-9*z,16*z,angle,p);spin(3,-p*5,4);break;
     case 7:case 15:
       radial(7,(u,v,a,j)=>sign(id,u,v-z*10,7*z,a+j*p,p));break;
     case 8:spin(3,q*3,9);radial(8,(u,v,a,j)=>pixelOval(u,v-11*z,2+j%3,2+j%3,c[j%2+1],true));break;
     case 9:spin(4,-q*4,8);radial(4,(u,v,a,j)=>sign(id,u,v-z*6,6*z,a+p,p));break;
     case 10:radial(7,(u,v,a,j)=>sign(id,u,v-5*z,8*z,a+Math.PI,p));break;
     case 11:sign(id,x,y-10*z,Math.min(17,r*.52)*z,p,p);spin(3,p*2,3);break;
     case 12:sign(id,x,y-5,Math.min(22,r*.55)*z,angle,p);
       radial(8,(u,v,a,j)=>sign(13,u,v,6*z,a,p));break;
     case 13:spin(2,p*6,3);sign(id,x,y,9*z,angle,p);break;
     case 14:for(const k of [-1,1])sweep(x,y-8,reach,reach*.66,angle+k*(q*2.1),k*3,8*z,id);break;
     case 16:case 17:radial(5,(u,v,a,j)=>sign(id,u,v-17*z,8*z,a+p,p));spin(2,p*4,3);break;
   }
   ctx.restore();
 }
 return {prime,shot,zone,trail,pop,bloom};
})();
