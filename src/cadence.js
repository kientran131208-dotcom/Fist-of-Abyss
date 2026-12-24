// Extra full-body drawings. Keep original cell numbers intact for boss
// transformations, weapon masks, echoes, HUD portraits and death poses.
const foeMotion=(()=>{
 const sequences=Object.create(null);
 function prepare(){
   const atlas=$("#cadence"),cells=/* CADENCE_RECTS */{};
   const inbetweens=$("#insteps"),drawings=/* BOSS_BETWEENS */{};
   for(const [base,frames] of Object.entries(cells)){
     const row=foeCells[base],gait=enemyGaits[base];
     const [pass,extend,load,swing,fold,land]=frames.map(cell=>{
       wildTextures.set(cell,atlas);
       return row.push(cell)-1;
     });
     const heavy=gait.weight>1.45,fly=gait.hover>0;
     const evolved=ascendants.some(d=>d.id===base);
     const bounds=/^(runner.|boar|jackal|starwolf|moonstag|lionstone|salamander|salamanderII)$/.test(base);
     // Short sheets reuse their first three images. Alternate the two
     // foot plants with passing drawings, keeping either foot on the beat.
     const compact=new Set(row.slice(0,6)).size<5;
     let walk;
     if(compact)walk=fly?[0,pass,1,3,extend,4]:[0,pass,2,3,extend,6];
     else if(evolved)walk=[0,pass,1,2,extend,3,4,6];
     else if(fly)walk=[0,pass,1,2,3,extend,4,5];
     else if(bounds)walk=[0,1,pass,2,extend,3,4,5];
     else walk=[0,1,pass,2,3,extend,4,5];
     // Retain every original key at the same distance or flight time.
     // Interleave one complete sprite per gap, including last -> first.
     // The simulation still uses the original count for foot contacts.
     const steps=walk.length,between=drawings[base];
     if(between){
       if(between.length!==steps)throw Error("Missing walk frames: "+base);
       walk=walk.flatMap((key,i)=>{
         const cell=between[i];
         wildTextures.set(cell,inbetweens);
         return [key,row.push(cell)-1];
       });
     }
     sequences[base]={pass,extend,load,swing,fold,land,steps,walk,fly,heavy,bounds,
       rise:Math.max(...gait.rise),reach:evolved?30:8,ready:evolved?28:7,
       airborne:compact?10:15,compact};
   }
 }
 function height(s,f){
   if(s.bounds)return s.rise*Math.sin(f*Math.PI)**2;
   return (s.heavy?1.55:2.1)*Math.sin(f*TAU)**2;
 }
 // Sample at the travelled distance, not at the browser's refresh rate.
 function stride(a,m,s,t,state){
   const step=m.hover?t*(s.heavy?1.4:1.78):a.stride/m.span;
   const f=step%1;
   state.key=s.walk[Math.floor(f*s.walk.length)];
   if(motionReduced)return 0;
   const cycle=f*TAU;
   const flip=state.sign;
   if(s.fly){
     state.x+=flip*Math.sin(cycle)*.95;
     return (1-Math.cos(cycle))*1.6;
   }
   state.x+=flip*Math.sin(cycle*2)*(s.heavy?.86:.62);
   return height(s,f);
 }
 function startStop(a,m,s,state,blend){
   const f=a.stride/m.span%1;
   if(blend>.55)state.key=s.walk[Math.floor(f*s.walk.length)];
   else state.key=blend>.14?s.pass:6;
   return height(s,f)*smooth(blend);
 }
 // Preserve the contact key and each class's gameplay clock. A short
 // step winds up the shoulders before the original raised-hand drawing.
 function strike(a,s,key,q,wind){
   if(wind){
     if(q<.12)return 6;
     if(q<(s.heavy?.37:.32))return s.load;
     if(q<.57)return s.compact?s.ready:key;
     if(q<.81)return s.ready;
     if(q<.96)return s.swing;
     return s.reach;
   }
   if(q<.23)return key;
   if(q<.48)return s.swing;
   if(q<.76)return s.bounds||a.kind==="cinder"?s.land:s.load;
   return q<.91?s.pass:6;
 }
 // Separate reaction tracks for a jab, a launcher and a heavy knockdown.
 // Flight and wall contacts have priority over returning to idle.
 function hit(a,s,p){
   if(p<.19)return s.fold;
   if(a.air||a.bowling>0){
     const t=a.air?1-a.air.time/a.air.total:p;
     return t<.19?9:t<.68?10:t<.88?s.airborne:s.land;
   }
   if(a.broken>0||a.landing>.05)return s.land;
   if(p>.7&&a.stun>.17)return s.fold;
   if(a.stagger.heavy){
     if(p<.4)return 9;
     if(p<.62)return 10;
     if(p<.81)return s.land;
     return p<.94?s.fold:6;
   }
   return p<.45?9:p<.7?s.fold:p<.91?s.load:6;
 }
 function kick(base,f,wall,slam,landed,key){
   const s=sequences[base];
   if(!s)return key;
   if(wall)return f.t-f.bonk<.036?s.fold:9;
   if(slam)return s.land;
   if(f.t<.032)return s.fold;
   if(landed){
     const dt=f.t-f.duration;
     return dt<.065?s.land:dt<.105?s.fold:6;
   }
   if(f.t<.069)return 9;
   if(!f.hold&&!f.drop&&f.t>f.duration*.78)return s.airborne;
   return key;
 }
 // A spell can contain multiple sweeps, jumps and projectiles. Sample
 // each local warning and active interval, not just the first windup.
 function duel(b,base,original){
   const s=sequences[base],cast=b.spellCast;
   // Thrown hammers use the source poses with the existing hand mask.
   if(!s||cast.unarmed||cast.returning||cast.stopped)return original;
   if(cast.won)return cast.end-cast.age>.19?s.fold:s.land;
   const motion=cast.motion;
   if(!motion){
     if(cast.pose!=null){
       if(cast.pose<6)return s.walk[Math.floor((b.stride/enemyGaits[base].span%1)*s.walk.length)];
       return original;
     }
     const t=cast.pulse?.h??(cast.age-cast.charge);
     if(t<0)return sampleEnemy([6,.13,s.load,.39,s.ready,.81,s.swing],unit(1+t/(cast.pulse?.lead||cast.charge||1)));
     return sampleEnemy([s.reach,.12,s.swing,.21,s.load,.32,6],t);
   }
   const q=motion.q;
   if(cast.pose===9||cast.pose===11)return original;
   if(q<0){
     if(motion.kind==="slam")return sampleEnemy([s.land,-.79,s.pass,-.63,s.load,-.43,s.ready,-.14,s.swing],q);
     const turn=s.heavy?-.66:-.58;
     return sampleEnemy([6,-.87,s.load,turn,s.ready,-.19,s.swing],q);
   }
   switch(motion.kind){
     case "slam":return sampleEnemy([s.reach,.31,s.land,.68,s.fold,1.05,s.load,1.32,6],q);
     case "thrust":return sampleEnemy([s.swing,.17,s.reach,.66,s.swing,.85,s.load,1,6],q);
     case "sweep":return sampleEnemy([s.swing,.15,s.reach,.6,s.swing,.84,s.load,1.1,6],q);
     case "shoot":return sampleEnemy([s.reach,.36,s.swing,.64,s.load,.94,6],q);
     default:return original;
   }
 }
 function preview(base){
   const s=sequences[base];
   return s?[...s.walk,6,s.load,s.ready,s.swing,s.reach,s.swing,s.load,6,s.fold,9,10,s.land,s.fold,6]:null;
 }
 return {prepare,sequences,height,stride,startStop,strike,hit,kick,duel,preview};
})();
