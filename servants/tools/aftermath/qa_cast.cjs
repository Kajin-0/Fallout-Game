'use strict';
// Launch the actual isolated yard and send keyboard and mouse input.
// No alternate tick, combat stub, hand or inventory injection.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const [url,list='VaultFemale:pistol:1,PrimitiveMale:spear:2,PrimitiveFemale:flamer:3,LongHairJacket:huntingRifle:4']=process.argv.slice(2);
const origin=new URL(url).origin,proof=process.env.GATE_PROOF;
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const cases=[],errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1536,height:896}});
  page.on('pageerror',e=>{console.error(e.message.slice(0,200));errors.push(e.message.slice(0,200))});
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),path.basename(r.url())])});
  await page.route(/^https?:/,r=>{if(new URL(r.request().url()).origin===origin)return r.continue();errors.push('External');return r.abort()});
  const shot=name=>page.screenshot({path:path.join(proof,name+'.png')});
  await page.addInitScript(()=>localStorage.setItem('yard-isolation','outside'));
  for(const test of list.split(',')){
   const [actor,item,d,kind,role]=test.split(':'),id=item==='empty'?'':item;
   console.log('visit',test);
   await page.goto(origin+'/mapper/practice.html',{timeout:95000});
   await page.waitForFunction(()=>document.querySelector('#trainingStart')?.disabled===false,null,{timeout:115000});
   assert(await page.evaluate(()=>window.practiceIsolated&&!window.indexedDB&&localStorage.length===1&&
    localStorage.key(0)==='gate.appearance.1'&&!localStorage.getItem('yard-isolation')&&!!window.castMotion));
   await page.selectOption('#trainingBody',actor);
   await page.selectOption('#trainingItem',id);
   await page.selectOption('#trainingDirection',d);
   if(role)await page.selectOption('#trainingKind',role);
   if(!cases.length)await shot('choice');
   await page.evaluate(()=>{
    const r=window.traceCast={keys:[],voices:[],contacts:[],fallback:0};
    const hero=castMotion.hero,play=audio.play.bind(audio),impact=makeImpact;
    castMotion.hero=function(){
     const frame=hero(...arguments);
     if(frame){
      const sig=frame.pose+':'+frame.key;
      if(r.keys.at(-1)?.[0]!==sig)r.keys.push([sig,frame.d,frame.point,Math.round(performance.now())]);
     }else if(castMotion.current())r.fallback++;
     return frame;
    };
    audio.play=(id,...rest)=>{r.voices.push(id);return play(id,...rest)};
    makeImpact=a=>{
     const key=r.keys.at(-1),spent=state.combat.ap;
     const result=impact(a);
     r.contacts.push([a.kind,a.t,a.wind,a.mode?.weapon,a.mode?.shots,a.result?.damage,key,spent]);
     return result;
    };
   });
   await page.click('#trainingStart');
   await page.waitForFunction(()=>!document.querySelector('#practicePanel')||!document.querySelector('#trainingStart').disabled);
   if(await page.locator('#practicePanel').count())throw Error(await page.textContent('#trainingNote'));
   await page.waitForFunction(()=>!gate18&&!modal.open&&canManage());
   if(kind==='burst'||kind==='aim'){
    const modes=await page.evaluate(()=>modes18(handAction(state)));
    const count=modes.indexOf(kind==='burst'?3:1);assert(count>0);
    for(let i=0;i<count;i++)await page.keyboard.press('d');
   }
   const before=await page.evaluate(()=>[castMotion.current(),handAction(state),state.combat.ap,currentMode().ap,
    state.hp,activeTarget()?.hp,playerSkin(),heading(player.dir,player.row),state.combat.turn,
    activeTarget()?.id,activeTarget()?.skin,activeTarget()?.zoneId,activeTarget()?.maxHP]);
   console.log('ready',before.join(' '));
   assert.equal(before[0],actor);assert.equal(before[1],id||'punch');assert.equal(before[6],'Vault');
   assert.equal(before[7],Number(d));assert.equal(before[8],'player');
   if(role){
    assert.equal(before[9],role);assert.equal(before[5],before[12]);assert(before[10]&&before[11]);
   }
   await shot(actor+'-'+item+'-'+d);
   await page.keyboard.press('a');
   const [x,y]=await page.evaluate(()=>{
    const r=canvas.getBoundingClientRect(),[x,y]=targetAimPoint(activeTarget(),false,'body');
    return [r.left+x*r.width/canvas.width,r.top+y*r.height/canvas.height];
   });
   if(role){
    const picked=await page.evaluate(([clientX,clientY])=>{
     const target=document.elementFromPoint(clientX,clientY);
     const t=activeTarget();
     if(!target||window.unseenActor(t))return null;
     return locate({clientX,clientY,target})?.id;
    },[x,y]);
    assert.equal(picked,role==='keeper'?role:'zactor:'+role,'Practice lane must expose its resident');
   }
   await page.mouse.click(x,y);
   if(kind==='aim')await page.click(role?'[data-part=torso]':'[data-part=tail]');
   await page.waitForFunction(()=>traceCast.contacts.length>0,null,{timeout:9000});
   await page.waitForFunction(()=>!state.combat.action,null,{timeout:12000});
   const row=await page.evaluate(()=>({ap:state.combat.ap,hp:activeTarget()?.hp,active:inBattle(),
    trace:traceCast,usage:castMotion.usage()}));
   if(role)await shot(actor+'-'+item+'-'+d+'-after');
   cases.push({test,before,...row});
   fs.writeFileSync(path.join(proof,'cast.json'),JSON.stringify({errors,cases},null,1));
   const {trace}=row,names=[...new Set(trace.keys.map(x=>x[0].split(':')[0]))];
   console.log('draw',names.join(' '),'contacts',trace.contacts.length,'AP',row.ap,'MB',Math.round(row.usage.pixels*4/1e6));
   assert.equal(errors.length,0);assert.equal(trace.contacts.length,1);assert.equal(trace.fallback,0);
   const impact=trace.contacts[0];
   assert.equal(before[2]-impact[7],before[3]); // cost at commit, before victory clears the display
   if(!row.active)assert.equal(row.ap,0);
   assert.equal(impact[1],impact[2]);assert.equal(row.usage.failed,0);
   assert(trace.keys.every(x=>x[1]===Number(d)));
   assert(names.some(n=>/\/(Punch|Thrust|Cast|Throw|Single|Fire|High|Low|Snap|Launch|Burst|Flame)/.test(n)));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
