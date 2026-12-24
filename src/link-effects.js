// Hand combinations render below the fighters and enemy telegraphs.
// Their positions and lifetimes come from the combat clock, not wall time.
function drawGloveLinks(){
  const white="#fff7c9",dark="#160e26";
  const chip=(x,y,n,c)=>{
    x=Math.round(x);y=Math.round(y);n=Math.round(n);
    pixelOval(x,y,n,n,dark,true);pixelOval(x,y,n-1,n-1,c,true);
    box(ctx,x-1,y-2,2,2,white);
  };
  const crystal=(x,y,h,c,lean=0)=>{
    const shapeAt=(base,w,fill)=>shape(ctx,[[base-w,y],[base+lean,y-h],[base+w,y],[base,y+3]],fill);
    shapeAt(x,5,dark);shapeAt(x,4,c);
    shape(ctx,[[x-3,y],[x+lean,y-h+2],[x,y-2]],white);
  };
  const draw=(v)=>{
    const {style,from,to,r,ink,rim,type,dx}=v;
    const p=unit(v.age/v.span),s=smooth(p),burst=Math.sin(Math.PI*p);
    const {x,y}=v.follow||from;
    const a=p*TAU,head=1-(1-p)**2,fade=1-ramp(p,.68,1);
    ctx.save();
    ctx.globalAlpha*=fade*(player.blessing.cast?.58:.91);
    if(motionReduced){
      pixelOval(x,y,r*.71,r*.46,ink);
      if(type in curios)gloveKey(type,x+13,y-6,21,2);
      ctx.restore();return;
    }
    if(v.beat){
      paintDuet(v,p);ctx.restore();return;
    }
    const orbit=(i,R=r)=>[x+R*Math.cos(i),y+R*.64*Math.sin(i)];
    const arc=(R,color,count=3)=>{
      for(let i=0;i<count;i++){
        const angle=a+i*TAU/count;
        arcCut(x,y,0,R,angle,angle+3.8/count,color,2);
        arcCut(x,y,0,R-2,angle,angle+1.7/count,white,1);
      }
    };
    switch(style){
      case "ring":case "pool":case "ice":case "bloom":case "flare":case "sun":{
        const radius=r*(.2+.8*head);
        const hue=style==="ice"?"#75edff":style==="flare"?"#ff772a":style==="bloom"?"#adff59":style==="sun"?"#ffce51":rim;
        glow(x,y,radius,hue,.24);
        arc(radius,hue,4);
        if(style==="pool")pixelOval(x,y,radius,radius*.6,"#6affae44",true);
        if(style==="sun"){
          pixelOval(x,y-9,16*burst,16*burst,white,true);
          pixelOval(x,y-9,14*burst,14*burst,type==="solar"?dark:hue,true);
        }
        for(let j=0;j<7;j++){
          const [u,w]=orbit(j*TAU/7,radius*.84);
          const h=burst*(10+(j*9%11));
          if(style==="flare")flame(u,w,h*.8,v.age+j);
          else if(style==="ice")crystal(u,w,h+3,hue,(u-x)*.14);
          else if(style==="bloom")gloveKey("thorn",u,w,29*burst,1+4*p,1,(u-x)*.015);
          else gleam(u,w-7*burst,1.5+burst*2,j%2?ink:hue);
        }break;
      }
      case "well":case "orbit":case "saw":{
        const spin=style==="saw",R=r*(spin?.73:1-.84*s);
        arc(R,ink);
        if(!spin){
          const core=5+12*burst;
          glow(x,y,core*2,rim,.45);pixelOval(x,y,core,core*.69,"#130c29",true);
          pixelOval(x,y,core,core*.69,white);
        }
        for(let j=0;j<(spin?2:3);j++){
          const angle=a*(spin?2.4:1.3)+j*TAU/(spin?2:3);
          const [u,w]=orbit(angle,R);
          arcCut(x,y,0,R,angle-.84,angle,rim,3);
          if(spin)gloveKey("saw",u,w-4,35,2+burst,1,a*2);
          else if(style==="orbit")flame(u,w,12,v.age*2+j);
          else chip(u,w,4,ink);
        }break;
      }
      case "clock":
        pixelOval(x,y,r,r*.64,ink);pixelOval(x,y,r*.79,r*.5,rim);
        for(let i=0;i<12;i++){
          const [u,w]=orbit(i*TAU/12,r*.88);gleam(u,w,i%3?1:3,white);
        }
        arcCut(x,y,0,r*.6,-a-.86,-a,white,3);gloveKey("hourglass",x,y-13,35,5*p);
        break;
      case "idol":case "bomb":case "glass":case "jaws":
        gloveKey(({idol:"voodoo",bomb:"fuse",glass:"mirror",jaws:"maw"})[style],
          x+(style==="bomb"?14:0),y-(style==="bomb"?24:10)-burst*5,style==="bomb"?24:54,style==="bomb"?1+2*p:5*p,dx<0?-1:1);
        if(style==="bomb")gleam(x+18,y-32,2+p*4,ink);else arc(r*head,rim);
        break;
      case "pillar":
        for(let j=-1;j<=1;j++){
          flame(x+j*9,y+3,(j?20:44)*burst,v.age+j);
          gleam(x+j*9,y-(j?22:44)*burst,3,ink);
        }
        arc(r*head,ink);break;
      case "claw":case "shade":
        if(style==="shade")gloveKey("wraith",to.x+17*(1-head)*(dx>0?-1:1),to.y-14,54,1+4*p,dx<0?-1:1);
        else for(let j=-1;j<=1;j++){
          const t=-2.5+p*3;
          arcCut(x+j*5,y-10+j*4,-.74,r*.9,t-1.6,t,ink,4);
          arcCut(x+j*5,y-10+j*4,-.74,r*.9,t-1.3,t,white,1);
        }break;
      case "thread":{
        const len=Math.hypot(to.x-x,to.y-y),n=Math.max(3,Math.ceil(len/7));
        for(let i=0;i<=n;i++){
          const f=i/n;
          const X=lerp(x,to.x,f),Y=lerp(y,to.y,f)-7+Math.sin(Math.PI*f)*(1-p)*12*Math.sin(f*4+a);
          if(type==="kraken")chip(X,Y,5-f*2,rim);
          else{
            pixelOval(X,Y,i%2?4:2,i%2?2:4,dark,true);
            pixelOval(X,Y,i%2?3:1,i%2?1:3,i%2?ink:rim);
          }
        }break;
      }
      case "trail":case "bounce":case "shard":case "fin":case "blade":{
        const jump=style==="bounce"?28:style==="fin"?5:11;
        const loc=k=>[lerp(x,to.x,k),lerp(y,to.y,k)-7-jump*Math.sin(k*Math.PI)];
        const [u,w]=loc(s);
        for(let i=5;i>0;i--){
          const q=s-i*.052;
          if(q<0)continue;
          const [X,Y]=loc(q);
          box(ctx,X-1,Y-1,7-i,6-i,i%2?rim:ink);
        }
        if(style==="bounce")gloveKey("slime",u,w,31,1+3*p);
        else if(style==="blade")gloveKey("saw",u,w,37,2.3,1,a*2);
        else if(style==="fin"){
          const sign=to.x>=x?1:-1;
          shape(ctx,[[u-12*sign,w+6],[u-8*sign,w-13],[u+3*sign,w-9],[u+11*sign,w+4]],"#67dfff");
          arcCut(u,w+4,0,17,.18,3,white);
        }else if(style==="shard"&&type==="dice")gloveKey("dice",u,w,22,1+3*p);
        else{chip(u,w,6,ink);gleam(u,w,3,rim)}
        break;
      }
    }
    ctx.restore();
  };
  for(const v of gloveLinks.vfx)draw(v);
}
