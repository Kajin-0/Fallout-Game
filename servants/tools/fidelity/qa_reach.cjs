'use strict';
// Exercise the shipped frontier driver, including its real door and
// container contacts. All inventory, travel and choices use the UI.
const {north,entry}=require('../../mapper/north_driver.cjs');
const {boot}=require('../../mapper/checks.cjs');
const fs=require('node:fs');

boot(async ctx=>{
 const {p,assert,pass,file}=ctx,n=north(ctx);
 const save=process.argv[3],candidate=process.argv.includes('--candidate');
 const record=process.argv.includes('--record');
 const saved=JSON.parse(fs.readFileSync(save));
 await p.locator('#starting').waitFor({state:'hidden',timeout:65000});
 await n.key('F7');await p.locator('#source').setInputFiles(save);
 await p.locator('#saves').waitFor({state:'hidden',timeout:30000});
 await p.locator('#starting').waitFor({state:'hidden',timeout:65000});
 const io=await n.field(),f=io.f;
 await io.idle();
 if(!saved.field.visit.tokens.cage){
  await io.inside('bay');
  await io.use('dw-socket');
  await io.pick('Who keeps paying');await io.pick('trace it');await io.pick('Show me your stock');
  const select=sel=>io.f.locator(sel).first();
  await select('[data-madd=ammo]').click();
  if(await select('#b21-qty-input').count()){
   await select('#b21-qty-input').fill('1');await select('#b21-qty-ok').click();
  }
  await select('#b21-bal').click();
  await select('#b21-offer').click();await select('#b21-done').click();
  await io.idle();
 }
 if(process.argv.includes('--empty')){
  await f.locator('#swap').click();
  await f.waitForFunction(()=>state.active===1&&!gate18);await io.idle();
 }
 const start=await n.quick('before');
 assert.equal(start.field.visit.tokens.cage,1);
 assert(!start.field.visit.tokens.seal);
 const probe=await f.evaluate(()=>{
  const s=mapperSession;
  const trace=window.reachLog={events:[],casts:[],sounds:[],clocks:[]};
  const started=performance.now();
  const stamp=()=>[Math.round(performance.now()-started),state.clockMin,player.x,player.y,
    1+(player.dir>0?player.row:3-player.row),motion20?.id,motion20?.clock,motion20?.pose,!!motion20?.contact];
  const take=drawCast,play=audio.play.bind(audio);
  const m=s.zone.mapper,act=m.use,open=m.changeDoor;
  m.use=function(key,item){
   trace.events.push(['use',key,...stamp()]);
   return act.call(this,key,item);
  };
  m.changeDoor=function(...a){
   trace.events.push(['door',a[0],...stamp()]);
   return open.apply(this,a);
  };
  audio.play=(name,...a)=>{trace.sounds.push([name,...stamp()]);return play(name,...a)};
  drawCast=(...a)=>{
   const z=take(...a);
   if(a[6]&&(a[2]!==trace.casts.at(-1)?.[2]||trace.casts.at(-1)?.[0]!==a[0])){
    trace.casts.push([...a.slice(0,6),...stamp()]);
   }
   return z;
  };
  const inspect=id=>{
   const v=m.scene.ids.get(id),o=v.o,k=s.zone.zoneProps['part-'+id];
   return [o.id,o.proto,o.x,o.y,!!o.container,o.door?.open,o.door?.locked,o.lock?.key,
           v.r?.w,v.r?.h,k?.x,k?.y,k?.goal?.x,k?.goal?.y];
  };
  return {here:s.visit.here,actor:playerSkin(),item:handAction(state),
    props:['cage-front-2','cage-keybox'].map(inspect),before:stamp()};
 });
 console.log('Setup',JSON.stringify(probe));
 if(record)await require('./reach_capture.cjs').capture(io,'part-cage-front-2',file('door'));
 else await io.door('cage-front-2');
 await n.show('open');
 await io.inside('cage');
 if(record)await require('./reach_capture.cjs').capture(io,'part-cage-keybox',file('chest'),'Take everything');
 else{
  await io.use('part-cage-keybox');
  await n.show('inside');
  await io.pick('Take everything');await io.idle();
 }
 const savedSeal=await n.quick('collected');
 assert.equal(savedSeal.field.visit.tokens.seal,1);
 await io.use('part-cage-keybox');
 await io.pick('Close.');await io.idle();
 const after=await n.quick('recheck');
 const report=await f.evaluate(()=>window.reachLog);
 const hands=report.casts.filter(a=>a[2]>=400&&a[2]<420).map(a=>a[2]);
 fs.writeFileSync(file('reach.json'),JSON.stringify({probe,report,hands}));
 console.log('Results',JSON.stringify(report.events),JSON.stringify(hands));
 assert.deepEqual(after.state.hands,start.state.hands);
 assert.deepEqual(after.state.bag,savedSeal.state.bag);
 assert.equal(after.state.caps,savedSeal.state.caps);
 assert.equal(after.field.visit.tokens.seal,1);
 assert.equal(after.state.xpEarned,savedSeal.state.xpEarned);
 assert.deepEqual(after.field.visit.tokens,savedSeal.field.visit.tokens);
 assert.deepEqual(after.field.visit.rewards,savedSeal.field.visit.rewards);
 assert.equal(report.events.filter(e=>e[0]==='door').length,1);
 assert.equal(report.events.filter(e=>e[0]==='use').length,3);
 if(!candidate)assert.deepEqual(hands,[]);
 else{
  const use=Array.from({length:11},(_,i)=>409+i),pickup=Array.from({length:9},(_,i)=>400+i);
  assert.deepEqual(hands,[...use,...pickup,...pickup]);
  assert.deepEqual(report.events.map(a=>a.slice(7,8).concat(a.slice(9))),[
   ['use',414,true],['use',414,true],['pickup',404,true],['pickup',404,true]]);
  const gear=report.sounds.filter(a=>a[0]==='holster18'||a[0]==='draw18').map(a=>a[0]);
  assert.deepEqual(gear,probe.item==='pistol'?Array(3).fill(['holster18','draw18']).flat():[]);
 }
 pass('Door, keybox and repeated inspection on the release route',after.field.visit.tokens.seal);
},entry,true);
