'use strict';
// Capture the actual actor, live stencil and projected shadow in a clean
// profile, including shared landing exposures. No changes to game code.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');

function capture({size,identity,full}){
  setSize(size);
  player.moving=false;player.running=false;
  state.appearance=identity;
  const stable=()=>JSON.stringify([state.bag,state.armor,state.combat.ap,state.active,
    player.x,player.y,player.dir,state.hp,state.combat.target]);
  const before=stable();
  const stamp=document.createElement('canvas');
  const width=stamp.width=size===148?432:616,height=stamp.height=size===148?320:440,ox=width/2,oy=height-72;
  const g=stamp.getContext('2d',{willReadFrequently:true});
  const rows={},poses=[],index={},errors=[];
  const actions=['Thrust','Low','Near','Ready','Throw','Equip','Walk'];
  for(const k of actions){
    const take=humanFrames.Combat['spear/'+k];
    for(let i=0;i<take.length;i++){
      if(full||k==='Thrust'||k==='Ready'||(k==='Throw'&&i===0)||(k==='Equip'&&i===9))
        poses.push('spear/'+k+':'+i);
    }
  }
  poses.push('pistol/Idle:5','pistol/High:3','huntingRifle/Equip:5','free/Run:5');
  const grid=document.createElement('canvas');
  grid.width=width*6;
  grid.height=height*9;
  const sheet=grid.getContext('2d');
  const tb=combatPages.stats();
  const t0=performance.now();
  for(const pose of poses)for(let d=0;d<6;d++){
    ctx.save();
    const key=pose+' '+d;
    try{
      ctx.resetTransform();
      ctx.clearRect(0,0,width,height);
      drawCast('Combat',d,pose,ox,oy,size,true);
      g.clearRect(0,0,width,height);
      g.drawImage(ctx.canvas,0,0,width,height,0,0,width,height);
    }finally{ctx.restore()}
    const buf=new Uint32Array(g.getImageData(0,0,width,height).data.buffer);
    let hash=0,opaque=0,clip=0;
    for(let j=0;j<buf.length;j++){
      const p=buf[j];
      hash=Math.imul(hash^p,16777619);
      if((p>>>24)>128){
        opaque++;
        if(j<width||j>=buf.length-width||j%width===0||j%width===width-1)clip++;
      }
    }
    if(opaque<400||clip)errors.push({pose,d,opaque,clip});
    rows[key]=[hash,opaque];
    if(pose.startsWith('spear/Thrust:')&&size===148&&!identity){
      sheet.drawImage(stamp,d*width,Number(pose.split(':')[1])*height);
    }
  }
  for(const k of ['Equip:9','Thrust:8','Low:8','Near:8','Throw:0'])for(let d=0;d<6;d++){
    const entry=rows['spear/'+k+' '+d];
    if(entry&&entry[0]!==rows['spear/Ready:0 '+d][0])errors.push({k,d,landingMismatch:true});
  }
  for(const k of ['Thrust','Low','Near','Equip','Ready','Throw']){
    index[k]=humanFrames.Combat['spear/'+k];
  }
  const elapsed=performance.now()-t0;
  const ta=combatPages.stats();
  return {size,identity,stable:before===stable(),rows,errors,index,elapsed,
    hits:ta.hits-tb.hits,misses:ta.misses-tb.misses,registration:[width,height,ox,oy],
    sheet:size===148&&!identity?grid.toDataURL('image/png').split(',')[1]:null};
}
async function main(){
  const [file,dest]=process.argv.slice(2);
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--disable-dev-shm-usage','--allow-file-access-from-files','--autoplay-policy=user-gesture-required']});
  const data={file:path.basename(file),errors:[],requests:[],tests:[]};
  const save=()=>fs.writeFileSync(path.join(dest,'samples.json'),JSON.stringify(data)+'\n');
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    const url=pathToFileURL(path.resolve(file)).href;
    page.on('request',r=>{if(/^(?:https?|file):/.test(r.url())&&r.url()!==url)data.requests.push(r.url().slice(0,100))});
    page.on('pageerror',e=>data.errors.push(e.message.slice(0,180)));
    await page.goto(url,{timeout:230000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:190000});
    await page.evaluate(()=>{restart();hide()});
    for(const size of [148,214])for(const identity of ['','A','B','C','D']){
      const v=await page.evaluate(capture,{size,identity,full:!identity});
      if(v.sheet)fs.writeFileSync(path.join(dest,'spear-game.png'),Buffer.from(v.sheet,'base64'));
      delete v.sheet;
      v.index=crypto.createHash('sha256').update(JSON.stringify(v.index)).digest('hex');
      data.tests.push(v);save();
      console.log(size,identity||'base',Object.keys(v.rows).length,v.errors.length,v.hits,v.misses,Math.round(v.elapsed));
      assert(v.stable);assert.equal(v.errors.length,0);
      assert.equal(v.index,data.tests[0].index);
    }
    assert.equal(data.errors.length+data.requests.length,0);
  }finally{
    save();
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
