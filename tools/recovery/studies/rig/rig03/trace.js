// Run from Playwright only. Copy each requested draw into a synchronized
// transparent surface. Nothing in this file ships in the field page.
(seed)=>{
 const copy=(w=1672,h=941)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g;
 };
 const native=unit,gl=glow;
 const layers={body:copy(),cast:copy(),contact:copy(),dust:copy(),hex:copy()};
 let hero=false,dust=false,count=0,clock=7000;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
 previous=clock-50;
 unit=(p,n)=>{hero=!n;const v=native(p,n);hero=false;return v};
 glow=(x,y,r,c,a)=>{dust=c==='#fbd8a6';gl(x,y,r,c,a);dust=false};
 const dh=drawHex;
 drawHex=(p,st)=>{if(hero){const g=layers.hex;g.save();g.setTransform(ctx.getTransform());
   g.beginPath();for(let i=0;i<6;i++){const a=Math.PI*(.5+i/3);g.lineTo(47*Math.cos(a),25.5*Math.sin(a))}
   g.closePath();g.lineJoin='round';const w=2.5/limit(sceneScale,.55,1.25);
   g.lineWidth=2*w;g.strokeStyle=hexEdge;g.stroke();g.lineWidth=w;g.strokeStyle=hexRed;g.stroke();g.restore()}
   dh(p,st)};
 for(const k of ['drawImage','fillRect']){
   const call=ctx[k].bind(ctx);
   ctx[k]=(...args)=>{
      const dst=dust?'dust':!hero?null:k==='fillRect'?'contact':ctx.globalAlpha<.99?'cast':'body';
      if(dst){const g=layers[dst];if(dst==='body')count++;
         g.save();g.setTransform(ctx.getTransform());g.globalAlpha=ctx.globalAlpha;g.fillStyle=ctx.fillStyle;g.imageSmoothingQuality=ctx.imageSmoothingQuality;g[k](...args);g.restore()}
      return call(...args);
   };
 }
 const step=(dt,save=false)=>{
   clock+=dt;
   if(player.moving||state.combat.action||clock-previous>=38||window.PumpRig?.active?.()){
     count=0;
     for(const g of Object.values(layers))g.clearRect(0,0,1672,941);
   }
   yardFrame(clock);
   const info={time:clock-7000,count,x:player.x,y:player.y,phase:player.phase,heading:heading(player.dir,player.row),
     pose:poseFor(player,state.combat),moving:player.moving,cell:[player.cell.x,player.cell.y],dust:particles.length,
     action:state.combat.action?.kind||null,ap:state.combat.ap,shown:PumpRig.snapshot()};
   if(save){
     const w=304,h=294,l=Math.round(player.x)-124,t=Math.round(player.y)-248;
     const crop=(ids,ground=true)=>{
       const c=copy(w,h);
       if(ground)c.drawImage($('#plate'),-l,-t);
       for(const id of ids)c.drawImage(id==='field'?canvas:layers[id].canvas,-l,-t);
       return c.canvas.toDataURL();
     };
     info.images=[crop(['body'],false),crop(['cast','contact'],false),crop(['dust'],false),
       crop(['dust','hex','body']),crop(['cast','contact','hex','body']),crop(['field']),crop(['cast'],false),crop(['contact'],false)];
   }
   return info;
 };
 const settle=async()=>{if(PumpRig.lib){
   const l=PumpRig.lib;
   for(let i=0;i<2;i++)await Promise.all(l.cached().map(key=>l.load(key)));
 }};
 window.layers03={step,settle};
}
