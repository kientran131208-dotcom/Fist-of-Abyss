// Cache region-coloured animation strips. Keep the original texels, alpha,
// value structure and animation spacing of each source drawing.
const bossStamps=(()=>{
  const {ctx:g,glow,atlas}=bossPixels,cache=new Map();
  const pi=Math.PI,{cos,sin}=Math;
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const strip=(d,row)=>{
    const id=d.key+":"+row;if(cache.has(id))return cache.get(id);
    const c=document.createElement("canvas");c.width=atlas.width;c.height=64;
    const ctx=c.getContext("2d");
    ctx.drawImage(atlas,0,row*64,c.width,64,0,0,c.width,64);
    const tex=ctx.getImageData(0,0,c.width,64),a=tex.data;
    const pal=["#120e2c",d.dark,d.ink,d.rim,"#fff7ed"].map(rgb);
    for(let j=0;j<a.length;j+=4){
      if(!a[j+3])continue;
      const v=Math.min(3.999,(Math.max(a[j],a[j+1],a[j+2])*.58+(a[j]+a[j+1]+a[j+2])*.14)/62);
      const k=Math.floor(v);
      for(let i=0;i<3;i++)a[j+i]=lerp(pal[k][i],pal[k+1][i],v-k);
    }
    ctx.putImageData(tex,0,0);cache.set(id,c);return c;
  };
  function stamp(d,row,x,y,size,f,angle=0,alpha=1,flip=1){
    if(size<2||alpha<=0)return;
    const c=strip(d,row),i=Math.round(unit(f)*20);
    g.save();g.translate(Math.round(x),Math.round(y));g.rotate(angle);
    g.scale(1,flip);g.globalAlpha*=unit(alpha);
    g.drawImage(c,i*64,0,64,64,-size/2,-size/2,size,size);g.restore();
  }
  function bolt(art,d,o,a,t,r){
    const x=o.x,y=o.y-7,z=r*3.36,k=.5+.4*sin(t*10);
    if(bossBursts.projectile(art,d,x,y,r,a,t))return true;
    switch(art){
      case "ink":stamp(d,12,x,y,z,k,t*5);break;
      case "wave":case "storm":stamp(d,1,x,y,z,k,t*7);break;
      case "jet":stamp(d,11,x,y,z,k,a+pi);break;
      default:return false;
    }
    return true;
  }
  // The bright outside edge and its darker inner bevel are a moving surface
  // between the grip and the tip, sampled from the actual previous poses.
  function trail(d,t,e){
    const path=e?.samples;
    if(!path||path.length<2||motionReduced)return;
    const last=path.at(-1),blade=["blade","katana","cutlass","scissor","staff","stick"].includes(last.kind);
    const blunt=["mallet","club","piston","hand"].includes(last.kind);
    const life=blade?.135:blunt?.096:.12;
    const fade=1-ramp(t-last.time,0,life);
    if(fade<=0)return;
    const vertices=path.filter(v=>t-v.time<=life);
    if(vertices.length<2)return;
    const length=vertices.reduce((l,v,i)=>!i?0:l+Math.hypot(v.end[0]-vertices[i-1].end[0],v.end[1]-vertices[i-1].end[1]),0);
    if(length<3)return;
    g.save();g.globalAlpha*=fade;
    const at=(v,k)=>{
      const progress=unit(1-(t-v.time)/life),scale=progress**.76;
      const [x,y]=v.end;
      return [x+(v.palm[0]-x)*scale*k,y+(v.palm[1]-y)*scale*k];
    };
    const span=blade?.84:blunt?.89:.69;
    const bands=[[span,0,d.dark,.55],[span*.79,0,d.ink,.73],[span*.39,-.028,d.rim,.92],[.12,-.02,"#fffce6",.97]];
    for(const [u,v,c,alpha]of bands){
      g.save();g.globalAlpha*=alpha;
      shape(g,[...vertices.map(s=>at(s,u)),...vertices.slice().reverse().map(s=>at(s,v))],c);
      g.restore();
    }
    if(blade){
      // Glints follow the metal's curvature. Fade the old part of the
      // bevel into separate chips of the local element.
      bossPixels.pixelLine(vertices.map(v=>at(v,.56)),d.rim);
      const samples=vertices.length-1;
      for(let i=0;i<samples;i++){
        const v=vertices[i],next=vertices[i+1],q=i/samples;
        const bias=.2*sin(i*1.94+t*6);
        const left=at(v,.86+bias),right=at(next,.6+bias);
        if(i%3)shape(g,[left,at(v,.31),right],d.rim+"91");
        if(i%2===0)bossPixels.pixelLine([at(v,-.105),at(next,-.09)],d.rim);
        const [x,y]=at(v,.6+bias);
        bossBursts.fleck(d,x,y,6+5*sin(q*pi),q*pi+t*6,.92);
      }
    }
    if(blunt||!blade){
      const shapeAt=f=>{
        const p=f*(vertices.length-1),k=Math.floor(p),a=vertices[k].end,b=vertices[Math.min(k+1,vertices.length-1)].end;
        return [lerp(a[0],b[0],p-k),lerp(a[1],b[1],p-k)];
      };
      bossVfx.ribbon(shapeAt,u=>sin(pi*u)**.72*(blunt?4.6:3.2),t,d,14,.12);
    }
    for(const v of vertices){
      const age=unit((t-v.time)/life),p=at(v,-.07-age*.21);
      const seed=Math.floor(v.time*60);
      if(seed%2===0)bossBursts.fleck(d,p[0]+3*sin(seed),p[1]-age*9,4+seed%5,seed+age*4,.93*(1-age));
    }
    glow(...last.end,blunt?18:12,d.ink,.5);
    g.restore();
  }
  function cut(p,d,t,f,a,dir,r,arc,e){
    if(f>1.39)return;
    const fade=1-ramp(f,.91,1.36);
    const turn=dir*Math.min(arc*.32,1.21)*unit(f*3.4);
    if(Math.abs(turn)>.025){
      // The ground crest shows the dangerous outer reach even when a
      // short claw is facing away from the camera.
      const path=u=>{
        const angle=a-turn*(1-u),rad=r*(.93+.07*u);
        return [p.x+cos(angle)*rad,p.y+sin(angle)*rad-2];
      };
      g.save();g.globalAlpha*=fade;
      bossVfx.ribbon(path,u=>.32+sin(pi*u)**.71*(e?.samples?.length?2.25:5),t,d,21,.095);
      if(!motionReduced)for(let i=1;i<7;i++){
        const k=(t*3+i/6)%1,[x,y]=path(1-k);
        bossBursts.fleck(d,x,y-sin(k*pi)*(6+i),4+i%4,a+dir*k*6,1-k);
      }
      g.restore();
    }
    trail(d,t,e);
  }
  function wake(d,tail,now,t,heavy,e){
    const a=Math.atan2(now.y-tail.y,now.x-tail.x),l=Math.min(66,Math.hypot(now.x-tail.x,now.y-tail.y));
    if(l<3)return;
    trail(d,t,e);
    const w=heavy?11:8;
    if(!motionReduced)for(const side of [-1,1]){
      const path=u=>{
        const v=side*(w*(1-u*.52)+2*sin(u*pi));
        return [now.x-cos(a)*l*(1-u)-sin(a)*v,now.y-6-sin(a)*l*(1-u)+cos(a)*v];
      };
      bossVfx.ribbon(path,u=>sin(pi*u)**.6*(heavy?3.8:2.45),t,d,15,.17);
      for(let i=0;i<4;i++){
        const f=(i*.25+t*4)%1,[x,y]=path(1-f);
        bossBursts.fleck(d,x,y-f*12,5+i*2,f*4*side,1-f);
      }
    }
  }
  function wave(d,p,r,t,f){
    const count=clamp(Math.ceil(r/14),4,12);
    const width=clamp(r/8,2.6,5.5);
    g.save();
    for(let i=0;i<3;i++){
      const path=u=>{
        const a=2*pi*(i+u)/3+f*.74;
        return [p.x+cos(a)*r,p.y+sin(a)*r];
      };
      bossVfx.ribbon(path,u=>1.25+sin(u*pi)**.7*width,t,d,Math.max(18,count*4),.14);
    }
    for(let i=0;i<count;i++){
      const a=2*pi*i/count+f*.74,phase=(i*.377+f*2)%1;
      const x=p.x+cos(a)*r,y=p.y+sin(a)*r;
      if(!motionReduced&&i%2===0)bossBursts.sprite(d,x,y+2,clamp(r*.57,14,44),phase,.94,cos(a)<0?-1:1);
      else bossBursts.fleck(d,x,y-3,6+4*sin(phase*pi),a+phase*3,.96);
    }
    g.restore();
  }
  return {stamp,cut,wake,bolt,wave,trail};
})();
