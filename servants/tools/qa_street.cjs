'use strict';
// Local Chromium only. Rig positions and forced rolls here are isolated from the game.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const file=path.resolve(process.argv[2]||'index.html'),out=process.argv[3],before=process.argv[4]==='before';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files','--disable-dev-shm-usage']});
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
 const url=pathToFileURL(file).href, errors=[],ev=(f,v)=>p.evaluate(f,v);
 const capture=async name=>{
   if(out)await p.screenshot({path:path.join(out,name+'.jpg'),quality:88});
 };
 const check=async(name,f,v)=>{
   const r=await ev(f,v);console.log(name,JSON.stringify(r));assert.ok(r.pass,name);
 };
 p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
 p.on('request',r=>{if(/^https?:/.test(r.url())||!file.endsWith('index.html')&&r.url().startsWith('file:')&&r.url()!==url)errors.push(r.url().slice(0,100))});
 p.setDefaultTimeout(8000);
 try{
  await p.goto(url,{timeout:110000});await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:95000});
  await ev(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
    const cue=audio.play.bind(audio);
    window.cues=[];audio.play=(name,...args)=>{cues.push(name);return cue(name,...args)};
    window.place=(t,x,y)=>{Object.assign(t,{x,y,moved:true});if(!t.isDog)t.cell=activeNearest(x,y);if(t.isNpc)syncNpcVisual(t)};
    window.stepScene=n=>{for(let i=0;i<n;i++){now+=.04;advance(.04);battleTick(.04)}renderScene16(.1)};
    window.setup=async (xy=[480,531],weapon='pistol')=>{
      restart();hide();travelToZone('outerCourtyard',xy);
      if(weapon){state.bag[weapon]=1;equip(state,weapon,0);state.active=0;weaponState(weapon).rounds=10;renderSlot()}
      place(player,...xy);window.mark=getNpcCombatant('barracksServant');
      place(mark,480,450);
      await $('#plate').decode();setYardMode16('attack',true);
      renderScene16(.1);
    };
    window.fireTest=(t,damage=15)=>{
      attackTarget(false,t);
      const a=state.combat.action;
      if(!a)throw Error('attack missing '+state.history.slice(-2));
      if(unarmed(a.kind)&&!a.mode.weapon)a.foley=true; // Preserve the controlled melee roll.
      a.pending={hit:!!damage,critical:!!damage,damage};
      cues.length=0;
      for(let n=0;!a.contact&&n<90;n++)stepScene(1);
      return a;
    };
  });
  await p.waitForTimeout(110);
  await check('Barracks through-wall reproduction',async before=>{
    await setup();
    const hp=mark.hp,chance=aimChance('torso',mark),a=fireTest(mark);
    const r={chance,hp,after:mark.hp,ammo:state.rounds,ap:state.combat.ap,cues:[...cues],wall:a.wall,heat:state.story.heat};
    r.pass=before?mark.hp===hp-15:chance===0&&mark.hp===hp&&!mark.assaulted&&!mark.hostile&&a.result.blocked&&!a.result.critical&&
      state.combat.ap===Rules.maxAP-a.mode.ap&&state.rounds===9&&cues.filter(c=>c==='pistol18').length===1&&cues.filter(c=>c==='armorClang').length===1;
    return r;
  },before);
  await capture(before?'baseline':'blocked');
  if(before)return;
  await check('All district segments, grazing, doorway and solid boundaries',()=>{
    const zones=Object.values(SERVANTS_ZONES), failed=[],counts={};
    for(const z of zones){
      const walls=z.walls||[];
      counts[z.id]=[walls.length,z.solidPolys?.length||0];
      for(const {x1:x,y1:y,x2:u,y2:v} of walls){
        const a={x,y},b={x:u,y:v},mid={x:(x+u)/2,y:(y+v)/2};
        for(const [p,q] of [[a,b],[mid,a],[a,{x:x+8,y:y-9}],
          [{x:mid.x+(y-v)*.05,y:mid.y+(u-x)*.05},{x:mid.x-(y-v)*.05,y:mid.y-(u-x)*.05}]]){
          if(!traceWall(p,q,z)||!traceWall(q,p,z))failed.push([z.id,p,q]);
        }
      }
      for(const i of z.solidPolys||[]){
        const [[x,y],[u,v]]=z.blockedPolys[i];
        if(!traceWall({x,y},{x:u,y:v},z))failed.push(z.id);
      }
    }
    for(const [zone,x,y] of [['outerCourtyard',638,465],['outerCourtyard',1456,385],['vcDowntown',935,588]]){
      const z=SERVANTS_ZONES[zone],p={x,y:y-45},q={x,y:y+45};
      if(traceWall(p,q,z)||traceWall(q,p,z))failed.push(zone);
    }
    return {pass:!failed.length&&zones.length===13,counts,failed};
  });
  await check('Unknown room stays hidden, discovered actor selectable behind roof',async()=>{
    await setup();
    const marker=document.querySelector('[data-zone-prop=barracksServant]');
    if(!marker.hidden)return {pass:false,reason:'unseen'};
    place(player,560,414);stepScene(4);place(player,480,531);stepScene(6);
    tracked='zactor:barracksServant';renderScene16();
    return {pass:!marker.hidden&&targetStatus(mark).includes('0%'),hint:targetStatus(mark),rooms:state.story.seenRooms};
  });
  await capture('outline');
  await p.locator('[data-zone-prop=barracksServant]').click();
  await check('Real pointer through roof',()=>{stepScene(42);return {pass:state.rounds===9&&mark.hp===mark.maxHP&&!mark.assaulted,ammo:state.rounds}});
  await check('Clear doorway and return fire line',async()=>{
    await setup([635,560]);place(mark,640,430);
    const hp=mark.hp,chance=aimChance('torso',mark),a=fireTest(mark,4);
    return {pass:chance>0&&!traceWall(mark,player)&&hp-4===mark.hp&&a.result.hit,chance,hp,after:mark.hp,cues};
  });
  await capture('clear');
  await check('Moving target at contact, burst, dry, AP, aimed',async()=>{
    await setup([635,560]);place(mark,640,430);attackTarget(false,mark);
    const a=state.combat.action;
    a.pending={hit:true,damage:300};place(mark,310,403);stepScene(38);
    if(!a.result.blocked||mark.hp!==mark.maxHP)return {pass:false,moving:a.result};
    await setup(undefined,'smg10');
    const w=weaponState('smg10');w.gunMode=3;
    const burst=fireTest(mark);stepScene(45);
    const clips=cues.filter(c=>['smgBurst','pistol18'].includes(c));
    if(!burst.mode.burst||w.rounds!==10-burst.mode.shots||clips.length!==1)return {pass:false,burst:burst.mode,clips,ammo:w.rounds};
    await setup();state.rounds=0;attackTarget(false,mark);
    if(state.combat.action)return {pass:false,dry:false};
    state.rounds=4;startCombat(false,mark);state.combat.ap=1;attackTarget(false,mark);
    if(state.combat.action||state.rounds!==4)return {pass:false,ap:false};
    state.combat.ap=Rules.maxAP;attackTarget(true,mark);
    const btn=document.querySelector('[data-part=head]'),head=btn?.innerText;
    btn?.click();stepScene(50);
    return {pass:head?.includes('0%')&&state.rounds===3&&mark.hp===mark.maxHP,clips,head};
  });
  await check('Splash cannot cross wall, blocked guard cannot shoot',async()=>{
    await setup([480,590],'molotov');
    const other=getNpcCombatant('caravanMira');
    place(other,480,526);const hp=mark.hp;
    fireTest(other,1);stepScene(48);
    if(mark.hp!==hp||mark.assaulted)return {pass:false,splash:mark.hp};
    await setup();startCombat(false,mark);mark.hostile=true;mark.weapon='pistol';
    const c=state.combat;c.enemyAP=5;c.attacks=0;c.enemyQueue=[mark];c.turn='enemy';
    npcEnemyAction(mark);
    return {pass:c.action?.kind!=='npcShoot'&&state.hp===65,action:c.action?.kind||'hold'};
  });
  await check('Blocked companion and late NPC obstruction',async()=>{
    await setup();recruitCompanion2274('bex');
    const cp=state.companion;
    place(cp,540,530);mark.hostile=true;mark.weapon='pistol';
    startCombat(false,mark);cues.length=0;runCompanionCombatTurn2274();
    const held=!cues.includes('pistol18')&&mark.hp===mark.maxHP;
    // The companion can now attract fire. The guard has a clear lane to the
    // player, but the barracks wall separates the preferred aggressive ally.
    const health=cp.hp;cp.tactic='aggressive';
    place(player,480,430);place(mark,480,480);place(cp,480,530);
    const turn=state.combat;
    turn.turn='enemy';turn.attacks=0;turn.enemyAP=5;turn.enemyQueue=[mark];
    npcEnemyAction(mark);
    const diverted=turn.action?.kind==='npcShoot'&&cp.hp===health&&!!traceWall(mark,cp);
    if(!diverted)return {pass:false,held,diverted,kind:turn.action?.kind};
    // Stage the original late-obstruction test outside companion priority.
    turn.action=null;cp.tactic='defensive';place(cp,1010,530);place(player,480,531);
    place(mark,565,555);
    const c=state.combat;c.turn='enemy';c.attacks=0;c.enemyAP=5;c.enemyQueue=[mark];
    npcEnemyAction(mark);
    const a=c.action;
    if(a?.kind!=='npcShoot')return {pass:false,kind:a?.kind};
    place(mark,480,450);
    a.pending={hit:true,critical:true,damage:90};
    stepScene(9);
    return {pass:held&&diverted&&a.result?.blocked&&state.hp===65,held,diverted,hp:state.hp};
  });
  await check('Aimed dog attack uses body only',async()=>{
    await setup([980,545]);const d=yardDog.here();place(d,1064,545);
    d.step=null;d.wait=4;d.clip='idle';
    attackTarget(true,d);
    const parts=[...document.querySelectorAll('[data-part]')].map(b=>b.dataset.part);
    document.querySelector('[data-part=body]')?.click();
    const a=state.combat.action;
    if(!a)return {pass:false,parts};
    a.pending={hit:true,damage:4};
    stepScene(42);return {pass:parts.join()==='body'&&d.hp===13&&state.rounds===9,parts,hp:d.hp};
  });
  await check('Dog, neutral response and combat escape',async()=>{
    await setup([980,545]);const d=state.dog;
    place(d,1064,545);d.step=null;d.wait=4;d.clip='idle';
    setYardMode16('move',true);go('zactor:yardDog');examineTarget16('zactor:yardDog');
    if(inBattle()||d.hp!==17)return {pass:false,initial:d.hp};
    setYardMode16('attack',true);const a=fireTest(d,0);
    stepScene(50);
    const travel=Math.round(Math.hypot(d.x-1064,d.y-545));
    return {pass:travel>100&&d.hp===17&&!d.hostile&&d.reported===1&&state.rounds===9&&state.combat.ap===Rules.maxAP-a.mode.ap,
      travel,heat:state.story.heat,report:d.reported,hostiles:getLivingHostiles().map(t=>t.id)};
  });
  await capture('dog-witness');
  await check('Dog melee, wound, zone transition, death and save',async()=>{
    await setup([980,545],null);
    for(const t of getZoneHumanCombatants())t.dead=true;
    const d=state.dog;place(d,1064,545);d.step=null;d.wait=10;
    const a=fireTest(d,5);stepScene(45);if(inBattle())endCombat();
    if(!unarmed(a.kind)||d.hp!==12||inBattle())return {pass:false,melee:a.kind,hp:d.hp};
    const x=d.x,y=d.y;travelToZone('stacksTenements');travelToZone('outerCourtyard');
    if(x!==d.x||d.hp!==12||!saveSlot21(4)||!loadSlot21(4))return {pass:false,travel:true};
    place(player,x-84,y);const dog=yardDog.here();
    if(dog.hp!==12)return {pass:false,load:dog.hp};
    fireTest(dog,90);stepScene(55);if(inBattle())endCombat();
    const saved=saveSlot21(4)&&loadSlot21(4);go('zactor:yardDog');stepScene(2);
    return {pass:saved&&state.dog.dead&&state.dog.hp===0&&!inBattle()&&!modal.open&&!state.xpEarned&&
      document.querySelectorAll('[data-zone-prop=yardDog]').length===1,dead:state.dog.dead,xp:state.xpEarned,hp:state.dog.hp};
  });
  await capture('remains');
  for(const id of ['bex','kess']){
    await check('Follower '+id,async id=>{
      await setup([900,515],null);recruitCompanion2274(id);
      const cp=state.companion,from=activeNearest(530,414);
      place(cp,from.x,from.y);
      const keys=new Set(),dirs=new Set(),rendered=new Set();let peak=0,travel=0,crossings=0,draws=0;
      const strip=document.createElement('canvas');strip.width=8*165;strip.height=186;
      const g=strip.getContext('2d');g.fillStyle='#49433f';g.fillRect(0,0,strip.width,strip.height);
      const draw=castFrame;
      castFrame=function(g,skin,row,pose,...rest){
        // The holstered Jacket cycle and the Vest strip both have numeric
        // keys. The armed male walk is exercised in mapper/qa_company.
        const exact=id==='bex'?skin==='Jacket'&&pose===2*cp.movingPose-1:
          skin==='Vest'&&!humanFrames[skin]&&pose===cp.movingPose;
        if(skin===cp.skin&&exact){draws++;rendered.add(cp.movingPose)}
        return draw(g,skin,row,pose,...rest);
      };
      try{
        for(let i=0;i<260;i++){
          const a={x:cp.x,y:cp.y};tickCompanionFollow2274(.04);
          const d=Math.hypot(cp.x-a.x,cp.y-a.y);
          if(d&&traceWall(a,cp))crossings++;
          travel+=d;peak=Math.max(peak,d);
          if(cp.movingPose){
            if(!keys.has(cp.movingPose))drawHumanCombatant(cp,82+(cp.movingPose-1)*165,165,armorSize*cp.scale,false,false,g);
            keys.add(cp.movingPose);dirs.add(cp.dir);drawHumanCombatant(cp,cp.x,cp.y,130);
          }
        }
      }finally{castFrame=draw}
      window.gait=strip.toDataURL();
      const stop=!cp.movingPose&&localRange(cp,player)<3;
      cp.waitingZone=ACTIVE_ZONE_ID;
      const x=cp.x;place(player,1200,400);stepScene(5);
      const saved=saveSlot21(2)&&loadSlot21(2);
      const stayed=x===state.companion.x;cp.waitingZone=null;
      return {pass:peak<7&&!crossings&&travel>100&&keys.size===8&&rendered.size===8&&draws>8&&stop&&stayed&&saved,
        peak,crossings,travel,keys:[...keys],dirs:[...dirs],rendered:[...rendered],draws,stop,stayed,saved};
    },id);
    if(out)fs.writeFileSync(path.join(out,id+'-walk.png'),Buffer.from((await ev(()=>window.gait)).split(',')[1],'base64'));
  }
  await check('Skilldex failure, clock, manual bypass and repeated work',async()=>{
    await setup([740,520]);setYardMode16('move',true);
    state.story.gaugeSeen=true;state.clockMin=1438;
    const roll=skillRoll16;
    try{
      skillRoll16=()=>({ok:false});
      chooseFieldSkill('science');tryFieldSkill('courtyardAutoDoc');
      if(!motion20||state.story.rinseFault)return {pass:false,reason:'expected reach before diagnosis'};
      for(let i=0;i<50&&motion20;i++)step20(.06);
      if(!state.story.rinseFault||state.story.returnGauge||state.story.day!==2)return {pass:false,day:state.story.day};
      runZoneAction('outerCourtyard','courtyardAutoDoc');
      pane.querySelector('.choices button').click();
      const xp=state.xpEarned;
      applyFieldSkill('science','courtyardAutoDoc');
      return {pass:state.story.returnGauge&&state.xpEarned===xp&&state.clockMin===1478&&state.story.tomaDead,
        minutes:state.clockMin-1438,xp,day:state.story.day};
    }finally{skillRoll16=roll}
  });
  for(const [width,height] of [[1440,900],[390,720]]){
    await p.setViewportSize({width,height});
    await ev(()=>{restart();hide();character()});
    const foot=p.locator('.cr-footer button');
    assert.deepEqual(await foot.evaluateAll(bs=>bs.map(b=>b.dataset.verb)),['Perks','Traits','Done','Cancel']);
    const bounds=await foot.evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()));
    assert.ok(bounds.every(b=>b.bottom<=height&&b.left>=0&&b.right<=width&&b.height>=30),JSON.stringify(bounds));
    await capture('record-'+width);
    for(const verb of ['Perks','Traits','Done','Cancel']){
      const btn=p.locator('.cr-footer [data-verb='+verb+']');
      if(verb==='Done'||verb==='Traits')await btn.press('Enter');else await btn.click();
      assert.equal(await p.locator('.cr-footer').isVisible(),false,verb);
      assert.equal(await ev(()=>modal.open),verb==='Traits'||verb==='Perks',verb);
      if(verb!=='Cancel')await ev(()=>{hide();character()});
    }
    console.log('record',width,height,'PASS');
  }
  assert.deepEqual(errors,[]);console.log('PASS street offline');
 }catch(e){console.log(errors.slice(0,5));throw e}finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1});
