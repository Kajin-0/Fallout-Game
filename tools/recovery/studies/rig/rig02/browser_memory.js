// Read the dimensions actually returned by Chromium and record disposal.
// No replacement images and no changes to scene, atlas selection or timing.
(()=>{
 const bm={live:0,peak:0,created:0,closed:0,pending:0,maxPending:0};
 const bytes=new WeakMap(),decode=window.createImageBitmap.bind(window);
 const release=ImageBitmap.prototype.close;
 ImageBitmap.prototype.close=function(){
    if(bytes.has(this)){bm.live-=bytes.get(this);bm.closed++;bytes.delete(this)}
    return release.call(this);
 };
 window.createImageBitmap=async function(...args){
    bm.pending++;bm.maxPending=Math.max(bm.maxPending,bm.pending);
    try{
       const image=await decode(...args),n=image.width*image.height*4;
       bytes.set(image,n);bm.created++;bm.live+=n;bm.peak=Math.max(bm.live,bm.peak);
       return image;
    }finally{bm.pending--}
 };
 window.readMemory=()=>{
   const images=new Set(),canvases=new Set(document.querySelectorAll('canvas'));
   const gather=el=>{
      if(el instanceof HTMLImageElement)images.add(el);
      if(el instanceof HTMLCanvasElement)canvases.add(el);
      if(Array.isArray(el))el.forEach(gather);
   };
   if(typeof art==='object')Object.values(art).forEach(gather);
   Array.from(document.images).forEach(gather);
   return {...bm,visibleCanvasBacking:[...canvases].reduce((v,c)=>v+c.width*c.height*4,0),
      observedImgElements:images.size,observedImgBytes:[...images].reduce((v,c)=>v+c.naturalWidth*c.naturalHeight*4,0),
      heapJS:performance.memory?.usedJSHeapSize};
 };
})();
