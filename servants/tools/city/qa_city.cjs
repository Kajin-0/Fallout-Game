'use strict';
// From servants/ with Playwright, CHROME_BIN and an empty evidence directory O.
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const out=process.env.O;
const write=(n,v)=>fs.writeFileSync(path.join(out,n),v);
const roles=[
  ['outerCourtyard','barracksServant','PrimitiveFemale','Nadia'],
  ['stacksTenements','ricoStacks','PrimitiveMale','Rico'],
  ['stacksTenements','vexStacks','LongHairJacket','Vex'],
  ['outerCourtyard','caravanMira','Vault13Female','Mira']
];
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
  const errors=[], tests=[];
  try {
    const p=await browser.newPage({viewport:{width:1536,height:896},offline:true});
    p.on('pageerror',e=>{errors.push(e.message); console.error(e.stack)});
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    const ev=(fn,arg)=>p.evaluate(fn,arg);
    const snap=async name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:90});
    await p.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href);
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:60000});
    await ev(()=>{
      const raf=requestAnimationFrame;
      window.requestAnimationFrame=cb=>cb===frame?0:raf(cb);
      window.fresh=()=>{hide();restart();hide();setYardMode16('move',true)};
      window.scene=async (z,pos)=>{
        hide();
        if(!travelToZone(z,pos,true))throw Error('fixture '+z);
        await $('#plate').decode();
        for(let i=0;i<10;i++)renderScene16(.1);
      };
      window.expectCity=(v,m)=>{if(!v)throw Error(m)};
      window.pressCity=re=>{
        const btn=[...modal.querySelectorAll('button')].find(b=>re.test(b.innerText));
        if(!btn)throw Error('missing '+re+' in '+modal.innerText.slice(-500));
        btn.click();
      };
      fresh();
    });
    await p.waitForTimeout(120);
    const audit=await ev(()=>({
      keeper:npc.skin,crew:crew.map(a=>[a.id,a.skin]),walker:SERVANTS_NPCS.walker.skin,
      zones:Object.fromEntries(Object.entries(SERVANTS_ZONES).map(([z,d])=>[z,(d.zoneActors||[]).map(a=>[a.id,a.skin,a.appearance||''])])),
      old:Object.keys(art.cast),added:Object.keys(cityFrames),hero:playerSkin()
    }));
    write('audit.json',JSON.stringify(audit,null,2));
    if(!process.argv.includes('routes')&&!process.argv.includes('clip')){
      // Exercise the actual blitter at every packed address. The two draw
      // calls must be the registered shadow and color of this actor.
      const packed=await ev(()=>{
        const original=ctx.drawImage,clock=now,oldAction=state.combat.action;
        const result={};
        let calls=[];
        ctx.drawImage=function(img,...args){
          calls.push([img,...args]);
          return original.call(ctx,img,...args);
        };
        try {
          for(const [skin,bank] of Object.entries(cityFrames)){
            let count=0;
            for(const [clip,keys] of Object.entries(bank)){
              for(let k=0;k<keys.length;k++)for(let dir=0;dir<6;dir++){
                const t={skin,dir,x:0,y:0,dead:clip==='fall',fallT:(k+.1)*.068,
                  hitT:clip==='hit'?[.28,.17,.06][k]:0,movingPose:clip==='walk'?k+1:0};
                now=(k+.1)/1.55;
                if(clip==='shoot'||clip==='punch'){
                  t.attackPose=clip;
                  const extended=skin==='Vault13Female'&&clip==='punch';
                  if(extended)expectCity(keys.length===9,'nine punch keys');
                  const times=extended?[0,.09,.17,.22,.31,.36,.42,.48,.54]:[0,.15,.25,.47];
                  state.combat.action={attacker:t,kind:clip==='punch'?'npcPunch':'npcShoot',wind:extended ? .22 : .24,span:.56,t:times[k]};
                }
                calls=[];
                drawHumanCombatant(t,620,350,146);
                expectCity(calls.length===2,'shadow count '+skin);
                calls.forEach(([img,u,v,w,h],i)=>{
                  const ref=keys[k][dir][1-i];
                  expectCity(img.src.endsWith(cityPages[skin]) && u>=0 && v>=0 &&
                    u+w<=img.naturalWidth && v+h<=img.naturalHeight &&
                    [u,v,w,h].every((n,j)=>ref[j]===n),[skin,clip,k,dir].join('/'));
                });
                count++;
              }
            }
            result[skin]=count;
          }
        } finally {ctx.drawImage=original;now=clock;state.combat.action=oldAction;}
        return result;
      });
      tests.push({packed});console.log('PASS runtime blits',packed);
      for(const role of roles){
        const [zone,id,skin,name]=role;
        console.log('checking',id);
        const view=await ev(async ([zone,id,skin])=>{
          fresh();
          const a=SERVANTS_ZONES[zone].zoneActors.find(a=>a.id===id);
          await scene(zone,a.anchor);
          const t=getNpcCombatant(id),btn=document.querySelector('[data-zone-prop="'+id+'"]');
          expectCity(t.skin===skin && !btn.hidden && t.weapon===(id==='vexStacks'?'pistol':null),'binding or roof '+id);
          // The outline is a separate composited rim, one draw per target.
          const images=[],draw=ctx.drawImage;
          let yellow=0;
          ctx.drawImage=function(img,...args){
            if(img.src?.endsWith(cityPages[skin]))images.push(args);
            if(img.width===512&&img.height===512&&args[0]===Math.round(t.x)-256&&args[1]===Math.round(t.y)-350){
              const pixels=img.getContext('2d').getImageData(0,0,512,512).data;
              for(let i=0;i<pixels.length;i+=4){
                if(pixels[i]>250&&Math.abs(pixels[i+1]-220)<5&&Math.abs(pixels[i+2]-57)<5&&pixels[i+3]>96)yellow++;
              }
            }
            return draw.call(ctx,img,...args);
          };
          renderScene16(.05);
          expectCity(images.length===2,'world and shadow '+images.length);
          const rect=images[1].slice(-4);
          const top=images.length;
          tracked='zactor:'+id;setYardMode16('attack',true);tracked='zactor:'+id;
          // Setting the mode redraws immediately. Require the shadow,
          // figure and separate color rim on both renders.
          expectCity(images.length===top+2&&yellow>30,'attack preview '+id+' '+images.length+' draws / '+yellow);
          yellow=0;
          renderScene16(.05);ctx.drawImage=draw;
          expectCity(images.length===top+4&&yellow>30,'outline '+id+' '+images.length+' draws / '+yellow);
          tracked='';setYardMode16('move',true);renderScene16(.05);
          return {rect,anchor:[player.x,player.y],npc:[t.x,t.y],scale:sceneScale};
        },role);
        console.log(JSON.stringify(view));
        await snap(id+'-world');
        const response=await ev(([zone,id,skin,name])=>{
          floats16=[];
          triggerZoneActorClick(id);
          const first=floats16.at(-1);
          expectCity(!modal.open && first?.kind==='bark' && first.who.id===id,'overhead '+id);
          expectCity(state.history.at(-1).startsWith(name+':'),'named reply '+id);
          tickFloats16(.16);renderScene16(.05);
          return first.text;
        },role);
        await snap(id+'-talk');
        if(id==='caravanMira'){
          const lines=await ev(id=>{
            const actor=SERVANTS_ZONES.outerCourtyard.zoneActors.find(a=>a.id===id);
            const lines=[actor.examine];
            for(let k=0;k<3;k++){
              triggerZoneActorClick(id);
              expectCity(!modal.open,'caravan reply');
              lines.push(floats16.at(-1).text);
            }
            expectCity(!lines.some(t=>/thirteen|\b13\b|vault/i.test(t)),'second Vault origin');
            expectCity(lines.some(t=>/Redding/.test(t)),'freight role');
            return lines;
          },id);
          tests.push({id,lines});
        }
        if(id==='vexStacks'){
          await ev(id=>{
            state.story.manifoldStatus='sabotaged';
            triggerZoneActorClick(id);
            expectCity(modal.open && $('.th-stage .th-world') && pane.querySelectorAll('.choices button').length===2,'Vex relay choice');
          },id);
          await snap('vex-relay');
          const relay=await ev(id=>{
            const s=state.story,prior=s.solidarity.bell;
            pressCity(/Forget I mentioned/);
            expectCity(!s.bellRelayReported && s.solidarity.bell===prior,'decline report');
            triggerZoneActorClick(id);pressCity(/Tell Roxy/);
            expectCity(s.bellRelayReported && s.solidarity.bell===prior+2,'report once');
            triggerZoneActorClick(id);
            expectCity(!modal.open&&s.solidarity.bell===prior+2&&floats16.at(-1).kind==='bark','no repeat reward');
            return s.bellRelayReported;
          },id);
          tests.push({id,relay});
        }
        const result=await ev(([zone,id,skin])=>{
          hide();const t=getNpcCombatant(id);
          expectCity(saveSlot21(1),'save');
          const old=readSlot21(1);
          old.state.npcCombat[t.key].skin='Vest';
          delete old.state.story.tunnelsDiscovered;
          localStorage.setItem(SAVE_PREFIX21+1,JSON.stringify(old));
          expectCity(loadSlot21(1)&&getNpcCombatant(id).skin===skin,'old skin');
          const foe=getNpcCombatant(id);
          foe.hostile=true;expectCity(startCombat(false,foe),'start combat');
          const c=state.combat;
          Object.assign(c,{attacks:0,enemyAP:9,activeEnemy:foe,turn:'enemy'});
          npcEnemyAction(foe);
          const a=c.action;
          expectCity(a.kind===(foe.weapon?'npcShoot':'npcPunch'),'AI action '+a.kind+' '+id);
          a.t=a.wind;renderScene16(.05);
          const strike=cityCast.sample(foe);
          expectCity(strike[0]===(foe.weapon?'shoot':'punch'),'weapon sample');
          c.action=null;foe.attackPose=null;
          const impact=damage=>makeImpact({kind:'punch',mode:{id:'punch',name:'Punch'},part:'torso',target:foe,pending:{hit:true,damage}});
          impact(2);expectCity(foe.hitT>0&&cityCast.sample(foe)[0]==='hit','reaction');
          renderScene16(.05);
          foe.hitT=0;
          const opposite=activeGrid().find(v=>dist(v.x-foe.x,v.y-foe.y)>275);
          Object.assign(player,{cell:opposite,x:opposite.x,y:opposite.y});
          Object.assign(c,{attacks:0,enemyAP:9});
          // Leave the runner enough AP to move but too little to shoot.
          if(foe.weapon)c.enemyAP=4;
          {
            npcEnemyAction(foe);
            expectCity(c.action.kind==='npcMove','AI walk');
            battleTick(.12);expectCity(cityCast.sample(foe)[0]==='walk','walk');
            renderScene16(.05);battleTick(.17);
          }
          foe.attackPose=null;foe.movingPose=0;c.action=null;
          const cell=activeNearest(foe.x,foe.y);
          Object.assign(player,{cell,x:cell.x,y:cell.y});
          impact(foe.hp);
          expectCity(foe.dead&&cityCast.sample(foe)[1]===0,'fatal hit');
          leaveBattle('');for(let i=0;i<16;i++){battleTick(.05);renderScene16(.05)}
          expectCity(cityCast.sample(foe)[1]===9,'ground');
          expectCity(saveSlot21(2)&&loadSlot21(2)&&getNpcCombatant(id).dead,'death persist');
          const dead=getNpcCombatant(id);
          triggerZoneActorClick(id);
          for(let i=0;i<60&&motion20;i++)step20(.05);
          expectCity(modal.open&&pane.querySelector('.take'),'loot');
          pane.querySelector('.take').click();
          expectCity(!Object.values(dead.loot).some(Boolean),'take items');
          hide();
          return {strike,dead:dead.dead,loot:dead.loot};
        },role);
        tests.push({id,view,response,result});console.log('PASS',id);
      }
    }
    if(!process.argv.includes('cast')&&!process.argv.includes('clip'))await routes({p,ev,snap,tests});
    if(process.argv.includes('clip'))await footage({p,ev},roles);
    if(errors.length)throw Error(errors.join(', '));
    console.log('PASS offline',tests.length);
  } finally {
    write('qa-'+(process.argv[2]||'all')+'.json',JSON.stringify({tests,errors},null,2));
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
async function routes({p,ev,snap,tests}){
  const assert=require('node:assert/strict');
  const check=async (label,fn)=>{
    const value=await ev(fn);
    if (!value) console.error(await ev(()=>[ACTIVE_ZONE_ID,player.x,player.y,player.moving,modal.open,modal.innerText.slice(0,190)]));
    assert.ok(value,label);
    tests.push({label,value});
    console.log('PASS',label);
  };
  await ev(()=>{
    window.mapCity=()=>{
      hide();openPipBoy21('map');
      return [...pane.querySelectorAll('[data-travel]')].map(b=>b.dataset.travel);
    };
    window.goCity=to=>{
      mapCity();
      const b=pane.querySelector('[data-travel="'+to+'"]');
      expectCity(b,'unlisted '+to);b.click();
      return ACTIVE_ZONE_ID;
    };
    window.walkCity=to=>{
      const start=ACTIVE_ZONE_ID;
      const ex=SERVANTS_ZONES[start].exits.find(e=>e.to===to);
      const goal=nearest(ex.x,ex.y);
      navigate(goal);
      expectCity(player.moving,'no path to '+to+' from '+start+' at '+player.x+','+player.y);
      let count=0;
      while(count++<300 && ACTIVE_ZONE_ID===start && !modal.open && player.moving)advance(.05);
      renderScene16(.05);
      return count;
    };
    fresh();
  });
  await check('Recorded shift, first objective and bond',()=>{
    useItem('bondReceipt');
    return /SHIFT ORDER/.test(pane.textContent)&&/Allocation/.test(pane.textContent)&&/Toma/.test(objective()[0]);
  });
  await snap('order');
  await check('No map shortcuts at start',()=>{
    const offered=mapCity();
    return offered.length===4 && offered.includes('outerCourtyard') && offered;
  });
  await snap('start-map');
  await check('Direct calls denied for gated, uncharted and restricted districts',()=>{
    hide();return ['vcCouncil','vcCouncilChamber','vcMaintenance','vcVault8','vcDowntown','maintenanceTunnels','processingAnnex'].every(z=>!travelToZone(z))&&ACTIVE_ZONE_ID==='processingGate';
  });
  await check('Unlisted hatch and Stacks access are separate',()=>{
    goCity('stacksTenements');
    return !mapCity().includes('maintenanceTunnels');
  });
  await p.locator('[data-travel="outerCourtyard"]').click();
  await check('UI arrival in courtyard',()=>ACTIVE_ZONE_ID==='outerCourtyard');
  await check('Walk into the Inner Gate without papers',async()=>{
    await scene('outerCourtyard',[535,195]);
    const steps=walkCity('vcDowntown');
    return ACTIVE_ZONE_ID==='outerCourtyard' && modal.open && /Stark/i.test(modal.innerText) && !player.moving && steps;
  });
  await snap('denied');
  await check('Lawful clearance requires presenting Annex card',()=>{
    hide();state.bag.annexCard=1;
    expectCity(!mapCity().includes('vcCouncil'),'raw card');
    hide();runZoneAction('outerCourtyard','innerGateGuard');pressCity(/Annex Clearance/);
    return state.story.downtownCleared && !!state.bag.downtownPass;
  });
  await check('Admitted on foot with pass',()=>{
    for(let i=0;i<44;i++)advance(.05);
    const steps=walkCity('vcDowntown');
    for(let i=0;i<50;i++)advance(.05);
    return ACTIVE_ZONE_ID==='vcDowntown'&&steps;
  });
  await check('Pass permits Council and workshop only, medical exception at blast door',()=>{
    const a=mapCity();hide();
    expectCity(a.includes('vcCouncil')&&a.includes('vcMaintenance')&&!a.includes('vcVault8'),'two-tier map');
    expectCity(!travelToZone('vcVault8'),'unbadged direct');
    runZoneAction('vcDowntown','vault8Gate');expectCity(modal.open&&/medical/i.test(modal.innerText),'portal');hide();
    state.bag.vault8Pass=1;useItem('vault8Pass');
    return ACTIVE_ZONE_ID==='vcVault8';
  });
  await check('Internal moves and exits ignore revoked papers and high Heat',()=>{
    Object.assign(state.story,{passRevoked:true,heat:9});
    return goCity('vcMaintenance')==='vcMaintenance'&&goCity('vcCouncil')==='vcCouncil'&&
      goCity('vcDowntown')==='vcDowntown'&&goCity('outerCourtyard')==='outerCourtyard'&&!modal.open;
  });
  await check('Revocation excludes all five inner destinations, even with medical badge',()=>{
    const a=mapCity();hide();return !a.some(x=>/^vc(?!Spittoon)/.test(x))&&
      !travelToZone('vcVault8')&&ACTIVE_ZONE_ID==='outerCourtyard';
  });
  await check('Stale map click rechecks revocation',()=>{
    fresh();state.bag.downtownPass=1;mapCity();state.story.passRevoked=true;
    pane.querySelector('[data-travel="vcCouncil"]').click();return ACTIVE_ZONE_ID==='processingGate';
  });
  await check('Stacks cellar descent, chart update and bolted Annex ladder',()=>{
    fresh();goCity('stacksTenements');runZoneAction('stacksTenements','cellarHatch');
    pressCity(/Climb down/);
    expectCity(ACTIVE_ZONE_ID==='maintenanceTunnels'&&state.story.tunnelsDiscovered,'cellar');
    runZoneAction(ACTIVE_ZONE_ID,'annexLadder');
    expectCity(modal.open&&/bolted/i.test(modal.innerText),'lock');hide();
    runZoneAction(ACTIVE_ZONE_ID,'stacksLadder');
    return ACTIVE_ZONE_ID==='stacksTenements'&&mapCity().includes('maintenanceTunnels');
  });
  await snap('charted-map');
  await check('V21 old save infers completed tunnel visit without changing flags',()=>{
    hide();state.bag.tunnelMap=1;expectCity(saveSlot21(1),'old save');
    const data=readSlot21(1);delete data.state.story.tunnelsDiscovered;delete data.state.story.burned;
    localStorage.setItem(SAVE_PREFIX21+1,JSON.stringify(data));
    fresh();return loadSlot21(1)&&mapCity().includes('maintenanceTunnels')&&state.story.tunnelsDiscovered;
  });
  await check('Conduit route, ladder and unguarded exit',()=>{
    fresh();state.bag.annexCard=1;state.bag.wrench=1;inspectHatch();
    expectCity(ACTIVE_ZONE_ID==='processingAnnex'&&!travelToZone('maintenanceTunnels'),'bolted shaft');
    houseAction('pump');pressCity(/Wrench/);pressCity(/Climb down/);
    expectCity(ACTIVE_ZONE_ID==='maintenanceTunnels','shaft');
    delete state.bag.annexCard;runZoneAction(ACTIVE_ZONE_ID,'annexLadder');
    expectCity(state.room,'reverse shaft');crossDoor(false);
    return ACTIVE_ZONE_ID==='processingGate'&&!travelToZone('processingAnnex');
  });
  await check('Forged embossed pass and the dialogue search boundary',()=>{
    fresh();goCity('outerCourtyard');state.bag.notarySeal=1;
    runZoneAction('outerCourtyard','innerGateGuard');pressCity(/stamped/);state.story.heat=6;
    runZoneAction('outerCourtyard','innerGateGuard');pressCity(/Proceed/);
    return ACTIVE_ZONE_ID==='outerCourtyard'&&modal.open&&/Contraband Sweep/i.test(modal.innerText);
  });
  await snap('search');
  await check('Surrender contraband and continue once',()=>{
    pressCity(/Submit to the pack/);return !state.bag.notarySeal && state.story.heat===5 && ACTIVE_ZONE_ID==='vcDowntown';
  });
  await check('Remote map search at actual gate, continuation to intended district',()=>{
    fresh();state.bag.downtownPass=1;state.bag.raidLedger=1;
    Object.assign(state.story,{raidLedgerCopied:true,heat:7});
    goCity('vcCouncilChamber');
    expectCity(ACTIVE_ZONE_ID==='outerCourtyard'&&modal.open,'remote gate');
    pressCity(/Submit to the pack/);
    return ACTIVE_ZONE_ID==='vcCouncilChamber'&&!state.bag.raidLedger&&!state.story.raidLedgerCopied;
  });
  await check('Walk warrant, bribe and continue',async()=>{
    fresh();await scene('outerCourtyard',[535,195]);state.bag.downtownPass=1;state.story.heat=8;state.caps=140;
    walkCity('vcDowntown');pressCity(/120 caps/);
    return ACTIVE_ZONE_ID==='vcDowntown'&&state.story.heat===4&&state.caps===20;
  });
  await check('Medical pass alone cannot skip Stark',()=>{
    fresh();state.bag.vault8Pass=1;return !mapCity().includes('vcVault8')&&!travelToZone('vcVault8');
  });
  await check('Map lists the badge route with both passes',()=>{
    hide();state.bag.downtownPass=1;state.bag.pistol=1;state.caps=170;state.story.heat=9;return mapCity().includes('vcVault8');
  });
  await p.locator('[data-travel="vcVault8"]').click();
  await check('Map stops at Stark before the medical exception',()=>ACTIVE_ZONE_ID==='outerCourtyard' && modal.open && /Warrant/i.test(modal.innerText));
  await snap('warrant');
  await p.locator('.choices button',{hasText:'Submit to arrest'}).click();
  await check('Confiscation, arrest and save',()=>{
    pressCity(/Assess/);return state.story.imprisoned && state.story.passRevoked && !state.bag.downtownPass && !state.bag.pistol &&
      ACTIVE_ZONE_ID==='vcDowntown' && saveSlot21(3);
  });
  await check('Cell B save restoration and sealed map',async()=>{
    fresh();expectCity(loadSlot21(3),'load custody');await $('#plate').decode();
    for(let i=0;i<12;i++)renderScene16(.1);
    return ACTIVE_ZONE_ID==='vcDowntown' && state.story.imprisoned && !mapCity().length;
  });
  await snap('detention');
  await check('No walking, district interaction or travel escape',()=>{
    hide();navigate(nearest(845,765));runZoneAction('vcDowntown','maintenanceDoor');
    return !player.moving && !modal.open && Object.keys(SERVANTS_ZONES).every(id=>!travelToZone(id));
  });
  await check('Reach officer across field, bribe, return home, no new pass',()=>{
    triggerZoneActorClick('correctionsGuard');
    pressCity(/hundred caps/);pressCity(/Step out/);
    return !state.story.imprisoned && state.story.joraFreed && state.story.correctionsArmoryOpen &&
      state.caps===70 && goCity('processingGate')==='processingGate' && !travelToZone('vcDowntown');
  });
  await check('A legacy map escape in custody restores at the live relay',()=>{
    const old=readSlot21(3);
    old.zoneId='processingGate';old.player.x=740;old.player.y=625;
    localStorage.setItem(SAVE_PREFIX21+4,JSON.stringify(old));
    expectCity(loadSlot21(4)&&ACTIVE_ZONE_ID==='vcDowntown'&&state.story.imprisoned&&state.correctionsStock.pistol,'old custody');
    expectCity(Math.hypot(player.x-745,player.y-420)<96,'booking desk');
    runZoneAction('vcDowntown','forceFieldEmitter');
    return modal.open&&/jailbreak/i.test(modal.innerText);
  });
  await check('Jailbreak and Della',()=>{
    loadSlot21(3);runZoneAction('vcDowntown','forceFieldEmitter');pressCity(/jailbreak/);
    return inBattle()&&state.story.joraFreed&&!state.story.imprisoned&&state.story.correctionsArmoryOpen;
  });
  await check('Bad forgery triggers detention',()=>{
    fresh();goCity('outerCourtyard');state.bag.skeevBadPass=1;
    runZoneAction('outerCourtyard','innerGateGuard');pressCity(/Old Skeev/);pressCity(/Submit to arrest/);
    return state.story.imprisoned&&!state.bag.skeevBadPass;
  });
  await check('All 13 default and 10 walk arrivals remain stable past cooldown',()=>{
    const arrivals=[];
    for(const [z,data] of Object.entries(SERVANTS_ZONES)){
      for(const ex of [{to:z},...(data.exits||[]).filter(e=>e.to)]){
        fresh();Object.assign(state.story,{downtownCleared:true,tunnelsDiscovered:true,cisternDiscovered:true,ridgeDiscovered:true,annexAccess:true,vault8Access:true});
        expectCity(travelToZone(ex.to,ex.spawn),'arrival '+ex.to);
        for(let i=0;i<50;i++)advance(.05);
        expectCity(ACTIVE_ZONE_ID===ex.to&&!modal.open,'unstable arrival '+z+' to '+ex.to);
        arrivals.push([z,ex.to,player.x,player.y]);
      }
    }
    return arrivals.length===23&&arrivals;
  });
  await check('Old Downtown exit save stays put, then can walk out again',()=>{
    fresh();state.story.downtownCleared=true;
    travelToZone('vcDowntown',[380,965]);
    expectCity(saveSlot21(2)&&loadSlot21(2),'legacy save');
    for(let i=0;i<50;i++)advance(.05);
    expectCity(ACTIVE_ZONE_ID==='vcDowntown'&&player.x===369&&player.y===978,'legacy position');
    navigate(nearest(453,914));
    for(let i=0;i<80&&player.moving;i++)advance(.05);
    walkCity('outerCourtyard');
    return ACTIVE_ZONE_ID==='outerCourtyard';
  });
  await check('Ridge and Cistern require actual discovery, then persist on the map',()=>{
    fresh();
    expectCity(!travelToZone('vcPerimeterRidge')&&!travelToZone('vcOverflowCistern'),'uncharted landmarks');
    goCity('outerCourtyard');runZoneAction(ACTIVE_ZONE_ID,'ridgeTrailProp');pressCity(/Follow the ridge/);
    expectCity(ACTIVE_ZONE_ID==='vcPerimeterRidge','ridge trail');
    runZoneAction(ACTIVE_ZONE_ID,'ridgeExitTrail');
    goCity('stacksTenements');runZoneAction(ACTIVE_ZONE_ID,'cellarHatch');pressCity(/Climb down/);
    expectCity(!mapCity().includes('vcOverflowCistern'),'bulkhead not visited');hide();
    runZoneAction(ACTIVE_ZONE_ID,'cisternDoor');pressCity(/Unlatch/);
    expectCity(ACTIVE_ZONE_ID==='vcOverflowCistern'&&saveSlot21(2)&&loadSlot21(2),'cistern');
    runZoneAction(ACTIVE_ZONE_ID,'cisternExitDoor');
    return ACTIVE_ZONE_ID==='maintenanceTunnels'&&goCity('vcPerimeterRidge')==='vcPerimeterRidge'&&goCity('vcOverflowCistern')==='vcOverflowCistern';
  });
  await check('Cistern scuttle, hover outline, strike and venom use the creature route',async()=>{
    fresh();await scene('vcOverflowCistern',[465,755]);
    const e=getNpcCombatant('cisternScorp1'), c=state.combat;
    const play=audio.play, random=Math.random, blit=ctx.drawImage, sounds=[];
    let outlines=0;
    try{
      audio.play=id=>sounds.push(id);
      ctx.drawImage=function(img,...args){
        if(img===art.rad&&ctx.shadowBlur>0)outlines++;
        return blit.call(this,img,...args);
      };
      e.hostile=true;startCombat(false,e);
      Object.assign(c,{attacks:0,enemyAP:8,turn:'enemy',enemyQueue:[e],activeEnemy:e});
      npcEnemyAction(e);
      expectCity(c.action?.kind==='npcMove'&&sounds.includes('scuttle'),'scuttle');
      battleTick(.12);
      drawHumanCombatant(e,e.x,e.y,armorSize,true);
      expectCity(e.movingPose>0&&outlines===4,'moving hover');
      const goal=c.action.to;
      Object.assign(player,{cell:goal.near[0],x:goal.near[0].x,y:goal.near[0].y});
      Math.random=()=>.12;battleTick(.17);
      expectCity(e.movingPose&&c.action?.span===.30&&!e.attackPose,'still scuttling');
      battleTick(.011);
      expectCity(!e.movingPose&&e.attackPose&&c.action?.radSting&&sounds.includes('sting'),'strike');
      c.action.pending={hit:true,damage:2};Math.random=()=>.98;
      battleTick(.24);
      expectCity(c.action.wind===.26&&!state.poison&&!sounds.includes('poison'),'pre-contact');
      battleTick(.021);
      return state.poison===2&&sounds.includes('poison');
    }finally{audio.play=play;Math.random=random;ctx.drawImage=blit}
  });
  await check('Night map travel stops at Stark, with an exemption for Citizens',()=>{
    fresh();state.bag.downtownPass=1;state.clockMin=21*60;
    goCity('vcCouncil');expectCity(ACTIVE_ZONE_ID==='outerCourtyard'&&modal.open&&/Ordinance 12/.test(modal.innerText),'curfew');
    pressCity(/Stay in the Outer/);state.story.vault8ComputerHacked=true;
    return goCity('vcCouncil')==='vcCouncil';
  });
  await check('Guard outcomes are independent',()=>{
    fresh();getNpcCombatant('innerGateGuard','outerCourtyard').dead=true;
    state.story.heat=9;expectCity(travelToZone('vcDowntown')&&!travelToZone('vcVault8'),'Stark');
    getNpcCombatant('vault8Guard','vcDowntown').dead=true;
    return travelToZone('vcVault8')&&travelToZone('processingGate');
  });
  await check('Guard death opens the Annex and a loud exit still triggers Vance when alive',()=>{
    fresh();getNpcCombatant('keeper','processingGate').dead=true;
    inspectHatch();expectCity(state.room,'keeper down');
    fresh();state.story.annexAccess=true;inspectHatch();state.story.annexLoudBreak=true;
    return goCity('outerCourtyard')==='processingGate'&&state.story.vanceConfrontedLoud&&modal.open;
  });
  await check('Re-entry from the Courtyard records the tag',()=>{
    fresh();goCity('outerCourtyard');goCity('processingGate');
    return JSON.stringify(state.history).includes('accounted for');
  });
  await check('Live Citizen-Exempt registry override',()=>{
    fresh();state.story.vault8ComputerHacked=true;
    return goCity('vcVault8')==='vcVault8'&&goCity('vcCouncil')==='vcCouncil';
  });
  await check('Thirteen zone round trips without replaying admission on load',()=>{
    fresh();state.bag.downtownPass=state.bag.vault8Pass=state.bag.annexCard=1;state.story.tunnelsDiscovered=state.story.ridgeDiscovered=state.story.cisternDiscovered=true;
    const passed=[];
    for(const id of Object.keys(SERVANTS_ZONES)){
      if(id!==ACTIVE_ZONE_ID)expectCity(goCity(id)===id,'zone '+id);
      state.story.heat=9;
      expectCity(saveSlot21(1)&&loadSlot21(1)&&ACTIVE_ZONE_ID===id&&!modal.open&&activeGrid().includes(player.cell),'restore '+id);
      state.story.heat=1;passed.push(id);
    }
    return passed.length===13 && passed;
  });
}
async function footage({p,ev},roles){
  const {spawn}=require('node:child_process'),{once}=require('node:events');
  const stage=[[768,514],[832,640],[675,585],[1300,550]];
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','20','-i','-','-an','-vf','scale=1248:728:flags=lanczos','-threads','3','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'cast.mp4')],{stdio:['pipe','ignore','inherit']});
  const finish=once(ff,'close');let frames=0;
  async function capture(n=1){
    const shot=await p.screenshot({type:'jpeg',quality:92});
    for(let i=0;i<n;i++){
      if(!ff.stdin.write(shot))await once(ff.stdin,'drain');
      frames++;
    }
  }
  try {
    for(const i of [3,0,1,2]){
      const [zone,id,skin,name]=roles[i];
      await p.mouse.move(2,2);
      const pathLength=await ev(async ([z,id,spot])=>{
        fresh();
        await scene(z,spot);
        const a=SERVANTS_ZONES[z].zoneActors.find(a=>a.id===id);
        const dest=nearest(...a.anchor);
        const path=accessiblePath(player.cell,dest);
        if(!path.length)throw Error('approach blocked '+id);
        window.castApproach=dest;
        now=20;
        return path.length;
      },[zone,id,stage[i]]);
      console.log('approach',id,pathLength);
      await capture(7);
      await ev(()=>navigate(castApproach));
      let idle=0;
      for(let step=0;step<104&&idle<13;step++){
        const walking=await ev(()=>{
          now+=.05;advance(.05);battleTick(.05);tickFloats16(.05);renderScene16(.05);
          return player.moving;
        });
        if(!walking)idle++;
        await capture();
      }
      await ev(id=>expectCity(player.cell===castApproach&&!modal.open,'approach '+id),id);
      const mark=p.locator('[data-zone-prop="'+id+'"]');
      await mark.hover({timeout:3500});
      await ev(()=>renderScene16(.05));await capture(8);
      await mark.click({timeout:3500});
      await ev(id=>{
        expectCity(!modal.open && floats16.some(f=>f.kind==='bark' && f.who.id===id),'reply '+id);
        tickFloats16(.1);renderScene16(.05);
      },id);
      await capture(35);
      if(id==='vexStacks'){
        await ev(()=>{state.story.manifoldStatus='sabotaged'});
        await mark.click({timeout:3500});
        await ev(()=>expectCity(modal.open&&$('.th-stage .th-world'),'relay'));
        await p.waitForTimeout(140);await capture(37);
      }
    }
  } finally {
    ff.stdin.end();
    const [status]=await finish;
    if(status)throw Error('ffmpeg '+status);
    console.log('footage frames',frames);
  }
}
