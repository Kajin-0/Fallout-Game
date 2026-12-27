'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const [base,tests='Vault:ripper:1:duel']=process.argv.slice(2);
const proof=process.env.GATE_PROOF,site=new URL(base).origin;
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(site))throw Error('Use an isolated loopback host');
const result={external:[],errors:[],trials:[]};
async function test(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
   args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1536,height:896}});
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>result.errors.push(e.message.slice(0,180)));
  page.on('response',r=>{if(r.status()>=400)result.errors.push(path.basename(r.url())+' '+r.status())});
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===site||['blob:','data:'].includes(u.protocol))return r.continue();
   result.external.push(u.origin);return r.abort();
  });
  const shot=label=>page.screenshot({path:path.join(proof,label+'.png')});
  const normal=async()=>{
   await page.goto(site+'/index.html');
   await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:105000});
   assert(await page.evaluate(()=>!window.practiceIsolated&&!document.querySelector('#practicePanel')));
  };
  await normal();
  const before=await page.evaluate(()=>{
   restart();hide();Appearance.apply('B');
   const s=saveSlot21(8);
   return {length:(localStorage.getItem(SAVE_PREFIX21+8)||'').length,style:Appearance.preference(),ok:s!==false};
  });
  console.log('control',before);
  assert(before.length>200&&before.style==='B'&&before.ok);
  result.saved=before;
  const sentry=await page.evaluate(()=>localStorage.getItem(SAVE_PREFIX21+8));
  for(const line of tests.split(',')){
   const [skin,weapon,d,mode,gunMode]=line.split(':');
   const id=weapon==='empty'?'':weapon;
   console.log('practice',line);
   await page.goto(site+'/mapper/practice.html');
   await page.waitForFunction(()=>document.querySelector('#trainingStart')?.disabled===false,null,{timeout:125000});
   assert(await page.evaluate(()=>window.practiceIsolated&&!localStorage.getItem(SAVE_PREFIX21+8)&&
     !Appearance.preference()&&!window.indexedDB));
   if(!result.trials.length&&await page.locator('#practicePanel a.study').count()){
    await page.click('#practicePanel a.study');
    await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.shot==='hammer/Equip');
    assert(await page.evaluate(()=>typeof state==='undefined'&&yardBank.headings.length===6));
    await page.click('#stick');await page.click('[data-action=Thrust]');
    await page.waitForFunction(()=>document.querySelector('canvas').dataset.shot==='stick/Thrust');
    await page.click('#back');
    await page.waitForFunction(()=>document.querySelector('#trainingStart')?.disabled===false,null,{timeout:125000});
    result.studies=true;
    console.log('PASS isolated hammer and short stick yard');
   }
   await page.selectOption('#trainingSkin',skin);
   await page.selectOption('#trainingItem',id);
   await page.selectOption('#trainingKind',mode);
   await page.selectOption('#trainingDirection',d);
   if(!result.trials.length)await shot('select');
   await page.evaluate(()=>{
    window.record={poses:[],impact:[],sounds:[]};
    const record=window.record,old=drawCast,sound=audio.play.bind(audio),hit=makeImpact;
    drawCast=(...args)=>{
     if(args[6]&&record.poses.at(-1)?.[0]!==args[2])
      record.poses.push([args[2],args[1],Math.round(performance.now())]);
     return old(...args);
    };
    audio.play=(cue,...args)=>{record.sounds.push(cue);return sound(cue,...args)};
    makeImpact=a=>{
     record.impact.push([a.mode?.weapon,a.kind,a.t,a.wind,a.mode?.ap,a.mode?.name,a.mode?.shots,state.combat.ap]);
     return hit(a);
    };
   });
   await page.click('#trainingStart');
   await page.waitForFunction(()=>!document.querySelector('#practicePanel')||!document.querySelector('#trainingStart').disabled);
   if(await page.locator('#practicePanel').count())throw Error(await page.textContent('#trainingNote'));
   await page.waitForFunction(()=>!gate18&&!modal.open&&canManage());
   const info=await page.evaluate(()=>{
    const c=state.combat,f=c.foe;
    return {turn:c.turn,stance:playerSkin(),id:handAction(state),ap:c.ap,
     target:[f.x,f.y,f.hp,f.maxHP],origin:[player.x,player.y],inBattle:inBattle(),style:state.appearance,
     dir:heading(player.dir,player.row),facing:toward(f.x-player.x,f.y-player.y),
     started:c.action?.kind||null,cost:currentMode().ap};
   });
   console.log('loaded',JSON.stringify(info));
   assert.equal(info.stance,skin);assert.equal(info.id,id||'punch');
   assert.equal(info.started,null);assert.equal(info.dir,Number(d));
   assert.equal(info.inBattle,mode==='duel');
   assert.equal(info.target[2],info.target[3]);
   if(!result.trials.length)await shot('yard');
   if(mode==='duel'){
    assert.equal(info.turn,'player');assert.equal(info.facing,Number(d));
    if(gunMode==='burst'||gunMode==='aim'){
     const found=await page.evaluate(()=>modes18(handAction(state)));
     const n=found.indexOf(gunMode==='burst'?3:1);
     assert(n>0);
     for(let i=0;i<n;i++)await page.keyboard.press('d');
    }
    await page.keyboard.press('a');
    const point=await page.evaluate(()=>{
     const r=canvas.getBoundingClientRect(),f=state.combat.foe;
     const [x,y]=targetAimPoint(f,false,'body');
     return {x:r.left+x*r.width/canvas.width,y:r.top+y*r.height/canvas.height,mode:yardMode16};
    });
    console.log('target',point);
    assert.equal(point.mode,'attack');
    await page.mouse.click(point.x,point.y);
    if(gunMode==='aim')await page.click('[data-part=tail]');
    await page.waitForFunction(()=>record.impact.length>0,null,{timeout:5500});
    await page.waitForFunction(()=>!state.combat.action,null,{timeout:9500});
   }else if(id){
    await page.keyboard.press('b');
    await page.waitForFunction(()=>!gate18&&state.active===1);
    await page.keyboard.press('b');
    await page.waitForFunction(()=>!gate18&&state.active===0);
   }
   const after=await page.evaluate(()=>({ap:state.combat.ap,active:inBattle(),turn:state.combat.turn,foe:state.combat.foe.hp,slot:state.active,rec:window.record}));
   if(mode==='duel'){
    assert.equal(after.rec.impact.length,1);
    const [item,,time,wind,cost,,shots,committed]=after.rec.impact[0];
    if(id)assert.equal(item,id);
    assert.equal(time,wind);
    // Victory clears the whole AP display and a real fumble can end the
    // turn. Measure the spend before makeImpact resolves either outcome.
    assert.equal(info.ap-committed,cost);
    if(!after.active)assert.equal(after.ap,0);
    if(gunMode==='burst')assert(shots>1);
    assert(after.rec.poses.some(t=>t[1]===Number(d)));
   }else{assert.equal(after.rec.impact.length,0);assert.equal(after.slot,0)}
   await page.evaluate(()=>localStorage.setItem(SAVE_PREFIX21+8,'only in memory'));
   result.trials.push({line,info,after});
   console.log('PASS',line,after.rec.impact);
  }
  await normal();
  assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_PREFIX21+8)),sentry);
  assert(await page.evaluate(()=>{hide();return loadSlot21(8)&&state.appearance==='B'}));
  result.restored=true;
  assert.deepEqual(result.external,[]);assert.deepEqual(result.errors,[]);
  console.log('PASS normal game, isolated practice and real save reload');
  result.pass=true;
 }catch(e){
  const page=browser.contexts()[0]?.pages()[0];
  if(page){
   console.log(await page.evaluate(()=>[document.querySelector('#trainingNote')?.textContent,window.record?.poses.slice(-5)]).catch(()=>[]));
   await page.screenshot({path:path.join(proof,'issue.png'),timeout:5000}).catch(()=>{});
  }
  throw e;
 }finally{
  fs.writeFileSync(path.join(proof,'practice.json'),JSON.stringify(result,null,1)+'\n');
  await browser.close();
 }
}
test().catch(e=>{console.error(e);process.exitCode=1});
