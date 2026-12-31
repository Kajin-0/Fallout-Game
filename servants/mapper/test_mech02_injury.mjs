// Independent numerical fingerprints from e97087b9, default override mode 2.
// No art, original combat text or compiled game tables are test inputs.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
const read=f=>readFileSync(new URL('../engine/'+f+'.js',import.meta.url),'utf8')
const m=read('modules'),c=read('core')
function slice(s,start,end){
  const i=s.indexOf(start),j=s.indexOf(end,i+start.length)
  assert(i>=0&&j>i,start);return s.slice(i,j)
}
const script=new vm.Script([
  slice(m,'const injuryOutcomes2274=', '// === Build 37 Module 7'),
  slice(m,'const aimLocations =','// Derive a phosphor'),
  slice(m,'const humanAimLocations =','function drawHumanAimCanvas'),
  slice(m,'function aimSites2274(','function showAim('),
  slice(m,'function armLocked(','function energyShotLife2274('),
  slice(c,'function crippledMap2274(','function turnGuard2274('),
  slice(c,'function gameTicks2274(','function nextTick2274('),
  slice(c,'function schedule2274(','function advanceTicks2274('),
  slice(m,'function recoverActor2274(','function applyWound2274('),
  'Object.assign(window,{failureEffects2274,criticalSite2274,injuryFlags2274})'
].join('\n'))
function setup(){
  const player={},actor={key:'a',name:'A',hp:50},state={combat:{active:true,ap:8},hp:60,clockMin:1440,profile:{luck:5,endurance:5}}
  const noop=()=>{},perks=[],traits=[],w=vm.createContext({state,player,actor,perks,traits,goods:{rifle:{weapon:{twoHanded:true}},knife:{weapon:{}}},
    hasPerk2274:id=>perks.includes(id),hasTrait21:id=>traits.includes(id),
    spawnFloat16:noop,renderSlot:noop,renderStatus16:noop,update:noop,allCompanions2274:()=>[],
    combatId2274:t=>t===player?'@player':t.key,combatActor2274:id=>id==='@player'?player:id==='a'?actor:null})
  w.window=w;script.runInContext(w);return w
}
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const roll=n=>(n-.5)/100
function dice(...values){
  const tape=values.map(roll)
  return ()=>{assert(tape.length,'unexpected draw');return tape.shift()}
}
test('P07.01 existing actor skins use distinct anatomical sites with a torso alias',()=>{
  const w=setup()
  for(const [skin,family] of Object.entries({Male:0,Female:1,Child:2,SuperMutant:3,GlowingGhoul:4,Brahmin:5,Radscorpion:6,
    Rat:7,MoleRat:7,PigRat:7,Floater:8,Centaur:9,Robot:10,Dog:11,Mantis:12,Deathclaw:13,
    MutantPlant:14,FireGecko:15,Gecko:15,GoldenGecko:15,Wanamingo:16,GiantAnt:17})){
    const t={skin}
    assert.equal(w.criticalFamily2274(t),family,skin)
    const sites=w.aimSites2274(t)
    assert.deepEqual(Array.from(sites,([k])=>w.criticalSite2274[k]).sort(),[0,1,2,3,4,5,6,7],skin)
    if(family>=5)for(const [key,,,label] of sites)assert.doesNotMatch(label||key,/arm|groin/i)
    assert.equal(w.injuryRoll2274(t,'body',3,()=>.5).site,3)
  }
  assert.equal(w.criticalFamily2274(w.player),19)
})
test('P07.02 all 1080 entries, 118 torso duplicates and 344 save tests on 960 addressed cells',()=>{
  const w=setup(),rows=[]
  let aliases=0,saves=0
  for(let f=0;f<20;f++)for(let site=0;site<9;site++)for(let band=1;band<=6;band++){
    const row=w.injuryCell2274(f,site,band)
    rows.push(row)
    if(site===8){if(row===w.injuryCell2274(f,3,band))aliases++;continue}
    if(row[2]>=0)saves++
    const key=Object.keys(w.criticalSite2274)[site]
    const t=f===19?w.player:{killType:f}
    for(const d of [1,10]){
      const r=w.injuryRoll2274(t,key,band,()=>d===1?0:.999)
      assert.equal(r.save,row[2]<0?null:d<=5+row[3])
      const expected=row[1]|(r.save===false?row[4]:0)
      assert.equal(r.mask,expected&2097152?(expected&~2097152)|(d===1?4:32):expected)
      assert.equal(r.multiplier,row[0]/2)
    }
  }
  assert.equal(saves,344);assert.equal(aliases,118)
  assert.equal(hash(rows),'3b10563c49c33e22ffc544ce758bc958e20350923362dd7054f8b895a6a52ff3')
  const t={killType:0}
  assert.equal(w.injuryRoll2274(t,'head',2,()=>.49).mask,2048)
  assert.equal(w.injuryRoll2274(t,'head',2,()=>.51).mask,2049)
  assert.equal(w.injuryRoll2274(w.player,'head',2,()=>.51).mask,2048)
})
test('P07.03 hit, critical by margin, forced upgrades, protected targets and all six severity bands',()=>{
  const w=setup(),o={attacker:w.player,target:w.actor,accuracy:61,criticalChance:5}
  const attack=(...r)=>w.attackRoll2274(o,dice(...r))
  assert(!attack(62,100).hit)
  assert(!attack(61,6).critical)
  assert(attack(61,5,1).critical)
  assert(!attack(52,6).critical)
  assert(attack(51,6,1).critical)
  for(const [score,tier] of [[20,1],[21,2],[45,2],[46,3],[70,3],[71,4],[90,4],[91,5],[100,5]]){
    assert.equal(attack(50,1,score,50).tier,tier)
  }
  w.perks.push('betterCriticals')
  assert.equal(attack(50,1,81,80).tier,6)
  w.traits.push('heavyHanded')
  assert.equal(attack(50,1,81,80).tier,4)
  w.actor.invulnerable=true;assert(!attack(50,1).critical)
})
test('P07.04 day quotient immediately before, at and after 1 and 6 for both teams, Jinxed, Sniper, Slayer',()=>{
  const w=setup(),s=w.state
  const at=t=>Object.assign(s,{clockMin:Math.floor(t/600),clockTick:t%600})
  const fire=(o,...r)=>w.attackRoll2274({attacker:w.player,target:w.actor,accuracy:60,weapon:{failureClass:1},...o},dice(...r))
  for(const d of [-1,0,1]){
    at(864000+d)
    for(const attacker of [w.player,w.actor]){
      assert.equal(fire({attacker},60,1,1).critical,d>=0)
      assert.equal(!!fire({attacker},80,1,80).fumble,d>=0&&attacker!==w.player)
    }
    at(6*864000+d)
    assert.equal(!!fire({},80,1,80).fumble,d>=0)
  }
  at(864000-1)
  assert(fire({technique:10},60,10,1).critical)
  assert(!fire({technique:10},60,11).critical)
  w.perks.push('slayer','sniper')
  assert(fire({technique:10},60,90,1).critical)
  assert(!fire({throwing:true},60).critical)
  assert(fire({ranged:true},60,50,1).critical)
  assert(!fire({ranged:true},60,51).critical)
  w.traits.push('jinxed')
  assert.equal(fire({attacker:w.actor},61,51,80).fumble,'hitRandom')
  assert(!fire({},61,51).fumble)
})
test('P07.05 all 35 fumble cells, Luck, invalid drop, hidden item and empty ammo effect',()=>{
  const w=setup()
  assert.equal(hash(w.failureEffects2274),'6966a4f9261fa905ca76abafe77a03ed0d5b66cb63c4dcf071b68155667577f5')
  for(let f=0;f<7;f++)for(const [band,r] of [[0,20],[1,21],[1,50],[2,51],[2,75],[3,76],[3,95],[4,96]]){
    const {failureMask:n}=w.failureRoll2274(w.actor,{failureClass:f},5,dice(r,40),true)
    const expected=w.failureEffects2274[f][band]
    assert.equal(n,expected===2097152?8:expected)
  }
  assert.equal(w.failureRoll2274({}, {failureClass:1},6,dice(56),true).fumble,'drop')
  assert.equal(w.failureRoll2274({}, {failureClass:1},6,dice(55),true).fumble,'turn')
  assert(!w.failureRoll2274({noDrop:true},{failureClass:1},5,dice(75),true).fumble)
  assert(!w.failureRoll2274({},{failureClass:1,hidden:true},5,dice(75),true).fumble)
  assert(!w.failureRoll2274({},{failureClass:2},5,dice(44),false).fumble)
})
test('P07.06–08 independent limbs, exact displacement, one recovery by owner and single death accounting',()=>{
  const w=setup(),a=w.actor,s=w.state
  w.injuryStatus2274(w.player,16|4|64)
  assert(w.armLocked('rifle'));assert(!w.armLocked('knife'))
  assert.equal(w.moveStepCost2274(),4)
  w.injuryStatus2274(w.player,32|8)
  assert(w.armLocked('knife'));assert.equal(w.moveStepCost2274(),8)
  w.clearCrippled2274('leftArm');assert(!w.armLocked('knife'));assert(w.armLocked('rifle'))
  assert(w.isLimbCrippled2274('eye'))
  for(const n of [9,10,19,20]){
    const f=w.forceDistance2274
    assert.equal(f(n,null,a,false,false),Math.floor(n/10))
    assert.equal(f(n,{perk:'Knockback'},a,false,false),Math.floor(n/5))
    assert.equal(f(n,{capacity:10},a,false,false),0)
    assert.equal(f(n,null,{multiHex:true},true,false),0)
    assert.equal(f(n,null,a,true,true,()=>.49),0)
    assert.equal(f(n,null,a,true,true,()=>.5),Math.floor(n/20))
  }
  w.injuryStatus2274(a,1);const old=s.events2274[0]
  assert.equal(old.due-w.gameTicks2274(),200)
  s.clockTick=1;w.injuryStatus2274(a,1)
  w.recoverActor2274(old,s);assert(a.ko)
  assert.equal(s.events2274.length,1)
  const event=s.events2274.shift();w.recoverActor2274(event,s)
  assert(!a.ko&&a.prone);a.prone=false;w.recoverActor2274(event,s);assert(!a.prone)
  w.injuryStatus2274(a,1);a.hp=0;w.noteWound2274(w.player,a,{hit:true,damage:9})
  assert.equal(s.events2274.length,0)
  w.recordKill2274(a,w.player);w.recordKill2274(a,w.player)
  assert.equal(s.killCounts[0],1)
})
