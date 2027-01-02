// Bind only the surveyed Courtyard. The fixture owns its inventory even if
// the display label, sprite, door state or the district's live grid changes.
import {councilKeys,councilFixtures} from './council-storage.mjs'
import {citizenKeys,downtownStorage} from './citizen-storage.mjs'
import {transfer} from '../../transfer.mjs'
export {transfer}
import {occupancy,paths} from '../../world.mjs'
import {integer,object,counts} from '../../content.mjs'
import {mix,hash} from '../author.mjs'

// Offsets are working sides relative to a fitting on the 84 x 32 grid.
// A table supports its contents. Ignore only that table on the final ray.
// The two renamed fixtures keep the smaller story target on their face.
const shelf=[[0,64],[42,32],[-84,64]]
const book=[[-42,32],[0,64],[-84,0]]
const locker=[[42,32],[0,64],[84,64]]
const units=new Map()
function unit(key,proto,name,sides,extra={}){
  const id=typeof key==='number'?'survey-'+key:key
  units.set(extra.alias||id,{key:'outer-court/0/'+id,proto,name,sides,...extra})
}
unit(56056,'sv-i75-152','Wooden shelves',shelf,{custody:{owner:'courtyardTrader',side:'stacks',bark:'Hey — keep your hands off my shelves!'}})
unit(56672,'sv-i75-152','Wooden shelves',shelf,{custody:{owner:'courtyardTrader',side:'stacks',bark:'Hey — keep your hands off my shelves!'}})
// Each pair has a continuous surface. Use a single marker and stock key.
// The display end of the shelf is already within the main shelf silhouette.
unit(59516,'sv-i78-155','Wooden shelves',book,
  {end:['survey-65184','sv-i79-156'],hit:[.54,.5,.88,.7],custody:{owner:'courtyardTrader',side:'stacks',bark:'Hey — keep your hands off my shelves!'}})
unit(57112,'sv-s406-404','Computer desk',[[84,0],[126,32],[126,-32]],
  {end:['survey-61972','sv-s407-405'],hit:[1,.77,1.46,.56],custody:{owner:'courtyardTrader',side:'stacks',bark:'Stay out of my desk drawer!'}})
unit(57640,'sv-i58-132','Locker',locker,{lid:true})
unit(62236,'sv-i58-132','Locker',locker,{lid:true})
unit(65716,'sv-i84-169','Table supplies',[[42,32],[0,64],[-42,32]],
  {support:'survey-65628',hit:[.5,.52,.68,.34],custody:{owner:'courtyardTrader',side:'stacks',bark:'Those supplies aren’t free, Thirteen!'}})
unit(79552,'sv-i85-170','Table supplies',[[-84,0],[-42,32],[0,64]],
  {support:'barracks-lucky',hit:[.34,.32,.5,.24],custody:{owner:'courtyardTrader',side:'stacks',bark:'Hey — leave that counter alone!'}})
unit(74956,'sv-i102-187','Desk',[[-84,0],[-126,32]],
  {alias:'barracks-cot-a',detail:'berth',hit:[.17,.45,.26,.36],custody:{owner:'followersMedic',side:'followers',rep:-1,bark:'Those are clinic supplies, Thirteen.'}})
unit(121472,'sv-i18-66','Wooden desk',[[42,32],[-84,64]],{custody:{owner:'curtisBar',side:'stacks',bark:'Get out of my office desk!'}})
unit(126316,'sv-i10-63','Bookcase',book,{custody:{owner:'curtisBar',side:'stacks',bark:'Keep your hands off my back stock!'}})
unit(145400,'sv-i10-63','Bookcase',book)
unit(145928,'sv-i19-67','Wooden desk',[[-42,32],[-84,0],[0,64]],{custody:{owner:'keeper',guards:true,official:true,side:'vaultCity',rep:-1,bark:'Step away from Vault City property, servant!'}})
unit(182032,'sv-i58-132','Locker',locker,
  {alias:'field-plant',detail:'badge',lid:true,hit:[.54,.29,.56,.26],custody:{owner:'fieldClerk',guards:true,official:true,side:'vaultCity',rep:-1,bark:'That’s Field Post property — guards!'}})
unit(182392,'sv-i101-186','Desk',[[-42,32],[-84,64],[84,0]],{custody:{owner:'fieldClerk',guards:true,official:true,side:'vaultCity',rep:-1,bark:'Keep out of Field Post drawers!'}})
unit(184124,'sv-i56-130','Footlocker',[[-42,32],[-84,0],[42,32]],{lid:true,low:true,
  discovery:'Tucked beneath a folded tarp inside the footlocker — looks like a ridge runner packed in a hurry.'})
unit(196740,'sv-i61-135','Locker',[[-84,0],[-42,-32]],{lid:true,custody:{owner:'fieldClerk',guards:true,official:true,side:'vaultCity',rep:-1,bark:'That locker belongs to Vault City Field Post!'}})
unit('petition','clean-steel-desk','Steel desk',[[-42,64],[-84,32]],{hit:[.42,.5,.62,.48]})

unit('shared','sv-i58-132','Bunkhouse locker',locker,{lid:true})
const keys=new Set([...units.values()].map(u=>u.key))

// VC03-P07: Starting-location-appropriate Courtyard loot pools.
// Strictly excludes Stimpaks/Super Stimpaks (preserves Toma's dilemma), firearms/armor,
// skill books, quest papers/keys, and cloned Bram merchant stock.
// Guarantees ~42% empty (8 of 19) and ~58% stocked (11 of 19) deterministically per campaign seed.
const ALWAYS_EMPTY=new Set([
  'outer-court/0/survey-59516',
  'outer-court/0/survey-62236',
  'outer-court/0/survey-79552'
])
const ALWAYS_STOCKED=new Set([
  'outer-court/0/shared',
  'outer-court/0/survey-184124',
  'outer-court/0/survey-65716',
  'outer-court/0/survey-182392'
])
const FLEX_KEYS=[...keys].filter(k=>!ALWAYS_EMPTY.has(k)&&!ALWAYS_STOCKED.has(k))
const FLEX_STOCK_COUNT=7 // 4 guaranteed + 7 seeded = 11 stocked, 8 empty (~42.1% empty)

const COURTYARD_POOLS={
  'outer-court/0/survey-56056':[
    {bag:{boxOfNoodles:1}},
    {bag:{meatJerky:2}},
    {bag:{mutatedFruit:2}},
    {bag:{cheezyPoofs:2}},
    {bag:{soda:1}}
  ],
  'outer-court/0/survey-56672':[
    {bag:{iguanaOnAStick:1}},
    {bag:{soda:1,cheezyPoofs:1}},
    {bag:{meatJerky:1,mutatedFruit:1}},
    {bag:{shovel:1}}
  ],
  'outer-court/0/survey-57112':[
    {caps:9},
    {caps:6,bag:{dice:1}},
    {caps:5,bag:{deckOfCards:1}},
    {bag:{lighter:1},uncommon:true}
  ],
  'outer-court/0/survey-65716':[
    {bag:{rope:1}},
    {bag:{flare:1}},
    {bag:{soda:1,meatJerky:1}},
    {bag:{tool:1},uncommon:true}
  ],
  'outer-court/0/survey-57640':[
    {bag:{rubberBoots:1}},
    {bag:{rope:1}},
    {bag:{beer:1,meatJerky:1}},
    {bag:{shovel:1}}
  ],
  'outer-court/0/survey-74956':[
    {bag:{healingPowder:1}},
    {bag:{antidote:1}},
    {bag:{healingPowder:1,mutatedFruit:1}},
    {bag:{mutatedFruit:2},caps:4}
  ],
  'outer-court/0/survey-121472':[
    {caps:11},
    {bag:{deckOfCards:1,dice:1},caps:6},
    {bag:{whiskey:1},caps:4},
    {bag:{lighter:1},uncommon:true}
  ],
  'outer-court/0/survey-126316':[
    {bag:{beer:2}},
    {bag:{rotGut:1,beer:1}},
    {bag:{whiskey:1}},
    {bag:{iguanaOnAStick:1,beer:1}}
  ],
  'outer-court/0/survey-145400':[
    {bag:{cheezyPoofs:1}},
    {bag:{dice:1,mutatedFruit:1}},
    {bag:{deckOfCards:1}},
    {bag:{meatJerky:1},caps:3}
  ],
  'outer-court/0/survey-145928':[
    {caps:12},
    {bag:{flare:1},caps:6},
    {bag:{ammo:4}},
    {bag:{soda:1},caps:8}
  ],
  'outer-court/0/survey-182032':[
    {bag:{ammo:4}},
    {bag:{flare:2}},
    {bag:{ammo:3,flare:1}},
    {bag:{rubberBoots:1,ammo:2}}
  ],
  'outer-court/0/survey-182392':[
    {caps:10},
    {bag:{flare:1},caps:5},
    {bag:{ammo:3},caps:6},
    {bag:{lockpicks:1},uncommon:true}
  ],
  'outer-court/0/survey-184124':[
    {bag:{flare:1,meatJerky:1},caps:6},
    {bag:{mirroredShades:1,soda:1},uncommon:true},
    {bag:{healingPowder:1,rope:1}},
    {bag:{beer:1,iguanaOnAStick:1,redCondom:1},caps:5}
  ],
  'outer-court/0/survey-196740':[
    {bag:{flare:1,rope:1}},
    {bag:{ammo:5}},
    {bag:{lockpicks:1},uncommon:true},
    {bag:{soda:1,ammo:3}}
  ],
  'outer-court/0/petition':[
    {caps:4},
    {bag:{dice:1}},
    {bag:{cheezyPoofs:1}},
    {bag:{mutatedFruit:1},caps:2}
  ],
  'outer-court/0/shared':[
    {bag:{meatJerky:1,rubberBoots:1},caps:4},
    {bag:{cheezyPoofs:1,deckOfCards:1},caps:5},
    {bag:{mutatedFruit:1,rope:1}},
    {bag:{boxOfNoodles:1,dice:1}}
  ]
}

export function seededCourtyardMap(seed=1,items=null){
  const rng=mix(hash('vc03-p07/layout/'+(seed>>>0)))
  const flex=FLEX_KEYS.slice()
  for(let i=flex.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1))
    ;[flex[i],flex[j]]=[flex[j],flex[i]]
  }
  const active=new Set([...ALWAYS_STOCKED,...flex.slice(0,FLEX_STOCK_COUNT)])
  const out={}
  let uncommonUsed=false
  for(const key of keys){
    if(!active.has(key)||!COURTYARD_POOLS[key]){
      out[key]={bag:{},caps:0}
      continue
    }
    const pool=COURTYARD_POOLS[key].filter(entry=>!entry.uncommon||!uncommonUsed)
    const ur=mix(hash('vc03-p07/unit/'+(seed>>>0)+'/'+key))
    const pick=pool[Math.floor(ur()*pool.length)]||pool[0]
    if(pick.uncommon)uncommonUsed=true
    const bag={}
    for(const [id,n] of Object.entries(pick.bag||{})){
      if(!items||Object.hasOwn(items,id))bag[id]=n
    }
    out[key]={bag,caps:pick.caps||0}
  }
  return out
}

export function seedCourtyardUnit(key,seed=1,items=null){
  const all=seededCourtyardMap(seed,items)
  return all[key]||{bag:{},caps:0}
}

export function ensureCourtyardSeed(story,rng=Math.random){
  if(!story)return 1
  if(!Number.isInteger(story.courtyardSeed)||story.courtyardSeed<=0){
    story.courtyardSeed=Math.max(1,Math.floor(rng()*0x7fffffff))
  }
  return story.courtyardSeed
}

// WALLLKR2 is recessed in the approach wall. The clinic cabinet and
// shipping crate are separate scripted encounters. No animated leaf
// is registered for this wall inset.
const supplyKey='medbay/0/survey-167692'
const vaultStorage=new Map([['survey-167692',{
  key:supplyKey,proto:'sv-i63-137',support:'survey-167604',inset:'sv-w788-13',name:'Shift locker',stock:'soda',
  examine:'A name scratched into the paint. Sterile Supply. A lunch break marked off in chalk.',
  sides:[[-84,0],[-42,32]],hit:[.5,.56,1,.62],
  custody:{owner:'v8Sterile',official:true,side:'vaultCity',rep:-1,bark:'That’s my lunch!'}
}]])
export function validCourtyard(book,items){
  return book===undefined||object(book)&&Object.entries(book).every(([key,stock])=>
    (keys.has(key)||citizenKeys.has(key)||councilKeys.has(key)||key===supplyKey)&&object(stock)&&integer(stock.caps,0,1000000)&&counts(stock.bag,Object.keys(items)))
}

function available(o,u){
  return o?.proto===u.proto&&o.detail===u.detail&&(!u.alias||(u.source||u.key.split('/').at(-1))===o.sourceId)&&
    !o.door&&!o.counter&&!o.action&&!o.container&&!o.contents&&!o.lock&&!o.locked&&!o.jammed&&
    !o.trap&&!o.owner
}

function faces(m,o,u){
  if(!available(o,u))return []
  const result=[]
  for(const [dx,dy] of u.sides){
    const x=o.x+dx,y=o.y+dy,c=m.scene.at({x,y})
    if(!c||c.x!==x||c.y!==y||!c.near.length)continue
    // Reach the front of the co-located wall, never trace through it.
    const hit=m.trace(c,o,'interact',u.inset?o.id:u.support||o.id)
    if(!hit||u.inset&&hit.id===u.support)result.push(c)
  }
  return result
}
export function fitCourtyard(z,m,ordinary=m){
  const {map,ids}=m.scene
  const vault=z.id==='vcVault8'&&map.id==='medbay'&&map.elevation===-1&&
    map.survey?.source==='vctyvlt'&&map.survey.level===0
  if(!vault&&map.elevation!==0)return
  const downtown=z.id==='vcDowntown'&&map.id==='citizens'&&map.survey?.source==='vctydwtn'
  const council=z.id==='vcCouncil'&&map.id==='plaza'&&map.survey?.source==='vctycocl'
  if(!vault&&!council&&!downtown&&(z.id!=='outerCourtyard'||map.id!=='outer-court'||map.survey?.source!=='vctyctyd'))return
  const fixtures=vault?vaultStorage:council?councilFixtures:downtown?downtownStorage:units
  for(const [id,u] of fixtures){
    const e=ids.get(id),o=e?.o
    if(!available(o,u))continue
    if(u.end){
      const [id,proto]=u.end,end=ids.get(id)?.o
      if(!available(end,{proto,detail:id==='see-skirt'?'skirt':undefined})||end.x!==o.x+84||end.y!==o.y+64)continue
    }
    if(u.support){
      const base=ids.get(u.support)?.o
      if(base?.x!==o.x||base.y!==o.y||u.inset&&base.proto!==u.inset)continue
    }
    const key='part-'+id,r=e.rect
    const [x,y,w,h]=u.hit||[.5,.5,.78,.7]
    const sides=faces(m,o,u)
    if(!sides.length)continue
    const end=council&&u.end&&ids.get(u.end[0]).rect
    const width=end?end.x+end.w-r.x:r.w
    const height=end?end.y+end.h-r.y:r.h
    const verb=u.reader?'Read ':u.locked?'Check lock on ':'Search '
    z.zoneProps[key]={...z.zoneProps[key],name:u.name,label:verb+u.name,
      examine:u.examine||o.examine||'You see a '+u.name.toLowerCase()+'.',look:false,
      x:r.x+width*x,y:r.y+height*y,hit:[width*w,height*h],subject:id,
      reach:u.low?'pickup':'use',anchor:[sides[0].x,sides[0].y],goal:{x:o.x,y:o.y,id},courtyard:u.key,councilReader:u.reader}
  }
  // Always delegate to the original methods, including after a door rebuild.
  const {approach,closeTo}=ordinary
  m.approach=(item,start)=>{
    if(!item.courtyard&&!item.councilReader)return approach(item,start)
    const occupied=occupancy(m.scene,m.actors())
    const sides=faces(m,ids.get(item.subject).o,fixtures.get(item.subject)).filter(c=>!occupied.has(c))
    if(sides.includes(start))return start
    const {cost}=paths(start,{occupied})
    return sides.filter(c=>cost.has(c)).sort((a,b)=>cost.get(a)-cost.get(b))[0]
  }
  m.closeTo=(item,p)=>item.courtyard||item.councilReader
    ?faces(m,ids.get(item.subject).o,fixtures.get(item.subject)).includes(p.cell)
    :closeTo(item,p)
}

// Stage all changes before applying a stack or Take All. Do not run
// corpse, skill, merchant, cache or first-opening reward callbacks.
function isSecurityActor(a){
  return !!(a&&(a.faction==='vcSecurity'||a.ambientRole==='guard'||a.fieldSpec?.faction==='vcSecurity'||['keeper','innerGateGuard'].includes(a.id)))
}

function findTheftWitness(z,m,custody,who=player){
  if(!custody||!m)return null
  const actors=typeof m.actors==='function'?m.actors():[]
  const candidates=[]
  for(const a of actors){
    if(!a||a.dead||a.hp<=0||a.ko||a.stun||a.isDog||a.isRat||a.isWild)continue
    if(a.id===custody.owner||(custody.guards&&isSecurityActor(a)))candidates.push(a)
  }
  for(const w of candidates){
    if(typeof m.hidden==='function'&&m.hidden(w))continue
    if(typeof window!=='undefined'&&typeof window.traceChannel==='function'&&window.traceChannel(w,who,'sight'))continue
    if(typeof m.trace==='function'&&m.trace(w,who,'sight'))continue
    if(typeof window!=='undefined'&&typeof window.fo2WithinPerception2274==='function'){
      if(!window.fo2WithinPerception2274(w,who,{frontCap:9,backCap:2}))continue
    }else if(Math.hypot((w.x||0)-(who.x||0),(w.y||0)-(who.y||0))>760)continue
    return w
  }
  return null
}

export function trackDepositDelta(dep,selection,stockBefore,deposit){
  dep.bag??={}
  dep.caps??=0
  const rows=selection?[selection]:[
    ...Object.entries(stockBefore.bag||{}).map(([key,n])=>({kind:'bag',key,n})),
    ...(stockBefore.caps?[{kind:'caps',key:'caps',n:stockBefore.caps}]:[])
  ]
  let tookOwned=false
  for(const {kind,key,n} of rows){
    if(deposit){
      if(kind==='caps')dep.caps+=n
      else dep.bag[key]=(dep.bag[key]||0)+n
    }else{
      if(kind==='caps'){
        const ownBack=Math.min(dep.caps,n)
        dep.caps-=ownBack
        if(n>ownBack)tookOwned=true
      }else{
        const have=dep.bag[key]||0
        const ownBack=Math.min(have,n)
        if(have-ownBack>0)dep.bag[key]=have-ownBack
        else delete dep.bag[key]
        if(n>ownBack)tookOwned=true
      }
    }
  }
  return tookOwned
}

export function applyCourtyardWitness(z,m,u,key,who=player){
  const custody=u?.custody
  if(!custody||state.story?.courtyardTheft?.[key])return null
  const witness=findTheftWitness(z,m,custody,who)
  if(!witness)return null
  state.story.courtyardTheft??={}
  state.story.courtyardTheft[key]=true
  if(state.sneak){
    if(typeof stopSneak2274==='function')stopSneak2274()
    else{state.sneak=false;if(typeof renderStatus16==='function')renderStatus16()}
  }
  if(typeof spawnFloat16==='function')spawnFloat16(witness,custody.bark||'Hey! Thief!','bark')
  if(typeof modNpcReaction2274==='function')modNpcReaction2274(witness,custody.official?-25:-20)
  if(custody.rep&&typeof addRep2274==='function')addRep2274(custody.side,custody.rep)
  const heatDelta=custody.official?2:1
  state.story.heat=Math.min(10,(state.story.heat||0)+heatDelta)
  if(typeof window!=='undefined'&&window.Travellers?.witness)window.Travellers.witness('burglary')
  if(typeof update==='function'){
    update((witness.name||'Someone')+' spots you taking from '+u.name.toLowerCase()+': “'+(custody.bark||'Hands off!')+'” (+'+heatDelta+' Heat)')
  }
  if(custody.official&&isSecurityActor(witness)&&(state.story.heat>=5||state.story.caughtBy?.[witness.id])){
    if(typeof alertNearbyGuards==='function')alertNearbyGuards(witness,'Halt, thief!')
  }
  return witness
}

// Writing in the lining is separate from the seeded contents and ownership.
const lining=new Map([
  ['survey-56056','bread'],
  ['survey-121472','mug'],
  ['shared','hem']
])
export function pickCouncilLock(z,m,item){
  const u=councilFixtures.get(item?.subject)
  if(!u?.locked||item.courtyard!==u.key||z.mapper!==m||
      window.ACTIVE_ZONE_ID!==z.id||z.zoneProps['part-'+item.subject]?.courtyard!==u.key||
      state.story.imprisoned||inBattle()||m.hidden(item)||!m.closeTo(item,player))
    return warn('No lock in reach.')
  if(state.story.councilLocks?.[u.key])return update('Already unlocked.')
  const result=skillRoll16('lockpick')
  if(result.ok)(state.story.councilLocks??={})[u.key]=true
  audio.play(result.ok?'skillOk':'tick')
  update(result.ok?'The lock clicks open.':'The pins slip back into place.')
}

export function searchCourtyard(z,m,item){
  const fixtures=z.id==='vcVault8'?vaultStorage:z.id==='vcCouncil'?councilFixtures:z.id==='vcDowntown'?downtownStorage:units
  const u=fixtures.get(item.subject),key=item.courtyard,owner=state
  const canUse=()=>state===owner&&window.ACTIVE_ZONE_ID===z.id&&z.mapper===m&&
    !state.story.imprisoned&&!inBattle()&&z.zoneProps[item.id]?.courtyard===key&&
    key===u?.key&&!m.hidden(item)&&m.closeTo(item,player)
  if(!canUse())return warn('Move close to the clear side first.')
  if(u.locked&&!state.story.councilLocks?.[key])
    return warn('Locked. Select Lockpick (2) and try the lock.')
  const book=state.story.courtyardStorage??={}
  const isNew=!Object.hasOwn(book,key)
  if(isNew){
    book[key]=fixtures!==units
      ?{bag:u.stock&&Object.hasOwn(goods,u.stock)?{[u.stock]:1}:{},caps:0}
      :seedCourtyardUnit(key,ensureCourtyardSeed(state.story),goods)
  }
  const stock=book[key]
  const scrap=fixtures===units&&lining.get(item.subject)
  if(scrap&&!state.story.courtScraps?.[scrap]){
    ;(state.story.courtScraps??={})[scrap]=true
    update('Handwriting on the lining. Copied to Pip-Boy Archives.')
  }
  if(u.discovery&&!state.story.courtyardSeen?.[key]&&(stock.caps>0||Object.keys(stock.bag).length>0)){
    state.story.courtyardSeen??={}
    state.story.courtyardSeen[key]=true
    if(typeof update==='function')update(u.discovery)
  }
  const deposits=(state.story.courtyardDeposits??={})
  const dep=deposits[key]??={bag:{},caps:0}
  const pack={exchange:globalThis.planGoods2274,items:goods,loose:loose16,weight:totalWeight21,limit:carryWeight21}
  const move=(selection,deposit)=>{
    if(!(canUse()&&state.story.courtyardStorage?.[key]===stock)){
      storage.error='You cannot reach that now.'
      return false
    }
    const before=deposit?null:{bag:{...stock.bag},caps:stock.caps}
    storage.error=transfer(state,stock,selection,deposit,pack)
    if(storage.error)return false
    const tookOwned=trackDepositDelta(dep,selection,before||stock,deposit)
    if(!deposit&&tookOwned&&u.custody)applyCourtyardWitness(z,m,u,key,player)
    return true
  }
  const storage={
    image:m.fixtureImage(item.subject),
    take:selection=>move(selection,false),deposit:selection=>move(selection,true),
    lid(open){
      if(!u.lid){if(open)audio.play('lootOpen');return}
      const motion=m.container(item.subject,open)
      audio.play(open?'lockerOpen':'lockerClose')
      renderScene16()
      return motion
    }
  }
  loot22(key,u.name,stock.bag,false,stock,{storage})
}
