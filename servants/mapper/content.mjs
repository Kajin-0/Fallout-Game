import {builtins} from './frontier/modoc/response.mjs'
// Authored records never contain executable predicates or markup. Keys for
// people are global, keys for furniture are local to a map. Story objects
// are kept in a separate pocket and can't be sold as ordinary goods.
import {checkCurtains} from './steam.mjs'
import {validId} from './world.mjs'

import {originalSkins} from './original_roster.mjs'
export const skins=['Peasant','Jacket','Leather','Metal','Combat','T51b','Skirt','Vest','PrimitiveMale','PrimitiveFemale','Vault13Female','LongHairJacket','Rat','Radscorpion','Dog','Gecko','PigRat','Deathclaw',...originalSkins]
export const activities=['work','shop','meal','patrol','home','sleep']
export const bodies=['idle','wander','patrol','guard','merchant','flee','investigate','hostile','companion']
export const special=['strength','perception','endurance','charisma','intelligence','agility','luck']
export const skills=['smallGuns','bigGuns','energyWeapons','unarmed','meleeWeapons','throwing','firstAid','doctor','sneak','lockpick','steal','traps','science','repair','speech','barter','gambling','outdoorsman']
// Sneak is a toggle. Only these seven entries arm a targeting cursor.
// Other skills can still be tested by a condition (e.g. a Speech check).
export const targetSkills=['lockpick','steal','traps','firstAid','doctor','science','repair']
export const beltGuns=['m60','vindicatorMinigun']
export const oreWeapons=[...beltGuns,'rocketLauncher']
export const weapons=['pistol','pistol223','huntingRifle','smg10','spear','combatShotgun','laserRifle','plasmaPistol']
export const suits=['jacket','leather','metal','combat','power','robes','leatherMk2','metalMk2']
// Player carry and transfer records. This is not a merchant stock table or
// permission for an authored resident to acquire a new attack.
export const carryWeapons=['knife','sledgehammer','minigun','laserPistol','desertEagle','brassKnuckles',
  'throwingKnife','shotgun','superSledge','cattleProd','spikedKnuckles','powerFist','combatKnife',
  'hkCaws','scopedHuntingRifle','pipeRifle','fnFal']
export const supplies=[...weapons,...suits,...carryWeapons,'plasticExplosives',
  'ammo44JHP','ammo44FMJ','ammo5mmJHP','ammo5mmAP','ammo762','ammo','ammoAP','fmj223','shells12','smallCell','fusionCell','throwingSpear','tail',
  'healingPowder','iguanaOnAStick','mutatedFruit','meatJerky','boxOfNoodles','cheezyPoofs','wrench','shot','super','soda','beer',
  'gammaGulpBeer','roentgenRum','rotGut','whiskey','jet','psycho','buffout','mentats','antidote','radX','radAway','jetAntidote',
  'bookScience','bookGuns','bookFirstAid','bookElectronics','bookOutdoorsman','firstAidKit','fieldMedicKit','doctorsBag',
  'lockpicks','expandedLockpicks','tool','superToolKit','geigerCounter','motionSensor','shovel','rope','lighter','mirroredShades','rubberBoots',
  'deckOfCards','dice','molotov','fragGrenade','plasmaGrenade','pulseGrenade','flare','mine','dynamite']
export const stages=['open','done','failed']
export const integer=(v,a=0,b=99999)=>Number.isInteger(v)&&v>=a&&v<=b
export const text=(v,n=480)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[<>\u0000-\u0008]/.test(v)
export const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const list=(a,n=100)=>Array.isArray(a)&&a.length<=n
const pairs=(a,ok)=>object(a)&&Object.entries(a).every(([k,v])=>ok(k,v))
const scalar=v=>typeof v==='boolean'||integer(v,-99999)||text(v,80)
export const validFlags=a=>pairs(a,(k,v)=>validId(k)&&scalar(v))
export const counts=(a,keys,min=0)=>pairs(a,(k,v)=>keys.includes(k)&&integer(v,min))
const point=a=>list(a,2)&&a.length===2&&a.every(v=>integer(v,0,335))
const check=(ok,message)=>{if(!ok)throw Error(message)}
const only=(x,fields,source)=>{
  check(object(x),'Expected a record at '+source)
  for(const k of Object.keys(x))check(fields.includes(k),'Unknown '+k+' at '+source)
}
const idList=o=>Object.keys(o||{})
const stats=(a,keys,max,min)=>pairs(a,(k,v)=>keys.includes(k)&&integer(v,min,max))

export function checkContent(root) {
  const dialogues=root.dialogues||{},quests=root.quests||{},tokens=idList(root.tokens)
  const actors=new Set(root.maps.flatMap(m=>(m.actors||[]).map(a=>a.id)))
  const cond=(q,s)=>{
    if(q===undefined)return
    check(object(q)&&Object.keys(q).length,'Invalid condition at '+s)
    for(const [key,v] of Object.entries(q)){
      let ok=false
      switch(key){
        case 'any':case 'all':
          check(list(v,32)&&v.length,'Empty condition list at '+s)
          for(const sub of v)cond(sub,s)
          continue
        case 'not':cond(v,s);continue
        case 'flags':ok=validFlags(v);break
        case 'seen':case 'dead':ok=actors.has(v);break
        case 'claimed':ok=validId(v);break
        case 'quests':ok=pairs(v,(id,state)=>Object.hasOwn(quests,id)&&[...stages,'new'].includes(state));break
        case 'endings':ok=pairs(v,(id,end)=>Object.hasOwn(quests,id)&&Object.hasOwn(quests[id].endings||{},end));break
        case 'bag':ok=counts(v,supplies,1);break
        case 'tokens':ok=counts(v,tokens,1);break
        case 'skills':ok=stats(v,skills,300,1);break
        case 'stats':ok=stats(v,special,10,1);break
        case 'standing':ok=pairs(v,(id,n)=>validId(id)&&integer(n,-100,100));break
        case 'caps':case 'minute':ok=integer(v,0,1000000);break
        case 'map':ok=root.maps.some(m=>m.id===v);break
        case 'sneaking':case 'companion':ok=typeof v==='boolean';break
      }
      check(ok,'Unknown or invalid condition '+key+' at '+s)
    }
  }
  function effect(e,s){
    if(e===undefined)return
    only(e,['once','set','tokens','issue','bag','caps','xp','heal','harm','minutes','standing','quest','note','alarm'],s)
    check(!e.once||validId(e.once),'Invalid claim at '+s)
    if(e.set)check(validFlags(e.set),'Invalid flags at '+s)
    if(e.standing)check(pairs(e.standing,(k,v)=>validId(k)&&integer(v,-100,100)),'Invalid standing at '+s)
    if(e.tokens)check(counts(e.tokens,tokens,-99999),'Unknown pocket item or count at '+s)
    if('issue' in e)check(tokens.includes(e.issue)&&!Object.hasOwn(e.tokens||{},e.issue),'Invalid or repeated issue at '+s)
    if(e.bag)check(counts(e.bag,supplies,-99999),'Unknown goods or count at '+s)
    for(const k of ['xp','caps','heal','harm','minutes'])if(k in e)check(integer(e[k],k==='caps'?-99999:0),'Invalid '+k+' at '+s)
    if(e.note)check(text(e.note,240),'Long or invalid note at '+s)
    if(e.alarm)check(validId(e.alarm),'Invalid alarm at '+s)
    if(e.quest){
      const {id,state,ending}=e.quest
      check(Object.hasOwn(quests,id)&&stages.includes(state)&&(!ending||state!=='open'&&Object.hasOwn(quests[id].endings||{},ending)),
        'Unknown job or ending at '+s)
    }
    const prize=e.issue||e.xp>0||e.caps>0||[...Object.values(e.bag||{}),...Object.values(e.tokens||{})].some(n=>n>0)||e.standing
    check(!prize||e.once||e.quest,'Rewards need a unique claim or job change at '+s)
  }
  const hero=root.hero||{}
  check(counts(hero.bag||{},supplies)&&integer(hero.caps??0)&&integer(hero.hour??10,0,23)&&
    (!hero.weapon||weapons.includes(hero.weapon)&&hero.bag?.[hero.weapon]>0)&&
    (!hero.armor||suits.includes(hero.armor)&&hero.bag?.[hero.armor]>0)&&
    (!hero.appearance||['A','B','C','D'].includes(hero.appearance))&&
    integer(hero.hp??65,1,500)&&integer(hero.maxHP??90,hero.hp??65,500)&&integer(hero.rounds??0,0,100),'Invalid player supplies or condition')
  if(hero.intro)check(text(hero.intro,220),'Invalid opening line')
  for(const [k,v] of Object.entries(root.tokens||{}))check(validId(k)&&text(v,68),'Invalid pocket item '+k)
  for(const [id,q] of Object.entries(quests)){
    check(validId(id)&&text(q?.title,70)&&text(q.summary)&&list(q.goals,24)&&q.goals.length&&
      pairs(q.endings||{},(k,t)=>validId(k)&&text(t)),'Invalid job '+id)
    for(const g of q.goals){check(text(g.text,180)&&g.done,'Missing objective or test at '+id);cond(g.when,id);cond(g.done,id)}
  }
  for(const [id,d] of Object.entries(dialogues)){
    check(validId(id)&&object(d?.nodes)&&Object.hasOwn(d.nodes,'start')&&list(d.opening||[]),'Missing start node in '+id)
    if(d.procedure)check(builtins.includes(d.procedure),'Unknown activity in '+id)
    const link=k=>check(validId(k)&&Object.hasOwn(d.nodes,k),'Dangling node '+k+' in '+id)
    for(const rule of d.opening||[]){cond(rule.when,id);link(rule.node)}
    for(const [key,node] of Object.entries(d.nodes)){
      const s=id+'/'+key
      check(validId(key)&&text(node?.text,960)&&list(node.choices,9),'Invalid line or responses at '+s)
      for(const c of node.choices){
        only(c,['label','when','test','fail','next','apply','trade','fight','follow','tone'],s)
        check(c.tone===undefined||['good','neutral','bad'].includes(c.tone),'Invalid reply tone at '+s)
        check(text(c.label,200),'Invalid response at '+s)
        cond(c.when,s);effect(c.apply,s)
        if(c.test){cond(c.test,s);link(c.fail)}
        if(c.next)link(c.next)
        check([c.trade,c.fight,c.follow,c.next].filter(Boolean).length<=1,'Use a single destination at '+s)
      }
    }
  }
  function line(key,id){if(key)check(Object.hasOwn(dialogues,key),'Missing dialogue '+key+' on '+id)}
  for(const map of root.maps){
    checkCurtains(map,check,validId)
    const locals=new Set(map.actors?.map(a=>a.id))
    const relations=(keys,except)=>list(keys,20)&&new Set(keys).size===keys.length&&keys.every(id=>id!==except&&locals.has(id))
    check(!map.watchIds||relations(map.watchIds),'Invalid watch on '+map.id)
    const objects=new Map(map.objects.map(o=>[o.id,o]))
    if(map.dutyDoors){
      check(list(map.dutyDoors,64)&&new Set(map.dutyDoors.map(d=>d.id)).size===map.dutyDoors.length,
        'Invalid duty door list on '+map.id)
      for(const d of map.dutyDoors){
        only(d,['id','a','b'],map.id)
        const o=objects.get(d.id)
        check(o?.door&&!o.lock&&!o.door.locked&&!o.action&&!o.trap&&point(d.a)&&point(d.b)&&String(d.a)!==String(d.b),
          'Only a public leaf can serve a shift on '+d.id)
      }
    }
    for(const a of map.actors||[]){
      const id=a.id
      if(a.workPlan){
        only(a.workPlan,['post','bed','service'],id)
        const {post,bed,service}=a.workPlan
        check(validId(post)&&!!objects.get(bed)?.fitting&&a.shifts?.length&&map.dutyDoors&&
          (service==null||['trade','care','food','gate','permit','repair'].includes(service)),'Invalid staffing on '+id)
      }
      check((!a.skin||skins.includes(a.skin))&&(!a.ai||bodies.includes(a.ai))&&
        (!a.appearance||['A','B','C','D'].includes(a.appearance))&&(!a.faction||validId(a.faction))&&
        (!a.role||text(a.role,48))&&(!a.weapon||weapons.includes(a.weapon))&&(!a.examine||text(a.examine))&&
        integer(a.hp??30,1,999)&&integer(a.ac??0,0,99)&&integer(a.dt??0,0,99)&&integer(a.dr??0,0,100)&&
        integer(a.xp??0)&&integer(a.caps??0)&&integer(a.reach??4,1,24)&&
        counts(a.bag||{},supplies)&&stats(a.stats||{},special,10,1)&&stats(a.skills||{},skills,300,0)&&
        list(a.patrol||[],48)&&(a.patrol||[]).every(point),'Invalid resident, gear or route on '+id)
      check(!a.friends||relations(a.friends,id),'Invalid household link on '+id)
      if(a.shifts){
        check(list(a.shifts,16),'Too many stops on '+id)
        a.shifts.forEach((stop,i)=>{
          only(stop,['at','kind','cell','dir','line','when'],id)
          cond(stop.when,id)
          check(integer(stop.at,0,1439)&&(!i||stop.at>a.shifts[i-1].at)&&activities.includes(stop.kind)&&
            (stop.kind==='patrol'?a.patrol?.length&&!stop.cell:point(stop.cell))&&
            (stop.dir==null||integer(stop.dir,0,5))&&(!stop.line||text(stop.line,140)),'Check shift time and destination on '+id)
        })
      }
      if(a.shop)check(counts(a.shop.bag,supplies)&&integer(a.shop.caps??0)&&integer(a.shop.barter??30,0,200),'Invalid shop on '+id)
      cond(a.when,id);line(a.dialogue,id);effect(a.onDeath,id)
    }
    for(const o of map.objects){
      if(o.landmark)check(text(o.landmark,42),'Invalid map label on '+o.id)
      if(o.examine)check(text(o.examine),'Invalid Look on '+o.id)
      if(o.contents){
        const c=o.contents
        check(o.container&&counts(c.bag||{},supplies)&&counts(c.tokens||{},tokens)&&integer(c.caps??0),'Invalid contents in '+o.id)
        effect(c.apply,o.id)
      }
      if(o.door)check(!(o.door.locked&&o.door.open),'Open and locked at '+o.id)
      if(o.lock)check((o.container||o.door)&&(!o.lock.key||tokens.includes(o.lock.key))&&
        (!o.lock.hint||text(o.lock.hint,200))&&integer(o.lock.level??0,0,300),'Invalid lock '+o.id)
      if(o.trap)check((o.action||o.door||o.container)&&integer(o.trap.damage,1,70)&&integer(o.trap.level??25,0,300)&&(!o.trap.hint||text(o.trap.hint,200)),
        'Invalid trap '+o.id)
      if(o.action){
        check(!o.container&&!o.door,'Use a separate fixture for '+o.id)
        const b=o.action
        only(b,['verb','dialogue','target','apply','test','fail','skill','change','regional'],o.id)
        if(b.regional!==undefined)check(typeof b.regional==='boolean'||b.regional==='freight','Invalid road link '+o.id)
        if(b.change){
          only(b.change,['by','broken','after'],o.id)
          check(text(b.change.after)&&!b.target&&!b.dialogue,'A moved or broken prop needs its own Look text on '+o.id)
        }
        line(b.dialogue,o.id)
        if(b.verb)check(text(b.verb,28),'Invalid verb at '+o.id)
        if(b.skill)check(targetSkills.includes(b.skill),'Choose a targeted Skilldex skill on '+o.id)
        if(b.target)check(objects.get(b.target)?.door,'Missing switch door at '+o.id)
        cond(b.test,o.id);effect(b.apply,o.id)
        if(b.fail)check(text(b.fail,200),'Invalid feedback on '+o.id)
      }
    }
    for(const e of map.exits||[]){
      cond(e.when,e.id)
      check(integer(e.minutes??2,0,1440)&&(!e.denied||text(e.denied,180)),'Invalid crossing rule on '+e.id)
    }
    const seen=new Set()
    check(list(map.triggers||[]),'Invalid triggers in '+map.id)
    for(const t of map.triggers||[]){
      check(validId(t.id)&&!seen.has(t.id)&&point(t.cell)&&integer(t.radius??0,0,10),'Invalid trigger on '+map.id)
      seen.add(t.id);cond(t.when,t.id);effect(t.apply,t.id);line(t.dialogue,t.id)
    }
  }
}
