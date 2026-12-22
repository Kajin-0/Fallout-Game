'use strict';
// Isolated browser fixtures. Keep all screenshots outside the checkout.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.GATE_PROOF;
if(!out)throw Error('Set GATE_PROOF outside Git');
fs.mkdirSync(out,{recursive:true});
require('../../build22/browser.cjs')(process.argv[2]||path.resolve(__dirname,'../index.html'),out,async({p,ev,key,snap})=>{
  p.setDefaultTimeout(16000);
  await ev(()=>{restart();hide()});
  await p.locator('#skill16').click();
  await ev(()=>Promise.all(modal.getAnimations().map(a=>a.finished)));
  assert(await ev(()=>{
    const box=modal.getBoundingClientRect(),button=$('#skill16').getBoundingClientRect();
    const values=[...pane.querySelectorAll('output')];
    return modal.open&&box.top>=0&&box.bottom<=button.top&&Math.abs(box.right-button.right)<5&&
      values.length===8&&values.every((v,i)=>v.textContent===skillVal16(fieldSkills[i])+'%');
  }));
  await snap('skilldex');
  await key('7');
  assert(await ev(()=>selectedSkill()==='science'&&getComputedStyle(field).cursor.includes('svg')));
  await p.mouse.click(280,230,{button:'right'});
  assert(await ev(()=>!selectedSkill()&&yardMode16==='move'));
  await key('8');await key('Escape');
  assert(await ev(()=>!selectedSkill()&&!modal.open));
  console.log('PASS drawer, live ratings, targeting and both cancels');

  await ev(()=>{
    travelToZone('outerCourtyard',[1190,685]);hide();
    const t=getNpcCombatant('courtyardTrader');
    t.hp-=10;
    window.fixture={t,hp:t.hp,x:player.x,y:player.y,roll:skillRoll16};
    skillRoll16=()=>({ok:true,val:95});
    openYardMenu16('zactor:courtyardTrader',420,280);
  });
  await p.locator('#yardMenu16 button').filter({hasText:'Skilldex'}).click();
  await key('5');
  assert(await ev(()=>player.moving&&fixture.t.hp===fixture.hp));
  await p.waitForFunction(()=>motion20?.id==='use');
  assert(await ev(()=>withinReach(fixture.t)&&fixture.t.hp===fixture.hp&&
    dist(player.x-fixture.x,player.y-fixture.y)>0));
  await p.waitForFunction(()=>motion20?.contact);
  await snap('skill-reach');
  await p.waitForFunction(()=>!motion20);
  assert(await ev(()=>fixture.t.hp===fixture.hp+8));
  console.log('PASS directed First Aid walks, reaches, heals once');
  const mine=await ev(()=>{
    state.bag.mine=1;plantTrap2274('mine');
    const tr=state.traps.at(-1),box=field.getBoundingClientRect();
    return [box.left+offsetX+tr.x*sceneScale,box.top+offsetY+tr.y*sceneScale];
  });
  await key('4');await p.mouse.click(...mine);
  await p.waitForFunction(()=>modal.open&&pane.textContent.includes('Disarm'));
  await p.locator('.choices button').first().click();
  assert(await ev(()=>!state.traps.at(-1).armed&&state.bag.mine===1));
  await ev(()=>{skillRoll16=fixture.roll;delete window.fixture;restart();hide()});
  console.log('PASS live ground mine targeting and single recovery');

  const report=await ev(()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};
    const t=getNpcCombatant('keeper'),c=state.combat,g=document.createElement('canvas').getContext('2d');
    g.canvas.width=360;g.canvas.height=260;
    const base=castFrame,poses=[];
    castFrame=function(...args){if(args[0]===g)poses.push(args[3]);return base(...args)};
    const draw=()=>drawHumanCombatant(t,180,205,148,false,false,g);
    try{
      for(const front of [false,true]){
        Object.assign(t,{prone:true,faceDown:front});
        c.enemyAP=10;c.action=null;
        draw();check(poses.at(-1)===(front?'body/Prone:0':'body/Supine:0'),'floor');
        npcEnemyAction(t);
        check(c.enemyAP===8&&c.action.kind==='npcStand'&&t.prone,'rise AP');
        c.action.t=c.action.span*.48;draw();
        check(poses.at(-1).startsWith(front?'body/RiseChest:':'body/RiseBack:'),'rise clip');
        const city={...t,skin:'Vault13Female'};
        check(cityCast.sample(city)[1]===9,'city floor');
        c.action.attacker=city;
        check(cityCast.sample(city)[1]<9,'city recovery');
        c.action.attacker=t;c.action.t=c.action.span;
        c.active=true;c.turn='enemy';c.enemyQueue=[t];c.enemyAP=0;
        battleTick(.02);check(!t.prone,'rise completion');
        leaveBattle('');
      }
    }finally{castFrame=base}
    const spot=player.cell.near.find(p=>!traceWall(player,p));
    Object.assign(t,{x:spot.x,y:spot.y,cell:spot,moved:true});
    t.hostile=true;
    state.profile.skills={...state.profile.skills,smallGuns:95};
    for(const id of ['huntingRifle','laserRifle','combatShotgun','smg10']){
      state.bag[id]=1;equip(state,id);weaponState(id).rounds=4;state.crippled='arm';
      attackTarget(false,t);
      check(!inBattle()&&aimChance('torso',t)===0&&weaponState(id).rounds===4,'player '+id);
      Object.assign(t,{arms:true,weapon:id});c.enemyAP=8;c.action=null;
      npcEnemyAction(t);check(!t.weapon&&c.action?.kind!=='npcShoot','NPC '+id);
      c.action=null;
    }
    state.bag.pistol=1;equip(state,'pistol');weaponState().rounds=4;
    check(!armLocked('pistol')&&Rules.chance(mode18('pistol',t),'torso',state.profile,t)>0,'sidearm remains usable');
    attackTarget(false,t);
    check(c.action?.kind==='pistol'&&c.action.mode.weapon==='pistol','one-handed attack');
    leaveBattle('');
    state.crippled=null;Object.assign(t,{arms:false,weapon:'pistol',perception:7});
    state.profile.perception=5;state.traits=[];
    startCombat(true,t);check(c.turn==='enemy'&&c.activeEnemy===t,'fast ambush');
    advanceEnemyQueue();battleTick(.3);
    check(c.turn==='player'&&c.round===1,'first handoff');leaveBattle('');
    state.traits=['kamikaze'];startCombat(true,t);
    check(c.turn==='player'&&playerSequence16()===15,'Kamikaze');leaveBattle('');
    state.traits=[];startCombat(false,t);check(c.turn==='player','deliberate opener');
    state.bag.pistol=1;equip(state,'pistol');weaponState().rounds=4;
    const mode=mode18('pistol',t),rolls=[.995,.99,.99];
    const pending=Rules.strike(mode,'torso',state.profile,()=>rolls.shift(),t);
    check(pending.fumble==='drop'&&!rolls.length,'severity roll');
    check(Rules.npcAttack(t,10,state,()=>.985).fumble==='jam','jam');
    check(Rules.npcAttack(t,10,state,()=>.999).fumble==='drop','enemy drop');
    const a={kind:'pistol',mode,pending,target:t,part:'torso'};
    makeImpact(a);makeImpact(a);
    check(!state.bag.pistol&&!state.hands[state.active]&&state.drops.length===1&&
      player.cell.near.includes(cells[state.drops[0].cellIdx]),'one adjacent drop');
    t.loot.pistol=1;
    dropCombatWeapon(t,'pistol');
    check(state.drops.length===2&&!t.loot.pistol&&!t.weapon,'no duplicate corpse gun');
    return {poses,lockouts:8,drops:2,initiative:3};
  });
  console.log('PASS',JSON.stringify(report));
  await ev(()=>{
    restart();hide();const t=getNpcCombatant('keeper');t.prone=true;
    renderScene16();
  });
  await snap('prone-guard');
  await ev(()=>{
    const t=getNpcCombatant('keeper');
    // Pin a single key for the proof only. Turn completion is exercised above.
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
    state.combat.enemyAP=2;
    npcEnemyAction(t);
    const a=state.combat.action;
    a.t=.54*a.span;renderScene16();
  });
  await snap('rising-guard');
}).catch(e=>{console.error(e);process.exitCode=1});
