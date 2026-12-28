// A report carried, a crew sent, a vote, an exhibit or a memory.
// Paired observations of the SAME local dialogue with and without one
// fact. These are counterfactual tests. They do not walk past a guard,
// turn a record into an accessible NPC or claim 50 new conversations.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {entry,matches} from './ledger.mjs'
import {response} from './frontier/modoc/response.mjs'

// Use the real save namespaces. Other columns hold established facts,
// never a replacement dialogue or a program to run in the campaign.
const receipts=[
  ['trail-courier-watch','f.road-bid','reformist',{'k.pass-reformist':1},'Six hundred on your head'],
  ['trail-courier-watch','k.pass-reformist',1,{'f.road-bid':'reformist'},'Marsh wants me back'],
  ['fitch','f.fitch-cup',true,{'f.paper-inhalation':true,'f.paper-riot':true},'Mind if I put my cup'],
  ['g-tess','f.g-sheets',true,{'f.g-reactor':'scram','f.beds-safe':true},'Beth’s sending the queue',false],
  ['g-mort','f.beds-safe',true,{'f.g-leased':'paid'},'Are you going far?'],
  ['g-dottie','f.g-out',true,{'f.g-wire':true,'f.g-traced':true,'f.g-letter':true},'The Stacks are cold'],
  ['g-mina','f.g-leased','paid',{'f.g-letter':true},'We’ll take the night'],
  ['m-lupe','f.m-ready',true,{'f.m-voted':true,'f.m-can-swear':true},'If they want to know'],
  ['m-ruth','f.m-dawn',true,{},'Take the cups'],
  ['m-artie','f.m-bridge','crew',{},'Lend him the sound'],
  ['m-oren','f.m-dawn',true,{'f.m-lease':'hidden'},'A kernel weighs'],
  ['r-receiver','f.m-proof',true,{'f.m-corn':'split'},'Two gross tonnes'],
  ['cooper','f.fen-turn','second',{},'When he can bend'],
  ['spoons','f.ivy-fed',true,{},'The little ones'],
  ['off-shift','f.paz-fed',true,{'f.line-served':true},'Shift change.'],
  ['vern','f.work-redding',true,{'f.weighed':true,'f.published':true},'Flecks of gold'],
  ['vern','f.published',true,{'f.work-redding':true,'f.weighed':true,'k.weight':1},'That limp?'],
  ['cassidy','f.tin',true,{'f.weighed':true},'You can pay me'],
  ['heel','f.delivery',true,{'f.night-over':true,'f.flatbed':'ramp'},'Bruised flowers'],
  ['croupier','k.carbon',1,{},'Present your own'],
  ['halpern','f.ore-lease','freed',{},'The cage goes up empty'],
  ['una','f.delivery',true,{'f.offer':'keys'},'The driver asked'],
  ['voss','f.delivery',true,{'k.carbon':1},'If either of you dies'],
  ['voss','k.carbon',1,{'f.delivery':true},'Hold up Fitch’s carbon'],
  ['caleb','f.night-over',true,{'f.flatbed':'ramp'},'Chalk on the far side'],
  ['seat-curve','k.folio',1,{'f.stairs':true},'Let him run a finger'],
  ['rent-room','k.axle',1,{'f.delivery':true,'f.work-reno':true,'f.yard-fen':'aboard','f.yard-ivy':'aboard','f.yard-paz':'aboard','f.second-meeting':'hands','f.night-over':true},'Put the bent pin'],
  ['pit-boss','e.isolated',true,{'f.quiet':true},'Half the windows'],
  ['porter','f.shutters',true,{'f.bess-free':true,'k.repo':2,'f.second-meeting':'hands'},'The armored unit'],
  ['seat-civil','f.oath','lupe',{'f.stairs':true,'f.bells':2,'f.g-leased':'paid','t.gecko_leased_saved':true,'t.modoc_leased_freed':true,'f.bess-free':true,'f.ore-lease':'freed','f.truck':'rescued','f.v-link':true,'e.mark-gecko':true,'e.aid-gecko':true,'e.mark-modoc':true,'e.aid-modoc':true},'Ask Lupe to bind'],
  ['seat-brass','k.ledger',1,{'f.stairs':true,'f.bells':2,'e.cass':true,'f.oath':'lupe'},'File the assay convoy'],
  ['seat-brass','e.cass',true,{'f.stairs':true,'f.bells':2,'k.ledger':1,'f.oath':'lupe'},'Give Cass’s transit'],
  ['seat-chair','k.folio',1,{'f.stairs':true,'f.bells':2,'k.carbon':1,'f.oath':'lupe'},'File the original'],
  ['rail-wash','f.second-meeting','hands',{'f.yard-result':'cut','f.met-line':true},'A driver starts'],
  ['trail-poster-lead','f.road-wanted',true,{},'Offer to sit for a better likeness',false],
  ['wet-hire','f.sacrifice','Sneed',{'f.quiet':true,'f.mill':true,'f.open-lock':true,'f.bells':4},'The valve is held'],
  ['trail-inspection-lead','f.road-authority',true,{},'Show the seal'],
  ['trail-courier-watch','f.fitch-copy',true,{'f.road-bid':'chiefServant'},'the countersign'],
  ['ladle','t.chiefServant',true,{'k.carbon':1,'f.fitch-copy':true},'They told me to use'],
  ['watch-hire','f.command-post','pass',{'f.reader':true,'f.bells':3},'The sentry steps aside'],
  ['peltry','f.k-over',true,{'f.work-klamath':true,'f.k-safe':true,'f.k-in':'handy'},'pairs of socks dry'],
  ['lookout','t.klamath_spring_diverted',true,{'f.work-klamath':true,'f.k-safe':true,'t.modoc_freight':'trappers','t.modoc_seed_corn':'split','f.k-over':true},'We’ll be down'],
  ['k-owner','f.work-klamath',true,{},'They ran bath water'],
  ['k-cold','f.k-home',2,{},'Four wet handprints'],
  ['peltry','f.k-safe',true,{'f.work-klamath':true,'f.k-in':'handy'},'The first sacks'],
  ['lookout','f.k-in','handy',{'f.work-klamath':true},'A bell rope'],
  ['dray','f.work-den',true,{'f.den-open':true},'The baker sells it'],
  ['butch-hand','f.den-way','order',{'f.work-den':true,'k.ash-order':1,'f.den-open':true},'I’ll make my mark'],
  ['kellerman','f.m-lease','hidden',{'f.work-den':true,'f.den-open':true},'I have a location'],
  ['miller','f.den-back',true,{'f.slice':true},'Leave it open.'],
  ['brand-left','f.den-free',true,{'f.den-end':'free'},'The foreman has to'],
  ['m-lupe','f.m-voted',true,{'f.m-dawn':true},'The extra plate'],
  ['levy','t.brokerWrit',true,{},'Your Writ lies'],
  ['almonds','t.brokerWrit',true,{},'Give Sal the Broker'],
  ['jumper','f.bh-clear',true,{},'A man down by'],
  ['dry-shift','f.bh-relieved',true,{'f.bh-clear':true,'f.bh-split':true,'f.bh-delivered':true,'f.latch-road':true},'You got a job'],
  ['cup-man','f.bh-delivered',true,{'f.latch-road':true,'f.bh-clear':true,'f.bh-split':true,'f.bh-relieved':true,'t.latch_joined':true,'f.paid-latch':'heard','f.bh-braced':true},'They can get to the'],
  ['trail-binding-lead','f.bh-delivered',true,{},'Draw the wheel ruts'],
  ['bear-team','f.work-navarro',true,{},'The corporal keeps'],
  ['pen-man','f.lot-done',true,{},'They said lot fourteen'],
  ['levy','t.fullBroker',true,{'t.brokerWrit':true,'f.cut-due':true},'Call when you need']
]
export function auditWord(root){
  const where=new Map()
  for(const m of root.maps)for(const a of m.actors)if(a.dialogue)where.set(a.id,{m,a})
  const contexts=new Set(),people=new Set(),maps=new Set()
  for(const [speaker,name,value,context,phrase,reveal=true] of receipts){
    const {m,a}=where.get(speaker),d=root.dialogues[a.dialogue]
    const x=clerk(root),u=x.session,key=speaker+' '+name
    u.map=m;x.v.here=m.id;x.r.at=m.site||'wells'
    function put(path,val){
      const [owner,k]=path.split('.')
      if(val===undefined)delete x[owner][k]
      else x[owner][k]=val
    }
    for(const [k,v] of Object.entries(context))put(k,v)
    function hear(){
      const open=entry(u,d)
      const line=d.charter&&u.charterLine(a.dialogue,open,a)||response(u,d,open)
      return [line.text,...line.choices.filter(c=>matches(u,c.when)).map(c=>c.label)].join(' ')
    }
    const before=hear()
    assert(before.includes(phrase)!==reveal,key+' premature · '+before.slice(0,140))
    put(name,value)
    const arrived=hear()
    assert(arrived.includes(phrase)===reveal,key+' missing · '+arrived.slice(0,145))
    assert.equal(hear(),arrived,key+' reading consumed evidence')
    put(name)
    assert.equal(hear(),before,key+' surviving fact')
    assert(!contexts.has(key))
    contexts.add(key);people.add(speaker);maps.add(m.id)
  }
  assert(contexts.size>=50&&people.size>=37)
  console.log('PASS',contexts.size,'paired reports,',people.size,'speakers,',maps.size,'placements')
}
