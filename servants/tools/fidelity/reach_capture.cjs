'use strict';
// Separate film pass. Retain the actual field input and native draw code.
// Stop only the game's animation callback at the legal approach, then
// invoke the same callback once per frame on a 25 Hz clock. Snapshot
// the browser surface at a fixed 640 x 420 crop for the whole action.
const fs=require('node:fs'),path=require('node:path');

async function capture(io,id,folder,choice){
 const {p,f}=io;
 fs.mkdirSync(folder,{recursive:true});
 await f.evaluate(id=>{
  const m=mapperSession.zone.mapper;
  const use=m.use,play=playMotion37,raf=window.requestAnimationFrame;
  const v=window.captureReach={active:false,start:0,n:0};
  const hold=()=>{
   if(v.active)return;
   v.active=true;
   v.start=performance.now();
  };
  window.requestAnimationFrame=function(fn){
   if(fn===frame&&v.active)return 0;
   return raf.call(window,fn);
  };
  playMotion37=(...args)=>{
   const ok=play(...args);
   if(ok)hold();
   return ok;
  };
  m.use=function(key,item){
   const r=use.call(this,key,item);
   if(key===id)hold();
   return r;
  };
  v.finish=()=>{
   window.requestAnimationFrame=raf;
   m.use=use;
   playMotion37=play;
   previous=performance.now();
   if(v.active)requestAnimationFrame(frame);
   delete window.captureReach;
  };
 },id);
 await io.click(id);
 await f.waitForFunction(()=>window.captureReach.active,null,{timeout:27000});
 await io.frames(2);
 try{
  const parent=await p.locator('iframe').boundingBox();
  const data=await f.evaluate(()=>{
   const v=window.captureReach;
   const rect=ctx.canvas.getBoundingClientRect();
   const {x,y}=window.mapperViewport?.stats()||{x:0,y:0};
   return [rect.x+(player.x-x)*rect.width/ctx.canvas.width,
     rect.y+(player.y-y)*rect.height/ctx.canvas.height,sceneScale,player.x,player.y,v.start];
  });
  const {width,height}=p.viewportSize();
  const x=Math.max(0,Math.min(width-640,Math.round(parent.x+data[0]-370)));
  const y=Math.max(0,Math.min(height-420,Math.round(parent.y+data[1]-276)));
  const poses=[];
  let opened=null,selected=false;
  for(let n=0;n<59;n++){
   const r=await f.evaluate(n=>{
    const t=window.captureReach.start+n*40;
    if(n){previous=t-40;frame(t)}
    return [n,modal.open,motion20?.pose,motion20?.clock,!!motion20?.contact,
       state.clockMin,player.x,player.y,mapperSession.zone.mapper.scene.ids.get('cage-front-2').o.door.open];
   },n);
   if(r[1]&&opened===null)opened=n;
   if(choice&&!selected&&opened!==null&&n===opened+7){
    await io.pick(choice);selected=true;
   }
   poses.push(r);
   await p.screenshot({clip:{x,y,width:640,height:420},path:path.join(folder,'f'+String(n).padStart(3,'0')+'.png')});
  }
  fs.writeFileSync(path.join(folder,'film.json'),JSON.stringify({id,data,x,y,poses,opened,selected}));
  if(choice&&!selected)throw Error('Storage did not open');
 }finally{
  await f.evaluate(()=>window.captureReach.finish());
 }
 await io.idle();
}
module.exports={capture};
