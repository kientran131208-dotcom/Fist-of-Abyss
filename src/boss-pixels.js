// Effects have the same pixel pitch as the floor. Draw behind the actors,
// at the mouths, and over the floor in distinct passes. The main canvas
// owns the camera and scales the completed layer exactly once.
const bossPixels = (screen=>{
  function surface(w,h){
    const canvas=document.createElement("canvas");
    canvas.width=w;canvas.height=h;
    return canvas;
  }
  const layer=surface(WIDTH,HEIGHT),ctx=layer.getContext("2d");
  ctx.imageSmoothingEnabled=false;
  function pass(paint,actor){
    ctx.clearRect(0,0,WIDTH,HEIGHT);
    ctx.save();
    try{paint(actor)}finally{ctx.restore()}
    screen.save();
    screen.imageSmoothingEnabled=false;
    screen.drawImage(layer,0,0);
    screen.restore();
  }

  // Keep the dark outlines and bright tips when reducing the source art.
  // Intermediate exposures mix coverage before snapping back to the ramp,
  // never two full, semi-transparent sprites on top of the action.
  const pitch=64,steps=4,cols=6*steps,atlas=surface(cols*pitch,18*pitch);
  function prepare(){
    const original=$("#spellAtlas"),tile=surface(6*pitch,pitch);
    const sample=tile.getContext("2d",{willReadFrequently:true}),out=atlas.getContext("2d");
    sample.imageSmoothingQuality="high";
    const row=out.createImageData(atlas.width,pitch),dst=row.data;
    for(let r=0;r<18;r++){
      sample.clearRect(0,0,tile.width,pitch);
      sample.drawImage(original,(r%2)*960,Math.floor(r/2)*160,960,160,0,0,tile.width,pitch);
      const src=sample.getImageData(0,0,tile.width,pitch).data;
      for(let f=0;f<cols;f++){
        const k=Math.floor(f/steps),t=f%steps/steps;
        for(let y=0;y<pitch;y++){
          let i=4*(y*tile.width+k*pitch),j=4*(y*tile.width+(k+1)%6*pitch);
          let v=4*(y*atlas.width+f*pitch);
          for(let x=0;x<pitch;x++,i+=4,j+=4,v+=4){
            const a=src[i+3]*(1-t),b=src[j+3]*t,total=a+b;
            if(total<45){dst[v+3]=0;continue}
            dst[v+3]=total>194?255:total>124?197:total>80?128:70;
            for(let c=0;c<3;c++){
              const value=(src[i+c]*a+src[j+c]*b)/total;
              dst[v+c]=Math.round((value*1.12-12)/17)*17;
            }
          }
        }
      }
      out.putImageData(row,0,r*pitch);
    }
  }
  function stamp(row,x,y,size,t,angle,alpha,flip,cycle){
    if(size<1||alpha<=0)return;
    const f=cycle?Math.floor(((t%1+1)%1)*cols)%cols:Math.round(unit(t)*(cols-steps));
    const side=Math.max(2,Math.round(size*.5)*2);
    ctx.save();
    ctx.globalAlpha*=unit(alpha);
    ctx.translate(Math.round(x),Math.round(y));
    if(angle)ctx.rotate(angle);
    if(flip<0)ctx.scale(-1,1);
    ctx.drawImage(atlas,f*pitch,row*pitch,pitch,pitch,-side/2,-side/2,side,side);
    ctx.restore();
  }
  // Shared primitives take an optional paint surface. Camera state never
  // leaks into this pass, even while a finisher is zooming in.
  const primitives={
    line:(p,c,w=1)=>line(p,c,w,ctx),
    glow:(x,y,r,c,s=.55)=>glow(x,y,r,c,s,ctx),
    ellipse:(x,y,r,h,c)=>ellipse(x,y,r,h,c,ctx),
    ring:(x,y,r,h,c,w=1)=>ring(x,y,r,h,c,w,ctx),
    pixelLine:(p,c,w=1)=>pixelLine(p,c,w,ctx),
    pixelOval:(x,y,w,h,c,fill=false)=>pixelOval(x,y,w,h,c,fill,ctx),
    gleam:(x,y,n,c)=>gleam(x,y,n,c,ctx),
    paintFoe:(base,key,x,y,sign)=>paintFoe(base,key,x,y,sign,0,false,ctx)
  };
  return {ctx,pass,prepare,stamp,atlas,...primitives};
})(ctx);
