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
  ['trail-courier-watch','f.road-bid','reformist',{'k.pass-reformist':1},'Six hundred caps on your head,”'],
  ['trail-courier-watch','k.pass-reformist',1,{'f.road-bid':'reformist'},'Marsh wants me back'],
  ['fitch','f.fitch-cup',true,{'f.paper-inhalation':true,'f.paper-riot':true},'Mind if I set my coffee'],
  ['g-tess','f.g-sheets',true,{'f.g-reactor':'scram','f.beds-safe':true},'Beth’s sending the bathhouse queue over.',false],
  ['g-mort','f.beds-safe',true,{'f.g-leased':'paid'},'Are you going far once you'],
  ['g-dottie','f.g-out',true,{'f.g-wire':true,'f.g-traced':true,'f.g-letter':true},'The Stacks are cold'],
  ['g-mina','f.g-leased','paid',{'f.g-letter':true},'We’ll run the night shift, long'],
  ['m-lupe','f.m-ready',true,{'f.m-voted':true,'f.m-can-swear':true},'If the hearing asks who you'],
  ['m-ruth','f.m-dawn',true,{},'Take your seat by the cups'],
  ['m-artie','f.m-bridge','crew',{},'Lend him the sound'],
  ['m-oren','f.m-dawn',true,{'f.m-lease':'hidden'},'One kernel of corn weighs next'],
  ['r-receiver','f.m-proof',true,{'f.m-corn':'split'},'Two gross tonnes'],
  ['cooper','f.fen-turn','second',{},'Soon as he can bend his'],
  ['spoons','f.ivy-fed',true,{},'The kids can walk under a'],
  ['off-shift','f.paz-fed',true,{'f.line-served':true},'Catch me at shift change, by'],
  ['vern','f.work-redding',true,{'f.weighed':true,'f.published':true},'Flecks of gold'],
  ['vern','f.published',true,{'f.work-redding':true,'f.weighed':true,'k.weight':1},'This limp? Gout. I’ve got expensive'],
  ['cassidy','f.tin',true,{'f.weighed':true},'You can pay me'],
  ['heel','f.delivery',true,{'f.night-over':true,'f.flatbed':'ramp'},'Crushed flowers and half a splintered'],
  ['croupier','k.carbon',1,{},'Present your own'],
  ['halpern','f.ore-lease','freed',{},'The ore cage climbs up empty—without'],
  ['una','f.delivery',true,{'f.offer':'keys'},'The caravan driver asked if I'],
  ['voss','f.delivery',true,{'k.carbon':1},'If either of you dies'],
  ['voss','k.carbon',1,{'f.delivery':true},'Hold up Fitch’s carbon'],
  ['caleb','f.night-over',true,{'f.flatbed':'ramp'},'Someone chalked FOURTEEN on the far'],
  ['seat-curve','k.folio',1,{'f.stairs':true},'Let him run a finger'],
  ['rent-room','k.axle',1,{'f.delivery':true,'f.work-reno':true,'f.yard-fen':'aboard','f.yard-ivy':'aboard','f.yard-paz':'aboard','f.second-meeting':'hands','f.night-over':true},'Set the bent wheelbarrow pin on'],
  ['pit-boss','e.isolated',true,{'f.quiet':true},'Half the district bulbs are dead.'],
  ['porter','f.shutters',true,{'f.bess-free':true,'k.repo':2,'f.second-meeting':'hands'},'The armored Assessor swivels on its'],
  ['seat-civil','f.oath','lupe',{'f.stairs':true,'f.bells':2,'f.g-leased':'paid','t.gecko_leased_saved':true,'t.modoc_leased_freed':true,'f.bess-free':true,'f.ore-lease':'freed','f.truck':'rescued','f.v-link':true,'e.mark-gecko':true,'e.aid-gecko':true,'e.mark-modoc':true,'e.aid-modoc':true},'Ask Lupe to call in their pledge'],
  ['seat-brass','k.ledger',1,{'f.stairs':true,'f.bells':2,'e.cass':true,'f.oath':'lupe'},'File the assay convoy'],
  ['seat-brass','e.cass',true,{'f.stairs':true,'f.bells':2,'k.ledger':1,'f.oath':'lupe'},'Give Cass’s transit'],
  ['seat-chair','k.folio',1,{'f.stairs':true,'f.bells':2,'k.carbon':1,'f.oath':'lupe'},'File the original'],
  ['rail-wash','f.second-meeting','hands',{'f.yard-result':'cut','f.met-line':true},'A driver starts'],
  ['trail-poster-lead','f.road-wanted',true,{},'Joke around and offer to pose',false],
  ['wet-hire','f.sacrifice','Sneed',{'f.quiet':true,'f.mill':true,'f.open-lock':true,'f.bells':4},'The relief valve pedal is pinned'],
  ['trail-inspection-lead','f.road-authority',true,{},'Show her the official transit seal'],
  ['trail-courier-watch','f.fitch-copy',true,{'f.road-bid':'chiefServant'},'Show him Fitch’s countersign'],
  ['ladle','t.chiefServant',true,{'k.carbon':1,'f.fitch-copy':true},'They told me to use'],
  ['watch-hire','f.command-post','pass',{'f.reader':true,'f.bells':3},'The sentry steps aside'],
  ['peltry','f.k-over',true,{'f.work-klamath':true,'f.k-safe':true,'f.k-in':'handy'},'Two pairs of wool socks dry'],
  ['lookout','t.klamath_spring_diverted',true,{'f.work-klamath':true,'f.k-safe':true,'t.modoc_freight':'trappers','t.modoc_seed_corn':'split','f.k-over':true},'We’ll be chewing boot leather before'],
  ['k-owner','f.work-klamath',true,{},'The Duntons ran our bathhouse runoff'],
  ['k-cold','f.k-home',2,{},'Four wet handprints'],
  ['peltry','f.k-safe',true,{'f.work-klamath':true,'f.k-in':'handy'},'The first sacks'],
  ['lookout','f.k-in','handy',{'f.work-klamath':true},'A rescue bell-rope hangs inside, and'],
  ['dray','f.work-den',true,{'f.den-open':true},'The baker sells it'],
  ['butch-hand','f.den-way','order',{'f.work-den':true,'k.ash-order':1,'f.den-open':true},'I’ll make my mark'],
  ['kellerman','f.m-lease','hidden',{'f.work-den':true,'f.den-open':true},'I have a location'],
  ['miller','f.den-back',true,{'f.slice':true},'Leave it open.'],
  ['brand-left','f.den-free',true,{'f.den-end':'free'},'The foreman has to'],
  ['m-lupe','f.m-voted',true,{'f.m-dawn':true},'She tucks the spare tin plate'],
  ['levy','t.brokerWrit',true,{},'Your Broker’s Writ lies open on'],
  ['almonds','t.brokerWrit',true,{},'Give Sal the Broker'],
  ['jumper','f.bh-clear',true,{},'A man down by'],
  ['dry-shift','f.bh-relieved',true,{'f.bh-clear':true,'f.bh-split':true,'f.bh-delivered':true,'f.latch-road':true},'You got a job'],
  ['cup-man','f.bh-delivered',true,{'f.latch-road':true,'f.bh-clear':true,'f.bh-split':true,'f.bh-relieved':true,'t.latch_joined':true,'f.paid-latch':'heard','f.bh-braced':true},'They can get to the'],
  ['trail-binding-lead','f.bh-delivered',true,{},'Draw the wheel ruts'],
  ['bear-team','f.work-navarro',true,{},'The corporal keeps'],
  ['pen-man','f.lot-done',true,{},'Manifest said Lot Fourteen was one'],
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
