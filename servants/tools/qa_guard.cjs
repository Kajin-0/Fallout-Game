'use strict';
// Matched exchanges with the rules of the supplied local game. No AI or path odds.
const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
const {resolve}=require('path');

async function compare(file) {
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files']});
  try {
    const p=await browser.newPage({offline:true});
    p.on('pageerror',e=>console.error(e.message.slice(0,170)));
    await p.goto(pathToFileURL(resolve(file)).href);
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);
    return await p.evaluate(()=>{
      restart();hide();
      const t=getNpcCombatant('keeper','processingGate');
      Object.assign(player,{x:t.x-3*84,y:t.y});
      const n=1000;
      const scenarios=[];
      for(const [id,armor,skill,initial,reserve] of [
        ['pistol','jacket',85,6,8],['pistol','jacket',85,4,0],['pistol223','combat',110,5,5]
      ]){
        const profile={...state.profile,perception:6,strength:5,luck:5,criticalChance:5,skills:{smallGuns:skill}};
        const mode={...mode18(id,t),range:3};
        const defense=protection(state,armor);
        const result={id,armor,skill,initial,reserve,ammo:mode.ammoType,ac:defense.ac,
          chance:Rules.chance(mode,'torso',profile,t),n,won:0,dead:0,aliveUnresolved:0,heals:0,aliveAfterFour:0};
        for(let seed=1;seed<=n;seed++){
          let x=seed+104729;
          const rng=()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296);
          // Spread adjacent seeds before the first to-hit roll.
          for(let i=0;i<5;i++)rng();
          let hp=65,guard=t.hp,pack=initial,loose=reserve,stims=t.loot.shot||0;
          for(let r=1;r<=8;r++){
            let ap=10,stunned=false;
            while(ap>=mode.ap){
              if(!pack){
                if(!loose)break;
                pack=Math.min(loose,goods[id].weapon.capacity); loose-=pack;ap-=2;
                if(ap<mode.ap)break;
              }
              const hit=Rules.strike(mode,'torso',profile,rng,t);
              guard-=hit.damage;pack--;ap-=mode.ap;
              if(hit.effect==='stun')stunned=true;
              if(hit.fumble==='jam')pack=0;
              if(hit.fumble==='misfire'){ap=0;break;}
              if(guard<=0)break;
            }
            if(guard>0&&!stunned){
              let points=t.apMax;
              if(guard<=t.maxHP*.42&&stims){
                stims--;result.heals++;guard=Math.min(t.maxHP,guard+18);points-=2;
              }
              for(let shot=0;shot<2&&points>=5&&hp>0;shot++,points-=5)
                hp-=Rules.npcAttack(t,defense.ac+ap,defense,rng).damage;
            }
            if(r===4&&hp>0||r<4&&guard<=0)result.aliveAfterFour++;
            if(guard<=0||hp<=0)break;
          }
          if(guard<=0)result.won++;
          else if(hp<=0)result.dead++;
          else result.aliveUnresolved++;
        }
        scenarios.push(result);
      }
      return {hp:t.hp,ac:t.ac,dt:t.dt,dr:t.dr,skill:t.skill,weapon:t.weapon,ap:t.apMax,loot:t.loot,scenarios};
    });
  }finally{await browser.close();}
}
(async()=>{for(const file of process.argv.slice(2))console.log(JSON.stringify(await compare(file)))})()
.catch(e=>{console.error(e);process.exitCode=1});
