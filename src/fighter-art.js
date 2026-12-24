// Reject the matte and any fragments of adjacent cells BEFORE downsampling.
// Antialiasing an uncleared cell bakes the light background into dark outlines.
function isolatePose(pixels,cut){
  const {data:d,width:w,height:h}=pixels,n=w*h;
  const labels=new Uint32Array(n),queue=new Uint32Array(n);
  let winner=0,largest=0;
  for(let i=0;i<n;i++){
    if(labels[i]||d[4*i+3]<cut)continue;
    const label=i+1;
    let length=1;
    queue[0]=i;labels[i]=label;
    for(let k=0;k<length;k++){
      const v=queue[k],x=v%w;
      for(let y=v-w;y<=v+w;y+=w){
        for(let u=y-(x>0);u<=y+(x<w-1);u++){
          if(u<0||u>=n||labels[u]||d[4*u+3]<cut)continue;
          labels[u]=label;queue[length++]=u;
        }
      }
    }
    if(length>largest){winner=label;largest=length}
  }
  let floor=0;
  for(let i=0;i<n;i++){
    const a=4*i+3;
    if(labels[i]!==winner||!winner){d[a]=0;continue}
    floor=i;
    d[a]=255;
  }
  return 1+Math.floor(floor/w);
}
const poseCanvas=document.createElement("canvas");
const posePainter=poseCanvas.getContext("2d",{willReadFrequently:true});
function poseTexture(sheet,id,j,cell,floor,scale,cut=154){
  const [x,y,r,b,pivot,lx,ly,rx,ry]=cell;
  const w=r-x,h=b-y;
  poseCanvas.width=w;poseCanvas.height=h;
  posePainter.drawImage(sheet,x,y,w,h,0,0,w,h);
  const pixels=posePainter.getImageData(0,0,w,h);
  const foot=isolatePose(pixels,cut);
  floor??=foot+y;
  posePainter.putImageData(pixels,0,0);
  const texture=document.createElement("canvas");
  texture.width=Math.round(w*2*scale);
  texture.height=Math.round(h*2*scale);
  const g=texture.getContext("2d",{willReadFrequently:true});
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
  g.drawImage(poseCanvas,0,0,texture.width,texture.height);
  // At the game pixel grid, seal only exposed edges. Keep bright hair,
  // cloth, teeth and specular highlights inside the outline untouched.
  const out=g.getImageData(0,0,texture.width,texture.height);
  const d=out.data,row=4*out.width;
  for(let i=3;i<d.length;i+=4)d[i]=d[i]<114?0:255;
  let bottom=0;
  for(let i=3;i<d.length;i+=4){
    if(!d[i])continue;
    if(!d[i-4]&&!d[i+4]&&!d[i-row]&&!d[i+row]){
      d[i]=0;continue;
    }
    bottom=1+Math.floor(i/row);
    if(d[i-4]&&d[i+4]&&d[i-row]&&d[i+row]&&i%row!==3&&i%row!==row-1)continue;
    if(d[i-3]+d[i-2]+d[i-1]>275){
      d[i-3]=22+.29*d[i-3];d[i-2]=12+.27*d[i-2];d[i-1]=35+.32*d[i-1];
    }
  }
  g.putImageData(out,0,0);
  // Register the final pixel of the sole to the same floor as the shadow.
  // All sockets and impact tips get the identical subpixel correction.
  const adjust=Math.round((floor-y)*scale*2)-bottom;
  const at=(cx,cy)=>({x:Math.round((cx-pivot)*scale*2)/2,y:(Math.round((cy-floor)*scale*2)+adjust)/2});
  return {name:"fighter"+id+"."+j,texture,origin:at(x,y),left:at(lx,ly),right:at(rx,ry),frame:j,id,adjust:adjust/2};
}
// Physical near/far hands stay put on kicks and body checks. A punching
// hand takes the lead socket for the entire extension, including wind-up.
function heroJoint(state,hand){
  const {pose,mirror,side}=state;
  const lead=state.reachHand&&side?side:mirror?"right":"left";
  if(hand===lead)return pose.left;
  if(pose.right&&pose.left&&distance(pose.left,pose.right)<7.5)return null;
  return pose.right;
}
// All crops refer to the same six hero paintings. A square shows the scene,
// compact UI uses the face, and an ultimate opens on a narrow eye closeup.
function drawFace(g,index,x,y,w,h,close=false){
  const focusX=[274,260,254,247,253,272][index];
  const focusY=[168,157,142,163,151,160][index];
  const sw=close?251:504,sh=Math.min(504,sw*h/w);
  const left=clamp(focusX-sw/2,4,508-sw);
  const top=clamp(focusY-sh*.46,4,508-sh);
  g.drawImage($("#dojolegends"),(index%3)*512+left,Math.floor(index/3)*512+top,sw,sh,x,y,w,h);
}
