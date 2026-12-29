'use strict';
// Four head banks share the original body plates. Only the visible donor, exposed
// skin and nearer triangles have runs. All coordinates are local to a source cell.
const Appearance=(()=>{
 const ids=['','A','B','C','D'],key='gate.appearance.1',pages=[];
 const clean=id=>ids.includes(id)?id:'';
 let spans;
 function preference(){try{return clean(localStorage.getItem(key))}catch{return ''}}
 function apply(id){
  state.appearance=clean(id);
  try{localStorage.setItem(key,state.appearance)}catch{}
 }
 async function load(){
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(identitySpans):Uint8Array.from(atob(identitySpans),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  const [raw,...loaded]=await Promise.all([new Response(stream).arrayBuffer(),
   ...identitySources.map((url,i)=>loadImage('Appearance '+ids[i+1],url,60000)),
   loadImage('Vault terminal views',terminalHeadPage,60000)]);
  spans=new DataView(raw);pages.push(...loaded);
 }
 const make=()=>document.createElement('canvas').getContext('2d');
 const layer=make(),tint=make(),cache=new Map();
 const tones=[[208,150,113],[119,72,51],[196,141,103],[157,98,68]];
 const donor={Vault:[179,121,85],Jacket:[184,139,108],Leather:[183,133,97],Metal:[187,135,98],
  Peasant:[170,119,85],Combat:[184,135,105]};
 function clear(g,w,h){
  if(g.canvas.width<w||g.canvas.height<h){g.canvas.width=w;g.canvas.height=h}
  g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
 }
 function create(id,skin,angle,at,img,sx,sy,w,h,blit){
  const i=ids.indexOf(id)-1, pad=12;
  const g=make(),cv=g.canvas;cv.width=w+2*pad;cv.height=h+2*pad;
  g.translate(pad,pad);blit(g,img,sx,sy,w,h,0,0,w,h);
  const next=()=>{const n=spans.getUint16(at,true);at+=2;return n};
  const x=next()/16,y=next()/16,size=next()/800;
  function mask(){
   let n=next();const path=new Path2D();
   while(n--)path.rect(next(),next(),next(),1);
   return path;
  }
  const erase=mask(),near=mask(),exposed=mask();
  // Multiply or lift the individual color channels without replacing the
  // original fingers, highlights or arm musculature by a flat color.
  clear(tint,w,h);
  blit(tint,img,sx,sy,w,h,0,0,w,h);
  const ratio=tones[i].map((c,j)=>c/donor[skin][j]);
  for(const op of ['multiply','screen']){
   tint.globalCompositeOperation=op;
   const rgb=ratio.map((v,j)=>op==='multiply'?Math.min(255,Math.round(v*255)):
    Math.max(0,Math.round((tones[i][j]-donor[skin][j])*255/(255-donor[skin][j]))));
   tint.fillStyle='rgb('+rgb.join(',')+')';tint.fill(exposed);
  }
  g.save();g.clip(exposed);g.globalCompositeOperation='source-atop';
  g.drawImage(tint.canvas,0,0,w,h,0,0,w,h);g.restore();
  // A null terminal angle retains hand tint but has no surviving head.
  if(skin!=='Combat'&&angle!==terminalHeadStart){
   g.globalCompositeOperation='destination-out';g.fill(erase);
   const [u,v,a,b,ax,ay]=identityRects[i][angle];
   clear(layer,cv.width,cv.height);
   layer.save();layer.translate(pad,pad);
   blit(layer,pages[angle>terminalHeadStart?identitySources.length:i],u,v,a,b,x-ax*size,y-ay*size,a*size,b*size);
   layer.globalCompositeOperation='destination-out';layer.fill(near);layer.restore();
   g.globalCompositeOperation='source-over';
   g.drawImage(layer.canvas,0,0,cv.width,cv.height,-pad,-pad,cv.width,cv.height);
  }
  return {cv,pad};
 }
 function target(g,id,skin,row,pose,blit=combatPages.blit){
  if(!id||skin==='T51b'||!spans)return g;
  // Old armor punch banks start and finish on the standing cell.
  if(skin!=='Vault'&&(pose===109||pose===118))pose=0;
  const record=identityIndex[skin]?.[pose];
  if(!record)return g;
  const angle=record[row*2],at=record[row*2+1];
  return {drawImage(img,sx,sy,w,h,x,y,dw,dh){
   const token=id+':'+skin+':'+row+':'+pose+':'+(blit===combatPages.blit?armorSize>164:'intake');
   let entry=cache.get(token);
   if(!entry){
    entry=create(id,skin,angle,at,img,sx,sy,w,h,blit);
    if(cache.size>=36)cache.delete(cache.keys().next().value);
    cache.set(token,entry);
   }
   const {cv,pad}=entry;
   g.drawImage(cv,x-pad*dw/w,y-pad*dh/h,cv.width*dw/w,cv.height*dh/h);
  }};
 }
 function memory(){
  const bytes=c=>4*c.width*c.height;
  return {mask:spans.byteLength,atlas:pages.reduce((n,a)=>n+4*a.naturalWidth*a.naturalHeight,0),
   cache:[...cache.values()].reduce((n,e)=>n+bytes(e.cv),0)+bytes(layer.canvas)+bytes(tint.canvas)};
 }
 return {load,apply,clean,preference,target,memory,page:id=>pages[ids.indexOf(id)-1]};
})();
