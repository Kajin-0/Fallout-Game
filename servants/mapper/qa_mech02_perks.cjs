'use strict'
// Compare each live effect with the same character without the rank.
// No saves are written. The remaining three road choices are exercised
// through departure, encounter selection and paid steps in test_mech02_exploration.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {entry}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,p,snap,pass}=ctx,d=await district(p,snap)
  await d.pick(/^Take /)
  await d.still()
  const result=await d.ev(()=>{
    const source=state,random=Math.random,errors=[],effects={}
    // Leave linked runtime objects alone. Each probe takes a new copy.
    const base={strength:6,perception:6,endurance:6,charisma:5,intelligence:6,agility:6,luck:5}
    const tags=['speech','repair','outdoorsman']
    function reset(perks){
      const skills=computeInitialSkills2274(base,tags,[])
      state={...source,profile:{...base,level:18,xp:153000,skillPoints:0,skills,tags,unarmed:skills.unarmed,pendingPerks:1},
        traits:[],baseStrength:6,history:[],armor:null,bag:{},perks,gameDifficulty:1,
        clockMin:2160,hp:41,maxHP:80,levelUps:0,xpEarned:0,sneak:false,ac:6,dt:0,dr:0,
        combat:{...source.combat,foe:{...source.combat.foe,hp:23},active:false,guard:0,modes:[0,0]},
        story:{...source.story,karma:0,rep:{}},hands:[null,null],active:0}
      Math.random=random
    }
    const check=(id,expected,fn)=>{
      const def=PERKS2274.find(p=>p.id===id)
      const observed=effects[id]=[]
      if(!def||expected.length!==def.maxRank+1)errors.push(id+' rank count')
      for(let i=0;i<expected.length;i++){
        reset(Array(i).fill(id))
        try{
          const value=fn(i)
          observed.push(value)
          if(JSON.stringify(value)!==JSON.stringify(expected[i]))
            errors.push(id+' '+i+' expected '+JSON.stringify(expected[i])+' got '+JSON.stringify(value))
        }catch(e){errors.push(id+' '+i+' '+String(e.stack).slice(0,300))}
        finally{Math.random=random}
      }
    }
    function skill(id,raw){
      state.profile.skills[id]=raw
      if(id==='unarmed')state.profile.unarmed=raw
    }
    const opponent=()=>({x:player.x+8,y:player.y,isNpc:true,ac:0,dt:0,dr:0,lightIntensity:65536,
      id:'observer',hp:50,zoneId:ACTIVE_ZONE_ID,dir:toward(8,0)})
    const hit=(weapon,range=10)=>{
      skill('smallGuns',70)
      const t=opponent(),trace=[]
      rangedChance21({...mode18(weapon,t),skill:'smallGuns',range,ammoType:null},'body',state.profile,{},t,trace)
      return Object.fromEntries(trace.map(({key,delta})=>[key,delta]))
    }
    const damage=(id='punch',energy='normal',t=opponent())=>
      applyAmmoAndTraitsDamage21({id,energy},10,0,false,state.profile,t)
    const crit=(ranged,sequence)=>{
      const rolls=sequence.slice()
      return attackRoll2274({attacker:state,target:opponent(),accuracy:70,ranged,criticalChance:0},()=>rolls.shift()??0)
    }
    try{
      check('awareness',[false,true],()=>{
        examineTarget16('enemy')
        return state.history.at(-1).includes('HP 23/')
      })
      check('quickPockets',[4,2],()=>Rules.price('inventory'))
      check('toughness',[0,10,20,30],()=>protection(state).dr)
      check('ghost',[[60,60],[60,80]],()=>{
        const old=player.lightIntensity
        skill('sneak',60)
        try{return [45875,45876].map(value=>{player.lightIntensity=value;return skillVal16('sneak')})}
        finally{if(old==null)delete player.lightIntensity;else player.lightIntensity=old}
      })
      check('smoothTalker',[6,7,8,9],()=>dialogueStat2274('intelligence'))
      check('educated',[17,19,21,23],()=>{awardXP21(18000);return state.profile.skillPoints})
      check('strongBack',[175,225,275,325],()=>carryWeight21())
      check('earlierSequence',[12,14,16,18],()=>playerSequence16())
      check('healer',[[1,5],[5,15],[9,25]],()=>[0,.9999].map(roll=>{
        state.hp=5
        state.treatmentHistory={}
        skill('firstAid',150)
        const v=treatPatient2274('firstAid',state,null,()=>roll)
        return v?.healed??state.hp-5
      }))
      check('empathy',[null,'Approval'],()=>{
        speakFieldHead2274('Field','Trial','Ready?',[['Yes',hide,'good']],{id:'trial',skin:'Vault'})
        const answer=pane.querySelector('button[aria-description]')?.getAttribute('aria-description')??null
        hide()
        return answer
      })
      check('actionBoy',[8,9,10],()=>effectiveMaxAP2274())
      check('lifegiver',[85,89,93],()=>{awardXP21(18000);return state.maxHP})
      check('moreCriticals',[5,10,15,20],()=>skillCritical2274())
      check('dodger',[6,11],()=>protection(state).ac)
      check('sharpshooter',[-8,8],()=>hit('pistol').range)
      check('weaponHandling',[-60,0],()=>{
        state.profile.strength=state.baseStrength=goods.huntingRifle.minST-3
        return hit('huntingRifle').strength
      })
      check('masterTrader',[25000,18750],()=>{
        skill('barter',0)
        return merchantBuyPrice21('power',40,'trial')
      })
      check('betterCriticals',[1,2],()=>crit(false,[0,0,.16]).tier)
      check('bonusRof',[5,4],()=>mode18('pistol',opponent()).ap)
      check('bonusHth',[[4,3],[3,2]],()=>[mode18('spear',opponent()).ap,Unarmed.modes('punch',state.profile)[0].ap])
      check('bonusHthDmg',[10,12,14,16],()=>damage())
      check('bonusRangedDmg',[10,12,14],()=>damage('pistol'))
      check('fasterHealing',[2,4,6,8],()=>healingRate2274())
      check('quickRecovery',[3,1],()=>standCost2274(8,hasPerk2274('quickRecovery')))
      check('stonewall',[[4,4],[0,2]],()=>[.49,.5].map(roll=>
        forceDistance2274(40,null,player,true,hasPerk2274('stonewall'),()=>roll)))
      check('nightVision',[16384,29491],()=>targetLight2274({lightIntensity:16384}))
      check('cautiousNature',[false,true],()=>{
        skill('traps',40)
        const p=player.cell.near[0]
        const trap={...p,cell:p,zoneId:ACTIVE_ZONE_ID,hidden:true,armed:true,playerPlanted:true}
        state.traps=[trap]
        Math.random=()=>.55
        checkTrapTrigger2274(player)
        return !!trap.spotted
      })
      check('comprehension',[37,40],()=>{
        state.bag.bookScience=1
        skill('science',30)
        useItem('bookScience')
        return skillVal16('science')
      })
      check('swiftLearner',[100,105,110,115],()=>{awardXP21(100);return state.xpEarned})
      check('silentRunning',[false,true],()=>{state.sneak=true;wantsRun16(true);return !!state.sneak})
      check('radResistance',[12,27,42],()=>radResist2274())
      check('snakeater',[30,55,80],()=>poisonResist2274())
      check('magneticPersonality',[2,3],()=>partyLimit2274())
      check('packRat',[175,225],()=>carryWeight21())
      check('pyromaniac',[10,15],()=>damage('pistol','fire'))
      check('demolitionExpert',[10,20],()=>damage('spear','explode'))
      check('lightStep',[false,true],()=>{
        const trap={x:player.x,y:player.y,cell:player.cell,zoneId:ACTIVE_ZONE_ID,armed:true,
          id:'dynamite',item:'dynamite',min:1,max:1}
        state.traps=[trap]
        Math.random=()=>.1
        checkTrapTrigger2274(player)
        return trap.armed
      })
      check('livingAnatomy',[[10,10],[15,10]],()=>[damage(),damage('punch','normal',{...opponent(),robot:true,skin:'Robot'})])
      check('hthEvade',[[3,3],[14,3]],()=>{
        skill('unarmed',96)
        return [null,'pistol'].map(hand=>turnGuard2274(3,[null,hand],hasPerk2274('hthEvade')))
      })
      check('pickpocket',[-4*(window.SERVANTS_SIZES.shot??1)-28,-3],()=>{
        const t=opponent()
        t.dir=(t.dir+3)%6
        return pocketRoll2274(t,'shot',3,()=>.99).mod
      })
      check('silentDeath',[[10,10],[20,10]],()=>{
        skill('unarmed',96)
        state.sneak=state.sneakSuccess=true
        const t=opponent()
        return [0,3].map(offset=>{
          t.dir=(toward(8,0)+offset)%6
          const rng=[0,.99,.01]
          return Rules.strike({id:'punch',minDamage:10,maxDamage:10},'body',state.profile,()=>rng.shift()??.5,t).damage
        })
      })
      check('sniper',[[false,false],[true,false]],()=>[.49,.5].map(n=>crit(true,[0,.99,n]).critical))
      check('slayer',[false,true],()=>crit(false,[0,.99]).critical)
      check('presence',[0,10,20,30],()=>getNpcReaction2274('stranger'))
      check('cultOfPersonality',[-20,10],()=>{
        state.story.karma=-50
        state.npcReaction={stranger:-5}
        return getNpcReaction2274('stranger')
      })
      check('karmaBeacon',[0,10],()=>{state.story.karma=25;return getNpcReaction2274('stranger')})
      check('adrenalineRush',[[6,6],[7,6]],()=>[39,40].map(hp=>{state.hp=hp;return effectiveStat2274('strength')}))
      check('heaveHo',[12,18,24,30],()=>throwRange2274(33,4))
      check('fortuneFinder',[[22,22],[44,22]],()=>['mapper-trail-range-flat','vcDowntown'].map(zone=>encounterCaps2274(zone,22)))
      for(const [stat,id,skillId,delta] of [
        ['strength','gainStrength','meleeWeapons',2],['perception','gainPerception','firstAid',2],
        ['endurance','gainEndurance','outdoorsman',2],['charisma','gainCharisma','speech',5],
        ['intelligence','gainIntelligence','science',4],['agility','gainAgility','smallGuns',4],
        ['luck','gainLuck','gambling',5]
      ])check(id,[[0,0],[1,delta]],()=>[effectiveStat2274(stat)-base[stat],skillVal16(skillId)-state.profile.skills[skillId]])
      for(const [id,keys,bonus] of [
        ['mrFixit','repair science',10],['medic','firstAid doctor',10],['masterThief','steal lockpick',15],
        ['speaker','speech',20],['gambler','gambling',20],['harmless','steal',20],
        ['negotiator','speech barter',10],['salesman','barter',20],['thief','sneak steal lockpick traps',10],
        ['ranger','outdoorsman',15],['survivalist','outdoorsman',25]
      ]){
        const list=keys.split(' ')
        check(id,[list.map(()=>0),list.map(()=>bonus)],()=>list.map(key=>skillVal16(key)-state.profile.skills[key]))
      }
      check('hereAndNow',[18,19],rank=>{
        state.perks=[]
        if(rank)applyPerkSelection2274('hereAndNow')
        return state.profile.level
      })
      check('tagPerk',[29,34],rank=>{
        state.perks=[]
        skill('science',29)
        if(rank)applyTagPerkChoice2274('science')
        return skillVal16('science')
      })
      check('mutatePerk',[6,7],rank=>{
        state.perks=[]
        if(rank)applyMutatePerkChoice2274(null,'smallFrame')
        return effectiveStat2274('agility')
      })
      check('bonusMove',[0,2,4],()=>{
        startCombat()
        return state.combat.freeMoveAP
      })
    }finally{state=source;Math.random=random}
    const missing=PERKS2274.filter(p=>!(p.id in effects)).map(p=>p.id).sort()
    return {effects,errors,missing}
  })
  for(const [id,series] of Object.entries(result.effects))console.log(id,JSON.stringify(series))
  assert.deepEqual(result.missing,['explorer','pathfinder','scout'])
  assert.deepEqual(result.errors,[])
  pass('Rank-zero controls and live effects',{choices:Object.keys(result.effects).length,
    ranks:Object.values(result.effects).reduce((n,v)=>n+v.length-1,0)})
},entry)
