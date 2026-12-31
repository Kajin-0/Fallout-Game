// CE e97087b9 — stat.cc 567,737-777, character_editor.cc 5685-5721,5943-5958,
// skill.cc 238-267, perk.cc 56-174, trait.cc 242. Exercise the actual game
// functions with only the DOM, sound, clock and armor rendering stubbed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const read=name=>readFileSync(new URL('../engine/'+name,import.meta.url),'utf8')
const core=read('core.js')
function block(first,last,src=core){
  const i=src.indexOf(first),j=src.indexOf(last,i)
  assert(i>=0&&j>i,first)
  return src.slice(i,j)
}
const rules=new vm.Script([
  block('const CharacterStats =','// === Build 37 Module 16',read('modules.js')),
  block('const TRAITS21 =','const ITEM_VALUES21'),
  block('function generalSkillMod2274','function playerSequence16'),
  block('function hasTrait21','function examineCondition21'),
  block('const PERKS2274 =','function formatPerksList2274'),
  block('const SPECIAL_META_2274 =','function savedSlotCount21'),
  'this.sheet=CharacterStats'
].join('\n'))
function game(level=12,traits=[]){
  const noop=()=>{}
  const ctx={player:{},window:{},audio:{play:noop},spawnFloat16:noop,renderSlot:noop,
    renderVitals:noop,protection:()=>({ac:0,dt:0,dr:0}),update:noop,goods:{power:{st:3}}}
  rules.runInNewContext(ctx)
  const base={strength:6,perception:6,endurance:6,charisma:4,intelligence:6,agility:6,luck:6}
  const special=ctx.effectiveSpecial2274(base,traits)
  const tags=['repair','outdoorsman','speech']
  const skills=ctx.computeInitialSkills2274(special,tags,traits)
  ctx.state={profile:{...special,level,tags,skills,skillPoints:0,unarmed:skills.unarmed,xp:ctx.sheet.xpForLevel(level)},
    perks:[],traits,baseStrength:special.strength,hp:28,maxHP:65,combat:{},xpEarned:0}
  for(const id of traits)ctx.state.profile[id]=true
  return ctx
}
test('Perk eligibility changes on the correct level, SPECIAL and skill boundaries',()=>{
  const g=game(),p=g.state.profile
  const cases={
    bonusMove:[6],ghost:[6,'sneak',60],educated:[6,'intelligence',6],quickRecovery:[6],
    actionBoy:[12],lifegiver:[12],dodger:[9],sharpshooter:[9,'perception',7],
    weaponHandling:[12],masterTrader:[12,'barter',75],bonusRof:[15,'agility',7],
    bonusHth:[15],strongBack:[3,'strength',6],toughness:[3,'luck',6],
    magneticPersonality:[6,'charisma',9],packRat:[6,'intelligence',1]
  }
  for(const [key,[level,stat,limit]] of Object.entries(cases)){
    const holder=stat in p.skills?p.skills:p
    if(key==='masterTrader')p.charisma=7
    if(stat)holder[stat]=limit
    p.level=level-1
    assert(!g.canTakePerk2274(key).ok,key+' too early')
    p.level=level
    assert(g.canTakePerk2274(key).ok,key+' not available')
    if(stat&&limit>1){
      holder[stat]=key==='magneticPersonality'?limit+1:limit-1
      assert(!g.canTakePerk2274(key).ok,key+' requirement')
      holder[stat]=limit
    }
  }
})
test('Swift Learner truncates per award, and Educated grants two points per new rank immediately',()=>{
  const g=game(6),s=g.state
  s.perks=['swiftLearner']
  g.awardXP21(19)
  assert.equal(s.xpEarned,19)
  g.awardXP21(20)
  assert.equal(s.xpEarned,40)
  assert(g.applyPerkSelection2274('educated'))
  assert.equal(s.profile.skillPoints,2)
  g.awardXP21(6000)
  assert.equal(s.profile.skillPoints,21)
  assert.equal(s.xpEarned,340)
})
test('Level jumps cap unspent training at 99 and keep a single outstanding perk offer',()=>{
  const g=game(1),s=g.state
  g.awardXP21(36007)
  assert.equal(s.profile.level,9)
  assert.equal(s.profile.skillPoints,99)
  assert.equal(g.availablePerks2274(),1)
  assert.equal(s.xpEarned,7)
  assert(g.applyPerkSelection2274('quickPockets'))
  assert.equal(g.availablePerks2274(),0)
  g.awardXP21(30000)
  assert.equal(g.availablePerks2274(),1)
})
test('Legacy balances survive updates. Mutating Skilled cannot recalculate past awards',()=>{
  const g=game(12,['skilled']),s=g.state
  s.profile.skillPoints=120
  assert.equal(g.availablePerks2274(),3)
  assert(g.applyMutatePerkChoice2274('skilled','finesse'))
  assert.equal(g.availablePerks2274(),2)
  g.awardXP21(12000)
  assert.equal(s.profile.skillPoints,120)
})
test('Tag! doubles trained increases only. Night Sneak and Living Anatomy stay separate',()=>{
  for(const [skill,trained] of [['sneak',7],['smallGuns',0],['bigGuns',150],['doctor',45],['unarmed',12]]){
    const g=game(),s=g.state,p=s.profile
    if(skill==='doctor'){s.perks.push('livingAnatomy'); p.skills.doctor+=10}
    g.window.isNight2274=()=>true
    const start=p.skills[skill]
    p.skills[skill]+=trained
    if(skill==='unarmed')p.unarmed=p.skills.unarmed
    assert(g.applyTagPerkChoice2274(skill))
    const final=Math.min(300,start+2*trained)
    assert.equal(s.profile.skills[skill],final,skill)
    assert.equal(g.sheet.open(s).skills.find(x=>x.id===skill).value,final)
    s.profile.skillPoints=10
    const draft=g.sheet.open(s)
    if(final<300){
      assert(draft.change(skill,1)&&draft.commit())
      assert.equal(s.profile.skills[skill],Math.min(300,final+2))
    }
  }
})
test('Mutate! recomputes all 18 bases without losing training, HP progression or a fourth tag',()=>{
  const g=game(12,['gifted']),s=g.state
  const initial=g.computeInitialSkills2274(g.effectiveSpecial2274(s.profile,[]),s.profile.tags,s.traits)
  s.profile.skills.smallGuns+=5
  assert(g.applyTagPerkChoice2274('smallGuns'))
  g.window.isNight2274=()=>true
  assert(!g.applyMutatePerkChoice2274(null,'smallFrame'))
  assert(g.applyMutatePerkChoice2274('gifted','smallFrame'))
  const p=s.profile
  assert.equal(p.agility,7)
  assert.equal(p.strength,6)
  assert.equal(s.maxHP,62)
  assert.equal(s.hp,28)
  const expected=g.computeInitialSkills2274(p,p.tags.slice(0,3),s.traits)
  expected.smallGuns+=10
  assert.equal(Object.keys(initial).length,18)
  for(const [id,v] of Object.entries(expected))assert.equal(p.skills[id],v,id)
  assert.equal(p.skills.unarmed,p.unarmed)
})
test('Small Frame subtracts only raw creation strength, independently of armor and traits',()=>{
  const g=game(1,['gifted','smallFrame']),s=g.state
  assert.equal(g.computeDerivedPreview2274(s.profile,s.traits).cw,140)
  assert.equal(g.carryWeight21(s),140)
  s.armor='power'
  assert.equal(g.carryWeight21(s),215)
})


// Exercise the game's book action including item use and the clock hook.
// CE proto_instance.cc 754–809, skill.cc 330–349.
const dialogs=readFileSync(new URL('../data/dialogs.js',import.meta.url),'utf8')
const study=new vm.Script('(function(id){'+block('if (goods[id]?.skillBook) {','if (goods[id]?.transcript)',dialogs)+'})')
test('Reading uses one book, effective IN hours and zero XP, even at the learning limit',()=>{
  for(const [cur,comp,tagged,intelligence,expected] of [
    [30,false,false,6,37],[30,true,false,10,40],[30,true,true,1,50],
    [90,false,true,7,92],[91,true,true,5,91],[100,false,false,8,100]
  ]){
    const g=game(),s=g.state
    const noop=()=>{}
    Object.assign(g,{goods:{book:{skillBook:{skill:'science',label:'Science'},name:'Manual'}},
      inBattle:()=>s.combat.active,st:()=>s.story,warn:noop,modal:{open:false},
      advanceClock21:n=>{s.clockMin+=n},workMinutes:n=>{s.clockMin+=n},hide:noop})
    Object.assign(s,{bag:{book:2},story:{},clockMin:0,hands:[null,null],active:0})
    s.profile.skills.science=cur
    s.profile.intelligence=intelligence
    if(comp)s.perks=['comprehension']
    if(tagged)s.profile.tags[1]='science'
    const use=study.runInNewContext(g)
    s.combat.active=true
    use('book')
    assert.equal(s.bag.book,2)
    assert.equal(s.clockMin,0)
    s.combat.active=false
    use('book')
    assert.equal(s.profile.skills.science,expected)
    assert.equal(s.clockMin,(11-intelligence)*60)
    assert.equal(s.bag.book,1)
    assert.equal(s.story.booksRead.book,1)
    assert.equal(s.xpEarned,0)
  }
})

// Optional numeric comparison against the source checkout. A normal CI run
// uses the boundary cases above and needs no reference files.
if(process.env.FALLOUT2_CE_SRC)test('all implemented perk gates against CE perk.cc',t=>{
  const file=name=>readFileSync(process.env.FALLOUT2_CE_SRC+'/'+name,'utf8')
  const keys=[...file('perk_defs.h').matchAll(/^    PERK_([A-Z_0-9]+),/gm)].map(row=>row[1])
  const rows=[...file('perk.cc').matchAll(/^    \{ nullptr, nullptr, ([^}]+) \}/gm)]
  const name=k=>k.toLowerCase().replace(/[^a-z]/g,'').replace('damage','dmg').replace('rateoffire','rof')
  const byName=new Map(rows.map(([_,text],i)=>[name(keys[i]),text.split(', ').map(Number)]))
  const g=game(33),p=g.state.profile
  const stats=['strength','perception','endurance','charisma','intelligence','agility','luck']
  const skills=Object.keys(p.skills)
  const meets=(v,min)=>min<0?v< -min:v>=min
  let trials=0
  for(const pk of g.window.PERKS2274){
    const r=byName.get(name(pk.name))
    assert(r&&r.length===17,pk.name)
    assert.equal(pk.maxRank,r[1],pk.name)
    const compare=()=>{
      p.unarmed=p.skills.unarmed
      const expected=p.level>=r[2]&&stats.every((k,i)=>meets(p[k],r[i+10]))&&
        (r[5]<0||meets(p.skills[skills[r[5]]],r[6]))&&(r[8]<0||meets(p.skills[skills[r[8]]],r[9]))
      assert.equal(g.canTakePerk2274(pk).ok,expected,pk.name+' trial '+trials)
      trials++
    }
    for(const [i,k] of stats.entries())p[k]=Math.max(1,r[10+i])
    for(const k of skills)p.skills[k]=100
    for(const level of [r[2]-1,r[2],r[2]+1]){p.level=level;compare()}
    for(const k of stats){
      const old=p[k]
      for(let v=1;v<=10;v++){p[k]=v;compare()}
      p[k]=old
    }
    for(const slot of [r[5],r[8]].filter(i=>i>=0)){
      const k=skills[slot]
      assert(k)
      for(let v=0;v<=101;v++){p.skills[k]=v;compare()}
      p.skills[k]=100
    }
  }
  t.diagnostic(g.window.PERKS2274.length+' perks, '+trials+' comparisons')
})

test('P11.02 every creation skill trains and gets exactly one applicable game difficulty modifier',()=>{
  const combat=['smallGuns','bigGuns','energyWeapons','unarmed','meleeWeapons','throwing']
  const noncombat=['firstAid','doctor','sneak','lockpick','steal','traps','science','repair','speech','barter','gambling','outdoorsman']
  const g=game(5),s=g.state
  assert.deepEqual([...g.sheet.open(s).skills].map(t=>t.id).sort(),[...combat,...noncombat].sort())
  for(const id of [...combat,...noncombat]){
    s.profile.skillPoints=20
    const before=s.profile.skills[id],draft=g.sheet.open(s)
    assert(draft.change(id,1)&&draft.commit(),id)
    const trained=before+(s.profile.tags.includes(id)?2:1)
    assert.equal(s.profile.skills[id],trained)
    for(const [d,mod] of [20,0,-10].entries()){
      s.gameDifficulty=d
      assert.equal(g.skillVal16(id),trained+(combat.includes(id)?0:mod),id+' '+d)
    }
  }
})
