'use strict';
// Local browser fixtures. All forced rolls, NPC placement and gear stay in this test.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const file=resolve(process.argv[2]||'index.html'),video=process.argv[3];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files']});
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900},...(video?{recordVideo:{dir:video,size:{width:1280,height:800}}}:{})});
 const errors=[],ev=(f,v)=>p.evaluate(f,v);
 p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
 try{
  await p.goto(pathToFileURL(file).href,{timeout:90000});await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:75000});
  await ev(()=>{
    window.scene=(heat=4)=>{
      restart();hide();state.story.heat=heat;travelToZone('outerCourtyard',[975,685]);
      state.bag.pistol=1;equip(state,'pistol',0);state.active=0;state.rounds=4;renderSlot();
      return getZoneHumanCombatants();
    };
    window.actors=()=>getZoneHumanCombatants().map(t=>[t.id,Math.round(t.x),Math.round(t.y),t.hp,t.hostile,t.alerts]);
    window.settle=(done=()=>!state.combat.action)=>{
      for(let i=0;i<800&&!done();i++){if(player.moving)advance(.04);battleTick(.04)}
      if(!done())throw Error('Turn did not resolve');
    };
    window.shotAt=(t,dmg)=>{
      attackTarget(false,t);
      const a=state.combat.action;
      if(!a)throw Error('No attack '+JSON.stringify(state.history.slice(-2)));
      a.pending={hit:dmg>0,damage:dmg,critical:false};
      if(saveSlot21(3))throw Error('allowed save mid-shot');
      settle();
    };
    window.put=(t,x,y)=>{Object.assign(t,{x,y,moved:true,cell:activeNearest(x,y)});syncNpcVisual(t)};
    window.isolate=(...ids)=>{for(const t of getZoneHumanCombatants())if(!ids.includes(t.id)){t.hp=0;t.dead=true}};
    scene();
  });
  if(video){
    await p.waitForTimeout(1200);
    await ev(()=>attackTarget(false,getNpcCombatant('courtyardTrader')));
    await p.waitForFunction(()=>!state.combat.action);
    console.log('Live roll',await ev(()=>[actors(),floats16.map(f=>f.text)]));
    await p.waitForTimeout(1250);await ev(()=>endTurn());
    await p.waitForFunction(()=>state.combat.turn!=='enemy'||state.hp<=0,null,{timeout:15000});
    await p.waitForTimeout(1200);console.log('End live scene',await ev(()=>[state.hp,state.story.heat]));
  }
  const test=async(name,fn)=>{const result=await ev(fn);console.log(name,JSON.stringify(result));assert.ok(result.pass,name)};
  await test('miss, cover, guard, repeat, actual turn',()=>{
    scene();
    const tr=getNpcCombatant('courtyardTrader'),m=getNpcCombatant('caravanMira'),g=getNpcCombatant('inspectorKrell');
    const x=m.x,y=m.y;shotAt(tr,0);battleTick(.36);
    const panic=floats16.filter(f=>f.kind==='bark').map(f=>f.text);
    const playerTurnTravel=Math.round(Math.hypot(x-m.x,y-m.y));
    const queuedEscape=!!m.escape&&playerTurnTravel===0;
    const before=state.story.heat;
    const rnd=Math.random;Math.random=()=>.91;endTurn();
    const shots=new Set();
    settle(()=>{const c=state.combat;if(c.action?.kind==='npcShoot')shots.add(c.action);return c.turn==='player'||state.hp<=0});
    Math.random=rnd;
    const travel=Math.round(Math.hypot(x-m.x,y-m.y));
    const reacted=tr.hp===34&&g.hostile&&queuedEscape&&travel>150&&travel<5*HEX_DX&&!m.hostile&&panic.some(t=>/Help/.test(t));
    shotAt(tr,3);
    return {pass:reacted&&before===6&&state.story.heat===6&&tr.hp===31&&shots.size>=2,panic,playerTurnTravel,travel,before,shots:shots.size,after:state.story.heat};
  });
  await test('security action economy and single stim',()=>{
    restart();hide();
    const v=getNpcCombatant('keeper');
    const cell=activeNearest(v.x-204,v.y+45);
    Object.assign(player,{cell,x:cell.x,y:cell.y});
    startHostileEncounter('processingGate','keeper');
    const turn=()=>{
      endTurn();const shots=new Set();
      settle(()=>{const c=state.combat;if(c.action?.kind==='npcShoot')shots.add(c.action);return c.turn==='player'});
      return shots.size;
    };
    const rng=Math.random;Math.random=()=>.94;
    try{
      const full=turn();v.hp=16;const hurt=turn(),healed=v.hp;v.hp=16;const last=turn();
      return {pass:full===2&&hurt===1&&last===2&&healed===34&&!v.loot.shot&&v.hp===16&&!v.loot.combat,
              full,hurt,healed,last};
    }finally{Math.random=rng}
  });
  await test('Stacks alliance and Vance intervene on the first shot',()=>{
    restart();hide();state.bag.pistol=1;equip(state,'pistol',0);state.active=0;state.rounds=4;renderSlot();
    const t=getNpcCombatant('cook');
    shotAt(t,0);battleTick(.4);
    const foes=getLivingHostiles().map(h=>h.id);
    return {pass:foes.includes('walker21')&&foes.includes('keeper')&&!t.hostile&&t.moved&&state.story.rep.stacks===-1,foes};
  });
  await test('lethal opener, ally, guard, reload and retry',()=>{
    scene();const m=getNpcCombatant('caravanMira');shotAt(m,99);
    const bark=floats16.filter(f=>f.kind==='bark'&&f.who.dead).length;
    const foes=getLivingHostiles().map(t=>t.id),ap=state.combat.ap;
    const saved=saveSlot21(3)&&loadSlot21(3);
    restoreDuel();
    const victim=getNpcCombatant('caravanMira');
    const heat=state.story.heat;
    witnessImpact([victim],player,true);
    return {pass:saved&&!state.xpEarned&&victim.dead&&foes.includes('courtyardTrader')&&foes.includes('inspectorKrell')&&
      getLivingHostiles().length===foes.length&&!bark&&heat===9&&state.story.heat===heat&&state.combat.ap===ap,
      foes,heat,ap,bark,rep:state.story.rep,karma:state.story.karma};
  });
  await test('sound through wall, no identification, no other district',()=>{
    scene();isolate('courtyardTrader','inspectorKrell');
    const t=getNpcCombatant('courtyardTrader'),g=getNpcCombatant('inspectorKrell');
    put(t,1060,525);put(g,1300,310);
    const blocked=isLosBlocked(g.x,g.y,t.x,t.y);
    shotAt(t,99);
    const alerts=g.alerts;
    return {pass:blocked&&alerts?.[t.key]===0&&!g.hostile&&state.story.heat===4&&
      !Object.values(state.npcCombat).some(n=>n.zoneId!=='outerCourtyard'&&n.hostile),blocked,alerts,heat:state.story.heat};
  });
  await test('unwitnessed, no combat trap',()=>{
    scene(0);isolate('caravanMira');shotAt(getNpcCombatant('caravanMira'),99);
    if(inBattle())endCombat();
    return {pass:!inBattle()&&!state.story.heat&&!getLivingHostiles().length,heat:state.story.heat};
  });
  await test('scripted hostility and self defense',()=>{
    scene();startHostileEncounter('outerCourtyard','courtyardTrader');
    shotAt(getNpcCombatant('courtyardTrader'),99);
    return {pass:state.story.heat===4&&!getNpcCombatant('inspectorKrell').hostile&&getNpcCombatant('caravanMira').moved&&!getNpcCombatant('caravanMira').hostile,heat:state.story.heat};
  });
  await test('splash, one incident',()=>{
    scene();const tr=getNpcCombatant('courtyardTrader'),m=getNpcCombatant('caravanMira');
    put(m,921,636);state.bag.molotov=1;equip(state,'molotov',0);attackTarget(false,tr);
    state.combat.action.pending={hit:true,damage:10};settle();
    return {pass:m.hp<24&&tr.hp===24&&m.reported===1&&tr.reported===1&&state.story.heat===6&&!m.hostile,heat:state.story.heat,hp:[tr.hp,m.hp]};
  });
  await test('companion escalation',()=>{
    scene(0);recruitCompanion2274('bex');const tr=getNpcCombatant('courtyardTrader');
    // The new caravan guards also respond. Place Trix next to the intended target.
    shotAt(tr,1);tr.hp=1;
    Object.assign(state.companion,{x:tr.x-36,y:tr.y+28});
    const rand=Math.random;try{Math.random=()=>.04;runCompanionCombatTurn2274();
      for(let i=0;i<40&&state.combat.action?.kind==='bexFire';i++)battleTick(.04);
    }finally{Math.random=rand}
    return {pass:tr.dead&&tr.reported===2&&state.story.heat===5,dead:tr.dead,heat:state.story.heat};
  });
  await test('break contact, cross-zone persistence and reacquisition',()=>{
    scene(0);isolate('courtyardTrader','caravanMira');
    const t=getNpcCombatant('courtyardTrader');shotAt(t,0);
    const held=!endCombat()&&inBattle();
    const rng=Math.random;Math.random=()=>.91;endTurn();settle(()=>state.combat.turn==='player');Math.random=rng;
    const dest=activeGrid().filter(c=>!seesIncident(t,c,10)&&localRange(t,c)>3)
      .map(c=>[c,accessiblePath(player.cell,c)]).filter(([,path])=>path?.length>0&&path.length<state.combat.ap)
      .sort((a,b)=>a[1].length-b[1].length)[0];
    if(!dest)return {pass:false,held,ap:state.combat.ap};
    navigate(dest[0]);settle(()=>!player.moving&&!route.length);
    const escaped=endCombat()&&t.watch;
    saveSlot21(3);loadSlot21(3);travelToZone('processingGate',[570,692]);
    const quiet=!getLivingHostiles().length;travelToZone('outerCourtyard',[975,685]);resumeWatch();
    return {pass:held&&escaped&&quiet&&inBattle()&&getLivingHostiles().some(h=>h.id===t.id),held,escaped,steps:dest[1].length,quiet};
  });
  assert.deepEqual(errors,[]);console.log('PASS witness scenarios');
 }catch(e){
  console.log(await ev(()=>[ACTIVE_ZONE_ID,player.x,player.y,actors(),state.history.slice(-3)]).catch(()=>null),errors);
  throw e;
 }finally{await p.close();await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1});
