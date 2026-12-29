'use strict';
// Play the route without grants, then isolate reload, impact and ranged fixtures.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const file=resolve(process.argv[2]||'index.html'),out=resolve(process.argv[3]);
fs.mkdirSync(out,{recursive:true});
const packed=!file.endsWith('index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files']});
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},
   ...process.env.RAT_VIDEO?{recordVideo:{dir:out,size:{width:1280,height:800}}}:{}});
 const ev=(f,v)=>p.evaluate(f,v),url=pathToFileURL(file).href,errors=[];
 const shot=label=>p.screenshot({path:resolve(out,label+'.jpg'),quality:92});
 const stable=()=>p.waitForFunction(()=>canManage()&&!modal.open&&!state.combat.action);
 const stats=()=>ev(()=>({zone:ACTIVE_ZONE_ID,hp:state.hp,heat:state.story.heat,karma:state.story.karma,
   ap:state.combat.ap,active:inBattle(),round:state.combat.round,xp:state.xpEarned||0,
   rats:getZoneHumanCombatants().filter(t=>t.isRat).map(t=>[t.id,t.hp,t.dead,t.hostile,t.x,t.y]),
   bag:state.bag,rounds:state.rounds,hand:handAction(state)}));
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))});
 p.on('request',r=>{if(/^https?:/.test(r.url())||packed&&r.url().startsWith('file:')&&r.url()!==url)errors.push(r.url().slice(0,110))});
 p.setDefaultTimeout(16000);
 const nav=async(x,y)=>{
   await stable();
   await ev(([x,y])=>{player.running=true;navigate(nearest(x,y))},[x,y]);
   await stable();
 };
 const click=async id=>{
   const btn=p.locator('[data-zone-prop="'+id+'"]');
   await btn.click({timeout:3500});
 };
 try{
   await p.goto(url,{timeout:115000});await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
   const meta=await ev(()=>{
     restart();hide();
     const clips=Object.fromEntries(Object.entries(ratAtlas.frames).map(([k,v])=>[k,v.flat().length]));
     return {clips,sfx:Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length+Object.keys(window.LAST_DRAW_BAKED_EXTRAS32||{}).length};
   });
   console.log('Atlas',meta);
   assert.deepEqual(meta.clips,{idle:48,walk:30,bite:24,hit:18,fall:36,pool:6});
   if(packed)assert.equal(meta.sfx,process.argv[4]==='silent'?0:75);
   const initial=await stats();
   await nav(195,745);
   await p.waitForFunction(()=>ACTIVE_ZONE_ID==='stacksTenements');
   await nav(579,767);
   await ev(()=>{pan=(WORLD_W/2-420)*sceneScale;cameraY22=718;fit()});
   await p.waitForTimeout(350);
   const nest=await stats();console.log('Nest',nest);
   assert.equal(nest.active,false);assert.equal(nest.rats.length,2);
   assert.deepEqual(nest.bag,{bondReceipt:1});assert.equal(nest.rounds,0);
   await shot('nest');
   await ev(()=>{examineTarget16('zactor:ragRat');saveSlot21(2,'Before nest')});
   await click('ragRat');
   await stable();
   const first=await stats();console.log('Opening strike',first);
   assert(first.active&&first.ap<10);
   await ev(()=>endTurn());await stable();await shot('contact');
   for(let n=0;n<24;n++){
     const s=await stats();
     if(!s.active)break;
     if(s.ap<4){await ev(()=>endTurn())}
     else{
       const id=await ev(()=>getLivingHostiles().sort((a,b)=>localRange(a,player)-localRange(b,player))[0]?.id);
       assert(id);await click(id);
     }
     await stable();
   }
   const victory=await stats();console.log('Victory',victory);
   assert(!victory.active&&victory.hp>0&&victory.rats.every(t=>t[2]));
   assert.equal(victory.xp-initial.xp,30);assert.equal(victory.heat,initial.heat);
   assert.equal(victory.karma,initial.karma);assert.deepEqual(victory.bag,nest.bag);
   await p.waitForTimeout(800);await shot('victory');
   await click('ragRat');
   assert(await ev(()=>!modal.open&&saveSlot21(0,'Rats defeated')&&loadSlot21(0)));
   await nav(1495,745);await p.waitForFunction(()=>ACTIVE_ZONE_ID==='processingGate');
   await nav(195,745);await p.waitForFunction(()=>ACTIVE_ZONE_ID==='stacksTenements');
   assert(await ev(()=>getZoneHumanCombatants().filter(t=>t.isRat).every(t=>t.dead&&t.xpGiven&&!t.caps&&!Object.keys(t.loot).length)));
   assert.equal((await stats()).xp,victory.xp);
   console.log('PASS no grants, XP and remains after save and round trip');
   if(p.video()){const v=p.video();await p.waitForTimeout(300);console.log('Movie',await v.path())}
   const result=await ev(()=>{
     // A v21 Stacks save before rat records existed. Keep the original hex index.
     const old=readSlot21(2);
     for(const [k,t] of Object.entries(old.state.npcCombat))if(t.isRat)delete old.state.npcCombat[k];
     localStorage.setItem(SAVE_PREFIX21+1,JSON.stringify(old));
     loadSlot21(1);
     const t=getNpcCombatant('ragRat');
     const legacy=player.cell===cells[old.player.cellIdx]&&t.hp===8&&(!t.hostile||t.watch);
     const put=(ob,c)=>Object.assign(ob,{x:c.x,y:c.y,cell:c});
     put(player,t.cell.near[0]);startCombat(false,t);provokeNpc(t);
     const c=state.combat;
     c.turn='enemy';c.enemyQueue=[t];c.activeEnemy=t;c.attacks=0;c.enemyAP=5;
     npcEnemyAction(t);const a=c.action;
     a.pending={hit:true,damage:2,critical:false};
     const hp=state.hp;
     for(let i=0;i<6;i++)battleTick(.04);
     const noEarly=hp===state.hp&&!a.contact;
     battleTick(.02);
     const contact=a.contact&&hp-state.hp===2&&rats.sample(t)[1]===2;
     makeImpact(a);const once=hp-state.hp===2;
     for(let i=0;i<20;i++)battleTick(.04);
     const round=c.round;
     t.hp=4;
     const saved=saveSlot21(3,'Wound')&&loadSlot21(3)&&getNpcCombatant('ragRat').hp===4;
     loadSlot21(1);
     const target=getNpcCombatant('ragRat');
     state.bag.pistol=1;equip(state,'pistol',0);state.active=0;state.rounds=5;renderSlot();
     attackTarget(true,target);
     const parts=[...document.querySelectorAll('[data-part]')].map(b=>b.dataset.part);
     document.querySelector('[data-part="body"]')?.click();
     const shot=state.combat.action;
     if(!shot)throw Error('Missing shot '+state.history.slice(-2));
     shot.pending={hit:true,damage:3,critical:false};
     for(let i=0;i<40&&!shot.contact;i++)battleTick(.04);
     const ranged=state.rounds===4&&target.hp===5&&target.hitT>0;
     return {legacy,noEarly,contact,once,round,saved,parts,ranged};
   });
   console.log('Fixture',result);
   assert.deepEqual(result,{legacy:true,noEarly:true,contact:true,once:true,round:2,saved:true,parts:['body'],ranged:true});
   const sampled=await ev(()=>{
     loadSlot21(1);
     const t=getNpcCombatant('ragRat'),c=state.combat;
     const canvas=document.createElement('canvas');canvas.width=256;canvas.height=172;
     const g=canvas.getContext('2d',{willReadFrequently:true});
     const seen=new Set();
     for(let d=0;d<6;d++)for(const clip of ['idle','walk','bite','hit','fall']){
       for(let i=0;i<ratAtlas.frames[clip].length;i++){
         t.dir=d;t.dead=clip==='fall';t.fallT=i*.092+.001;
         t.hitT=clip==='hit'?.28-i*.095:0;
         now=i*.245+.001;
         c.action=clip==='walk'?{attacker:t,kind:'npcMove',from:{x:0,y:0},to:{x:84,y:0},t:i/15,span:1}:
           clip==='bite'?{attacker:t,kind:'npcPunch',wind:.25,t:[0,.135,.26,.44][i]}:null;
         if(clip==='bite'){player.x=t.x+84;player.y=t.y;}
         const [actual,key]=rats.sample(t);
         if(actual!==clip||key!==i)throw Error('frame '+[clip,i,d,actual,key]);
         g.clearRect(0,0,256,172);rats.draw(t,106,92,g);
         if(!g.getImageData(0,0,256,172).data.some(x=>x))throw Error('empty '+[clip,i,d]);
         seen.add([clip,i,d].join('/'));
       }
     }
     loadSlot21(1);
     const rat=getNpcCombatant('ragRat');
     const free=rat.cell.near.find(p=>!rats.occupies(p));
     Object.assign(player,{x:free.x,y:free.y,cell:free});
     const blocked=findPath(player.cell,rat.cell).length===0;
     state.sneak=true;const sneaked=!rats.disturb();
     state.sneak=false;const awake=rats.disturb()&&getLivingHostiles().length===2;
     return {samples:seen.size,blocked,sneaked,awake};
   });
   console.log('Runtime',sampled);
   assert.deepEqual(sampled,{samples:156,blocked:true,sneaked:true,awake:true});
   assert.deepEqual(errors,[]);
   console.log('PASS rats offline');
 }catch(e){
   await shot('failed').catch(()=>{});
   console.error(await stats().catch(()=>null),await ev(()=>[state.history.slice(-3),player.x,player.y,state.combat.action?.kind]).catch(()=>null));
   throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=1});
