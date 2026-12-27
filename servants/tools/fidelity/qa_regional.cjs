'use strict';
// Import a pre-existing campaign save through F7. Use only ordinary field
// inputs in this test. Keep the native requestAnimationFrame and game clocks.
const {north,entry}=require('../../mapper/north_driver.cjs');
const {boot}=require('../../mapper/checks.cjs');
const fs=require('node:fs');
boot(async ctx=>{
 const {p,assert,pass,file}=ctx,n=north(ctx);
 const save=process.argv[3],candidate=process.argv.includes('--candidate');
 const sfx=process.argv.includes('--sfx');
 const saved=JSON.parse(fs.readFileSync(save));
 await p.locator('#starting').waitFor({state:'hidden',timeout:65000});
 await n.key('F7');await p.locator('#source').setInputFiles(save);
 await p.locator('#saves').waitFor({state:'hidden',timeout:30000});
 await p.locator('#starting').waitFor({state:'hidden',timeout:65000});
 const io=await n.field();
 await io.idle();
 const f=io.f;
 const ready=await f.evaluate(()=>{
  const t=window.measureEquipment={pose:[],audio:[],ms:performance.now(),frames:[]};
  const lastDraw=drawCast,lastAudio=audio.play.bind(audio);
  drawCast=(...a)=>{
   const result=lastDraw(...a);
   if(a[6]&&t.pose.at(-1)?.[2]!==a[2]){
    t.pose.push([a[0],a[1],a[2],a[3],a[4],a[5],state.appearance,gate18?.elapsed,performance.now()-t.ms]);
   }
   return result;
  };
  audio.play=(id,...args)=>{t.audio.push(id);return lastAudio(id,...args)};
  window.equipmentRead=()=>({
   skin:playerSkin(),style:state.appearance,hands:state.hands,active:state.active,
   hp:state.hp,bag:state.bag,rounds:state.rounds,cell:[player.x,player.y],level:state.profile.level,
   clock:state.clockMin,caps:state.caps,ap:state.combat.ap,
   road:mapperSession.visit.here,heading:[player.dir,player.row],size:armorSize
  });
  return {
   takes:!!window.actorTakes,
   audio:[Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length,Object.keys(window.LAST_DRAW_BAKED_EXTRAS32||{}).length],
   before:equipmentRead()
  };
 });
 assert.equal(ready.takes,candidate);
 assert.deepEqual(ready.audio,sfx?[78,4]:[0,0]);
 assert.equal(ready.before.style,saved.state.appearance);
 assert.deepEqual(ready.before.hands,saved.state.hands);
 assert.equal(ready.before.active,0);assert.equal(ready.before.hands[0],'pistol');
 pass('Existing save, style, equipped hand and sound tables',ready);
 await io.frames(5);
 await n.show('before');
 for(const i of [1,0]){
  await f.locator('#swap').click();
  await f.waitForFunction(i=>state.active===i,i,{timeout:3000});
  if(i===1){
   await p.waitForTimeout(135);
   await n.show('holster');
  }
  await f.waitForFunction(()=>!gate18,null,{timeout:10000});
  await io.idle();
 }
 const info=await f.evaluate(()=>({after:equipmentRead(),...measureEquipment,
  privateClips:audio.bank?.clips?.size??0,errors:mapperSession.telemetry.errors}));
 fs.writeFileSync(file('equipment.json'),JSON.stringify({ready,...info},null,1));
 assert.deepEqual(info.after,ready.before);
 assert.deepEqual(info.errors,[]);
 assert(info.pose.length>0);
 const ids=info.pose.map(x=>x[2]);
 for(const r of info.pose){
  assert.equal(r[6],saved.state.appearance);
  assert.equal(r[0],ready.before.skin);
  if(typeof r[2]==='string'&&r[2].startsWith('@'))assert(candidate);
 }
 assert(info.audio.includes('holster18')&&info.audio.includes('draw18'));
 const stow=ids.filter(id=>String(id).startsWith('@pistol/Unequip:'));
 if(candidate){
  assert(stow.length>=5,JSON.stringify(ids));
  assert.equal(stow[0],'@pistol/Unequip:0');
 }else assert.equal(stow.length,0);
 pass('Actual live inventory gate and restored field state',ids);
 const after=await n.quick('restored');
 assert.deepEqual(after.state.hands,ready.before.hands);
 assert.equal(after.state.appearance,ready.before.style);
 assert.equal(after.state.rounds,ready.before.rounds);
 pass('Re-exported equipment and identity',after.road.at);
},entry,true);
