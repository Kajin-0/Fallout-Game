'use strict'
// Exercise the actual creation room, slot and restore. Only after the last
// reload, isolate formula checks in the throwaway page. No acceptance saves.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {create}=require('./intake_driver.cjs')
const pairs=[
  ['gifted','smallFrame'],['goodNatured','skilled'],['fastShot','oneHander'],
  ['heavyHanded','finesse'],['kamikaze','bloodyMess'],
  ['bruiser','fastMetabolism'],['jinxed','chemReliant'],['chemResistant','sexAppeal']
]
boot(async ctx=>{
  const {assert,pass}=ctx
  let p=ctx.p,d
  for(const [i,traits] of pairs.entries()){
    if(i){
      await p.close()
      p=await ctx.open()
      await p.goto(new URL(entry,ctx.url).href)
    }
    const n=north(ctx,p)
    d=await n.desk()
    const made=await create(d,{name:'Trial '+(i+1),special:[6,6,6,5,6,6,5],tags:['repair','barter','smallGuns'],traits})
    const quick=await n.quick()
    assert.deepEqual(quick.state.traits,traits)
    await p.reload()
    d=await n.desk()
    await d.still()
    const after=await d.ev(()=>({traits:state.traits,profile:state.profile,ac:state.ac,carry:carryWeight21(),seq:playerSequence16()}))
    assert.deepEqual(after.traits,traits)
    for(const name of traits)assert.equal(after.profile[name],true)
    const prof=after.profile
    for(const k of ['name','strength','agility','intelligence','tags','skills','criticalChance'])assert.deepEqual(prof[k],made.profile[k],k)
    assert.equal(after.ac,traits.includes('kamikaze')?0:prof.agility)
    assert.equal(after.seq,2*prof.perception+(traits.includes('kamikaze')?5:0))
    assert.equal(after.carry,25+25*prof.strength-(traits.includes('smallFrame')?60:0))
    assert.equal(prof.criticalChance,prof.luck+(traits.includes('finesse')?10:0))
    pass('Creation and restored pair',traits)
  }
  const result=await d.ev(()=>{
    const names=TRAITS21.map(t=>t.id),base=Object.fromEntries(SPECIAL_META_2274.map(([n])=>[n,6]))
    const combinations=[[],...names.map(x=>[x]),...names.flatMap((x,i)=>names.slice(i+1).map(y=>[x,y]))]
    const errors=[]
    const tags=['speech','unarmed','repair']
    const social=['firstAid','doctor','speech','barter'],arms=['smallGuns','bigGuns','energyWeapons','unarmed','meleeWeapons','throwing']
    for(const traits of combinations){
      const has=n=>traits.includes(n)
      const eff=effectiveSpecial2274(base,traits),der=computeDerivedPreview2274(eff,traits)
      const skills=computeInitialSkills2274(eff,tags,traits)
      const control=computeInitialSkills2274(eff,tags,[])
      if(Object.keys(skills).length!==18)errors.push('missing skill')
      for(const name of Object.keys(eff))if(eff[name]!==Math.min(10,6+Number(has('gifted'))+Number(name==='agility'&&has('smallFrame'))+2*Number(name==='strength'&&has('bruiser'))))errors.push(name)
      for(const k of Object.keys(control)){
        const bonus=has('goodNatured')?(social.includes(k)?15:arms.includes(k)?-10:0):0
        if(skills[k]!==Math.max(0,control[k]+bonus-(has('gifted')?10:0)))errors.push(k)
      }
      if(der.spLvl!==5+2*eff.intelligence+5*Number(has('skilled'))-5*Number(has('gifted')))errors.push('sp')
      if(der.ac!==(has('kamikaze')?0:eff.agility)||der.cw!==25+eff.strength*25-(has('smallFrame')?10*base.strength:0))errors.push('ac/cw')
      if(der.melee!==eff.strength-5+4*Number(has('heavyHanded'))||der.crit!==eff.luck+10*Number(has('finesse')))errors.push('offense')
    }
    const target={x:player.x+20,y:player.y,isNpc:true,dt:0,dr:0,ac:0}
    const harmless={id:'punch',minDamage:10,maxDamage:10}
    function probe(id){
      state.traits=id?[id]:[]
      state.profile={...base,skills:{smallGuns:58,unarmed:90},unarmed:90,skillPoints:0,level:1,xp:0}
      state.levelUps=state.xpEarned=0
      state.perks=[];state.baseStrength=6
      syncTraitsToProfile21()
      const mag=weaponState('pistol');mag.gunMode=0
      const mode=mode18('pistol',target)
      const odds=weapon=>rangedChance21({...mode,weapon,range:8,skill:'smallGuns',ammoType:null},'body',state.profile,{},target)
      // Day zero suppresses ordinary criticals. In the human torso table
      // severity 44 bypasses armor, and Heavy Handed lowers it to 14.
      state.clockMin=1440
      const rolls=[0,0,.43,.4,.5]
      const crit=Rules.strike(harmless,'body',state.profile,()=>rolls.shift()??.5,target)
      const result={colt:odds('pistol'),rifle:odds('huntingRifle'),punch:applyAmmoAndTraitsDamage21(harmless,10,0,false,state.profile,target),
        gunAP:mode.ap,aim:modes18('pistol').includes(1),thrust:mode18('spear',target).ap,
        bypass:!!crit.bypass,critical:crit.critical,tier:crit.tier,death:humanDeathSfx2274(null,{}, {critical:true})}
      awardXP21(1000)
      result.points=state.profile.skillPoints
      state.profile.level=3;result.perk3=availablePerks2274()
      state.profile.level=4;result.perk4=availablePerks2274()
      return result
    }
    return {names,errors,count:combinations.length,probes:Object.fromEntries(['',...names].map(n=>[n||'base',probe(n)]))}
  })
  const r=result.probes
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.names.sort(),pairs.flat().sort())
  console.log(JSON.stringify(r))
  assert.equal(r.gifted.points,r.base.points-5)
  assert.equal(r.skilled.points,r.base.points+5)
  assert.deepEqual([r.base.perk3,r.skilled.perk3,r.skilled.perk4],[1,0,1])
  assert.equal(r.base.gunAP-r.fastShot.gunAP,1)
  assert(r.base.aim&&!r.fastShot.aim&&r.base.thrust===r.fastShot.thrust)
  assert.equal(r.heavyHanded.punch,r.base.punch+4)
  assert.deepEqual([r.base.tier,r.heavyHanded.tier],[2,1])
  assert(r.base.critical&&r.base.bypass&&r.heavyHanded.critical&&!r.heavyHanded.bypass)
  assert.equal(r.finesse.punch,7)
  assert.equal(r.oneHander.colt-r.base.colt,20)
  assert.equal(r.oneHander.rifle-r.base.rifle,-40)
  assert.notEqual(r.base.death,r.bloodyMess.death)
  pass('All trait combinations, skills, level gains, combat and critical severity',result.count)
},entry)
