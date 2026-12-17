'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
process.chdir(__dirname);
fs.mkdirSync('proof',{recursive:true});
const start=require('../build22/browser.cjs');
start('../Last_Draw_26.html','proof',async({p,ev,key,click,snap,errors})=>{
 const wait=fn=>p.waitForFunction(fn,null,{timeout:6000});
 const size=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(160)};
 const ok=(v,m)=>{assert.ok(v,m);console.log('PASS',m)};
 await size(1600,900);
 await key('i');
 ok(await ev(()=>$('.inv-display h3').textContent==='Courier'&&!$('.wallet24')&&$('.inv-pack [data-loot=caps] small').textContent==='×150'),'coin stack only, clean stats');
 await key('End');await snap('inventory');await key('Escape');
 await wait(()=>!modal.open&&!gate18);
 await ev(()=>{
  const t=targets.cache.cell; Object.assign(player,{cell:t,x:t.x,y:t.y});wear(state,null);
  window.frames26=[]; const orig=step20;step20=function(dt){orig(dt);if(motion20)frames26.push(motion20.pose)};
  go('cache');
 });
 await wait(()=>motion20?.pose===413||motion20?.pose===414);
 await snap('drums');
 await wait(()=>modal.open&&!motion20);
 ok(await ev(()=>frames26.includes(414)&&frames26.includes(419)&&modal.classList.contains('loot22')),'drums reach, contact and recovery before opening');
 await click('.take');
 ok(await ev(()=>{const b=$('.take');b.click();return b.disabled&&modal.open&&state.bag.ammoAP===12&&state.searched&&$('.well.right .empty')&&$('.well:not(.right) [data-loot=wrench]')!=null}),'all items visible before close and no double transfer');
 await p.waitForTimeout(475);await snap('received');
 await wait(()=>!modal.open);
 await ev(()=>{state.cacheBag={soda:2,wrench:1,ammoAP:5,ammo:3,super:1,shot:1,caps:11};inspectCache();$('.take').click()});
 await wait(()=>modal.open&&$('.well:not(.right) [data-loot=wrench]')&&$('.well.right .empty')&&$('.well:not(.right) [data-loot=wrench]').parentElement.firstChild.dataset.loot==='wrench');
 await wait(()=>!modal.open);
 ok(await ev(()=>state.caps===161&&state.bag.ammoAP===17&&state.bag.soda===3&&state.bag.wrench===2),'seven stacks across pages, amount conservation');
 await ev(()=>{restart();startCombat()});
 const at=()=>ev(()=>[offsetX,offsetY,player.x,player.y,state.combat.ap,player.moving]);
 const orig=await at();
 await key('ArrowUp');const up=await at();
 await p.mouse.move(800,3);await p.waitForTimeout(530);const edge=await at();
 await p.mouse.move(800,300);await p.mouse.wheel(0,400);await p.waitForTimeout(120);const wheel=await at();
 console.log('camera',orig,up,edge,wheel);
 ok(up[1]>orig[1]&&edge[1]>up[1]&&wheel[1]<edge[1]&&wheel[1]<=.1,'arrow, edge and wheel scrolling');
 assert.deepEqual(orig.slice(2),wheel.slice(2));
 await key('Home');await size(660,1000);const narrow=await at();await key('ArrowRight');
 const east=await at();ok(east[0]<narrow[0],'portrait pan');
 await p.mouse.move(330,400);await p.mouse.down();await p.mouse.move(490,400,{steps:4});await p.mouse.up();
 const drag=await at();ok(drag[0]>east[0]&&!drag[5],'drag pans without walking');assert.deepEqual(orig.slice(2),drag.slice(2));
 await size(1600,900);
 const shots=await ev(()=>{
  const log=[],orig=audio.play.bind(audio),rng=Math.random;
  audio.play=function(id,...args){
   if(id==='pistol18'){const a=state.combat.action;log.push([a.high,a.wind,a.span,a.t,pose18(player,state.combat,0),state.rounds])}
   return orig(id,...args);
  };
  try{
   for(const high of [true,false]){
    restart();wear(state,null);equip(state,'pistol',0);
    const f=state.combat.foe;f.hp=1;
    fire18(high);if(high)$('[data-part=tail]').click();
    const c=state.combat,a=c.action;
    if(!a)throw Error('Shot did not start');
    Math.random=()=>.01;
    battleTick(a.wind-.01);
    if(a.contact||state.rounds!==12)throw Error('premature discharge');
    battleTick(.02);
    if(!a.contact||state.rounds!==11||f.hp!==0)throw Error('expected fatal impact');
    for(let n=0;n<50&&inBattle();n++)battleTick(.05);
    if(inBattle()||f.hp!==0)throw Error('fall did not finish');
   }
  }finally{audio.play=orig;Math.random=rng}
  return log;
 });
 console.log('shot events',shots);
 assert.deepEqual(shots,[[true,.355,1.01,.355,328,11],[false,.29,.875,.29,330,11]]);
 ok(await ev(()=>{
  const f=state.combat.foe,r=f.deathRow,seen=[],draw=ctx.drawImage;
  if(!Number.isInteger(r))return false;
  ctx.drawImage=function(img,sx,sy,...args){
   if(img===art.rad){const t=this.getTransform();seen.push([sx,sy,t.e,t.f])}
   return draw.call(this,img,sx,sy,...args);
  };
  try{
   for(const ang of [0,1,2,3,4,5]){
    player.x=f.x+Math.cos(ang*Math.PI/3)*200;player.y=f.y+Math.sin(ang*Math.PI/3)*100;scorpion();
   }
   player.x=player.cell.x;player.y=player.cell.y;
   saveSlot21(0);loadSlot21(0);
   return state.combat.foe.deathRow===r&&seen.length>=6&&seen.every(s=>s[0]===14*256&&s[1]===205*r&&s[2]===seen[0][2]&&s[3]===seen[0][3]);
  }finally{ctx.drawImage=draw}
 }),'corpse cell, facing and screen transform stable from six directions and through save/load');
 await ev(()=>{openLoot();$('.take').click()});await wait(()=>!modal.open);
 ok(await ev(()=>state.bag.tail===1&&state.combat.foe.loot.tail===0),'corpse looted once');
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1});
