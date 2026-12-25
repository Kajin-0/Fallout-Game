'use strict';
// Local fixtures. Keep forced rolls and staging outside normal play.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.GATE_PROOF;
if(!out)throw Error('Set GATE_PROOF outside the checkout.');
fs.mkdirSync(out,{recursive:true});
require('../../build22/browser.cjs')(path.resolve(__dirname,'../index.html'),out,async({p,ev,snap})=>{
  p.setDefaultTimeout(16000);
  function check(label,result){
    console.log(result.pass?'PASS':'FAIL',label,JSON.stringify(result));
    assert(result.pass,label);
  }
  const look=id=>p.locator('[data-zone-prop="'+id+'"]').click();
  const capture=async name=>{await ev(()=>$('#plate').decode());await p.waitForTimeout(250);await snap(name)};
  check('Day and night approach routes',await ev(()=>{
    restart();hide();
    let routes=0,links=0;
    const bad=[];
    for(const day of [1,2]){
      Object.assign(state.story,{day,heat:day===2?4:0,joraFreed:day===2,bexCisternAlly:day===2});
      state.clockMin=day===1?600:1260;
      for(const z of Object.values(SERVANTS_ZONES).filter(z=>z.checkEdges)){
        travelToZone(z.id,null,true);
        const grid=activeGrid();
        for(const o of [...(z.zoneActors||[]),...Object.values(z.zoneProps||z.targets||z.fittings||{})]){
          if(!o.anchor||o.showWhen&&!o.showWhen()||o.hiddenWhen?.())continue;
          const d=activeNearest(...o.anchor);
          if(Math.hypot(d.x-o.anchor[0],d.y-o.anchor[1])>95||
              d!==player.cell&&!accessiblePath(player.cell,d).length)bad.push([day,z.id,o.id||o.name,d.x,d.y]);
          routes++;
        }
        for(const c of grid)for(const n of c.near){
          if(traceWall(c,n,z))bad.push([z.id,c.x,c.y]);
          links++;
        }
      }
    }
    return {pass:routes>100&&links>5000&&!bad.length,routes,links,bad};
  }));
  await ev(()=>{restart();hide();travelToZone('outerCourtyard',[1380,682]);setYardMode16('command',true)});
  check('Day one and off-map scorpion',await ev(()=>{
    runZoneAction('outerCourtyard','courtyardBountyBoard');
    const page=pane.innerText,open=page.includes('PERIMETER HAZARD')&&!/WAYBILL|CISTERN|Claim Contract/.test(page);
    hide();
    return {pass:open&&!document.querySelector('[data-zone-prop="packBrahmin"]'),open};
  }));
  await ev(()=>{state.story.day=2;refreshZoneMarkers()});
  await capture('life-freight');
  await look('packBrahmin');
  check('Tethered cow Look',await ev(()=>({pass:state.history.at(-1).includes('chews')&&!modal.open})));
  await ev(()=>{travelToZone('outerCourtyard',[1755,466]);setYardMode16('command',true)});
  await capture('life-tavern');
  await look('spittoonDoor');
  await p.waitForFunction(()=>ACTIVE_ZONE_ID==='vcSpittoon');
  await look('spittoonExitDoor');
  await p.waitForFunction(()=>ACTIVE_ZONE_ID==='outerCourtyard');
  check('Door and return',await ev(()=>({pass:player.x>1850&&player.y>=402,x:player.x,y:player.y})));
  await ev(()=>{state.story.downtownCleared=true;travelToZone('vcMaintenance')});
  await capture('life-tools');
  check('All workshop details and legacy cell',await ev(()=>{
    const before=JSON.stringify(state.bag),keys=[];
    for(const [id,o] of Object.entries(SERVANTS_ZONES.vcMaintenance.zoneProps)){
      if(!o.look)continue;
      const button=document.querySelector('[data-zone-prop="'+id+'"]'),b=button.getBoundingClientRect();
      if(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)!==button)throw Error('Covered '+id);
      button.click();
      if(state.history.at(-1)!==o.examine||modal.open)throw Error(id);
      keys.push(id);
    }
    const key=SAVE_PREFIX21+2;
    saveSlot21(2);
    const save=JSON.parse(localStorage.getItem(key));save.player.cellIdx=1;
    localStorage.setItem(key,JSON.stringify(save));
    const restored=loadSlot21(2)&&player.cell===nearest(save.player.x,save.player.y);
    return {pass:restored&&keys.length>=15&&before===JSON.stringify(state.bag),looks:keys.length,restored};
  }));
  check('Clinic lead, probate, resumed case and Level One',await ev(()=>{
    restart();hide();state.story.downtownCleared=true;travelToZone('vcDowntown');
    const s=state.story,scene=SERVANTS_ZONES.vcDowntown.zoneProps.probateCrimeScene;
    runZoneAction('vcDowntown','permitClerk');
    const early=!scene.showWhen()&&!pane.innerText.includes('Hand me the Auto-Doc');
    hide();travelToZone('outerCourtyard');runZoneAction('outerCourtyard','followersMedic');hide();
    travelToZone('vcDowntown');runZoneAction('vcDowntown','permitClerk');
    const after=pane.innerText.includes('Hand me the Auto-Doc');
    hide();s.murderStage=1;s.murderClues={knife:true};
    const kept=!!scene.showWhen()&&!travelToZone('vcVault8');
    hide();s.vault8Access=true;
    const pass=travelToZone('vcVault8');runZoneAction('vcVault8','citizenPhyllis');
    const one=pane.innerText.includes('Level One');
    hide();return {pass:early&&after&&kept&&pass&&one,early,after,kept,one};
  }));
  await capture('life-medical');
  check('Calm nest, legal support, cover at contact and XP once',await ev(()=>{
    const random=Math.random;
    try{
      const trials=[];
      for(const block of [true,false]){
        restart();hide();travelToZone('stacksTenements',[411,767],true);
        const v=getNpcCombatant('vexStacks'),r=getNpcCombatant('ragRat'),other=getNpcCombatant('scrapRat');
        const timid=getNpcCombatant('stServant2');
        const heat=state.story.heat,xp=state.xpEarned||0;
        Math.random=()=>.1;
        startCombat(false,r);provokeNpc(r);
        const c=state.combat;
        witnessImpact([r],player,true);witnessImpact([player],r,false);
        const calm=!getZoneHumanCombatants().some(n=>!n.isRat&&(n.shaken||n.hostile||n.reported));
        const step=!!timid.escape&&!timid.escape.path.length;
        const idle=!rats.support();
        other.hostile=false;r.hp=2;
        Object.assign(c,{turn:'enemy',enemyQueue:[r],activeEnemy:r,enemyAP:5,attacks:0});
        npcEnemyAction(r);
        const bite=c.action.kind==='npcPunch';
        for(let i=0;i<110&&c.action?.kind!=='ratStrike'&&c.turn==='enemy';i++)battleTick(.04);
        const ready=c.action?.kind==='ratStrike'&&r.hp===2&&cityCast.sample(v)[0]==='shoot';
        if(block)Object.assign(player,{x:(v.x+r.x)/2,y:(v.y+r.y)/2});
        for(let i=0;i<40&&c.turn==='enemy';i++)battleTick(.04);
        if(r.dead)defeatReward(r);
        const gain=(state.xpEarned||0)-xp;
        const legal=block?r.hp===2&&v.loot.ammo===3&&gain===0:
          r.dead&&!r.hostile&&v.loot.ammo===2&&gain===15&&!inBattle();
        trials.push({pass:calm&&step&&idle&&bite&&ready&&legal&&heat===state.story.heat,
          calm,step,idle,bite,ready,block,gain,rounds:v.loot.ammo,hp:r.hp});
      }
      return {pass:trials.every(t=>t.pass),trials};
    }finally{Math.random=random}
  }));
  check('Vex repositions along legal links and holds behind a bystander',await ev(()=>{
    restart();hide();travelToZone('stacksTenements',[369,671],true);
    const r=getNpcCombatant('ragRat'),v=getNpcCombatant('vexStacks'),c=state.combat;
    startCombat(false,r);provokeNpc(r);r.hp=1;
    c.turn='enemy';c.ratsActed=true;
    const ammo=v.loot.ammo;
    rats.support();
    let steps=0;
    for(let i=0;i<40&&c.action?.kind==='ratStep';i++){
      const a=c.action;
      if(!a.t){
        if(traceWall(v,a.to)||!freeGround(a.to,v)||localRange(v,a.to)>1.05)throw Error('Illegal assist step');
        steps++;
      }
      battleTick(.04);
    }
    return {pass:steps>0&&steps<=2&&c.action?.kind==='handoff'&&v.loot.ammo===ammo&&r.hp===1,steps};
  }));
  check('Trix covers a patrol, draws, fires once and reloads',await ev(()=>{
    restart();hide();state.story.conduitOpened=true;
    travelToZone('maintenanceTunnels',null,true);runZoneAction(ACTIVE_ZONE_ID,'tunnelRunner');
    const backup=[...document.querySelectorAll('.choices button')].find(b=>b.innerText.includes('North Overflow Cistern'));
    backup.click();hide();runZoneAction(ACTIVE_ZONE_ID,'tunnelRunner');
    const early=!pane.innerText.includes('join my party');
    hide();travelToZone('vcOverflowCistern',null,true);
    const b=getNpcCombatant('bexCistern'),t=getNpcCombatant('cisternScorp1'),c=state.combat;
    startCombat(false,t);provokeNpc(t);c.turn='enemy';state.story.bexRounds=1;
    const hp=t.hp,poses=new Set(),random=Math.random;
    try{
      Math.random=()=>.12;
      finishAllies();
      for(let i=0;i<40&&c.action?.kind==='bexFire';i++){
        poses.add(b.attackPose);battleTick(.04);renderScene16();
      }
      const wound=t.hp;
      const single=wound<hp&&state.story.bexRounds===0&&!b.attackPose&&state.story.bexServed;
      finishAllies();
      for(let i=0;i<40&&c.action?.kind==='bexFire';i++)battleTick(.04);
      const reload=state.story.bexRounds===goods.pistol.weapon.capacity&&wound===t.hp;
      leaveBattle('Test');travelToZone('maintenanceTunnels',null,true);runZoneAction(ACTIVE_ZONE_ID,'tunnelRunner');
      const offer=pane.innerText.includes('join my party');
      return {pass:early&&single&&reload&&offer&&poses.size===15,early,single,reload,offer,keys:poses.size};
    }finally{Math.random=random}
  }));
}).catch(e=>{console.error(e);process.exitCode=1});
