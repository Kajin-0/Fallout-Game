'use strict';
// NODE_PATH=<playwright modules> CHROME_BIN=<chromium> node servants/tools/qa_items.cjs [single-file html]
const assert = require('node:assert/strict');
const path = require('node:path');
const browser = require('../../build22/browser.cjs');
const file = process.argv[2] || path.resolve(__dirname, '../index.html');
browser(file, '.', async ({ p, ev, drag, key }) => {
  const take = async () => {
    await p.locator('.loot22 .take').click();
    await p.waitForFunction(() => !modal.open);
  };
  await ev(() => {
    restart();
    if (state.hands.some(Boolean) || state.bag.spear) throw Error('Loadout changed');
    state.bag.connarKey = 1;
    inspectCache();
    if (modal.open || state.story.lockerUnlocked) throw Error('Locked locker should not auto-open');
    unlockCacheWithKey2274();
    inspectCache();
  });
  await take();
  await ev(() => {
    inspectCache();
    if (Object.values(state.cacheBag).some(Boolean)) throw Error('Restocked Stacks');
    leave();
    if(!state.bag.connarLedger||state.bag.wrench||state.bag.pistol||state.rounds)throw Error('Locker balance');
    inspectPump();pane.querySelector('.choices button').click();hide();
    if(state.bag.wrench||!state.story.gaugeSeen)throw Error('Grate should only give a lead');
    window.travelToZone('stacksTenements');
    window.runZoneAction('stacksTenements','cellarHatch');
    pane.querySelector('.choices button').click();
    if(state.bag.wrench!==1||!state.story.toolIssued)throw Error('Missing cellar tool');
    window.travelToZone('maintenanceTunnels');
    window.runZoneAction('maintenanceTunnels', 'tunnelCache');
  });
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  await ev(() => {
    state.story.annexAccess = true;
    window.travelToZone('processingAnnex');
    houseAction('console');
  });
  await p.getByRole('button', { name: /locked Security evidence locker/i }).click();
  await p.getByRole('button', { name: /Pry the steel evidence locker/i }).click();
  await take();
  await ev(() => { state.story.raidLedgerCopied = true; houseAction('console'); });
  await p.getByRole('button', { name: /Search the confiscated/i }).click();
  assert.ok(await ev(() => !Object.values(state.annexStock).some(Boolean)));
  await p.locator('.loot22 .done').click();
  await ev(() => {
    state.story.downtownCleared = true;
    state.story.correctionsArmoryOpen = true;
    window.travelToZone('vcDowntown');
    window.runZoneAction('vcDowntown', 'correctionsArmory');
  });
  await take();
  await ev(() => {
    window.travelToZone('processingGate');
    if(!state.bag.spear||!state.bag.pistol||state.bag.ammo!==2||state.bag.smg10||
      !state.bag.pistol223||!state.bag.combatShotgun||state.bag.plasmaPistol)throw Error('Store tiers');
    // Independent equipment coverage. These reserves belong only to the test range.
    Object.assign(state.bag,{smg10:1,ammoAP:8,huntingRifle:1,plasmaPistol:1,laserRifle:1,
      sharpenedSpear:1,throwingSpear:1,
      smallCell:16,fusionCell:12,fmj223:18,shells12:8,ammo:53});
    for(const id of ['smg10','combatShotgun','pistol223','huntingRifle','plasmaPistol','laserRifle','pistol']){
      const mag=weaponState(id);
      if(mag.rounds)throw Error('Free magazine '+id);
      mag.rounds=id==='pistol'?6:goods[id].weapon.capacity;
    }
    state.bag.ammo-=30;
  });
  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  const art = await ev(async () => {
    const entries = [...document.querySelectorAll('.inv-pack .gearArt:not(.propArt)')];
    return Promise.all(entries.map(async el => {
      const img = new Image();
      img.src = getComputedStyle(el).backgroundImage.slice(5,-2);
      await img.decode();
      if (!el.offsetWidth || !el.offsetHeight) throw Error('Invisible '+el.parentElement.dataset.loot);
      return el.parentElement.dataset.loot;
    }));
  });
  assert.equal(new Set(art).size, 13);
  console.log('PASS four progression caches and separate weapon fixture, Take All, no restock, all 13 inventory images decoded');
  await drag('.inv-pack [data-loot="smg10"]','[data-hand="0"]');
  await drag('.inv-pack [data-loot="ammoAP"]','[data-hand="0"]');
  assert.deepEqual(await ev(() => [weaponState().rounds,weaponState().ammoType,state.bag.ammo,state.bag.ammoAP]),[30,'ammo',23,8]);
  const hand = await p.locator('[data-hand="0"]').boundingBox();
  await p.mouse.move(hand.x + hand.width/2, hand.y + hand.height/2);
  await p.mouse.down();
  const unload = await p.locator('.popup16 button[aria-label="Unload"]').boundingBox();
  await p.mouse.move(unload.x + unload.width/2, unload.y + unload.height/2);
  await p.mouse.up();
  assert.deepEqual(await ev(() => [weaponState().rounds,state.bag.ammo]),[0,53]);
  await drag('.inv-pack [data-loot="ammoAP"]','[data-hand="0"]');
  assert.deepEqual(await ev(() => [handAction(state),weaponState().rounds,weaponState().ammoType,state.bag.ammo]),['smg10',8,'ammoAP',53]);
  await key('i');
  await p.waitForFunction(() => !modal.open && !gate18);
  await key('d'); await key('d');
  assert.equal(await ev(() => mode18().shots),8);
  console.log('PASS drag equip, switch to AP, return JHP, cycle to Burst');
  const results=await ev(() => {
    const check=(x,m)=>{if(!x)throw Error(m)};
    const report=[];
    equip(state,'pistol223',1);
    check(!load18('shells12','pistol223'),'cross caliber');
    check(unload18('pistol223') && state.bag.fmj223===23,'unload');
    check(load18(null,'pistol223') && state.bag.fmj223===18,'reload');
    check(weaponState('smg10').rounds===8 && state.rounds===6,'shared clips');
    check(saveSlot21(9),'save');
    weaponState('smg10').rounds=1;
    check(loadSlot21(9)&&weaponState('smg10').rounds===8&&mode18().shots===8,'save/load');
    check(state.correctionsStock.pistol223===0&&state.annexStock.pistol===0&&state.story.stacksStocked,'store persistence');
    const foe=state.combat.foe;
    const putAt=n=>{
      const cell=cells.find(t=>findPath(player.cell,t).length===n && !isLosBlocked(player.x,player.y-40,t.x,t.y-30));
      check(cell,'no test cell');
      Object.assign(foe,{cell,x:cell.x,y:cell.y,hp:2000});
    };
    putAt(2);
    check(startCombat(),'combat');
    const c=state.combat;
    // Verify regular spears (spear, sharpenedSpear) cannot be thrown; only dedicated throwingSpear throws!
    check(!modes18('spear').includes(3) && !modes18('spear').includes(4), 'regular spear must not have throw mode');
    check(!modes18('sharpenedSpear').includes(3) && !modes18('sharpenedSpear').includes(4), 'sharpened spear must not have throw mode');
    check(modes18('throwingSpear').includes(3) && !modes18('throwingSpear').includes(0), 'throwingSpear must be throw-only');
    equip(state,'spear',0); weaponState('spear').gunMode=3;
    check(mode18('spear').thrust && !mode18('spear').throwing, 'forcing gunMode=3 on regular spear stays Thrust');
    for(const [id,selector,ap,shots,rng] of [
      ['smg10',3,6,8,20],['combatShotgun',3,6,3,18],['combatShotgun',0,5,1,22],
      ['huntingRifle',0,5,1,40],['pistol223',0,5,1,30],['plasmaPistol',0,5,1,20],
      ['laserRifle',0,5,1,45],['pistol',0,5,1,25],['spear',0,4,0,2],['sharpenedSpear',0,4,0,2],['throwingSpear',3,6,0,8]
    ]){
      c.ap=10;c.action=null;
      check(equip(state,id,0),'equip '+id);
      const mag=weaponState();
      mag.gunMode=selector;
      const before=mag.rounds;
      renderSlot();
      const m=mode18();
      check(m.ap===ap&&m.maxRange===rng&&m.shots===shots,'stats '+id);
      check(aimChance('body')>0,'hit chance '+id);
      const hit=weaponStrike(m,'body',state.profile,()=>.05);
      check(hit.hit && hit.damage>0 && (!m.burst||hit.hits===shots),'damage '+id);
      attackTarget();
      const a=c.action;
      check(a && c.ap===10-ap,'AP '+id);
      a.t=a.wind;
      const random=Math.random;
      try{ Math.random=()=>.05; makeImpact(a); renderScene16(0); }
      finally{ Math.random=random; }
      check(mag.rounds===before-shots,'consumption '+id);
      report.push(id+' '+m.name);
    }
    check(!state.hands[0]&&!state.bag.throwingSpear&&state.drops.some(d=>d.id==='throwingSpear'),'throwingSpear not recoverable');
    check(state.bag.spear===1&&state.bag.sharpenedSpear===1,'regular spears stayed in inventory');
    c.action=null;c.ap=10;
    equip(state,'smg10',0);
    const smg=weaponState();
    smg.rounds=3;
    check(mode18().shots===3,'partial burst');
    const reserve=state.bag.ammo;
    reload18();
    check(c.ap===10&&smg.rounds===3&&smg.ammoType==='ammoAP'&&state.bag.ammo===reserve,'partial magazine cannot switch on reload');
    check(unload18('smg10')&&state.bag.ammoAP===3,'return partial magazine');
    // Those three AP rounds are still preferred, even with a larger JHP stack.
    reload18();
    check(c.ap===8&&smg.rounds===3&&state.bag.ammo===reserve&&!state.bag.ammoAP,'2 AP reload');
    c.action=null;
    restoreDuel();
    check(!state.drops.length&&state.bag.throwingSpear===1&&weaponState('smg10').rounds===8,'retry');
    return report;
  });
  await ev(() => {
    equip(state,'throwingSpear',0);
    weaponState().gunMode=3;
    renderSlot();
    attackTarget();
  });
  await p.waitForFunction(() => !state.combat.action && !state.bag.throwingSpear);
  await ev(() => {
    state.combat.foe.hp=0;
    endCombat();
    const d=state.drops[0],cell=cells[d.cellIdx];
    Object.assign(player,{cell,x:cell.x,y:cell.y});
    pickupDrop21(0);
  });
  await p.waitForFunction(() => !motion20 && state.bag.throwingSpear===1 && !state.drops.length);
  console.log('PASS timed throwing spear throw and post-combat recovery');
  console.log('PASS save, reload, retry, throw drop and '+results.join(', '));
}).catch(e=>{ console.error(e.stack.slice(0,1000)); process.exitCode=1; });
