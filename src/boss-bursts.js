// Pixel art on the same grid as the arena. Every sequence is anchored to
// contact, including the short fragments that continue above a ground hit.
const bossBursts=(()=>{
  const {ctx:g,glow,gleam,pixelOval:oval}=bossPixels;
  const {cos,sin,PI:pi}=Math;
  const gear=[],bursts=[],motes=[];
  const zones=new Map();
  function surface(w,h=w){
    const c=document.createElement("canvas");
    c.width=w;c.height=h;
    const a=c.getContext("2d",{willReadFrequently:true});
    a.imageSmoothingQuality="high";
    return a;
  }
  function prepare(){
    const sheet=$("#bossImpacts"),weapons=$("#bossWeapons");
    // Crop by each drawing's baseline and its own gutter, including the
    // wider outstretched wings and the very narrow first frames.
    const cuts=[0,169,336,504,672,837,1009,1168,1337,1536];
    const floor=[164,331,498,664,830,1001,1161,1331,1511];
    const gutter=[0,158,322,497,687,855,1024];
    const centres=[86,251,418,593,770,939];
    const chips=[[873,122,914,161],[937,271,960,297],[879,433,921,491],[955,579,996,611],[947,776,1007,829],[925,961,969,1001],[890,1103,934,1146],[912,1286,944,1321],[907,1400,939,1437]];
    lords.forEach((group,i)=>group.forEach(d=>zones.set(d.key,i)));
    for(let row=0;row<9;row++){
      const strip=surface(96*6,96),x=gutter.slice();
      if(row===5){x[3]=490;x[4]=692}
      if(row===3)x[3]=501;
      if(row===8)x[3]=493;
      for(let j=0;j<6;j++){
        const u=x[j],v=cuts[row],w=x[j+1]-u,h=cuts[row+1]-v;
        strip.drawImage(sheet,u,v,w,h,j*96+48+(u-centres[j])*.48,86+(v-floor[row])*.48,w*.48,h*.48);
      }
      const data=strip.getImageData(0,0,576,96).data;
      // Three exposures between each pair of keys. Mix premultiplied
      // coverage, then snap the translucent fringe back to pixel steps.
      const sequence=surface(96*16,96),tex=sequence.createImageData(96*16,96);
      for(let n=0;n<16;n++){
        const index=Math.floor(n/3),k=n%3/3;
        for(let y=0;y<96;y++){
          let a=4*(y*576+index*96),b=a+(index<5?384:0),p=4*(y*1536+n*96);
          for(let x=0;x<96;x++,a+=4,b+=4,p+=4){
            const left=data[a+3]*(1-k),right=data[b+3]*k,val=left+right;
            if(val<50)continue;
            for(let h=0;h<3;h++)tex.data[p+h]=(left*data[a+h]+right*data[b+h])/val;
            tex.data[p+3]=Math.min(255,(val-34)*1.52);
          }
        }
      }
      sequence.putImageData(tex,0,0);bursts.push(sequence.canvas);
      const [l,t,r,b]=chips[row],chip=surface(20);
      chip.drawImage(sheet,l,t,r-l,b-t,0,0,20,20);motes.push(chip.canvas);
    }
    for(let i=0;i<16;i++){
      const col=i%4,row=Math.floor(i/4),x=[0,317,627,942,1254],y=[0,325,604,940,1254];
      const a=surface(64),u=x[col],v=y[row],w=x[col+1]-u,h=y[row+1]-v;
      a.drawImage(weapons,u,v,w,h,32-w*.10,32-h*.10,w*.20,h*.20);
      gear.push(a.canvas);
    }
  }
  const region=d=>zones.get(d.key)??room.biome;
  function sprite(d,x,y,n,u,alpha=1,flip=1){
    if(u<0||u>=1||n<2)return;
    const f=Math.round(15*unit(u*1.08));
    const size=Math.round(n*(.92+.14*u));
    g.save();g.translate(Math.round(x),Math.round(y));g.scale(flip,1);
    g.globalAlpha*=alpha*(1-ramp(u,.77,1));
    g.drawImage(bursts[region(d)],96*f,0,96,96,-Math.floor(size/2),-Math.round(size*.897),size,size);
    g.restore();
  }
  function fleck(d,x,y,n,a,alpha){
    if(alpha<.03||n<1)return;
    const k=Math.ceil(n);
    g.save();g.globalAlpha*=unit(alpha);g.translate(Math.round(x),Math.round(y));g.rotate(a);
    g.drawImage(motes[region(d)],-k/2,-k/2,k,k);g.restore();
  }
  function debris(d,p,f,r,count){
    if(motionReduced)return;
    const row=region(d),float=row===2||row===7||row===8;
    for(let i=0;i<count;i++){
      const a=i*2.4+row,u=unit((f-i%3*.039)*1.14);
      const reach=r*(.45+(i*17%13)/19)*u*(2-u);
      const x=p.x+cos(a)*reach+(float?sin(5*u+i)*5*u:0),y=p.y+sin(a)*reach*.56;
      const h=4*u*(1-u)*(9+i%4*4)+(float?u*15:0);
      if(!float&&u<.8)oval(x,y,2,1,"#100d204f",true);
      fleck(d,x,y-h,4+i%5,a+u*(i%2?4:-4),1-ramp(u,.52,1));
    }
  }
  function erupt(d,p,f,r,heavy,landing){
    if(f>=1)return;
    const n=clamp(r*(heavy?1.78:1.57),30,86);
    glow(p.x,p.y-5,n*.82,d.ink,.61*(1-f));
    if(f<.48)oval(p.x,p.y,r*(.42+.58*ramp(f,0,.48)),r*(.16+.25*ramp(f,0,.48)),d.ink+"38",true);
    if(landing&&!motionReduced){
      // Landings can put both fighters in front of the impact. The
      // secondary fragments fan out from the feet, inside the warning.
      for(const sign of [-1,1]){
        const u=unit((f-(sign>0?.09:0))*1.12);
        sprite(d,p.x+sign*r*(.4+.35*ramp(u,0,.65)),p.y+6,n*.67,u,.93,sign);
      }
    }else sprite(d,p.x,p.y+4,n,f,motionReduced?.74:.96,p.x<225?1:-1);
    debris(d,p,f,r,heavy?10:6);
  }
  function strike(d,p,t){
    const f=unit(t/.32),counter=p.style==="parry";
    if(f>=1)return;
    const n=counter?52:p.style==="smash"||p.style==="launch"?44:32;
    glow(p.x,p.y,n*.68,counter?"#ffdf63":d.ink,.69*(1-f));
    if(f<.35)gleam(p.x,p.y,8*(1-f*2),counter?"#ffe082":d.rim);
    if(!counter)sprite(d,p.x,p.y+7,n,f,.87);
    if(counter){
      for(let i=0;i<6;i++){
        const a=i*pi/3+f*.32,l=11+24*f*(2-f);
        if(f<.85)gleam(p.x+l*cos(a),p.y+l*sin(a),3*(1-f),"#ffdd81");
      }
    }else debris(d,p,f,n*.75,5);
  }
  function jet(d,p,a,t,r){
    if(motionReduced)return;
    const t0=t*5;
    for(let j=0;j<4;j++){
      const f=(t0+j*.25)%1,v=r*(.63+f*1.92),w=sin(j*4+t*19)*r*.32*f;
      const x=p.x-v*cos(a)-w*sin(a),y=p.y-7-v*sin(a)+w*cos(a);
      fleck(d,x,y,r*(.87-.57*f),a+f*4,.94*(1-f));
    }
  }
  function projectile(art,d,x,y,r,a,t){
    const f=motionReduced?0:t,zone=region(d);
    let index,size=r*2.36,turn=f*6;
    switch(art){
      case "anchor":index=0;turn=a-pi/2;size=r*2.65;break;
      case "flask":index=1;turn=f*5;break;
      case "needle":index=2;size=r*3.06;turn=a;break;
      case "gear":index=3;turn=f*8;break;
      case "blade":index=zone===2?5:zone===5?6:zone===8?7:4;size=r*3.08;turn=a+.25+f*9;break;
      case "star":index=zone===5?8:9;turn=f*4;break;
      case "ice":index=10;turn=a;size=r*2.91;break;
      case "venom":index=11;turn=a;break;
      case "flower":index=12;turn=f*3;break;
      case "spore":index=13;turn=f*3;break;
      case "feather":index=14;turn=a+.58+.18*sin(f*16);size=r*2.95;break;
      case "meteor":index=15;turn=f*4;break;
      default:return false;
    }
    const h=Math.round(size/2);
    g.save();g.translate(Math.round(x),Math.round(y));g.rotate(turn);
    if(index===11&&cos(a)<0)g.scale(1,-1);
    g.drawImage(gear[index],-h,-h,2*h,2*h);
    if(!motionReduced&&sin(f*14)>.65)gleam(-h*.38,-h*.42,2,d.rim);
    g.restore();return true;
  }
  return {prepare,projectile,sprite,jet,strike,erupt,fleck,region};
})();
