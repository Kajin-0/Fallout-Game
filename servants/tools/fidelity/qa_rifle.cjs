'use strict';
// Run on the isolated private game. Exercise the NPC dispatcher at impact
// and the six native headings including fallback and take page selection.
// qa_routes and qa_equipment test player actions through the game clock.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=new URL(process.argv[2]);
assert(url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname));

// Pass the shared prop key after the local URL.
const family=process.argv[3]||'huntingRifle';
assert(['huntingRifle','smg10','pistol'].includes(family));
async function check(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1460,height:940}});
  page.on('pageerror',e=>errors.push(e.message.slice(0,150)));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status())});
  await page.route(/^https?:/,r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
  if(process.env.M01_FIXTURE==='1'){
   assert.equal(new URL(url.href).pathname,'/playtest.html');
   await page.addInitScript(()=>window.__mapperFixture=true);
  }
  await page.goto(url.href,{timeout:120000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  const result=await page.evaluate(async family=>{
   const smg=family==='smg10',sidearm=family==='pistol';
   const must=(v,msg)=>{if(!v)throw Error(msg)};
   const native=Object.keys(goods).filter(k=>maleMotion.family(k)===family);
   const cast=Object.keys(goods).filter(k=>castMotion.family(k)===family);
   const clips=sidearm?['Idle:0','Walk:2','High:0','High:3','Low:2','Stop1:2']:['Idle:0','Walk:2','Raise:0','FireHigh:0','Fire:0','Stop1:2'];
   const troops=Object.keys(humanFrames);
   const residents=['PrimitiveMale','LongHairJacket','PrimitiveFemale','Vault13Female'];
   let guards=0,draws=0,locals=0;
   const saved=state.combat;
   state.combat={action:null};
   try{
    for(const skin of troops){
     await actorTakes.prepare(skin,family);
     for(const weapon of native)for(let dir=0;dir<6;dir++){
      const t={skin,isNpc:true,weapon,dir,attackPose:1};
      const a={kind:'npcShoot',attacker:t,t:.4,wind:.4,span:1,weapon,contact:true};
      state.combat.action=a;
      const key=maleMotion.guardPose(t,a);
      must(key===(sidearm?'pistol/High:3':family+'/Fire:'+(smg?1:0)),skin+' '+weapon+' '+key);
      const observer={drawImage(img,x,y,w,h){
       must(img.src.includes(family)&&x>=0&&y>=0&&w>0&&h>0&&
        x+w<=img.naturalWidth&&y+h<=img.naturalHeight,skin+' '+key);
       draws++;
      }};
      const poses=[key,...clips.map(c=>family+'/'+c)];
      if(!smg&&!sidearm){
       const draw=actorTakes.guardArm(t,weapon,'Draw',.4);
       must(draw?.startsWith('@huntingRifle/Draw:'),skin+' '+draw);
       poses.push(draw);
      }
      for(const pose of poses)
       maleMotion.draw(observer,skin,dir,pose,0,0,205);
      guards++;
     }
    }
    for(const skin of residents){
     await castMotion.prepare(skin,family);
     for(const weapon of cast)for(let dir=0;dir<6;dir++){
      const t={skin,isNpc:true,weapon,dir,attackPose:1};
      state.combat.action={kind:'npcShoot',attacker:t,t:.4,wind:.4,span:1,weapon,contact:true};
      const v=castMotion.city(t,'shoot');
      const expected=sidearm?'High':smg?(weapon==='smg10'?'Fire':'Snap'):(weapon==='combatShotgun'?'Fire':'Single');
      must(v?.pose===family+'/'+expected&&v.d===dir&&v.page?.naturalWidth,skin+' '+weapon);
      for(const name of ['Fire',sidearm?'Low':'FireHigh',sidearm?'High':'RaiseHigh','Idle','Walk','Dodge','React']){
       const cell=castMotion.lookup(skin,family+'/'+name,0,dir);
       must(cell?.page.naturalWidth,skin+' '+name);
      }
      locals++;
     }
    }
   }finally{state.combat=saved}
   return {native,cast,troops,residents,guards,draws,locals,failed:castMotion.usage().failed};
  },family);
  const smg=family==='smg10',sidearm=family==='pistol';
  assert.deepEqual(errors,[]);
  assert.deepEqual(result.native.sort(),sidearm?['pistol','pistol223','plasmaPistol','pulsePistol']:smg?['smg10']:['combatShotgun','huntingRifle','laserRifle']);
  if(sidearm)assert.deepEqual(result.cast.sort(),
   ['gaussPistol','needlerPistol','pistol','pistol14mm','pistol223','plasmaPistol','pulsePistol']);
  if(smg)assert.deepEqual(result.cast.sort(),['greaseGun','hkP90c','smg10','tommyGun']);
  assert(result.native.every(k=>result.cast.includes(k)));
  assert.equal(result.guards,result.troops.length*6*result.native.length);
  assert.equal(result.draws,result.guards*(smg||sidearm?7:8));
  assert.equal(result.locals,result.cast.length*result.residents.length*6);
  assert.equal(result.failed,0);
  console.log(JSON.stringify(result));
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
