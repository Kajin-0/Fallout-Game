'use strict';
// Exercise the live draw path and compare resolved pixels, including compatibility poses.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
async function check(file){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  const url=pathToFileURL(resolve(file)).href,errors=[];
  p.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  p.on('request',r=>{if(/^https?:/.test(r.url())||file.endsWith('Private.html')&&r.url().startsWith('file:')&&r.url()!==url)errors.push(r.url().slice(0,120))});
  await p.goto(url,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
  const results=await p.evaluate(()=>{
   restart();hide();setSize(214);
   const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
   g.canvas.width=332;g.canvas.height=310;
   const stamp=(n,d,k)=>{
    g.clearRect(0,0,332,310);castFrame(g,n,d,k,145,267,232.5);
    const a=new Uint32Array(g.getImageData(0,0,332,310).data.buffer);
    let hash=0;
    for(const c of a)if(c)hash=Math.imul(hash^c,16777619);
    if(!hash)throw Error('blank '+[n,d,k]);
    return hash;
   };
   let pairs=0,alias=0,guards=0,recovery=0;
   const ensure=(ok,k)=>{if(!ok)throw Error(k)};
   const v=getNpcCombatant('keeper');
   ensure(v.skin==='Combat'&&v.weapon==='pistol','guard fixture');
   state.bag.combat=1;wear(state,'combat');state.bag.pistol=1;equip(state,'pistol',0);state.active=0;
   const c=state.combat,prev=castFrame;
   let seen;
   castFrame=(...a)=>{if(a[0]===ctx&&a[1]==='Combat')seen=a[3];return prev(...a)};
   try{
    for(let d=0;d<6;d++){
     for(const n of Object.keys(humanFrames)){
      for(const [num,key] of [[300,'Equip:0'],[305,'Equip:5'],[306,'Idle:0'],[310,'Idle:4'],[317,'Walk:0'],[324,'Walk:7'],[328,'High:3'],[330,'Low:2'],[332,'Low:5']]){
       ensure(stamp(n,d,num)===stamp(n,d,'pistol/'+key),'legacy '+[n,d,num]);pairs++;
      }
      for(const k of ['Equip:5','Idle:4','Walk:3','Run:5','High:3','Low:2','Stop3:1']){
       const h=stamp(n,d,'pistol/'+k);
       for(const a of ['pistol223','plasmaPistol']){
        ensure(stamp(n,d,a+'/'+k)===h,'stale alias '+[n,d,a,k]);alias++;
       }
      }
     }
     player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
     v.dir=d;
     for(const id of ['pistol','pistol223','plasmaPistol','huntingRifle','combatShotgun','laserRifle','smg10']){
      const fam=maleMotion.family(id);
      v.weapon=id;v.hostile=true;c.active=true;
      v.attackPose='pistol/High:3';
      const a=c.action={kind:'npcShoot',attacker:v,weapon:id,t:0,wind:.24,span:.62};
      const distinct=new Set();
      for(let j=0;j<31;j++){
       a.t=j*.02;seen=null;drawHumanCombatant(v,v.x,v.y,148);
       ensure(seen?.startsWith(fam+'/'),'guard family '+seen);distinct.add(seen);
       if(j===12)ensure(seen===fam+(fam==='pistol'?'/High:3':fam==='smg10'?'/Fire:1':'/Fire:0'),'contact');
       guards++;
      }
      ensure(distinct.size>=(fam==='pistol'?9:7),'static guard');
      maleMotion.dress(v,.4);c.action=v.attackPose=null;
      ensure(maleMotion.guardPose(v,null)===fam+'/Idle:0','guard ready');
      for(let j=1;j<=8;j++){
       v.movingPose=j;ensure(maleMotion.guardPose(v,null)===fam+'/Walk:'+(j-1),'bare guard');
      }
      v.movingPose=0;v.hitT=.16;
      ensure(maleMotion.guardPose(v,null)===fam+'/React:1','hit');
      v.hitT=0;
     }
     for(const key of [200,201,202,203,205,206,207,208,209,210,211,212]){
      ensure(pose18(player,c,key)===maleMotion.recoil('pistol',key),'player dropped gun');recovery++;
     }
    }
   }finally{castFrame=prev}
   return {pairs,alias,guards,recovery,skins:Object.keys(humanFrames),audio:Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length+Object.keys(window.LAST_DRAW_BAKED_EXTRAS32||{}).length};
  });
  assert.deepEqual(errors,[]);
  if(file.endsWith('Private.html'))assert.equal(results.audio,75);
  console.log('PASS',JSON.stringify(results));
 }finally{await b.close()}
}
check(process.argv[2]||'index.html').catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1});
