'use strict';
// Trace live unit -> drawCast -> castFrame -> decoded sheet, including both
// boundaries of each timed exposure. Also exercise the numeric fallback in isolation.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
function inspect(skin){
 const check=(v,k)=>{if(!v)throw Error(k)};
 restart();setSize(148);
 const item=skin.toLowerCase();
 if(skin!=='Vault'){state.bag[item]=1;check(wear(state,item),'wear')}
 check(playerSkin()===skin,'skin');state.appearance='';state.active=0;
 const dc=drawCast,cf=castFrame,di=CanvasRenderingContext2D.prototype.drawImage;
 let last,raw,look,hero,atlas=0,loops=0,stencils=0,numeric=0;
 const images=new Map(),frames=[],stable=[player.x,player.y,state.combat.ap].join('/');
 const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 c.canvas.width=156;c.canvas.height=142;
 const draw=(k,d,id='')=>{
  c.clearRect(0,0,156,142);castFrame(c,skin,d,k,78,100,82,id);
  check(c.getImageData(0,0,156,142).data.some((b,i)=>i%4===3&&b>=90),'empty '+skin+' '+k+' '+d);
 };
 try{
  drawCast=(...a)=>{if(a[6])last=a.slice(0,6);return dc(...a)};
  castFrame=(...a)=>{
   if(a[0]===ctx&&a[1]===skin){hero=a[3];look=a[7];}
   return cf(...a);
  };
  CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
   if(this===ctx&&args.length===8&&img instanceof HTMLImageElement)raw=[img,args.slice(0,4)];
   return di.call(this,img,...args);
  };
  for(const id of ['pistol','pistol223','plasmaPistol']){
   state.bag[id]=1;equip(state,id,0);maleMotion.interrupt();
   check(maleMotion.held()===id,'hold '+id);
   for(let d=0;d<6;d++){
    player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
    // All sidearms use the pistol bank. Only the Vault player has a
    // local idle origin and 35 separately rendered interior poses.
    const vault=skin==='Vault',span=vault?1.155/36:.105;
    const start=vault?72.91:690*.105;
    if(vault){
     maleMotion.interrupt();now=start;unit(player,0);
     check(hero==='pistol/Idle:0','mid-wipe entry');
    }
    for(let i=vault?0:-1;i<=(vault?36:11);i++)for(const eps of [.00001,span-.00001]){
     now=start+i*span+eps;
     const brush=vault&&i>0&&i<36;
     const name=brush?'pistol/Wipe':'pistol/Idle';
     const key=brush?i-1:vault||i<0||i>10?0:i,k=name+':'+key;
     last=raw=hero=null;unit(player,0);
     check(last&&last[0]===skin&&last[1]===d&&last[2]===k&&hero===k&&!look,'live '+[skin,d,k,hero,last]);
     const [sheet,x,y,w,h]=humanFrames[skin][name][key][d];
     if(!images.has(sheet)&&raw&&raw[0].src===new URL(humanSheets[sheet],location.href).href)images.set(sheet,raw[0]);
     check(raw&&raw[0]===images.get(sheet),'wrong sheet '+k);
     check(raw[1].join() === [x,y,w,h].join(),'wrong crop '+k);
     check(shiftShadows.has(':'+skin+':'+d+':'+k),'shadow '+k);
     check([player.x,player.y,state.combat.ap].join('/')===stable,'simulation changed');
     frames.push([id,d,i,key,sheet,x,y,w,h]);loops++;
    }
   }
  }
 } finally {
  drawCast=dc;castFrame=cf;CanvasRenderingContext2D.prototype.drawImage=di;
 }
 const keys=[];
 for(const [name,rows] of Object.entries(humanFrames[skin]))rows.forEach((_,i)=>keys.push(name+':'+i));
 for(const [name,rows] of Object.entries(runCells[skin]))rows.forEach((_,i)=>keys.push(name+'/Run:'+i));
 const range=(a,l)=>Array.from({length:l},(_,i)=>a+i);
 const numbers=[...range(0,17),...range(skin==='Vault'?109:110,skin==='Vault'?10:8),...range(119,16),...range(200,skin==='Vault'?21:13),...range(400,20)];
 for(let d=0;d<6;d++){
  for(const k of keys){
   draw(k,d);atlas++;
   if(k.startsWith('pistol/Wipe:'))for(const id of 'ABCD'){draw(k,d,id);stencils++}
  }
  for(const k of [...numbers,...range(300,33)]){draw(k,d);numeric++}
  for(const k of [0,5,'pistol/Idle:3','pistol/Idle:6','huntingRifle/Walk:2','huntingRifle/Stop2:1','huntingRifle/Stop2:2','huntingRifle/FireHigh:1',204]){
   for(const id of 'ABCD'){draw(k,d,id);stencils++}
  }
 }
 return {skin,atlas,loops,stencils,numeric,frames};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const [file,out]=process.argv.slice(2);
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  const errors=[],report=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,80))});
  await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
  for(const n of ['Metal','Jacket','Leather','Combat','Vault']){
   const r=await p.evaluate(inspect,n);report.push(r);
   console.log(n,r.atlas,r.numeric,r.stencils,r.loops);
  }
  assert.deepEqual(errors,[]);
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'poses21.json'),JSON.stringify(report));
 } finally {await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
