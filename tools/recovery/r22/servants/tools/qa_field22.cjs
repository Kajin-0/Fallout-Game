'use strict';
// Exercise the same enemy controller and draw path as the normal field.
// A fresh file context allows repeatable story conditions at each station.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('../../build22/browser.cjs');
function fieldTest(previous){
 const fail=(ok,...note)=>{if(!ok)throw Error(note.join(' '))};
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:next(f);
 restart();
 const result={zones:{},armed:0,armedWithoutBank:[],views:0,melee:0,missingBanks:[],stations:{},adjacent:0};
 const cast=castFrame;
 let route=null;
 castFrame=(...a)=>{
   const [g,skin,row,pose,x,y,h,id]=a;
   if(g===ctx)route=[skin,row,pose,id||''];
   return cast(...a);
 };
 // Record world speed separately from the number of columns per bank.
 const cases=[walker19,crew.find(t=>t.id==='clerk')];
 Object.assign(player,{x:64,y:250});
 for(const t of cases){
    const yard=t===walker19;
    Object.assign(t,{dir:1,x:t.lo,phase:0,stride:0,wait:0,pause:0});
    const poses=[],distances=[];
    for(let j=0;j<63;j++){
       workShift(.01);
       if(poses.at(-1)!==t.pose){poses.push(t.pose);distances.push(+((t.x-t.lo).toFixed(4)))}
    }
    const id=yard?'walker21':t.id;
    result.stations[id]={skin:t.skin,poses,distances,scale:t.scale,size:armorSize};
    if(!previous){
      fail(poses.length>=8,id,'stalled',poses);
      if(yard)fail(poses.includes(16)&&poses[0]===1,id,'incomplete left-right cycle',poses);
      const px=t.scale*127.5*armorSize/232.5;
      for(let i=0;i<poses.length;i++){
         const u=distances[i]/px,arc=walkArc22[t.skin].free;
         const k=poses[i]-1,drift=u-arc[k]-arc[16]*Math.round((u-arc[k])/arc[16]);
         fail(Math.abs(drift)<.095,id,poses[i],u,drift);
      }
    }
 }
 restart();
 Appearance.apply('A');
 const gate=['keeper','cook','fitter','clerk','walker21'];
 for(const [zone,z]of Object.entries(SERVANTS_ZONES)){
   state.clockMin=720;state.story.heat=5;state.story.loyaltyTestDone=false;
   state.story.joraFreed=zone==='stacksTenements';
   travelToZone(zone);
   const list=zone==='processingGate'?gate:(z.zoneActors||[]).map(t=>t.id);
   const rows=result.zones[zone]={};
   for(const id of list){
      const e=getNpcCombatant(id,zone),src=getNpcSource(id,zone);
      fail(e&&src&&e.skin===src.skin&&e.appearance===src.appearance,'actor',zone,id,e?.appearance,src?.appearance);
      const weapon=NPC_COMBAT_SPECS[id]?.weapon;
      fail((e.weapon||null)===(weapon||null),'equipment',zone,id);
      const {skin,scale,appearance}=e,bank=!!humanFrames[skin];
      const entry=rows[id]={skin,scale,appearance,weapon:weapon||null,bank};
      if(!bank){
        result.missingBanks.push(id);
        if(weapon)result.armedWithoutBank.push(id);
        fail(previous||!weapon&&['Skirt','Vest'].includes(skin),'armed actor without bank',id);
        continue;
      }
      const c=state.combat;
      const render=(t,hover=false)=>{
          route=null;
          drawHumanCombatant(t,304,370,armorSize*scale,hover,false);
          fail(route&&route[0]===skin&&route[1]===t.dir&&route[3]===appearance,'identity leak',zone,id,route);
          result.views++;
          return route[2];
      };
      const player0={x:player.x,y:player.y,cell:player.cell};
      // Give each actual NPC a close adjacent opponent in clear line of
      // sight. Let the controller select and pay for its own attack.
      const cellsNear=activeGrid().filter(cell=>dist(cell.x-e.x,cell.y-e.y)<=144&&!isLosBlocked(e.x,e.y-36,cell.x,cell.y-40));
      const pt=cellsNear.find(c=>dist(c.x-e.x,c.y-e.y)>24)||cellsNear[0];
      if(pt){Object.assign(player,{x:pt.x,y:pt.y,cell:pt});result.adjacent++}
      else Object.assign(player,{x:e.x,y:e.y,cell:activeNearest(e.x,e.y)});
      Object.assign(c,{active:true,enemyQueue:[e],activeEnemy:e,turn:'enemy',enemyAP:8,action:null,attacks:0});
      npcEnemyAction(e);
      const a=c.action;
      fail(a?.attacker===e&&a.kind===(weapon?'npcShoot':'npcPunch'),'action',id,a?.kind);
      fail(c.enemyAP===(weapon?3:5),'AP',id,c.enemyAP);
      if(weapon)result.armed++;else result.melee++;
      const display=weapon?maleMotion.family(weapon):'punch';
      entry.visual=display;
      const sequence=[];
      for(let j=0;j<a.span*1000;j+=10){
          a.t=j*.001;const key=render(e);
          if(key!==sequence.at(-1))sequence.push(key);
      }
      entry.sequence=sequence;
      if(!previous){
          fail(sequence.length>=7,'frozen attack',id,sequence);
          if(weapon)fail(sequence.every(k=>k.startsWith(display+'/')),'wrong weapon',id,sequence);
          const original=e.dir;
          for(let dir=0;dir<6;dir++){
             e.dir=dir;
             for(const dt of [0,.011,.034,.061,.074]){
                a.t=a.impactFrame=a.wind+dt;
                const key=render(e);
                fail(key===(weapon?maleMotion.npcShot(weapon):113),'missing impact',id,dt,key);
                if(weapon){
                  const [x,y]=maleMotion.npcMuzzle(e,weapon),[k,i]=key.split(':');
                  const r=humanFrames[skin][k][i][dir],s=armorSize*scale/232.5;
                  fail(Math.hypot(x-e.x-s*r[7],y-e.y-s*r[8])<1e-5,'muzzle',id,key);
                }
             }
             const fallen={...e,dead:true,attackPose:null,fallT:1};
             fail(render(fallen)==='body/Supine:0','body',id);
             const mobile={...e,attackPose:null,movingPose:maleMotion.npcStep(e,51)};
             fail(render(mobile)===mobile.movingPose,'walk',id);
             fail(render({...mobile,hitT:.16})===201,'reaction',id);
          }
          e.dir=original;
      }
      Object.assign(c,{active:false,enemyQueue:[],activeEnemy:null,turn:'free',action:null,attacks:0});
      e.attackPose=null;
      Object.assign(player,player0);
   }
 }
 fail(Object.keys(result.zones).length===8,'zones');
 fail(Object.values(result.zones).flatMap(z=>Object.keys(z)).length===Object.keys(NPC_COMBAT_SPECS).length,'missing role');
 return result;
}
const [file,folder,...flags]=process.argv.slice(2);
fs.mkdirSync(folder,{recursive:true});
run(file,folder,async({ev})=>{
  const previous=flags.includes('--parent'),result=await ev(fieldTest,previous);
  fs.writeFileSync(path.join(folder,'roles.json'),JSON.stringify(result,null,1)+'\n');
  if(!previous)assert.deepEqual(result.armedWithoutBank,[]);
  console.log('PASS',Object.keys(result.zones).length,'zones',result.armed,'armed',result.melee,'unarmed',result.views,'draws',result.adjacent,'adjacent');
}).catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
