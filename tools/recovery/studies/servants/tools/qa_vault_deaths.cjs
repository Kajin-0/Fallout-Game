'use strict';
// Run against index.html or a packed build. Optional third argument saves preview frames.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
 const out=process.argv[3];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,120))});
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href,{timeout:85000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:60000});
  console.log(await p.evaluate(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===frame?0:raf(f);
   restart();
   const check=(x,msg)=>{if(!x)throw Error(msg)};
   const choose=(id,hits,critical,trait,hp=10,damage=20,skin='Vault',hit=true,kind='npcShoot',damageType='normal',row=5)=>
    maleMotion.vaultFatality(skin,row,{kind,weapon:id,result:{hit,damage,critical,hits,damageType}},hp,trait);
   for(const id of ['pistol','pistol223','laserRifle','plasmaPistol','spear'])check(!choose(id,3,true,true),id);
   for(const skin of ['Jacket','Leather','Combat','Metal','Peasant','T51b'])check(!choose('smg10',3,true,true,10,20,skin),skin);
   for(let row=0;row<6;row++){
    const clip=choose('smg10',3,true,true,10,20,'Vault',true,'npcShoot','normal',row);
    check(clip===([0,5].includes(row)?'Explode':null),'facing '+row);
   }
   check(!choose('smg10',1,true,true),'one round');
   check(!choose('smg10',3,true,true,21),'nonlethal');
   check(!choose('smg10',3,true,true,0),'already dead');
   check(!choose('smg10',3,true,true,10,20,'Vault',false),'miss');
   check(!choose('smg10',3,true,true,10,20,'Vault',true,'claw'),'claw');
   check(!choose('combatShotgun',1,false,true),'single shotgun');
   check(choose('huntingRifle',1,true,false)==='Ripped','rifle');
   check(choose('combatShotgun',1,true,true)==='Explode','shotgun');
   check(choose('smg10',3,false,true,11)==='Ripped','threshold');
   check(choose('smg10',3,false,true)==='Explode','overkill');
   check(choose('smg10',2,false,true)==='Ripped','two rounds');
   check(choose('test',1,false,false,10,20,'Vault',true,'pistol','explosive')==='Explode','blast');
   const surface=document.createElement('canvas');surface.width=surface.height=400;
   const g=surface.getContext('2d');
   for(const [name,n] of [['Ripped',22],['Explode',19]]){
    const seen=new Set();
    for(let i=0;i<n;i++){
     g.clearRect(0,0,400,400);
     check(maleMotion.drawFatal(g,name,i*.095,200,320,120),'draw '+name);
     const img=surface.toDataURL();
     check(!seen.has(img),'duplicate '+name+i);seen.add(img);
    }
    g.clearRect(0,0,400,400);
    maleMotion.drawFatal(g,name,100,200,320,120);
    check(surface.toDataURL()===[...seen].at(-1),'hold '+name);
   }
   window.testDeath=(npc,large,capture)=>{
    hide();restart();wear(state,null);state.traits=large?['bloodyMess']:[];
    const id='smg10',clip=large?'Explode':'Ripped';
    const t=getNpcCombatant('clerk','processingGate');
    check(t?.skin==='Vault','clerk skin '+t?.skin);
    if(npc){
     state.bag[id]=1;state.active=0;equip(state,id,0);
     Object.assign(weaponState(id),{rounds:10,gunMode:3});
    }
    const victim=npc?t:state,loc=npc?t:player;
    if(npc){t.dir=5;syncNpcVisual(t)}
    else{player.dir=large?1:-1;player.row=-1}
    victim.hp=8;
    check(startCombat(false,t),'start');
    const c=state.combat;
    const pending={hit:true,hits:large?3:2,critical:false,damage:large?25:14};
    const extra=npc?{mode:mode18(id,t),part:'body',target:t}:{weapon:id,attacker:t};
    nextAction(npc?'pistol':'npcShoot',.62,{...extra,wind:.24,contact:false,pending,reaction:'hit1'});
    const a=c.action,frames=[];
    const view=document.createElement('canvas');view.width=640;view.height=480;
    const vg=view.getContext('2d'),z=159/(npc?t.scale*armorSize:armorSize*.94);
    for(let k=-12;k<102;k++){
     if(capture){
      renderScene16();
      vg.setTransform(z,0,0,z,320-z*loc.x,423-z*loc.y);
      vg.drawImage(document.querySelector('#plate'),0,0,1672,941);
      vg.drawImage(canvas,0,0);
      frames.push(view.toDataURL('image/jpeg',.96).split(',')[1]);
     }
     if(k<0)continue;
     battleTick(1/30);tickFloats16(1/30);
     if(k===5)check(victim.hp===8&&!c.death&&!t.dead,'early');
     if(k===8){
      check(a.contact&&victim.hp===0,'contact');
      check((npc?t.deathClip:c.death?.clip)===clip,'wrong clip '+(npc?t.deathClip:c.death?.clip));
     }
    }
    if(npc){
     check(t.dead&&t.xpGiven&&t.fallT===maleMotion.fallSpan(t),'fall incomplete '+t.fallT);
     check(!inBattle(),'still in combat');
     const bag=JSON.stringify([t.loot,t.caps]);
     check(saveSlot21(8),'save');check(loadSlot21(8),'load');
     const rec=getNpcCombatant('clerk','processingGate');
     check(rec.dead&&rec.deathClip===clip&&rec.fallT===t.fallT,'persistence');
     check(JSON.stringify([rec.loot,rec.caps])===bag,'loot changed');
     const original=playMotion37;
     try{playMotion37=()=>false;openNpcCorpseLoot(rec);check(modal.open,'loot dialog')}finally{playMotion37=original;hide()}
    }else{
     check(c.turn==='down'&&modal.open,'defeat');
     check(maleMotion.actionPose(null).fatal===clip,'final');
     restoreDuel();check(!state.combat.death&&state.hp===8,'retry');
    }
    return frames;
   };
   return 'Selection and 41 unique frames passed';
  }));
  if(out)fs.mkdirSync(out,{recursive:true});
  let i=0;
  for(const [npc,large] of [[false,false],[true,true],[true,false],[false,true]]){
   const capture=!!out&&npc===large;
   const frames=await p.evaluate(args=>window.testDeath(...args),[npc,large,capture]);
   for(const data of frames)fs.writeFileSync(path.join(out,String(i++).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'));
   console.log(npc?'NPC':'Player',large?'Explode':'Ripped','passed');
  }
  if(errors.length)throw Error(errors.slice(0,3).join(', '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
