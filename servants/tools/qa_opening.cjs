'use strict';
// Normal route first, then isolated deposit, trade, clock and migration fixtures.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const file=resolve(process.argv[2]||'index.html'),video=process.argv[3];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files']});
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900},...(video?{recordVideo:{dir:video,size:{width:1280,height:800}}}:{})});
 const errors=[],ev=(f,v)=>p.evaluate(f,v),url=pathToFileURL(file).href;
 p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
 p.on('request',r=>{if(/^https?:/.test(r.url())||!file.endsWith('index.html')&&r.url().startsWith('file:')&&r.url()!==url)errors.push(r.url().slice(0,100))});
 p.setDefaultTimeout(17000);
 const wait=f=>p.waitForFunction(f),choose=async re=>{
   const choice=p.locator('.choices button').filter({hasText:re}).first();
   await choice.waitFor();if(video)await p.waitForTimeout(830);await choice.click();
 };
 const stage=async label=>{
   if(process.env.OPENING_PROOF){
     const dir=process.env.OPENING_PROOF;
     require('node:fs').mkdirSync(dir,{recursive:true});
     await p.screenshot({path:resolve(dir,label+'.jpg'),quality:84});
   }
   const data=await ev(()=>({zone:ACTIVE_ZONE_ID,bag:state.bag,xp:state.xpEarned,cash:state.caps,rounds:state.rounds,hp:state.hp,heat:state.story.heat}));
   console.log(label,JSON.stringify(data));return data;
 };
 const point=async id=>{
   await wait(()=>!player.moving&&!modal.open&&!gate18&&!motion20);
   const xy=await ev(id=>{
     const t=id==='keeper'?npc:targets[id],box=field.getBoundingClientRect();
     const x=t.x,y=id==='keeper'?t.y-65:id==='fitter'?t.feet-69:t.y;
     return [box.left+offsetX+x*sceneScale,box.top+offsetY+y*sceneScale];
   },id);
   console.log('interact',id);await p.mouse.click(...xy);
 };
 const exit=async(x,y,zone)=>{
   await wait(()=>!modal.open&&!player.moving&&!motion20&&!gate18);
   await ev(([x,y])=>{player.running=true;navigate(nearest(x,y))},[x,y]);
   await p.waitForFunction(zone=>ACTIVE_ZONE_ID===zone&&!player.moving,zone);
   console.log('exit',zone);
 };
 const visit=async id=>{
   await wait(()=>!modal.open&&!player.moving);
   await ev(id=>{const el=document.querySelector('[data-zone-prop="'+id+'"]');
     const dx=parseFloat(el.style.left),dy=parseFloat(el.style.top);
     pan=(WORLD_W/2-dx)*sceneScale;cameraY22=dy;fit()},id);
   console.log('visit',id);
   await p.locator('[data-zone-prop="'+id+'"]').click();
 };
 const take=async()=>{if(video)await p.waitForTimeout(730);await p.locator('.loot22 .take').click();await wait(()=>!modal.open)};
 try{
  await p.goto(url,{timeout:90000});await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:75000});
  await ev(()=>{restart();hide()});
  const boot=await stage('Start');
  assert.deepEqual(boot.bag,{bondReceipt:1});assert.equal(boot.rounds,0);
  const banks=await ev(()=>[window.LAST_DRAW_BAKED_SFX,window.LAST_DRAW_BAKED_EXTRAS32].map(v=>Object.keys(v||{}).length));
  if(!file.endsWith('index.html'))assert.deepEqual(banks,[82,4]);
  const sounds=banks[0]+banks[1];
  await point('dose');await choose(/patrol hit/i);await choose(/Inject Toma/);await choose(/cookfire safely/);
  assert.ok(await ev(()=>state.story.tomaSaved&&!state.bag.shot));
  // Plain click on locked Connar's Locker stays locked (plays locked audio, does not auto-open)
  await point('cache');await wait(()=>!player.moving&&!motion20);
  assert.ok(await ev(()=>!modal.open&&!state.story.lockerUnlocked));
  // Unlock manually using Connar's Key, then click locker to open & loot
  await ev(()=>useItem('connarKey'));await wait(()=>!player.moving&&!motion20&&state.story.lockerUnlocked);
  await point('cache');await p.waitForFunction(()=>modal.open&&modal.classList.contains('loot22'));
  assert.ok(await ev(()=>{
    const left=[...pane.querySelectorAll('.loot22 .well:not(.right) [data-loot]')].map(b=>b.dataset.loot);
    return left.includes('connarKey')&&left.includes('bondReceipt')&&left.includes('caps');
  }));
  await take();
  const ledger=await stage('Locker');
  assert.deepEqual(ledger.bag,{bondReceipt:1,connarKey:1,connarLedger:1});
  assert.equal(ledger.cash,15);
  await point('pump');await choose(/two chalk ticks/i);await choose(/Follow the pipe/);
  assert.ok(await ev(()=>state.story.gaugeSeen&&!state.bag.wrench&&!state.story.returnGauge));
  await exit(195,745,'stacksTenements');
  await visit('tomaStacks');await choose(/Stay safe/);
  await visit('cellarHatch');await choose(/Pull the chain/);
  assert.equal((await stage('Cellar')).bag.wrench,1);
  await exit(615,874,'outerCourtyard');
  await visit('followersMedic');await choose(/wash water/);await choose(/take a look/i);
  await p.keyboard.press('s');await ev(()=>Promise.all(modal.getAnimations().map(a=>a.finished)));await stage('Skilldex');await choose(/Science/);
  await visit('courtyardAutoDoc');
  await wait(()=>!player.moving&&!motion20&&!selectedSkill());
  if(!await ev(()=>state.story.returnGauge)){
    await visit('courtyardAutoDoc');await choose(/Fill the tank/);
  }
  assert.ok(await ev(()=>state.story.returnGauge&&!state.bag.pistol&&!state.bag.jacket&&state.clockMin>=515));
  await stage('Clinic');
  await exit(145,745,'processingGate');
  await point('fitter');await choose(/Toma sent me/);
  assert.equal((await stage('Favor')).bag.jacket,1);
  await point('keeper');await choose(/return gauge/);await choose(/Head for the Annex/);
  await point('hatch');await wait(()=>state.room&&!player.moving);
  await point('pump');await choose(/Use the Wrench/);await choose(/Leave it ready/);
  assert.ok(await ev(()=>saveSlot21(6)));
  await point('console');await choose(/File the completed/);await stage('Decision');await choose(/Sign for the parcel/);await take();
  const reward=await stage('Release');
  assert.ok(reward.bag.ammo===2&&reward.bag.pistol===1&&!reward.rounds&&reward.cash===15&&reward.hp===65);
  assert.ok(await ev(()=>state.story.conduitOpened&&!state.bag.annexCard&&!state.story.downtownCleared&&
    !checkZoneExitAccess({to:'vcDowntown'})&&!inBattle()));
  if(video)await p.waitForTimeout(750);
  console.log('PASS clean work detail',sounds,'private effects');
  await ev(()=>houseAction('console'));await choose(/Search the confiscated/);
  assert.ok(await ev(()=>!Object.values(state.annexStock).some(Boolean)));
  await p.locator('.loot22 .done').click();
  assert.ok(await ev(()=>{const xp=state.xpEarned;
    if(!saveSlot21(7)||!loadSlot21(7)||!state.story.returnPaid||state.xpEarned!==xp)return false;
    return load18(null,'pistol')&&state.rounds===2&&!state.bag.ammo&&unload18('pistol')&&state.bag.ammo===2&&!unload18('pistol')}));
  const checkGate=async()=>{
    await ev(()=>houseAction('hatch'));await wait(()=>ACTIVE_ZONE_ID==='processingGate');
    await ev(()=>{player.running=true;navigate(nearest(720,874))});
    await wait(()=>ACTIVE_ZONE_ID==='outerCourtyard'&&!player.moving);
    await ev(()=>triggerZoneActorClick('innerGateGuard'));await wait(()=>modal.open);
    assert.ok(await ev(()=>!pane.innerText.includes('Show your Servant Processing Annex Clearance Card')));
  };
  await checkGate();
  assert.ok(await ev(()=>!pane.innerText.includes('delivery book')&&!state.story.downtownCleared));
  assert.ok(await ev(()=>loadSlot21(6)));
  await point('console');await choose(/File the completed/);await choose(/Return it to the clinic/);
  await checkGate();await choose(/delivery book/);
  assert.ok(await ev(()=>state.bag.downtownPass===1&&!state.bag.pistol&&state.story.downtownCleared&&!inBattle()&&
    checkZoneExitAccess({to:'vcDowntown'})&&travelToZone('vcDowntown')&&!checkZoneExitAccess({to:'vcVault8'})));
  await stage('Clinic clearance');
  console.log('PASS work tag alone cannot get a Day Pass, clinic delivery can, medical clearance still separate');
  await ev(()=>{restart();state.story.day=2;collect20()});await choose(/Take the brass/);
  await ev(()=>{state.story.jammed.locker=true;inspectCache()});
  assert.ok(await ev(()=>!modal.open&&!state.story.lockerUnlocked));
  await ev(()=>{unlockCacheWithKey2274();inspectCache()});await take();
  await ev(()=>{getNpcCombatant('fitter').dead=true;state.story.burned.vance=true;state.story.jammed.gateLatch=true;inspectPump()});
  await choose(/two chalk ticks/);await choose(/Follow the pipe/);
  await ev(()=>{travelToZone('stacksTenements');runZoneAction('stacksTenements','cellarHatch')});
  await choose(/Pull the chain/);
  await ev(()=>{travelToZone('outerCourtyard');getNpcCombatant('followersMedic').dead=true;runZoneAction('outerCourtyard','courtyardAutoDoc')});
  await choose(/Fill the tank/);await ev(()=>travelToZone('processingGate'));
  await ev(()=>talk());await choose(/return gauge/);await choose(/Head for the Annex/);
  await ev(()=>inspectHatch());await wait(()=>state.room);
  await ev(()=>houseAction('pump'));await choose(/Use the Wrench/);await choose(/Leave it ready/);
  await ev(()=>houseAction('console'));await choose(/File the completed/);await choose(/Return it to the clinic/);
  assert.ok(await ev(()=>state.story.tomaDead&&state.story.returnPaid==='clinic'&&state.caps===27&&state.story.rep.followers===2&&!state.bag.pistol));
  await ev(()=>houseAction('console'));await choose(/Search the confiscated/);
  assert.ok(await ev(()=>Object.keys(state.annexStock).length===0&&state.caps===27));await p.locator('.loot22 .done').click();
  console.log('PASS late fallback, dead Sneed, burned bluff, jammed latch, mutually exclusive rewards and reload');
  await ev(()=>{restart();travelToZone('outerCourtyard');runZoneAction('outerCourtyard','courtyardTrader')});
  await choose(/supplies you/);
  assert.ok(await ev(()=>!pane.querySelector('[data-padd=bondReceipt]')&&state.merchants.bram.bag.ammo===3&&!state.merchants.bram.bag.huntingRifle&&
    Object.keys(state.merchants.bram.bag).every(k=>playerSellPrice21(k)<=merchantBuyPrice21(k,40,'bram'))));
  await p.locator('[data-madd=ammo]').click();await p.locator('#b21-bal').click();await p.locator('#b21-offer').click();
  assert.ok(await ev(()=>state.caps<15&&state.bag.ammo===1&&state.merchants.bram.bag.ammo===2));
  await ev(()=>{hide();state.story.downtownCleared=true;runZoneAction('outerCourtyard','courtyardTrader')});
  await choose(/supplies you/);
  assert.ok(await ev(()=>state.merchants.bram.bag.ammoAP===6&&!state.merchants.bram.bag.combat));
  await ev(()=>{hide();delete state.merchants.bram.bag.ammoAP;runZoneAction('outerCourtyard','courtyardTrader')});
  await choose(/supplies you/);assert.ok(await ev(()=>!state.merchants.bram.bag.ammoAP));
  await ev(()=>{hide();restart();const t=getNpcCombatant('keeper');Object.assign(player,{x:t.x-80,y:t.y});pockets22('keeper')});
  assert.ok(await ev(()=>!pane.querySelector('[data-loot=pistol]')&&!!pane.querySelector('[data-loot=annexCard]')&&getNpcCombatant('keeper').caps<=12));
  await ev(()=>{window.restoreRoll=skillRoll16;skillRoll16=()=>({ok:true})});
  await p.locator('[data-loot=annexCard]').click();
  assert.ok(await ev(()=>{skillRoll16=window.restoreRoll;hide();const t=getNpcCombatant('keeper');t.dead=true;
    return state.bag.annexCard===1&&!t.loot.annexCard&&!t.loot.combat}));
  await ev(()=>{restart();const t=getNpcCombatant('keeper');Object.assign(player,{x:t.x-80,y:t.y});pockets22('keeper');skillRoll16=()=>({ok:false})});
  await p.locator('[data-loot=annexCard]').click();
  assert.ok(await ev(()=>{skillRoll16=window.restoreRoll;return inBattle()&&getNpcCombatant('keeper').hostile&&
    getNpcCombatant('keeper').loot.annexCard===1&&!state.bag.annexCard&&state.story.heat===3}));
  assert.ok(await ev(()=>{
    restart();const s=serializeGame21();delete s.state.yardRevision;
    s.state.cacheBag={connarLedger:1,jacket:1,pistol:1,ammo:8,wrench:1,caps:15};s.state.rounds=6;
    const load=()=>{localStorage.setItem(SAVE_PREFIX21+8,JSON.stringify(s));return loadSlot21(8)};
    if(!load()||state.cacheBag.pistol||state.rounds)return false;
    s.state.bag={connarLedger:1,jacket:1,pistol:1,ammo:7};s.state.rounds=5;
    s.state.story.stacksStocked=true;s.state.cacheBag={soda:2};
    return load()&&state.bag.jacket&&state.bag.ammo===7&&state.rounds===5&&state.cacheBag.soda===2&&!state.cacheBag.pistol&&
      saveSlot21(8)&&loadSlot21(8)&&state.rounds===5&&state.cacheBag.soda===2;
  }));
  assert.deepEqual(errors,[]);console.log('PASS real barter, shared pocket and corpse, migration and no errors');
 }catch(e){
  console.log(await ev(()=>[ACTIVE_ZONE_ID,player.x,player.y,pane.innerText.slice(0,620),state.history.slice(-2)]).catch(()=>null),errors);
  throw e;
 }finally{await p.close();await b.close()}
})().catch(e=>{console.error(e.message.slice(0,500),e.stack.split('\n').slice(-2));process.exitCode=1});
