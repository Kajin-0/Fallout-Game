'use strict';
// Real offline drawCast path. Assert an unchanged gear clock and compare
// the resolved actor, shadow, identity layers and inventory for all facings.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');

function inspect(baseline){
  const check=(ok,t)=>{if(!ok)throw Error(t)};
  restart();hide();setSize(148);
  const capture=document.createElement('canvas');
  capture.width=6*174;capture.height=3*2*196;
  const gallery=capture.getContext('2d');
  const changes=['Metal','Leather','Jacket'];
  const logs=[],checks={};
  const cf=castFrame;
  let chosen=null;
  function stamp(s,d,k){
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0,0,200,208);
    chosen=null;
    drawCast(s,d,k,98,165,148,true);
    ctx.restore();
    const image=ctx.getImageData(0,0,200,208);
    const pix=new Uint32Array(image.data.buffer);
    let hash=0,opaque=0;
    for(const v of pix){hash=Math.imul(hash^v,16777619);if(v>>>24)opaque++}
    check(opaque>700,'underfilled '+[s,d,k,opaque]);
    return {hash,opaque,chosen};
  }
  const stable=()=>JSON.stringify([state.combat.ap,player.x,player.y,player.dir,state.active,state.bag,state.hp,state.armor]);
  const snapshot=stable();
  try{
    castFrame=function(...args){
      if(args[0]===ctx)chosen=args[3];
      return cf(...args);
    };
    for(const s of [...changes,'Combat','Vault','T51b','Peasant']){
      const changed=changes.includes(s);
      const identities=['T51b'].includes(s)?['']:['','A','B','C','D'];
      const rows=checks[s]=[];
      for(let d=0;d<6;d++){
        for(const id of identities){
          state.appearance=id;
          const a=stamp(s,d,'huntingRifle/Equip:4');
          const b=stamp(s,d,'huntingRifle/Equip:5');
          if(changed&&!id)gallery.drawImage(ctx.canvas,11,2,174,196,d*174,changes.indexOf(s)*392,174,196);
          const c=stamp(s,d,'huntingRifle/Idle:0');
          if(changed&&!id)gallery.drawImage(ctx.canvas,11,2,174,196,d*174,changes.indexOf(s)*392+196,174,196);
          check(a.chosen==='huntingRifle/Equip:4'&&c.chosen==='huntingRifle/Idle:0','routing '+s);
          const desired=changed&&!baseline?'huntingRifle/Idle:0':'huntingRifle/Equip:5';
          check(b.chosen===desired,'end catch '+[s,d,id,b.chosen,desired]);
          if(changed&&!baseline)check(b.hash===c.hash&&b.opaque===c.opaque,'seam '+[s,d,id]);
          if(changed&&baseline)check(b.hash!==c.hash,'unexpected same input '+[s,d,id]);
          rows.push([d,id,a,b,c]);
        }
      }
    }
    for(const id of ['huntingRifle','combatShotgun','laserRifle','pistol','smg10','spear']){
      const count=id==='spear'?10:6;
      for(let i=0;i<count;i++){
        for(const extra of [0,79.9]){
          const elapsed=80*i+extra;
          const to=maleMotion.swap({next:id,elapsed,out:0});
          const from=maleMotion.swap({was:id,next:null,elapsed,out:count*80});
          check(to===maleMotion.frame(id,'Equip',i)&&from===maleMotion.frame(id,'Equip',count-1-i),'clock '+[id,i]);
          logs.push([id,elapsed,to,from]);
        }
      }
    }
    check(stable()===snapshot,'gameplay state drift');
  }finally{castFrame=cf}
  return {checks,clocks:logs,gallery:capture.toDataURL('image/png').split(',')[1]};
}

async function test(file,dest,baseline=false){
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
      args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    const url=pathToFileURL(resolve(file)).href;
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
    p.on('request',r=>{
      if(/^https?:/.test(r.url())||!file.endsWith('index.html')&&r.url().startsWith('file:')&&r.url()!==url)
        errors.push(r.url().slice(0,96));
    });
    await p.goto(url,{timeout:120000});
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
    const result=await p.evaluate(inspect,baseline);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(join(dest,'landings.png'),Buffer.from(result.gallery,'base64'));
    delete result.gallery;
    fs.writeFileSync(join(dest,'landings.json'),JSON.stringify({baseline,...result}));
    console.log('landings',Object.values(result.checks).flat().length,'clock edges',result.clocks.length,'errors',errors.length);
  }finally{await browser.close()}
}
if(require.main===module)test(process.argv[2],resolve(process.argv[3]),process.argv[4]==='--baseline')
  .catch(e=>{console.error(e.stack.slice(0,540));process.exitCode=1});
