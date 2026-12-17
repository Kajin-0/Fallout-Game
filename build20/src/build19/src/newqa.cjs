const assert=require('assert/strict'),fs=require('fs');
module.exports=async ctx=>{
 const {p,ev,key,click,snap,wait,fresh,log,check,out,loc,inventory,armor,drag,bag,pack,right,quiet,point,ok,done,h0,h1,writeFX}=ctx;
 const cmp=await require('./prior.cjs').compare(ctx,out,19);
 log.icons=cmp;
 for(const v of [16,18,19]){
  const q=JSON.parse(fs.readFileSync(out+'/helmet'+v+'.json'));
  for(const t of Object.values(q)){
   assert(t.alpha&&t.bound&&t.opaque>10000&&t.opacity==='1'&&t.blend==='normal'&&!/sepia|hue-rotate|saturate|brightness/.test(t.filter),JSON.stringify(t));
  }
  assert.deepEqual(q.slot.source,q.pack.source);
 }
 check(cmp.slot.edges===0&&cmp.slot.redMinusBlue<7,'Original helmet shape, transparent border, neutral item binding in both wells');
 const trail=await ev(()=>{
  restart();
  const result={};const t=walker19;
  const start=player.cell,end=state.combat.foe.cell;
  const route=()=>findPath(start,end).map(c=>[c.x,c.y]).join('|');
  result.before=route();const steps=[];
  for(let i=0;i<334;i++){
   walkYard19(.016);
   if(!steps.length||steps.at(-1).pose!==t.pose||steps.at(-1).row!==t.row)steps.push({ms:i*16,row:t.row,pose:t.pose,x:+t.x.toFixed(2)});
   if(route()!==result.before||t.x<t.lo||t.x>t.hi)throw Error('Changing route');
  }
  result.steps=steps;
  result.crew=crew.map(c=>c.name);
  result.blocker=Object.values(targets).some(c=>c.skin==='Peasant');
  result.directions=[];
  const cv=document.createElement('canvas');cv.width=180;cv.height=210;
  const g=cv.getContext('2d',{willReadFrequently:true});
  for(let d=0;d<6;d++){
   const poses=new Set();
   for(let i=1;i<=8;i++){
    g.clearRect(0,0,180,210);castFrame(g,'Peasant',d,i,90,181,167);
    let n=0,h=1;const rgba=g.getImageData(0,0,180,210).data;
    for(let j=3;j<rgba.length;j+=4)if(rgba[j]>100){n++;h=(Math.imul(31,h)+j)|0}
    if(n<1200)throw Error('Empty walking key');poses.add(h);
   }
   result.directions.push(poses.size)
  }
  restart();return result;
 });
 log.civilian=trail;
 check(trail.crew.length===3&&!trail.blocker&&trail.directions.every(v=>v===8)&&trail.before,'48 distinct walking cells by direction, original cast and navigation preserved');
 for(const d of [1,4]){
  const poses=trail.steps.filter(t=>t.row===d&&t.pose).slice(0,8);
  assert.deepEqual(poses.map(t=>t.pose),[1,2,3,4,5,6,7,8]);
  assert(poses.slice(1).every((t,i)=>(d===1?1:-1)*(t.x-poses[i].x)>0));
 }
 await wait(()=>walker19.pose>0&&walker19.row===1);await snap('civilian-east');await inventory();
 const before=await ev(()=>JSON.stringify(walker19));await p.waitForTimeout(230);
 check(await ev(()=>JSON.stringify(walker19))===before,'Live inventory freezes civilian mid-stride');
 await key('i');await quiet();await wait(()=>walker19.row===4&&walker19.pose>0);await snap('civilian-west');
 await key('Escape');const hold=await ev(()=>JSON.stringify(walker19));await p.waitForTimeout(210);
 check(await ev(()=>JSON.stringify(walker19))===hold,'Dialogue gate pauses walking and return leg faces west');
 await key('Escape');await key('a');const battle=await ev(()=>JSON.stringify(walker19));await p.waitForTimeout(240);
 check(await ev(()=>JSON.stringify(walker19))===battle&&await ev(()=>inBattle()),'Combat suspends civilian without changing targets');
 await fresh();await inventory();
 await ok(()=>state.bag.metal===1&&$('.weight16').textContent.includes('158/225')&&$('.inv-pack').scrollHeight>$('.inv-pack').clientHeight,'Metal starts in scrolling pack and contributes 35 lb');
 await click('#down16');await click('#down16');await ok(()=>$('.inv-pack').scrollTop>0&&$('#down16').disabled,'Pack scrolls to last supplies');
 await click('#up16');await click('#up16');await right(bag('metal'));await click(bag('metal'));await snap('metal-inspect');
 const details=await ev(()=>{const el=$('.inv-display');return [el.innerText,el.scrollHeight-el.clientHeight,goods.metal]});
 log.details=details;const item=details[2];
 assert.deepEqual(item.resist,{normal:[4,30],laser:[6,75],fire:[4,10],plasma:[4,20],electrical:[0,0],explosive:[4,25]});
 check(item.pid===2&&item.value===1100&&item.weight===35&&item.st===0&&details[0].includes('Electrical')&&details[0].includes('1,100')&&details[1]<=1,'Metal PID, price, all DT/DR pairs and inspection fit');
 await right(bag('metal'));await drag(bag('metal'),armor);await snap('metal-pack');
 await ok(()=>state.armor==='metal'&&state.ac===20&&state.dt===4&&state.dr===30&&state.profile.strength===5&&$('.inv-portrait canvas').dataset.skin==='Metal'&&$('.weight16').textContent.includes('158/150')&&+$('#ac').textContent===35&&loose16(state,'metal')===0&&loose16(state,'power')===1,'Metal worn, live stats and pack count before closing');
 await click(done);await quiet();await snap('metal-yard');
 await ok(()=>+$('#ac').textContent===20&&playerSkin()==='Metal'&&handAction(state)==='punch','Metal HUD and yard after close');
 await key('c');await click('.cr-style');await click('#motion button:has-text("Kick")');await p.waitForTimeout(360);await snap('metal-style');
 await click('.choices button:has-text("View outfits")');await click('.rack button:has-text("Metal armor")');await click('.choices button:has-text("Show back")');
 await ok(()=>!!$('.look canvas')&&$('.lookPlate small').innerText.includes('Rear'),'Style and reverse Metal preview use new rig');
 await snap('metal-rear');await ev(()=>hide());
 await inventory();await drag(bag('combat'),armor);await drag(bag('metal'),armor);await key('i');
 await ok(()=>!modal.open&&!gate18&&+$('#ac').textContent===20&&loose16(state,'combat')===1,'Net unchanged Metal swap returns displaced gear without rolling');
 await inventory();await drag(armor,pack);await key('Escape');await quiet();
 await ok(()=>playerSkin()==='Vault'&&+$('#ac').textContent===10&&loose16(state,'metal')===1,'Removing Metal preserves stack and returns to Vault');
 await inventory();await drag(bag('metal'),armor);await drag(bag('pistol'),h0);await key('i');await quiet();
 await ok(()=>+$('#ac').textContent===20&&state.hands[0]==='pistol'&&state.armor==='metal','Concurrent draw and AC rise complete');
 await key('b');await quiet();await key('b');await quiet();
 await ev(()=>{window.heldRand=Math.random;Math.random=()=>.32});
 await key('a');await snap('metal-pistol');await click('#enemy');await wait(()=>!state.combat.action);
 await writeFX('metal-low');
 await ok(()=>events18.at(-1).skin==='Metal'&&events18.at(-1).at===.16&&state.rounds===11&&state.combat.ap===5,'Metal low-target shot, ammo and AP');
 await key('Space');await wait(()=>state.combat.turn==='player');await right('#slot');await click('#enemy');await click('[data-part=tail]');await wait(()=>!state.combat.action);
 await writeFX('metal-high');
 await ok(()=>events18.at(-1).skin==='Metal'&&events18.at(-1).at===.24&&state.rounds===10&&state.combat.ap===4,'Metal raised-tail shot, ammo and AP');
 await inventory();await drag(armor,pack);await key('i');await quiet();await ev(()=>restoreDuel());
 await ok(()=>state.armor==='metal'&&state.rounds===12&&state.hands[0]==='pistol'&&state.combat.ap===10&&+$('#ac').textContent===20,'Combat checkpoint restores worn Metal and pistol');
 log.events=await ev(()=>events18);log.audio=await ev(()=>cues18);
 check(log.events.length===5&&log.events.every(e=>e.rgb[0]>245&&e.rgb[1]>215),'Five live shots show the flash at the projected point');
 await ev(()=>{Math.random=heldRand;restart()});
};
