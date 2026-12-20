'use strict';
// Capture the ordinary game loop at 16 fps. Shift and click routes are real
// pointer events. Use a controlled clock so the idle and firing keys cannot skip.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {once}=require('node:events'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[3]);
const start=require('../../build22/browser.cjs');
fs.mkdirSync(out,{recursive:true});
function setup(){
 if(maleMotion.demo||location.search)throw Error('normal game required');
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:next(fn);
 const paint=drawCast;
 let clock=82000,last;
 drawCast=(...a)=>{
  if(a[6])last={id:state.appearance,skin:a[0],row:a[1],pose:a[2],x:a[3],y:a[4]};
  return paint(...a);
 };
 window.scene11=()=>{
  restart();setSize(214);lastClick16.t=-1000;
  Object.assign(state.bag,{pistol:1,jacket:1,huntingRifle:1,ammo:18});
  state.rounds=12;state.active=0;Math.random=()=>.247;renderSlot();renderScene16();
 };
 window.tick11=cmd=>{
  if(cmd==='wipe'){
   player.dir=1;player.row=1;
   clock=7245*Math.ceil((clock+360)/7245)-62.5;
  }
  if(cmd==='fire'){
   const cell=cells.find(t=>t.x===player.x+252&&t.y===player.y);
   Object.assign(state.combat.foe,{cell,x:cell.x,y:cell.y,hp:900});
   if(!startCombat()||state.combat.turn!=='player')throw Error('player turn');
   attackTarget();
   if(!state.combat.action)throw Error('shot');
  }
  last=null;previous=clock;clock+=62.5;frame(clock);
  if(!last)renderScene16();
  const box=field.getBoundingClientRect();
  const c=state.combat;
  return {...last,enemy:c.action?.kind||c.turn,hp:c.foe.hp,plate:adultPose31(c).name,run:player.running,moving:player.moving,armed:maleMotion.held(),pending:!!gate18,
   px:box.left+offsetX+player.x*sceneScale,py:box.top+offsetY+player.y*sceneScale};
 };
}
start(process.argv[2],out,async({p,ev,key,drag,errors})=>{
 await p.setViewportSize({width:1440,height:900});
 p.setDefaultTimeout(15000);
 await ev(setup);await p.waitForTimeout(100);
 const video=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','16','-vcodec','mjpeg','-i','-','-vf','scale=1440:900:flags=lanczos','-an','-threads','3','-vcodec','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'game.mp4')],{stdio:['pipe','inherit','inherit']});
 const done=once(video,'close'),rows=[];
 async function grab(n=1,zoom=null){
  const opts={type:'jpeg',quality:96};
  if(zoom)opts.clip={x:Math.floor(zoom.px-288),y:Math.max(0,Math.floor(zoom.py-279)),width:576,height:360};
  const data=await p.screenshot(opts);
  for(let i=0;i<n;i++)if(!video.stdin.write(data))await once(video.stdin,'drain');
 }
 async function advance(n,cmd,zoom=false){
  const list=[];
  for(let i=0;i<n;i++){
   const r=await ev(c=>tick11(c),i===0?cmd:'');
   list.push(r);rows.push(r);
   await grab(1,zoom?r:null);
  }
  return list;
 }
 async function go(x,fast){
  const xy=await ev(x=>{
   const box=field.getBoundingClientRect();
   return [box.left+offsetX+x*sceneScale,box.top+offsetY+640*sceneScale];
  },x);
  if(fast)await p.keyboard.down('Shift');
  await p.mouse.click(...xy);if(fast)await p.keyboard.up('Shift');
  const data=await advance(fast?17:13);
  assert.equal(data[0].run,fast);assert(data[0].moving);assert(!data.at(-1).moving);
  assert.equal(data.at(-1).x,x);
 }
 try{
  if(!process.argv.includes('--encounter'))for(const [i,id] of Array.from('ABCD').entries()){
   await ev(()=>scene11());await p.locator('#suit').click();
   await p.locator('.cr-style').click();
   await p.locator('#appearance button').nth(i+1).click();
   await p.waitForTimeout(130);await grab(11);
   await p.getByText('Return to character.',{exact:true}).click();
   await p.locator('[data-verb="Done"]').click();
   await p.mouse.move(500,260);
   assert.equal(await ev(()=>state.appearance),id);
   await advance(5);await go(579,false);await go(915,true);
   if(i===0){
    await key('i');await p.waitForSelector('.inv-pack');
    await drag('.inv-pack [data-loot="pistol"]','[data-hand="0"]');
    await grab(9);await p.locator('.inv-done').click();
    await advance(12);
   }else await ev(()=>{equip(state,'pistol',0);renderSlot()});
   const tape=await advance(23,'wipe',true);
   assert(tape.some(r=>r.pose==='pistol/Idle:4'),JSON.stringify(tape.map(r=>r.pose)));
   if(i===2)await ev(()=>{equip(state,'huntingRifle',0);renderSlot()});
   const fire=await advance(22,'fire');
   assert(fire.some(r=>/pistol\/(High|Low)|huntingRifle\/(Fire|Raise)/.test(String(r.pose))),'firing poses');
   console.log('PASS gameplay',id,rows.length);
  }
  // Close on a controlled encounter. Keep the normal AI, input, damage,
  // movement and loot handlers, with a wounded opponent two hexes away.
  await ev(()=>{
   scene11();Appearance.apply('D');setSize(148);
   equip(state,'pistol',0);renderSlot();
  });
  await advance(18);
  await ev(()=>{
   const cell=cells.find(t=>t.x===player.x+2*HEX_DX&&t.y===player.y);
   if(!cell)throw Error('encounter spawn');
   Object.assign(state.combat.foe,{cell,x:cell.x,y:cell.y,hp:1});
   if(!startCombat())throw Error('encounter');
   gridOn=true;endTurn();
  });
  const enemy=await advance(49);
  const actions=[...new Set(enemy.map(a=>a.enemy))];
  console.log('Opponent',actions);
  for(const k of ['scuttle','claw','sting','player'])assert(actions.includes(k),k);
  const target=p.locator('#enemy');
  await target.hover();
  await advance(6);
  assert.equal(await ev(()=>tracked),'enemy');
  await target.click();
  const hit=await advance(39);
  console.log('Fight',Array.from(new Set(hit.map(a=>a.plate))),hit.at(-1).hp);
  assert.equal(hit.at(-1).hp,0);
  assert.equal(hit.at(-1).plate,'pool');
  await target.click();
  for(let i=0;i<42&&!await ev(()=>modal.open);i++)await advance(1);
  assert(await ev(()=>modal.open&&searchableCorpse(state)?.loot?.tail===1),'loot');
  await grab(12);
  fs.writeFileSync(path.join(out,'game.json'),JSON.stringify(rows));
  assert.deepEqual(errors,[]);
 }finally{video.stdin.end();assert.equal((await done)[0],0)}
}).catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
