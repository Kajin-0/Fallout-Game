// Run inside a fresh local page only. Independently decoded one-cell PNGs
// and the actual drawable atlas use the same Canvas2D sampling settings.
()=>{
 function canvas2(w=320,h=272){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const g=c.getContext('2d',{willReadFrequently:true});
   g.imageSmoothingQuality='high';return g;
 }
 function data(g){return g.getImageData(0,0,g.canvas.width,g.canvas.height).data}
 function plane(g){
    const src=data(g);
    let alpha='';
    for(let i=3;i<src.length;i+=4)alpha+=String.fromCharCode(src[i]);
    return btoa(alpha);
 }
 const baselines=new Map(),heights=[96,148,214];
 const back=canvas2(),test=canvas2(),control=canvas2();
 for(const bg of ['coal','chalk','checks','yard']){
   const g=canvas2();
   if(bg==='yard')g.drawImage($('#plate'),395,319,320,272,0,0,320,272);
   else if(bg==='checks')for(let y=0;y<272;y+=9)for(let x=0;x<320;x+=9){
      g.fillStyle=((x+y)%18)?'#fcf900':'#17005e';g.fillRect(x,y,9,9)
   }else{g.fillStyle=bg==='coal'?'#101615':'#fff5ec';g.fillRect(0,0,320,272)}
   baselines.set(bg,g.canvas);
 }
 const stamp=(g,h,cast,body)=>{
   g.save();g.translate(143,261);const z=h/202;
   if(cast){
     g.save();g.globalAlpha=.47;g.transform(.97,-.055,-.57,.225,0,-h*.036);
     g.drawImage(cast,-160*z,-261*z,320*z,272*z);g.restore();
     // Identical contact underneath each. Contact is painted with the actual
     // field function in the independent synchronized field captures.
     g.save();g.scale(1,.37);
     const shade=g.createRadialGradient(0,-h*.05,0,0,-h*.05,h*.38);
     shade.addColorStop(0,'rgba(16,9,2,.78)');shade.addColorStop(1,'rgba(16,9,2,0)');
     g.fillStyle=shade;g.fillRect(-h,-h,h*2,h*2);g.restore()
   }
   body(g,z);g.restore();
 };
 async function run([row,n,src,take]){
   const img=new Image();img.src=src;await img.decode();
   const isolated=canvas2();isolated.drawImage(img,0,0);
   const tile=PumpRig.entry('played',row,n),atlas=data(tile.getContext('2d')),ind=data(isolated);
   let raw=0,matte=0;
   for(let i=0;i<atlas.length;i++)if(atlas[i]!==ind[i]){raw++;if(i%4===3)matte++}
   const actual=shadowOf(row,n),solo=canvas2(160,136);solo.imageSmoothingQuality='low';
   solo.drawImage(isolated.canvas,0,0,160,136);solo.globalCompositeOperation='source-in';
   solo.fillStyle='#140f0b';solo.fillRect(0,0,160,136);
   const count=[],pics=[];
   for(const h of heights)for(const [bg,c] of baselines)for(const shadow of [false,true]){
     test.drawImage(c,0,0);control.drawImage(c,0,0);
     stamp(test,h,shadow?actual:null,(g,z)=>drawSuit(g,row,n,0,h*.055,h));
     stamp(control,h,shadow?solo.canvas:null,(g,z)=>g.drawImage(isolated.canvas,-160*z,h*.055-261*z,320*z,272*z));
     const a=data(test),b=data(control);
     let diff=0,worst=0;
     for(let j=0;j<a.length;j+=4){
       const e=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));
       if(e>0){diff++;worst=Math.max(worst,e)}
     }
     count.push({h,bg,shadow,diff,worst});
     if(take===h)pics.push([test.canvas.toDataURL(),control.canvas.toDataURL()]);
   }
   return {raw,matte,count,pics}
 }
 function alphas([row,n,h,variants]){
    const out={};
    for(const name of variants){
      if(name!=='idle')PumpRig.select(name);
      const g=canvas2(352,304);
      drawSuit(g,row,name==='idle'?0:n,176,261+h*.055,h);
      out[name]=plane(g);
    }
    PumpRig.select('played');return out
 }
 window.compare03={run,alphas}
}
