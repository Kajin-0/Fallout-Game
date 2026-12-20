'use strict';
// Render the existing local preview route, including the actual floor draw,
// actor occlusion, lighting and cached shadow. Never call a story trigger.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),{spawn}=require('node:child_process');
const {once}=require('node:events');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 let pipe;
 const errors=[],steps=[],out=process.argv[3];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href+'?motionLab=1',{timeout:90000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:60000});
  await page.evaluate(()=>{
   const send=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===frame?0:send(f);
   const old=drawCast;
   drawCast=(...a)=>{if(a[6])window.observed=a.slice(0,6);return old(...a)};
   window.proof=document.createElement('canvas');proof.width=1152;proof.height=688;
   Math.random=()=>.24;
  });
  await page.waitForTimeout(200);
  pipe=spawn(process.env.FFMPEG,['-y','-loglevel','error','-f','image2pipe','-r','200/19','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'lab.mp4')],{stdio:['pipe','ignore','inherit']});
  const close=once(pipe,'close');
  for(const [name,n] of [['Pool',7],['Chest',19],['Chunk',22]])for(const d of [5,0,1,2,3,4]){
   for(let i=0;i<n+5;i++){
    const [jpg,pose]=await page.evaluate(([name,d,i])=>{
     if(!i){
      restart();setSize(148);
      if(!GateMotionLab.play(name,'Vault',d))throw Error('lab');
     }else maleMotion.tick(.095);
     maleMotion.demo.t=(i+.01)*.095;
     now+=.095;
     const sample=GateMotionLab.sample();window.observed=null;renderScene16();
     const [skin,bearing,key,x,y,h]=observed;
     if(skin!=='Vault'||bearing!==d||key!==sample.pose)throw Error(key);
     const g=proof.getContext('2d');
     g.fillStyle='#232521';g.fillRect(0,0,1152,688);
     g.font='20px sans-serif';g.fillStyle='#ede0cc';
     g.fillText('MOTION LAB ONLY     /     '+key+'     /     '+['NE','E','SE','SW','W','NW'][d],18,30);
     for(const [u,v,s] of [[10,192,1],[394,44,2]]){
      g.fillStyle='#61594c';g.fillRect(u,v,374*s,296*s);
      g.drawImage(canvas,Math.round(x)-187,Math.round(y)-199,374,296,u,v,374*s,296*s);
      g.fillStyle='#ede0cc';g.fillText(s+'×     game canvas',u+9,v+296*s+26);
     }
     return [proof.toDataURL('image/jpeg',.97).split(',')[1],key];
    },[name,d,i]);
    const expected=name==='Pool'?(i<6?'body/Forward:'+i:'body/Pool:0'):'body/'+name+':'+Math.min(i,n-1);
    assert.equal(pose,expected);
    if(i===n-1||d===5&&[1,3,7,10,14,16,17].includes(i))fs.writeFileSync(path.join(out,'lab-'+name+'-'+d+'-'+i+'.jpg'),Buffer.from(jpg,'base64'));
    steps.push([steps.length,name,d,i,pose]);
    if(!pipe.stdin.write(Buffer.from(jpg,'base64')))await once(pipe.stdin,'drain');
   }
  }
  pipe.stdin.end();assert.equal((await close)[0],0);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'lab.json'),JSON.stringify(steps));
  console.log('PASS lab playback',steps.length,'frames');
 }finally{if(pipe&&!pipe.stdin.writableEnded)pipe.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
