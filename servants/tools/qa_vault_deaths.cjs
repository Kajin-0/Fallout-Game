'use strict';
// Run from servants with CHROME_BIN, NODE_PATH, then node tools/qa_vault_deaths.cjs OUT [--capture].
// All controls and probes are installed only in an offline browser by this test.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const output=path.resolve(process.argv[2]),capture=process.argv.includes('--capture');
fs.mkdirSync(output,{recursive:true});
function harness(){
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 check(!window.GateMotionLab&&!maleMotion.demo&&!location.search,'ordinary game');
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>cb===frame?0:next(cb);
 const drawUnit=unit;
 let guardBeforeFall;
 unit=function(p,n){
  if(n&&test?.spec?.npc)guardBeforeFall=!observed;
  return drawUnit(...arguments);
 };
 const rawCast=castFrame,rawShadow=maleMotion.shade,play=audio.play.bind(audio);
 let test,observed,shadow,cues=0,emitted=0;
 // Ending combat can repaint the field when the cursor returns to Move.
 // Each full scene must contain a single corpse, at the same pose and pivot
 // on the final repaint, even when a tick presents more than one scene.
 const scene=renderScene16;
 let paints;
 renderScene16=function(...args){
  if(!paints)return scene(...args);
  observed=shadow=guardBeforeFall=null;emitted=0;
  const result=scene(...args);
  if(observed){
   check(emitted===1,'double draw in a scene');
   check(shadow?.pose===observed.pose&&shadow.row===observed.row,'unregistered repaint');
   paints.push({...observed,guardBeforeFall});
  }
  return result;
 };
 castFrame=function(g,skin,row,pose,x,y,h,id){
  if(g===ctx&&test&&typeof pose==='string'&&/^body\/(Ripped|Explode):/.test(pose)){
   const t=g.getTransform();
   observed={row,pose,h,skin,id,x:t.e,y:t.f};emitted++;
  }
  return rawCast(...arguments);
 };
 maleMotion.shade=function(g,skin,row,pose,h){
  const drawn=rawShadow(...arguments);
  if(g===ctx&&drawn&&/^body\/(Ripped|Explode):/.test(pose))shadow={row,pose,h};
  return drawn;
 };
 audio.play=function(cue,...rest){
  if(['defeat','deathBurst','deathExplode'].includes(cue)){
   cues++;
   if(test?.spec.clip)check(cue===(test.spec.clip==='Ripped'?'deathBurst':'deathExplode'),'clip sound '+cue);
  }
  return play(cue,...rest);
 };
 const screen=document.createElement('canvas'),screenCtx=screen.getContext('2d');
 screen.width=1024;screen.height=576;
 window.vaultGrab=()=>{
  const x=400,y=208,w=screen.width,h=screen.height;
  screenCtx.drawImage($('#plate'),x,y,w,h,0,0,w,h);
  screenCtx.drawImage(canvas,x,y,w,h,0,0,w,h);
  return screen.toDataURL('image/jpeg',.98).split(',')[1];
 };
 window.vaultStart=spec=>{
  test=null;restart();
  if(spec.armor)state.bag[spec.armor]=1;
  wear(state,spec.armor||null);check(state.armor===(spec.armor||null),'armor');
  setSize(spec.size||148);
  const {npc,clip,d,weapon='smg10',hits=clip==='Explode'?3:2,damage=clip==='Explode'?20:16,
   hit=true,critical=false,trait=clip==='Explode',hp=10}=spec;
  state.traits=trait?['bloodyMess']:[];
  state.appearance=spec.identity||'';
  const c=state.combat,t=getNpcCombatant(npc&&!spec.other?'clerk':'keeper','processingGate');
  check(!modal.open&&!!t&&(!npc||(t.skin==='Vault')===!spec.other),'gate setup');
  const cell=cells.find(v=>v.y===player.y&&v.x===player.x+336);
  Object.assign(t,{cell,x:cell.x,y:cell.y,hostile:true,moved:true,dir:d});
  syncNpcVisual(t);
  player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
  if(npc){
   t.hp=hp;state.bag[weapon]=1;state.active=0;check(equip(state,weapon,0),'equip');
   const mag=weaponState(weapon);
   mag.gunMode=goods[weapon].weapon.burst?3:0;mag.rounds=goods[weapon].weapon.capacity;
  }else{state.hp=hp;t.weapon=weapon}
  renderSlot();check(startCombat(false,t),'enter battle');
  if(npc)attackTarget(false,t);
  else{
   Object.assign(c,{turn:'enemy',activeEnemy:t,enemyQueue:[t],attacks:0,enemyAP:8});
   npcEnemyAction(t);
  }
  const a=c.action;
  check(a?.kind===(npc?'pistol':'npcShoot'),'ranged action '+a?.kind);
  if(!spec.roll)a.pending={hit,damage,hits,critical};
  const count=clip==='Ripped'?22:19;
  test={spec,t,c,a,hp,count,xp:state.xpEarned||0,frames:[],ticks:0,
   ammo:npc?weaponState(weapon).rounds:null,identity:npc?t.appearance:state.appearance};
  observed=shadow=null;cues=emitted=0;
  renderScene16();
  check(!observed&&!t.death&&!c.death&&!a.contact,'pre-roll');
  previous=performance.now();
 };
 window.vaultStep=fps=>{
  const {spec,t,c,a,hp,count,xp,frames,identity}=test;
  const {npc,d,clip,weapon='smg10'}=spec;
  observed=shadow=null;emitted=0;guardBeforeFall=null;
  paints=[];
  frame(previous+1000/fps);test.ticks++;
  check(paints.every(p=>JSON.stringify(p)===JSON.stringify(paints[0])),'inconsistent repaint');
  paints=null;
  const death=npc?t.death:c.death,health=npc?t.hp:state.hp;
  if(!a.contact){
   check(health===hp&&!observed&&!death,'premature');
   test.pre=true;
  }else if(!test.contact){
   test.contact=test.ticks;
   check(test.pre&&health===Math.max(0,hp-a.result.damage),'impact timing');
   const once=[health,cues,state.xpEarned,c.bursts.length,weaponState(weapon).rounds];
   makeImpact(a);
   check(JSON.stringify(once)===JSON.stringify([npc?t.hp:state.hp,cues,state.xpEarned,c.bursts.length,weaponState(weapon).rounds]),'repeated impact');
   if(!clip){check(!death&&!observed,'unexpected special');return true}
   check(death?.clip===clip&&death.heading===d&&death.skin==='Vault'&&death.count===count&&
    death.hp===hp&&death.hits===a.result.hits&&Math.abs(death.duration-(count*.095+.665))<1e-6,
    'selection '+JSON.stringify({spec,death}));
   test.death=death;
   if(npc)check(t.dead&&t.xpGiven&&state.xpEarned===xp+t.xp&&weaponState(weapon).rounds===test.ammo-a.mode.shots,'xp/rounds');
  }
  if(a.contact){
   check(!health&&test.death===death&&observed&&emitted===1,'lost actor '+JSON.stringify([test.ticks,c.turn,c.action?.kind,emitted,observed,t.fallT,death?.clip,death===test.death,t.dead,modal.open]));
   const {row,pose,h,skin,id,x,y}=observed;
   check(row===d&&skin==='Vault'&&id===identity&&pose.startsWith('body/'+clip+':'),'actor / identity / direction '+JSON.stringify(observed));
   check(shadow?.pose===pose&&shadow.row===d&&shadow.h===h,'missing registered shadow');
   test.anchor??=[x,y,h];check(test.anchor.every((v,i)=>v===[x,y,h][i]),'shifted ground pivot');
   const key=Number(pose.split(':')[1]);
   if(npc)check(guardBeforeFall===(key<count-1),'foreground sorting '+key);
   if(frames.at(-1)!==key)frames.push(key);
   if(key===count-1)test.last??=test.ticks;
   if(npc?!c.active:modal.open)return true;
  }
  check(test.ticks<fps*6,'timeout');
  return false;
 };
 window.vaultEnd=()=>{
  const {spec,t,c,a,hp,count,xp,frames,anchor,contact,last,ticks,death}=test;
  const {npc,d,clip}=spec;
  test=null;
  if(!clip)return {spec,contact};
  check(cues===1,'one defeat cue '+cues);
  check(reduced?frames.length===1&&frames[0]===count-1:frames.length===count&&frames.every((v,i)=>v===i),'samples '+frames);
  check(ticks-last>=.60*spec.fps,'short hold');
  let loot=0;
  if(npc){
   check(t.fallT>=death.duration-1e-6&&!c.active&&state.xpEarned===xp+t.xp,'completion and XP');
   const key=t.key,pose=maleMotion.shotPose(death,t.fallT),caps=state.caps;
   const bounds=field.getBoundingClientRect();
   const hit=locate({clientX:bounds.left+offsetX+t.x*sceneScale,clientY:bounds.top+offsetY+t.y*sceneScale,target:canvas});
   check(hit.id===t.id,'corpse targeting');
   openNpcCorpseLoot(t);
   for(let i=0;motion20&&i<200;i++)step20(.05);
   check(modal.open&&modal.classList.contains('loot22'),'loot panel');
   const original=t.caps;
   modal.querySelector('.take').click();loot=state.caps-caps;
   check(loot===original&&loot>0&&!t.caps,'loot transfer '+loot+' / '+original);
   if(modal.open)modal.querySelector('.done').click();
   check(saveSlot21(2,'Vault test')&&loadSlot21(2),'reload');
   const after=state.npcCombat[key];
   check(after.dead&&after.xpGiven&&!after.caps&&after.death?.heading===d&&after.death.clip===clip&&
    state.xpEarned===xp+t.xp&&state.caps===caps+loot,'persistent loot, XP and death');
   test={};observed=shadow=null;renderScene16();test=null;
   check(observed?.pose===pose&&observed.row===d&&shadow?.pose===pose,'saved view');
  }else{
   check(c.turn==='down'&&!c.action&&modal.open,'defeat modal');
   check(maleMotion.actionPose(null)==='body/'+clip+':'+(count-1),'held player frame');
   restoreDuel();
   check(state.hp===hp&&!state.combat.death&&!modal.open&&state.combat.active,'retry');
  }
  return {spec,contact,frames,anchor,last,ticks,cues,loot,hits:death.hits,damage:death.damage};
 };
 window.vaultRun=spec=>{
  const random=Math.random;
  try{
   if(spec.roll)Math.random=()=>.18;
   vaultStart(spec);while(!vaultStep(spec.fps)){}return vaultEnd();
  }finally{Math.random=random}
 };
}
// Check the actual regional mask decoder and all four alternate head banks.
// Crop a few visible poses from the game canvas for visual occlusion review.
async function surfaces(){
 const stream=new Blob([Uint8Array.from(atob(identitySpans),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'));
 const spans=new DataView(await new Response(stream).arrayBuffer());
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 g.canvas.width=1000;g.canvas.height=820;
 const sheet=document.createElement('canvas').getContext('2d');
 const keys=['body/Ripped:1','body/Ripped:3','body/Ripped:5','body/Explode:4','body/Explode:9','body/Explode:18'];
 const directions=[2,5,4,0,1,3];
 sheet.canvas.width=1500;sheet.canvas.height=1000;
 const original=CanvasRenderingContext2D.prototype.drawImage;
 let calls=0,draws=0,removed=0,expect,seen;
 CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
  if(image instanceof HTMLImageElement&&image.getAttribute('src')===terminalHeadPage){
   check(expect&&expect.slice(0,4).every((v,j)=>v===args[j]),'wrong head tile');
   check(args[0]>=0&&args[1]>=0&&args[0]+args[2]<=image.naturalWidth&&args[1]+args[3]<=image.naturalHeight,'head bounds');
   seen++;calls++;
  }
  return original.call(this,image,...args);
 };
 try{
  const cases=[];
  for(const [clip,count] of [['Ripped',22],['Explode',19]]){
   for(let i=0;i<count;i++)for(let d=0;d<6;d++){
    const cell=humanFrames.Vault['body/'+clip][i][d],pose='body/'+clip+':'+i;
    cases.push({clip,i,d,pose,cell});
   }
  }
  for(const {clip,i,d,pose,cell} of cases.sort((a,b)=>a.cell[0]-b.cell[0])){
   const [,u,v,w,h,x,y]=cell,angle=identityIndex.Vault[pose][d*2];
   const intact=clip==='Explode'||i<5;
   check(intact?angle>terminalHeadStart:angle===terminalHeadStart,'head state');
   for(const [j,id] of ['','A','B','C','D'].entries()){
    seen=0;expect=id&&intact?identityRects[j-1][angle]:null;
    g.clearRect(0,0,1000,820);
    castFrame(g,'Vault',d,pose,500,525,348.75,id);
    draws++;
    check(seen===Number(!!expect),'head count '+pose+' '+id);
    if(id&&!intact)removed++;
    check(x+12<500&&y+12<525&&w-x+12<500&&h-y+12<295,'actor crop '+pose);
    const col=keys.indexOf(pose);
    if(col>=0&&directions[col]===d){
     const tx=250*col,ty=200*j;
     sheet.fillStyle='#625d56';sheet.fillRect(tx,ty,248,198);
     const alpha=g.getImageData(500-x-12,525-y-12,w+24,h+24).data;
     check(alpha.some((a,b)=>b%4===3&&a>245),'blank body');
     // Use the same crop for all identities, centered on the donor anchor.
     const [cx,cy]=[[.59,.24],[.55,.3],[.52,.41],[.57,.25],[.47,.41],[.57,.44]][col];
     let center=[500-x+w*cx,525-y+h*cy];
     if(intact){
      // Capture the registration used by Appearance for this exact cell.
      const offset=identityIndex.Vault[pose][d*2+1];
      center=[500-x+spans.getInt16(offset,true)/16,525-y+spans.getInt16(offset+2,true)/16];
     }
     sheet.drawImage(g.canvas,center[0]-81,center[1]-55,162,129,tx,ty,248,198);
     sheet.fillStyle='#ffe1ac';sheet.font='bold 14px monospace';
     sheet.fillText((id||'Orig')+'  '+clip[0]+i+'  '+['NE','E','SE','SW','W','NW'][d],tx+7,ty+17);
    }
   }
  }
  check(draws===1230&&calls===576&&removed===408,'alternate views');
  return {draws,calls,removed,memory:Appearance.memory(),proof:sheet.canvas.toDataURL('image/jpeg',.97).split(',')[1]};
 }finally{CanvasRenderingContext2D.prototype.drawImage=original}
}

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files','--disable-dev-shm-usage']});
 const errors=[],records=[];let atlas;
 try{
  for(const reduce of [false,true]){
   const p=await browser.newPage({offline:true,reducedMotion:reduce?'reduce':'no-preference',viewport:{width:1536,height:896}});
   p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network')});
   await p.goto(pathToFileURL(path.resolve('index.html')).href,{timeout:80000});
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:70000});
   await p.evaluate(harness);await p.waitForTimeout(120);
   if(!reduce){
    const {proof,...counts}=await p.evaluate(surfaces);
    fs.writeFileSync(path.join(output,'appearance.jpg'),Buffer.from(proof,'base64'));
    atlas=counts;console.log('Cast',atlas);
   }
   for(const clip of ['Ripped','Explode'])for(const npc of [false,true])for(const d of reduce?[3]:[0,1,2,3,4,5]){
    const film=capture&&!reduce&&d===(npc?5:1);
    const spec={clip,npc,d,identity:['A','','B','C','D',''][d],fps:film?30:[15,30,60][d%3],size:d<3?148:214};
    console.log(clip,npc?'npc':'player',d,reduce?'reduced':'');
    let report;
    if(film){
     const dir=path.join(output,clip+(npc?'-npc':'-player'));
     fs.mkdirSync(dir,{recursive:true});
     await p.evaluate(s=>vaultStart(s),spec);
     for(let i=0;i<200;i++){
      const [done,data]=await p.evaluate(()=>[vaultStep(30),vaultGrab()]);
      fs.writeFileSync(path.join(dir,String(i).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'));
      if(done)break;
     }
     report=await p.evaluate(()=>vaultEnd());
    }else report=await p.evaluate(s=>vaultRun(s),spec);
    records.push({...report,reduce});
   }
   if(!reduce){
    await p.evaluate(()=>{
     const a={kind:'npcShoot',weapon:'smg10',contact:true,result:{hit:true,hits:3,damage:25}};
     const pick=(s='Vault',hp=10)=>maleMotion.shotDeath(a,hp,s,0);
     if(!pick()||pick('Vault',0)||pick('Vault',26))throw Error('lethal boundary');
     for(const skin of Object.keys(humanFrames))if(skin!=='Vault'&&pick(skin))throw Error('wrong armor');
     a.contact=false;if(pick())throw Error('early selection');
     a.contact=true;a.result.fumble=true;if(pick())throw Error('fumble');
    });
    for(const npc of [false,true]){
     for(const extra of [
      {roll:true,hp:1,clip:'Ripped'},{roll:true,hp:1,clip:'Explode'},
      {hit:false,hits:0,damage:0},{hits:1,damage:31,trait:true},{weapon:'pistol',hits:1,critical:true,trait:true,damage:50},
      {hits:3,trait:true,damage:9},{hits:3,trait:true,damage:19,clip:'Ripped'},
      {hits:2,trait:true,damage:25,clip:'Ripped'},{hits:3,trait:false,damage:22,clip:'Ripped'},
      {weapon:'huntingRifle',hits:1,critical:false},{weapon:'huntingRifle',hits:1,critical:true,clip:'Ripped'},
      {weapon:'combatShotgun',hits:1,critical:true,clip:'Explode'},
      ...(npc?[{weapon:'combatShotgun',hits:2,clip:'Ripped'},{other:true,hits:3,damage:30,trait:true}]:[{armor:'metal',hits:3,damage:30,trait:true}])
     ]){
      const spec={npc,d:2,fps:30,...extra};console.log('rule',JSON.stringify(spec));
      records.push(await p.evaluate(s=>vaultRun(s),spec));
     }
    }
   }
   await p.close();
  }
  if(errors.length)throw Error(errors.join(', '));
  fs.writeFileSync(path.join(output,'combat.json'),JSON.stringify({errors,atlas,records},null,1));
  console.log('PASS',records.length,'combat cases');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
