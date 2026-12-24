// Use the same geometry for collision and drawing. The simulation samples
// every frame, but one dodge or hit resolves that pulse for the whole cast.
function spellGeometry(b,draw){
  const {ctx,glow,line,ring,gleam,pixelOval,pixelLine,paintFoe}=bossPixels;
  const s=b.spellCast;
  if(!s)return;
  const d=ascendants[s.world],t=s.age-s.charge,q=unit(s.age/s.charge),p=unit(t/s.duration);
  const {x,y,angle:a,turn}=s;
  const red="#ff5665",gold="#ffe397",warn=q>.8?gold:red;
  const event=(n,hp,inside,u,v)=>{
    if(draw||!inside||s.struck.has(n)||player.invulnerable>0&&!player.dashTime)return;
    s.struck.add(n);
    const before=player.hp;
    damagePlayer(hp,u,v);
    if(s.world===0&&player.hp<before)player.slow=.64;
  };
  const thump=(n,u,v,r)=>{
    if(draw||s.sound.has(n))return;
    s.sound.add(n);
    impact(u,v,regions[s.world].element,r,.32);
    burst(u,v,d.ink,14,64);heavySound(true,.68);
    shake=Math.max(shake,.14);
  };
  const circle=(u,v,r)=>Math.hypot(player.x-u,(player.y-v)/.75)<=r;
  const point=(u,v,r,f)=>bossVfx.mark(u,v,r,f,d,.75);
  function beam(u,v,theta,len,width,hot){
    const dx=Math.cos(theta),dy=Math.sin(theta);
    if(!draw){
      const h=clamp((player.x-u)*dx+(player.y-v)*dy,0,len);
      return Math.hypot(player.x-u-dx*h,player.y-v-dy*h)<width;
    }
    if(hot)bossVfx.sunRay(u,v,theta,len,width,s.age,d);
    else bossVfx.lane(u,v,theta,len,width,q,false,d);
  }
  if(draw){
    ctx.save();
    ctx.beginPath();ctx.rect(bounds.left-5,bounds.top-6,406,201);ctx.clip();
    // The whole warning layer is already subdued during a finisher.
    if(ultimate)ctx.globalAlpha=.60;
  }
  switch(s.id){
    case 0:{ // Pivoting frost breath. The far edge is safe beyond the jaws.
      const theta=a+turn*(-.82+1.64*smooth(p));
      if(t<0&&draw){
        const points=[[b.x,b.y]];
        for(let k=0;k<=22;k++){
          const ang=a+turn*(-.82+1.64*k/22);
          points.push([b.x+Math.cos(ang)*166,b.y+Math.sin(ang)*166]);
        }
        shape(ctx,points,"#3fd7ff34");line(points.slice(1),warn,1);
        beam(b.x,b.y,theta,166,12,false);
        for(const dir of [-1,1])line([[b.x,b.y],[b.x+166*Math.cos(a+dir*.82),b.y+166*Math.sin(a+dir*.82)]],warn);
      }else if(t>=0){
        if(!draw)event(0,18,beam(b.x,b.y,theta,166,12,true),b.x,b.y);
        if(draw){
          bossVfx.frostWake(b.x,b.y,theta,t,d);
        }
      }
      break;
    }
    case 1:{ // Ring of icicles, with a two-tooth escape opening.
      const radius=89-86*smooth(p);
      if(draw){
        bossVfx.sprite("flower",x,y,35,t<0?q*.31:.32+.68*p);
        if(t<0){
          const a=s.turn*.22;
          for(const v of [-.27,.27])line([[x+Math.cos(a+v)*71,y+Math.sin(a+v)*54],[x+Math.cos(a+v)*98,y+Math.sin(a+v)*74]],"#85ffcf",1.6);
        }
      }
      for(let i=1;i<12;i++){
        const ang=TAU*i/12+s.turn*.22;
        const dx=Math.cos(ang),dy=Math.sin(ang);
        const u=x+dx*radius,v=y+dy*radius*.75;
        if(t>=0)event(0,16,circle(u,v,13),u,v);
        if(draw){
          if(t<0){
            line([[u,v],[x+dx*9,y+dy*7]],"#ff758474");
            pixelOval(u,v,12,9,warn);
          }
          bossVfx.prism(u,v,ang+Math.PI,t<0?14+13*q:28,6,d);
          if(t>=0&&p<.82){
            line([[u,v],[u+dx*19,v+dy*14]],"#b4efffc9",1.4);
            gleam(u+dx*8,v+dy*6,2,d.rim);
          }
        }
      }
      if(p>.9)thump(0,x,y,27);
      break;
    }
    case 2:{ // The center underneath the dragon is the eye of the shock.
      const u=clamp(x,bounds.left+b.radius,bounds.right-b.radius);
      const v=clamp(y,bounds.top+b.radius/2,bounds.bottom-b.radius/2);
      if(t>=0){
        thump(0,u,v,28);
        event(0,22,circle(u,v,92)&&!circle(u,v,28),u,v);
      }
      if(draw){
        ctx.beginPath();ctx.ellipse(u,v,92,69,0,0,TAU);ctx.ellipse(u,v,28,21,0,0,TAU);
        ctx.fillStyle=t<0?"#ff203c42":"#54eaff88";ctx.fill("evenodd");
        ring(u,v,92,69,t<0?warn:d.rim,1.5);ring(u,v,28,21,"#91ffe0",2);
        ring(u,v,28+64*q,21+48*q,"#fff0b2");
        bossVfx.glacierRing(u,v,p,t>=0,d,turn);
      }
      break;
    }
    case 3:{ // Each fist locks onto an earlier footprint.
      for(const [k,pos] of s.targets.entries()){
        const age=t-k*.39,u=pos.x,v=pos.y;
        if(age>.31)continue;
        if(age>=0){thump(k,u,v,29);event(k,12,circle(u,v,25),u,v)}
        if(draw){
          if(age<0)point(u,v,25,unit(1+age/(k?.51:s.charge)));
          if(age>-.24)bossVfx.hammer(u,v,age,d,k%2?1:-1);
        }
      }
      break;
    }
    case 4:{ // Opposed fire walls leave a visible, fixed horizontal gate.
      const gap=s.gap;
      for(const side of [-1,1]){
        const X=225+side*(196-206*p);
        if(t>=0)event(0,19,Math.abs(player.x-X)<13&&Math.abs(player.y-gap)>23,X,player.y);
        if(draw){
          if(t<0){
            const low=side>0?gap+23:47,high=side>0?239:gap-23;
            box(ctx,26,low,398,high-low,"#e4152f36");
            pixelLine([[27,gap+side*23],[422,gap+side*23]],"#89ffe1",2);
            const ax=X-side*q*144;
            for(let j=55;j<240;j+=25)if(Math.abs(j-gap)>25)pixelLine([[ax+side*6,j-5],[ax,j],[ax+side*6,j+5]],warn,2);
          }
          bossVfx.fireWall(X,gap,t,side,d);
        }
      }
      break;
    }
    case 5:{ // Three fissures race away from the gauntlets.
      if(t>=0)thump(0,b.x,b.y,18);
      for(const tilt of [-.72,0,.72])for(let j=1;j<=12;j++){
        const ang=a+tilt,dx=Math.cos(ang),dy=Math.sin(ang);
        const u=b.x+dx*j*16+dy*(j%2?3:-3),v=b.y+dy*j*16+dx*(j%2?-3:3);
        const age=t-.041*j;
        if(age>.35)continue;
        if(age>=0)event(0,18,circle(u,v,13),u,v);
        if(draw){
          if(age<0){
            pixelOval(u,v,12,9,"#ee322848",true);
            pixelLine([[u-7*dx,v-7*dy],[u,v],[u+10*dx,v+10*dy]],warn,2);
          }else{
            bossVfx.lava(u,v,age,j,ang,d);
          }
        }
      }
      break;
    }
    case 6:{ // The cross rotates around a fixed center, leaving an inner pocket.
      if(draw)bossVfx.loop("eclipse",b.x,b.y,61,s.age*1.25);
      for(let j=0;j<4;j++){
        const theta=a+Math.PI*.5*j+p*1.27*turn,dx=Math.cos(theta),dy=Math.sin(theta);
        const hit=beam(b.x+dx*23,b.y+dy*23,theta,262,7,t>=0);
        if(t>=0)event(0,17,hit,b.x,b.y);
        if(draw){
          const u=b.x+dx*68,v=b.y+dy*68;
          pixelLine([[u-dx*5,v-dy*5],[u-7*dy*turn,v+7*dx*turn],[u+dx*5,v+dy*5]],d.rim,2);
          bossVfx.gate(b.x+dx*23,b.y+dy*23,t>=0?1:0,q,d);
        }
      }
      break;
    }
    case 7:{ // Two curtains of falling feathers, swapping the open lanes.
      for(let k=0;k<2;k++){
        const age=t-k*.78;
        if(age>.35||k&&age<-.58)continue;
        for(let j=0;j<6;j++){
          if((j-s.lane+k+6)%3===1)continue;
          const u=60+j*66;
          if(age>=0)event(k,15,Math.abs(player.x-u)<=32,u,48);
          if(draw){
            const h=unit(1+age/(k?.58:1));
            box(ctx,u-32,48,64,192,age<0?"#f5134929":"#f825884e");
            if(age>=0){
              for(let col=-1;col<=1;col++){
                const start=motionReduced?95:(age*470+j*33+col*60+245)%245;
                const at=u+col*19;
                pixelLine([[at,Math.max(48,start-34)],[at,Math.min(239,start+42)]],"#ff66984d",3);
                if(start>48&&start<239)gleam(at,start,2,d.rim);
              }
            }
            for(const side of [-31,31])pixelLine([[u+side,48],[u+side,239]],age<0?warn:d.rim);
            pixelLine([[u-31,48+190*h],[u+31,48+190*h]],gold,2);
            if(age<0)bossVfx.loop("eclipse",u,53,39,s.age+j*.13,0,.8);
            for(let n=0;n<13;n++){
              const xx=u+(n*27)%50-24,yy=48+((n*37+age*(age<0?22:410)+260)%190);
              if(age>=0)line([[xx+2,Math.max(48,yy-14)],[xx,yy]],"#ff78bca6",1.5);
              bossVfx.feather(xx,yy,n,s.age,age>=0);
            }
          }
        }
      }
      break;
    }
    case 8:{ // Three scything copies, each tied to its own moving hitbox.
      for(const [i,z] of s.targets.entries()){
        const age=t-i*.49;
        if(age>.49||age<-.84)continue;
        const u=x-119*z.dx,v=y-119*z.dy;
        const amount=ramp(age,0,.49)*238;
        const X=u+z.dx*amount,Y=v+z.dy*amount;
        if(age>=0)event(i,14,circle(X,Y,24),X,Y);
        if(draw){
          if(age<0)beam(u,v,Math.atan2(z.dy,z.dx),238,17,false);
          ctx.save();ctx.globalAlpha*=age<0?.46:.81;
          glow(X,Y-15,30,d.ink,.6);
          ctx.translate(X,Y);ctx.scale(.66,.66);
          const key=sampleEnemy([26,-.49,27,-.28,28,-.09,29,.06,30,.22,34,.36,35,.43,26],age);
          paintFoe(d.id,key,0,0,z.dx<0?-1:1);
          ctx.restore();
          if(age>=0){
            pixelOval(X,Y,24,18,d.rim);
            bossVfx.swirl(X,Y-11,26,Math.atan2(z.dy,z.dx)+age*6,2.75,9,d);
            for(let j=1;j<=3;j++){
              const f=ramp(age-.043*j,0,.49)*238;
              bossVfx.feather(u+z.dx*f,v+z.dy*f-10,j,s.age,true);
            }
          }
        }
      }
      break;
    }
  }
  if(draw)ctx.restore();
}

