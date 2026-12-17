'use strict';
const fs=require('fs'),assert=require('assert/strict');
const ids=[null,'jacket','leather','combat','metal','power'];
async function panel({ev,p,snap,key,click,drag,loc,check,fresh,log,wait,out}){
 await fresh();
 await p.setViewportSize({width:1280,height:864});
 await loc('#slot').hover();
 const counts=await ev(ids=>{
  const tested=new Set(),all={};let checks=0;
  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  const box=s=>$(s).getBoundingClientRect();
  for(const id of ids){
   restart();wear(state,id);startCombat();
   const skin=playerSkin();all[skin]=0;
   for(const [level,st,ag,u] of [[1,5,5,0],[5,5,10,75],[6,6,10,75],[7,6,10,80],[9,6,10,100],[12,6,10,115],[16,6,10,130]]){
    Object.assign(state.profile,{level,strength:st,agility:ag,unarmed:u});
    for(const hand of [0,1]){
     state.active=hand;const k=handAction(state);
     for(const [i,m] of Unarmed.modes(k,state.profile).entries()){
      state.combat.modes[hand]=i;renderSlot();
      const slot=$('#slot'),a=box('#slot'),v=box('#verb'),c=box('#cost'),pseudo=getComputedStyle(slot,'::after');
      if(!slot.classList.contains('unarmed')||slot.querySelector('canvas,img,svg,.lootArt')||$('#slotart').innerHTML||!$('#slotart').hidden||
       getComputedStyle(slot).backgroundImage!=='none'||!$('#slot').matches(':hover')||
       $('#verb').textContent!==m.name.toUpperCase()||$('#cost').textContent!==m.ap+' AP'||
       $('#itemname').textContent||$('#stack').textContent||slot.classList.contains('aimed')!==m.aimed||
       m.aimed&&(pseudo.backgroundImage==='none'||pseudo.display==='none'||parseFloat(pseudo.width)<12)||v.left<a.left||v.right>a.right||overlap(v,c)||
       $('#verb').scrollWidth>$('#verb').clientWidth+1)throw Error('panel '+JSON.stringify([skin,m.name,i,v,a,c,pseudo.content,slot.matches(':hover')]));
      tested.add(m.name);checks++;all[skin]++;
     }
    }
   }
  }
  restart();return {names:[...tested],all,checks};
 },ids);
 log.unarmed=counts;assert.equal(counts.names.length,14);
 check(true,counts.checks+' hovered AP and text checks, 14 punch and kick names, aimed and ordinary, all six outfits');
 await loc('#slot').hover();await loc('#slot').screenshot({path:out+'/empty-panel.png'});
 await key('a');await click('#slot',{button:'right'});await loc('#slot').hover();await snap('punch-panel');
 assert(await ev(()=>currentMode().aimed&&$('#cost').textContent==='4 AP'));
 await key('b');await key('d');await loc('#slot').hover();await snap('kick-panel');
 assert(await ev(()=>currentMode().aimed&&handAction(state)==='kick'&&$('#cost').textContent==='5 AP'));
 await fresh();
 const pack='.inv-pack',first='[data-hand="0"]';
 await key('i');await drag(pack+' [data-loot=pistol]',first);await key('Escape');await wait(()=>!gate18&&!modal.open);
 assert(await ev(()=>armed18()&&!!$('#slotart .pistol18')));
 await key('b');await wait(()=>!gate18);
 assert(await ev(()=>handAction(state)==='kick'&&!$('#slotart').children.length));
 await key('b');await wait(()=>!gate18);
 await key('i');await drag(first,pack);await click('.inv-done');await wait(()=>!gate18&&!modal.open);
 await key('i');await key('Escape');await loc('#slot').hover();await snap('empty-after-pistol');
 assert(await ev(()=>handAction(state)==='punch'&&!$('#slotart').children.length&&!$('#slot canvas')&&!$('#slot').classList.contains('pistol18')));
 await ev(()=>{equip(state,'shot',0);renderSlot()});
 assert(await ev(()=>!$('#slotart').hidden&&!!$('#slotart .row0')));
 await fresh();
 check(true,'Right-click, D, B, combat AP, inventory removal, re-open, Stimpak and pistol art');
}
async function views({ev,check,snap,key,wait,fresh,log,out}){
 const proof=await ev(ids=>{
  const count={},sheets={},w=190,h=270;
  const plate=$('#plate'),zone=document.createElement('canvas');
  zone.width=6*w;zone.height=6*h;
  const bg=zone.getContext('2d');
  const sample=document.createElement('canvas');sample.width=400;sample.height=416;
  const g=sample.getContext('2d',{willReadFrequently:true});
  for(const [j,id] of ids.entries()){
   restart();wear(state,id);update();
   const skin=playerSkin(),sheet=art.interactions[skin],ch=skin==='T51b'?312:294;
   if(!sheet||sheet.naturalWidth!==6000||sheet.naturalHeight!==6*ch)throw Error(skin+' interaction bank');
   count[skin]=0;sheets[skin]=[sheet.naturalWidth,sheet.naturalHeight];
   for(let d=0;d<6;d++){
    player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
    renderScene16(0);
    for(const im of [plate,canvas])bg.drawImage(im,player.x-w/2,player.y-237,w,h,d*w,j*h,w,h);
    bg.fillStyle='#1e170fdf';bg.fillRect(d*w,j*h,105,18);bg.fillStyle='#ffdc96';bg.font='bold 12px monospace';
    bg.fillText(skin+' '+['NE','E','SE','SW','W','NW'][d],d*w+5,j*h+13);
    for(let k=0;k<20;k++){
     g.clearRect(0,0,400,416);castFrame(g,skin,d,400+k,200,348,310);
     const pix=g.getImageData(0,0,400,416).data;
     let n=0;
     for(let i=3;i<pix.length;i+=4)if(pix[i]>96){
      const x=(i>>2)%400,y=Math.floor(i/1600);
      if(!x||!y||x===399||y===ch*4/3-1)throw Error('border '+[skin,d,k,x,y]);
      n++;
     }
     if(n<4800)throw Error('empty '+[skin,d,k,n]);count[skin]++;
    }
   }
  }
  restart();
  return {image:zone.toDataURL().split(',')[1],count,sheets};
 },ids);
 fs.writeFileSync(out+'/yard-views.png',Buffer.from(proof.image,'base64'));
 log.interactions={count:proof.count,sheets:proof.sheets};
 check(Object.values(proof.count).every(n=>n===120),'All 720 Pickup and Use cells rendered by the game, no cut edges or empty cells');
 for(const id of ['leather','combat','metal']){
  await fresh();await ev(id=>{wear(state,id);update()},id);await key('i');await wait(()=>!!pack18);
  assert(await ev(()=>{
   const v=$('.inv-portrait canvas'),g=v.getContext('2d');
   const cv=document.createElement('canvas');cv.width=v.width;cv.height=v.height;
   const b=cv.getContext('2d');b.imageSmoothingQuality='high';
   castFrame(b,playerSkin(),+v.dataset.row,0,220,605,516);
   return v.dataset.skin===playerSkin()&&v.dataset.armed==='false'&&v.toDataURL()===cv.toDataURL()&&g.getImageData(220,305,1,1).data[3]>0;
  }),'inventory '+id);
  await snap('doll-'+id);await key('Escape');await wait(()=>!gate18&&!modal.open);
 }
 await fresh();check(true,'Leather, Combat and Metal live inventory dolls match the game sheets pixel for pixel');
}

async function actions({p,ev,snap,key,loc,wait,check,fresh,log,out},outfits=ids){
 await ev(()=>{
  // Observe the real draw loop without altering elapsed time or input.
  const original={renderScene16,collect20,prime,interact};
  window.undoCapture=()=>{({renderScene16,collect20,prime,interact}=original)};
  window.motions=[];window.actionsSeen=[];let last;
  const note=k=>actionsSeen.push([k,motion20?.pose,!!motion20?.contact]);
  collect20=function(){note('collect');return original.collect20()};
  prime=function(...args){note('prime');return original.prime(...args)};
  interact=function(id){note(id);return original.interact(id)};
  renderScene16=function(dt){
   original.renderScene16(dt);
   const m=motion20;
   if(!m||m.pose<300||m.pose>305&&m.pose<400)return;
   if(m!==last){
    last=m;motions.push({id:m.id,skin:playerSkin(),start:performance.now(),row:heading(player.dir,player.row),x:player.x,y:player.y,keys:[],contact:[],bag:[],shots:state.rounds,primed:[]});
   }
   const r=motions.at(-1);
   if(r.keys.at(-1)===m.pose)return;
   r.keys.push(m.pose);r.bag.push(state.bag.shot);r.primed.push(state.primed);
   if(m.contact&&!r.contact.length){
    r.contact=[m.pose,Math.round((performance.now()-r.start)*10)/10];
    const v=document.createElement('canvas');v.width=560;v.height=390;
    const g=v.getContext('2d');
    for(const im of [$('#plate'),canvas])g.drawImage(im,Math.round(player.x)-280,Math.round(player.y)-310,560,390,0,0,560,390);
    window.contactImage=v.toDataURL('image/png').split(',')[1];
   }
  };
 });
 const worldPoint=async(x,y)=>ev(([x,y])=>{
  const rect=field.getBoundingClientRect();
  return [rect.left+offsetX+x*sceneScale,rect.top+offsetY+y*sceneScale];
 },[x,y]);
 const ground=await worldPoint(411,661),wheel=await worldPoint(380,417),terminal=await worldPoint(1463,462);
 const last=()=>ev(()=>motions.at(-1));
 const save=async name=>fs.writeFileSync(out+'/'+name+'.png',Buffer.from(await ev(()=>window.contactImage),'base64'));
 const expected=(record,id,gun)=>{
  assert.equal(record.id,id);const pickup=id==='dose';
  const keys=Array.from({length:pickup?9:11},(_,i)=>(pickup?400:409)+i);
  const draw=gun?[300,301,302,303,304,305]:[];
  assert.deepEqual(record.keys,[...draw.slice().reverse(),...keys,...draw]);
  assert.equal(record.contact[0],pickup?404:414);
  assert.equal(record.row,id==='console'?0:4);
  if(pickup)assert.deepEqual(record.bag,record.keys.map((_,i)=>i<draw.length+4?2:3));
 };
 for(const [j,id] of outfits.entries()){
  const gun=j%2===1;
  await fresh();await ev(([id,gun])=>{
   wear(state,id);if(gun)equip(state,'pistol',0);update();renderScene16();actionsSeen.length=0;
  },[id,gun]);
  const skin=await ev(()=>playerSkin());
  if(!j)await snap('yard-pickup');
  await p.mouse.click(...ground,{clickCount:2});
  await wait(()=>motion20?.id==='dose');
  if(!j||gun){
   await key('i');await key('b');await key('a');await key('Escape');
   await p.mouse.click(...ground);await p.mouse.click(...wheel);
  }
  if(skin==='T51b'){
   await wait(()=>motion20?.pose>=403);
   await snap('pickup-in-game');
  }
  await wait(()=>state.tookDose&&!motion20);
  const r=await last();expected(r,'dose',gun);
  assert.deepEqual([r.x,r.y],[495,671]);
  await save('pickup-'+skin);
  assert(await ev(gun=>state.bag.shot===3&&loose16(state,'shot')===3&&state.rounds===12&&armed18()===gun&&
   !player.moving&&!inBattle()&&!modal.open&&canManage()&&$('#dose20').hidden&&targets.dose.marker.hidden&&
   state.history.filter(x=>x==='Picked up a Stimpak.').length===1&&actionsSeen.length===1&&actionsSeen[0].join()==='collect,404,true',gun));
  await ev(()=>go('dose'));
  assert(await ev(()=>!motion20&&!player.moving&&state.bag.shot===3));
  await p.mouse.click(...wheel);
  await wait(()=>motion20?.id==='pump');
  await p.mouse.click(...wheel);await key('i');
  if(skin==='Combat'){
   await wait(()=>motion20?.pose>=413);
   await snap('use-in-game');
  }
  await wait(()=>!motion20&&modal.open);
  const u=await last();expected(u,'pump',gun);
  assert.deepEqual([u.x,u.y],[453,551]);await save('wheel-'+skin);
  assert(await ev(gun=>$('#modal h2').textContent==='Locked handwheel'&&state.rounds===12&&armed18()===gun&&state.bag.shot===3&&
    actionsSeen.length===2&&actionsSeen[1].join()==='pump,414,true',gun));
  await key('Escape');await wait(()=>!modal.open);
  if(!j){
   await ev(()=>{takeKey();actionsSeen.length=0});
   await p.mouse.click(...wheel);
   await wait(()=>modal.open);
   await loc('.choices button:has-text("Turn by hand")').click();
   await wait(()=>motion20?.id==='pump');
   await key('1');await key('a');await key('b');
   await wait(()=>!motion20&&state.primed);
   const prime=await last();expected(prime,'pump',gun);
   assert.deepEqual(prime.primed,prime.keys.map(k=>k>=414));
   assert(await ev(()=>state.hp===55&&state.primed&&actionsSeen.filter(a=>a[0]==='prime').length===1&&actionsSeen.at(-1).join()==='prime,414,true'));
   await snap('pump-primed');
  }
 }
 check(true,outfits.length+' live outfit runs, adjacent approach, one grant on key 17, one wheel check on 21, recovery and input lock');
 check(true,'With the keeper key, hand priming deducts 10 HP once on key 21');
 await fresh();await ev(id=>{
  wear(state,id);equip(state,'pistol',0);update();actionsSeen.length=0;
  state.combat.foe.hp=0;positionFoe();renderScene16();
 },outfits.at(-1));
 await p.mouse.click(...terminal);
 await wait(()=>motion20?.id==='console');
 await wait(()=>!motion20&&modal.open);
 const t=await last();expected(t,'console',true);await save('terminal-use');
 assert.deepEqual([t.x,t.y],[1377,631]);
 assert(await ev(()=>$('#modal h2').textContent==='Dispatch terminal'&&armed18()&&state.rounds===12&&actionsSeen.length===1&&actionsSeen[0].join()==='console,414,true'));
 await key('Escape');
 await ev(()=>{crossDoor(true)});assert(await ev(()=>$('#dose20').hidden&&targets.dose.marker.hidden));
 await ev(()=>crossDoor(false));assert(await ev(()=>!$('#dose20').hidden&&!targets.dose.marker.hidden));
 check(true,'East console, six holster and redraw keys, no ammo change, original dialogue and room visibility');
 // Seed only position and display size here. All approach, motion and
 // inventory mutations still go through the same gameplay event handlers.
 const facings=[];
 for(let d=0;d<6;d++){
  await fresh();
  await ev(([d,id])=>{
   wear(state,id);
   const c=targets.dose.cell;
   const cell=c.near.find(b=>toward(c.x-b.x,c.y-b.y)===d);
   Object.assign(player,{cell,x:cell.x,y:cell.y});
   setSize([96,148,214][d%3]);update();renderScene16();
  },[d,outfits[d%outfits.length]]);
  await p.mouse.click(...ground);
  await wait(()=>state.tookDose&&!motion20);
  const r=await last();
  assert.equal(r.row,d);assert.equal(r.keys.length,9);assert.equal(r.bag[3],2);assert.equal(r.bag[4],3);
  facings.push(r.row);
  if(d===0||d===1){
   await p.mouse.click(...wheel);await wait(()=>modal.open&&!motion20);
   const w=await last();expected(w,'pump',false);
   await save('wheel-size-'+[96,148][d]);await key('Escape');
  }
 }
 await ev(()=>{setSize(214);startCombat();restoreDuel()});
 check(await ev(()=>state.bag.shot===3&&state.tookDose&&$('#dose20').hidden&&inBattle()),'Combat retry retains the single collected dose');
 log.pickupDirections=facings;check(true,'All six pickup approaches and three character sizes, with small and standard wheel contacts');
 log.live=await ev(()=>motions);
 await fresh();await ev(id=>{wear(state,id);startCombat();go('dose');go('pump')},outfits[0]);
 assert(await ev(()=>inBattle()&&!motion20&&state.combat.ap===10&&state.bag.shot===2&&!player.moving));
 await fresh();await ev(id=>{wear(state,id);go('dose');go('pump')},outfits[0]);await wait(()=>motion20?.id==='pump');
 await fresh();await p.waitForTimeout(1080);
 assert(await ev(()=>!modal.open&&!motion20&&canManage()&&state.bag.shot===2&&!state.tookDose&&!state.primed));
 await ev(()=>{undoCapture();restart()});
 check(true,'Combat rejection costs no AP, rerouting and restart cancel pending actions without stale callbacks');
}
module.exports=async ctx=>{await panel(ctx);await views(ctx);await actions(ctx)};
Object.assign(module.exports,{panel,views,actions});
