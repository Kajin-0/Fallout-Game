'use strict';
// Two explicit NPC targets in one battle. No spawned copies or damage stubs.
// Exercise the current private bank through the soundscape in an offline context.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('../../build22/browser.cjs');
const [file,folder]=process.argv.slice(2);
fs.mkdirSync(folder,{recursive:true});
function simultaneous(){
  const check=(ok,...args)=>{if(!ok)throw Error(args.join(' '))};
  restart();
  const playerAt=nearest(1020,560);
  Object.assign(player,{cell:playerAt,x:playerAt.x,y:playerAt.y});
  state.bag.pistol=1;
  state.bag.ammo=48;
  state.profile.skills={...state.profile.skills,smallGuns:120};
  equip(state,'pistol',0);
  state.active=0;
  load18(null,'pistol');
  const mag=weaponState('pistol'),c=state.combat;
  mag.gunMode=0;
  renderSlot();
  const units=['keeper','walker21'].map(id=>getNpcCombatant(id,'processingGate'));
  const health=()=>[...units,c.foe].map(t=>t.hp);
  const attacks=[],responses=[],pending=new Set();
  const began=mag.rounds;
  const rand=Math.random;
  Math.random=()=>.35;
  try {
    for(const [i,t] of units.entries()){
      const was=health(),rounds=mag.rounds;
      check(canManage(),'controls',i);
      attackTarget(false,t);
      const a=c.action;
      check(a&&a.target===t&&a.kind==='pistol'&&c.target===t,'explicit target',i,t.x,t.y,a?.kind,c.ap);
      for(let j=0;j<60&&c.action===a;j++)battleTick(.025);
      const after=health(),damage=was[i]-t.hp;
      check(a.contact&&a.result.hit&&a.result.damage===damage&&damage>0,'impact',i,JSON.stringify(a.result));
      check(t.hp>0&&t.hostile&&rounds-mag.rounds===1,'target engagement',i);
      check(was[1-i]===after[1-i]&&was[2]===after[2],'damage escaped',i,was,after);
      const active=getLivingHostiles().map(t=>t.id);
      check(active.length===i+1&&active.includes(t.id),'hostility',active);
      attacks.push({id:t.id,was,after,damage,active,rounds:mag.rounds,ap:c.ap});
      if(i===0){endCombat();check(c.active,'ended while hostile')}
    }
    if(c.turn==='player')endTurn();
    const queue=c.enemyQueue.map(t=>t.id);
    check(queue.length===2&&new Set(queue).size===2,'enemy queue',queue);
    const before=state.hp;
    for(let n=0;n<500&&c.turn==='enemy';n++){
      const a=c.action;
      battleTick(.047);
      if(a?.attacker&&a.contact&&!pending.has(a)){
        pending.add(a);
        check(units.includes(a.attacker)&&a.kind==='npcShoot','response',a.kind);
        responses.push({id:a.attacker.id,weapon:a.weapon,contact:+a.t.toFixed(3),damage:a.result.damage});
      }
    }
    check(c.turn==='player'&&c.round===2&&state.hp>0,'round',c.round,c.turn,state.hp);
    check(queue.every(id=>responses.some(v=>v.id===id)),'responses',JSON.stringify(responses));
    check(before-state.hp===responses.reduce((s,v)=>s+v.damage,0),'hp ledger');
    check(began-mag.rounds===2&&c.ap===Rules.maxAP,'cost and refresh');
    endCombat();
    check(inBattle(),'both still active');
    return {attacks,queue,responses,before,hp:state.hp,round:c.round,ap:c.ap};
  } finally {Math.random=rand}
}
async function listen(){
  const start=AudioBufferSourceNode.prototype.start;
  window._tracks22=[];
  AudioBufferSourceNode.prototype.start=function(...args){
    const val=start.apply(this,args);
    if(this.loop&&this.buffer?.duration>45)window._tracks22.push(this);
    return val;
  };
  startAudio();
  await Promise.all([loadBakedSfx25(),loadBakedExtras32()]);
  const result={};
  for(const [source,bank,tag] of [[window.LAST_DRAW_BAKED_SFX,audio.bank.clips,'base'],[window.LAST_DRAW_BAKED_EXTRAS32,audio.bank.extras32,'extras']]){
    const row=result[tag]={};
    for(const id of Object.keys(source||{})){
      const entry=bank?.get(id);
      if(!entry?.channels?.length)throw Error('undecoded '+tag+' '+id);
      let peak=0;
      for(const samples of entry.channels)for(const v of samples)peak=Math.max(peak,Math.abs(v));
      const n=entry.channels[0].length;
      if(!Number.isFinite(peak)||!(peak>.0001&&n>64&&entry.rate>0))throw Error('empty '+id);
      row[id]=[entry.rate,n,entry.channels.length,+peak.toFixed(5)];
    }
  }
  return result;
}
run(file,folder,async({p,ev})=>{
  const bank=await ev(listen);
  const count=Object.values(bank).reduce((s,row)=>s+Object.keys(row).length,0);
  assert.equal(count,75);
  await p.waitForFunction(()=>audio.trackReady&&_tracks22.length,{},{timeout:14000});
  const music=await ev(()=>{
    const a=_tracks22[0],b=a.buffer;
    return {running:a.context.state,loop:a.loop,start:a.loopStart,end:a.loopEnd,rate:b.sampleRate,seconds:b.duration,at:a.context.currentTime,mp3:LAST_DRAW_MUSIC.startsWith('data:audio/mpeg;base64,')};
  });
  assert.ok(music.mp3&&music.running==='running'&&music.loop&&music.start>=2&&music.end>45&&music.end<=music.seconds);
  const encounter=await ev(simultaneous);
  assert.ok(await ev(t=>audio.ctx.currentTime>t&&audio.enabled&&audio.trackReady,music.at));
  fs.writeFileSync(path.join(folder,'encounter.json'),JSON.stringify({encounter,music,count,bank},null,1)+'\n');
  console.log('PASS',count,'cues, loop',music.start,music.end,JSON.stringify(encounter));
}).catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
