'use strict';
// NODE_PATH=… CHROME_BIN=… node tools/qa_motion.cjs <file.html> <proof-directory>
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||'index.html'),out=path.resolve(process.argv[3]);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,128))});
  p.on('pageerror',e=>{errors.push(e.message.slice(0,200));console.error(errors.at(-1))});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))});
  await p.goto(pathToFileURL(file).href+'?motionLab=1',{timeout:80000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:55000});
  const ev=(f,x)=>p.evaluate(f,x), snap=name=>p.screenshot({path:path.join(out,name+'.png')});
  const report=await ev(()=>{
   window.check=(x,msg)=>{if(!x)throw Error(msg)};
   window.prepare=(id,selector=0,n=2,magazine=null)=>{
    restart();state.bag[id]=1;state.active=0;
    check(equip(state,id,0),'equip '+id);
    const m=weaponState();
    m.rounds=magazine??magazineCapacity18(goods[id].weapon);m.gunMode=selector;
    const t=cells.find(t=>findPath(player.cell,t).length===n&&!isLosBlocked(player.x,player.y-40,t.x,t.y-30));
    check(t,'cell');Object.assign(state.combat.foe,{cell:t,x:t.x,y:t.y,hp:2000});
    renderSlot();check(startCombat(),'start');state.combat.ap=10;
   };
   startAudio();
   const canv=document.createElement('canvas');canv.width=736;canv.height=576;
   const g=canv.getContext('2d');
   let cellsSeen=0,takes=0;const pages=new Set(),callsByPage=[];
   // Validate each actual loaded source, then compare object identity on
   // every draw. Avoid repeated copies of multi-megabyte embedded URLs.
   const images=new Map();
   function sameImage(img,page){
    if(!images.has(page)){
     check(img.complete&&img.src.includes(humanSheets[page]),'source page '+page);
     images.set(page,img);
    }
    return images.get(page)===img;
   }
   const paint=g.drawImage.bind(g);
   g.drawImage=(img,x,y,w,h,l,t,a,b)=>{
    check(img.complete&&img.naturalWidth>=x+w&&img.naturalHeight>=y+h&&x>=0&&y>=0,'crop');
    check(l>=0&&t>=0&&l+a<=736&&t+b<=576&&w>10&&h>10,'viewport');
    paint(img,x,y,w,h,l,t,a,b);
   };
   for(const [skin,table] of Object.entries(humanFrames)){
    for(const [clip,frames] of Object.entries(table)){
     takes++;
     frames.forEach((row,i)=>{
      check(row.length===6,'six views');
      row.forEach(([page],d)=>{
       pages.add(page);cellsSeen++;
       (callsByPage[page]??=[]).push([skin,d,clip+':'+i]);
      });
     });
    }
   }
   for(const [index,list] of callsByPage.entries()){
    if(!list)continue; // Auxiliary pages between actor banks are checked below.
    const crop=g.drawImage;
    g.drawImage=(img,...args)=>{check(sameImage(img,index),'actor page');crop(img,...args)};
    for(const args of list)castFrame(g,...args,368,382,232.5);
    g.drawImage=crop;
   }
   const aux=new Set();
   for(const [skin,bank] of Object.entries(humanLayers)){
    const target={drawImage(img,x,y,w,h){
     check(sameImage(img,page)&&x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight,'layer '+skin);
    },globalAlpha:1,save(){},restore(){}};
    let page;
    for(const [pose,list] of Object.entries(bank.shadows))list.forEach(([id],row)=>{
     page=id;aux.add(id);check(maleMotion.shade(target,skin,row,pose,232.5),'shadow');
    });
    for(const list of Object.values(bank.lights))for(const [id,x,y,w,h] of list){
     const img=images.get(id);check(img&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight,'light bounds');
    }
   }
   check(cellsSeen===24024+6*(22+19+4*12)&&pages.size+aux.size+2===humanSheets.length,'coverage');
   check((humanSheets.at(-1).endsWith('/flight.webp')||humanSheets.at(-1).startsWith('data:image/webp;base64,'))&&spearFlight.length===6,'rigid projectile');
   const originalDraw=ctx.drawImage.bind(ctx);
   let flightDraws=0,groundDraws=0;
   ctx.drawImage=(image,...params)=>{
    if(image.naturalWidth===2640&&image.naturalHeight===3536&&sameImage(image,humanSheets.length-2)){
     const [x,y,w,h]=params;
     check(params.every(Number.isFinite)&&x>=0&&y>=0&&x+w<=2640&&y+h<=3536,'floor crop');
     groundDraws++;
    }
    if(image.naturalWidth===1800&&image.naturalHeight===270&&sameImage(image,humanSheets.length-1)){
     flightDraws++;check(params.every(Number.isFinite),'flight transform');
    }
    return originalDraw(image,...params);
   };
   for(const [skin,table] of Object.entries(humanFrames)){
    check(Object.keys(table).length===(skin==='Vault'?98:skin==='Combat'?100:96),'actions');
    if(skin==='Vault')check(table['body/Ripped'].length===22&&table['body/Explode'].length===19,'Vault deaths');
    for(let d=0;d<6;d++){
     const pageSet=new Set();
     for(const id of ['pistol','pistol223','plasmaPistol']){
      for(const [clip,length] of [['High',9],['Low',7],['Idle',11],['Walk',8],['Equip',6]]){
       check(table[id+'/'+clip].length===length,'pistol length');
       for(const row of table[id+'/'+clip].slice(clip==='Equip'?2:0)){
        check(row[d].slice(7).length===2&&row[d].slice(7).every(Number.isFinite),'muzzle data');
       }
      }
      pageSet.add(table[id+'/High'][3][d][0]);
     }
     check(pageSet.size===3,'unique sidearms');
     check(humanPlants[skin][d].length===8,'stance samples');
     for(const [clip,i] of [['huntingRifle/Raise',3],['huntingRifle/Idle',4],['smg10/Fire',5],['spear/Thrust',4],['body/Climb',0],['body/Climb',1],['body/RiseBack',3],['body/Back',4]]){
      check(table[clip][i][d][3]>35,'regression view '+clip);
     }
    }
   }
   const ids=['smg10','combatShotgun','huntingRifle','laserRifle','spear','pistol','pistol223','plasmaPistol',null];
   check(!humanSheets.some(x=>/-(laserRifle|combatShotgun)-/.test(x)),'no duplicate long guns');
   let reused=0,stopChecks=0,legacy=0,origins=0;
   for(const skin of Object.keys(humanFrames)){
    const tab=humanFrames[skin];
    check(!tab['laserRifle/Walk']&&!tab['combatShotgun/Idle'],'no copied frames');
    for(const [k,frames] of Object.entries(tab)){
     if(!k.startsWith('huntingRifle/'))continue;
     const action=k.split('/')[1];
     for(let i=0;i<frames.length;i++)for(let d=0;d<6;d++){
      for(const id of ['combatShotgun','laserRifle']){
       const pose=maleMotion.frame(id,action,i);
       check(pose===k+':'+i,'family pose');
       const r=frames[i][d];let paints=0;
       castFrame({drawImage(img,x,y,w,h){check(sameImage(img,r[0])&&[x,y,w,h].every((v,k)=>v===r[k+1]),'same loaded crop');paints++}},skin,d,pose,368,382,232.5);
       check(paints===1,'single image');reused++;
      }
     }
    }
    for(let d=0;d<6;d++)for(const i of skin==='Peasant'?[0,1,4,7]:[0,1,4,7,112,115,122,125,200,201,202,203,302,314,404,414]){
     castFrame(g,skin,d,i,368,382,232.5);legacy++;
    }
   }
   const startClock=now;
   for(const id of ids.filter(Boolean)){
    restart();state.bag[id]=1;equip(state,id);setSize(214);
    for(let i=0;i<8;i++){
     const x=player.x,y=player.y,ap=state.combat.ap;
     Object.assign(player,{moving:true,phase:i/8});
     check(pose18(player,state.combat,1)===maleMotion.walk(id,i),'pre-stop');
     plan=null;route=[];arrive();
     const base=now;
     for(let j=0;j<4;j++){
      now=base+.06*j+.001;
      const pose=pose18(player,state.combat,0);
      check(pose===maleMotion.frame(id,'Stop'+i,j),'bridge '+pose+' '+i+' '+j);
      for(let d=0;d<6;d++)castFrame(g,'Vault',d,pose,368,382,232.5);
      check(!player.moving&&player.x===x&&player.y===y&&state.combat.ap===ap&&canManage(),'immediate input');stopChecks++;
     }
     now=base+.241;
     check(pose18(player,state.combat,0)===maleMotion.idle(id,0),'rest pose');
    }
   }
   now=startClock;
   let swaps=0;
   for(const from of ids)for(const to of ids){
    restart();if(from){state.bag[from]=1;equip(state,from)}
    const pack=startPack18();
    if(to){state.bag[to]=1;equip(state,to)}else unequip(state);
    pack18=null;transition18(pack.ac,pack.armed,false);
    if(from!==to){
     const gate=gate18;check(gate.was===from&&gate.next===to,'switch');
     const draws=[];
     while(gate18){
      const pose=pose18(player,state.combat,0);
      draws.push(pose);
      roll18(gate.last+80);
     }
     check(draws.length===(maleMotion.duration(from)+maleMotion.duration(to))/80,'gate timing');
     if(from)check(draws[0]===maleMotion.equip(from,maleMotion.duration(from)/80-1),'stow');
     if(to)check(draws.at(-1)===maleMotion.equip(to,maleMotion.duration(to)/80-1),'draw');
    }else check(!gate18,'same weapon');
    swaps++;
   }
   restart();
   const fitted=new Set();
   for(const [key,item] of [[null,{kind:'Armor',skin:'Vault'}],...Object.entries(goods)]){
    if(item.kind!=='Armor'||!item.skin)continue;
    if(key)state.bag[key]=1;
    wear(state,key);check(playerSkin()===item.skin,'armor');
    // Compare the runtime origin with the measured endpoints in every
    // playable armor, including both ends of the released flight plate.
    if(!fitted.has(item.skin)){
     fitted.add(item.skin);
     for(let row=0;row<6;row++){
      player.dir=row<3?1:-1;player.row=row<3?row-1:4-row;
      const scale=armorSize*(item.skin==='T51b'?1:.94)/232.5;
      for(const id of ids.filter(Boolean)){
       const keys=maleMotion.pistol(id)?[['High',3],['Low',2]]:id==='spear'?[['Throw',4],['Thrust',3],['Near',3],['Low',3]]:[['Fire',1],['FireHigh',1]];
       for(const [k,i] of keys){
        const pose=maleMotion.frame(id,k,i),r=humanFrames[item.skin][maleMotion.family(id)+'/'+k][i][row];
        for(const at of id==='spear'?[7,9]:[7]){
         const uv=[Math.round(player.x-facing()*duelOffset())+r[at]*scale,Math.round(player.y)+r[at+1]*scale];
         check(maleMotion.point(null,pose,at).every((x,j)=>Math.abs(x-uv[j])<.001),'origin '+pose);
         origins++;
        }
       }
      }
     }
    }
    for(const id of ids.filter(Boolean)){
     state.bag[id]=1;equip(state,id);
     for(let row=0;row<6;row++){
      for(let i=0;i<8;i++){
       const pose=pose18({moving:true,phase:i/8},state.combat,1);
       check(pose===maleMotion.walk(id,i),'carry');
       castFrame(g,item.skin,row,pose,368,382,232.5);
      }
     }
    }
   }
   check(fitted.size===6&&origins===792,'playable origins '+origins);
   state.bag.huntingRifle=1;equip(state,'huntingRifle');
   let strideChecks=0;
   for(const h of [96,148,214]){
    setSize(h);
    const steps=h===96?8:4;
    for(const [d,[dx,dy]] of [[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]].entries()){
     for(const skin of Object.keys(humanFrames))for(let i=0;i<8;i++){
      const pose=pose18({moving:true,phase:i/(steps*2)},state.combat,1);
      check(pose===maleMotion.walk('huntingRifle',i),'scaled stride');
      const height=h*(skin==='T51b'?1:.94);
      const [x,y]=maleMotion.stance(skin,d,pose,height);
      const [phase,u,v]=humanPlants[skin][d][i];
      check(Math.hypot(x-u*height/232.5+phase*dx/steps,y-v*height/232.5+phase*dy/steps)<2.1,'plant');
      strideChecks++;
     }
    }
   }
   // Drive real hex movement on all six bearings and turn without resetting phase.
   let bearings=0;
   for(const id of ids.filter(Boolean)){
    restart();state.bag[id]=1;equip(state,id);
    const home=player.cell;
    for(let row=0;row<6;row++){
     const cell=home.near.find(t=>toward(t.x-home.x,t.y-home.y)===row);
     check(cell,'bearing '+row);
     Object.assign(player,{x:home.x,y:home.y,cell:home,phase:0,moving:true,running:false,step:-1,row:0});
     route=[cell];plan=null;
     advance(.08);
     check(heading(player.dir,player.row)===row&&pose18(player,state.combat,1)===maleMotion.walk(id,1),'heading '+row);
     advance(.16);
     check(pose18(player,state.combat,1)===maleMotion.walk(id,3),'gait');
     advance(.08);
     check(!player.moving&&player.cell===cell&&player.x===cell.x&&player.y===cell.y,'arrival');
     check(pose18(player,state.combat,0)===maleMotion.frame(id,'Stop3',0),'played stop');
     renderScene16();
     bearings++;
    }
    const first=home.near.find(t=>t.x>home.x&&t.y===home.y);
    const other=first.near.find(t=>t.y>first.y&&t.x>first.x);
    Object.assign(player,{x:home.x,y:home.y,cell:home,phase:0,moving:true,running:false,step:-1,row:0});
    route=[first,other];advance(.32);advance(.08);
    check(player.cell===first&&Math.abs(player.phase-.625)<1e-6&&heading(player.dir,player.row)===2,'hex turn');
    renderScene16();advance(.25);
   }
   const attacks=[];
   const real=Math.random,play=audio.play,impact=makeImpact;
   try{
    Math.random=()=>.17;
    for(const dt of [.016,.075])for(const [id,selector,rounds,n=2] of [
     ['smg10',3,10],['smg10',3,4],['smg10',3,2],['smg10',3,1],['smg10',0],['smg10',1],
     ['combatShotgun',3,3],['combatShotgun',3,2],['combatShotgun',0],['combatShotgun',1],
     ['huntingRifle',0],['huntingRifle',1],['laserRifle',0],['laserRifle',1],
     ['pistol',0],['pistol',1],['pistol223',1],['pistol223',0],['plasmaPistol',0],['plasmaPistol',1],['spear',0],['spear',0,null,1],['spear',3],['throwingSpear',3]
    ]){
     prepare(id,selector,n,rounds);
     let calls=0,sound=0;
     const sounds=[];
     const wantSfx=weaponSfx2274(id);
     audio.play=(cue,...args)=>{if(cue===wantSfx.fire||(wantSfx.burst&&cue===wantSfx.burst)){sound++;sounds.push(cue)}};
     makeImpact=a=>{calls++;return impact(a)};
     const mag=weaponState(),before=mag.rounds,c=state.combat;
     attackTarget();
     if(selector===1)document.querySelector('[data-part="tail"]').click();
     const a=c.action;
     check(a&&a.mode.weapon===id,'fire '+id+' '+selector);
     check(c.ap===10-a.mode.ap&&!!a.high===(selector===1),'AP / aim');
     const phases=new Set(),flashes=new Set();
     while(c.action===a){
      battleTick(dt);
      const pose=pose18(player,c,0);
      if(!phases.has(pose))renderScene16();
      phases.add(pose);
      if(maleMotion.pistol(id)&&c.action===a){
       const target=a.high?shot26.high:shot26.low;
       // Plasma keeps the second discharge cell until the projectile lands.
       // Verify both the independent flight duration and the delayed recovery.
       const extra=id==='plasmaPistol'?340-(target.ms[target.contact+2]-target.ms[target.contact]):0;
       check(Math.abs(a.energyExtra*1000-extra)<1e-6&&Math.abs(a.span*1000-target.end-extra)<1e-6,'flight '+id);
       const key=target.ms.filter((ms,i)=>ms+(i>target.contact+1?extra:0)<=a.t*1000+1e-6).length-1;
       check(pose===maleMotion.family(id)+'/'+(a.high?'High':'Low')+':'+key,'key '+id);
       check(flashPoint18(a).every(Number.isFinite),'pistol muzzle');
       if(a.contact&&a.t<a.wind+.077)flashes.add(pose);
      }
      if(a.motion?.pulses&&a.contact&&Number.isFinite(maleMotion.emit(a))){
       const key=maleMotion.attack(a),[clip,num]=key.split(':');
       const r=humanFrames[playerSkin()][clip][num][heading(player.dir,player.row)];
       const s=armorSize*(playerSkin()==='T51b'?1:.94)/232.5;
       const uv=[Math.round(player.x-facing()*duelOffset())+s*r[7],Math.round(player.y)+s*r[8]];
       check(flashPoint18(a).every((p,i)=>Math.abs(p-uv[i])<.001),'projected bore');
       if(['laserRifle','combatShotgun'].includes(id))check(key.startsWith('huntingRifle/'),'shared gun effect');
       flashes.add(pose);
      }
      check(a.t<3,'stalled action');
     }
     check(calls===1&&a.contact&&c.foe.hp===2000-a.result.damage,'impact '+id);
     check(a.mode.throwing===(id==='throwingSpear'),'dedicated throwing spear');
     if(id==='spear')check(a.mode.thrust,'ordinary spear never leaves hand');
     if(id!=='spear'&&id!=='throwingSpear'){
      // A recorded burst covers every round. Synthesized shots play individually.
      const recorded=a.mode.burst&&wantSfx.burst&&audio.bank.clips.has(wantSfx.burst);
      const expectedSounds=recorded?[wantSfx.burst]:Array(a.mode.shots).fill(wantSfx.fire);
      check(mag.rounds===before-a.mode.shots,'ammo '+id);
      check(JSON.stringify(sounds)===JSON.stringify(expectedSounds),'sound '+id+' '+sounds);
     }
     else check(sound===1,'spear swing sound '+sound);
     const expected=Array.from({length:Math.min(3,a.mode.shots)},(_,i)=>(id==='smg10'?1:0)+2*i);
     if(a.motion?.pulses)check(JSON.stringify([...flashes].map(p=>+p.split(':')[1]))===JSON.stringify(expected),'flash '+id+' '+[...flashes]);
     if(maleMotion.pistol(id))check(flashes.has(maleMotion.family(id)+'/'+(a.high?'High:3':'Low:2')),'shot contact');
     if(a.mode.throwing)check(!maleMotion.held()&&state.drops.length===1&&state.drops[0].id===id&&!state.bag[id],'release');
     if(a.mode.thrust)check(phases.has('spear/'+a.thrustClip+':3'),'reach');
     attacks.push({dt,id,selector,shots:a.mode.shots,calls,sound,flashes:[...flashes],phases:phases.size,wind:a.wind,elapsed:a.t});
    }
   }finally{audio.play=play;makeImpact=impact;Math.random=real}
   prepare('huntingRifle');state.hp=1;state.poison=2;state.poisonSeconds=5;tickPoison16(true);
   for(let i=0;i<12;i++)battleTick(.075);
   check(state.combat.turn==='down'&&pose18(player,state.combat,204)==='body/Prone:0','poison terminal');
   restoreDuel();check(!state.combat.action&&!gate18&&!motion20&&state.hp>1,'retry');
   state.hp=0;nextAction('wait',.01);
   for(let i=0;i<20;i++)battleTick(.075);
   check(state.combat.turn==='down'&&pose18(player,state.combat,204)==='body/Supine:0','defeat');
   restoreDuel();restart();
   check(saveSlot21(8),'save');
   prepare('smg10',3,2,10);attackTarget();battleTick(.075);check(loadSlot21(8),'load');
   check(!state.combat.action&&!gate18&&!motion20&&!maleMotion.held(),'interrupt');
   state.bag.spear=1;equip(state,'spear');let touches=0;
   playMotion37('pickup',()=>touches++);const actions=[];
   while(motion20){step20(.04);actions.push(motion20?.pose)}
   check(touches===1&&actions.includes(404)&&actions.includes('spear/Equip:9'),'pickup');
   restart();
   for(const skin of Object.keys(humanFrames))for(let d=0;d<6;d++)for(const k of ['Climb','Back','Forward','Pool','Chest','Chunk']){
    check(GateMotionLab.play(k,skin,d),'lab '+k);
    const seq=[];
    for(let i=0;i<68;i++){
     const lab=GateMotionLab.sample();if(!lab)break;
     if(seq.at(-1)!==lab.pose){
      const before=groundDraws,stain=lab.pose==='body/Pool:0'||(k==='Chest'&&+lab.pose.split(':')[1]>=14)||(k==='Chunk'&&+lab.pose.split(':')[1]>=16);
      drawCast(skin,d,lab.pose,400,300,148,true);
      check(groundDraws===before+Number(stain),'floor state '+lab.pose);
     }
     seq.push(lab.pose);
     maleMotion.tick(.05);
    }
    if(['Pool','Chest','Chunk'].includes(k))check(seq.at(-1)===seq.at(-2)&&!canManage(),'terminal');
    else check(!GateMotionLab.sample()&&canManage(),'control');
    if(k==='Climb')check(new Set(seq.filter(k=>k.startsWith('body/Climb:'))).size===8,'rungs');
    GateMotionLab.stop();
   }
   check(images.size===humanSheets.length,'loaded pages');
   check(groundDraws===504,'all stains '+groundDraws);
   ctx.drawImage=originalDraw;
   check(flightDraws>0,'projectile page used in flight');
   const request=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=cb=>request(ms=>{if(cb===frame&&window.freeze)window.resume=()=>request(cb);else cb(ms)});
   return {cellsSeen,takes,reused,stopChecks,legacy,origins,pages:humanSheets.length,strideChecks,groundDraws,flightDraws,swaps,bearings,attacks,labRuns:252};
  });
  console.log('PASS',report.cellsSeen,'draws,',report.swaps,'transitions,',report.attacks.length,'timed attacks');
  await ev(()=>{restart();state.bag.spear=1;equip(state,'spear');renderSlot()});
  await p.keyboard.press('i');await p.waitForSelector('.inv-portrait',{timeout:3500});
  await snap('inventory');await p.keyboard.press('i');
  await p.waitForFunction(()=>!modal.open&&!gate18);
  await ev(()=>{prepare('smg10',3,2,10);attackTarget()});
  await p.waitForFunction(()=>!state.combat.action,null,{timeout:6000});
  assert.equal(await ev(()=>weaponState().rounds),0);
  await ev(()=>{window.freeze=true});await p.waitForTimeout(180);
  for(const [id,mode,delta] of [['pistol',0,0],['pistol223',0,0],['plasmaPistol',0,0],['huntingRifle',0,0],['smg10',3,0],['laserRifle',0,0],['combatShotgun',3,.26],['spear',0,0],['throwingSpear',3,-.117]]){
   await ev(([id,mode,delta])=>{
    prepare(id,mode);
    const range=id==='spear'&&!mode?2:4;
    const target=cells.find(t=>t.y===player.y&&t.x===player.x+84*range);
    if(target)Object.assign(state.combat.foe,{cell:target,x:target.x,y:target.y});
    attackTarget();const a=state.combat.action;
    const random=Math.random;
    try{Math.random=()=>.17;
    while(a.t<a.wind+delta-1e-6)battleTick(Math.min(.016,a.wind+delta-a.t));
    if(delta>=0)check(a.contact&&!a.result.fumble,'visible release');
    renderScene16();
    }finally{Math.random=random}
   },[id,mode,delta]);
   await snap(id+mode);
  }
  for(const [k,skin,t] of [['Climb','Vault',.85],['Back','Metal',1.86],['Forward','Jacket',1.33],['Pool','Vault',1.4],['Chest','Peasant',.57],['Chunk','Combat',1.07]]){
   await ev(([k,skin,t])=>{restart();check(GateMotionLab.play(k,skin,1),'start');maleMotion.tick(t);renderScene16()},[k,skin,t]);
   await snap(k);
  }
  await ev(()=>{GateMotionLab.stop();window.freeze=false;window.resume?.();restart()});
  await ev(()=>GateMotionLab.play('Climb'));
  await p.waitForFunction(()=>!GateMotionLab.sample()&&canManage(),null,{timeout:6000});
  const audioStats=await ev(()=>[Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length+Object.keys(window.LAST_DRAW_BAKED_EXTRAS32||{}).length,audio.bank.clips.size+(audio.bank.extras32?.size||0)]);
  const privateSFX=/private/i.test(path.basename(file));
  if(process.argv.includes('--private-sfx')){
   await require('./coverage/supplied.cjs').supplied(p);
   assert.deepEqual(audioStats,[86,86]);
  }else assert.deepEqual(audioStats,privateSFX?[75,75]:[0,0]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'progression.json'),JSON.stringify({...report,audioStats,errors},null,2));
  console.log('PASS offline',path.basename(file),'audio',audioStats,'errors',errors);
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1300));process.exitCode=1});
