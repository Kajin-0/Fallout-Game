// Let the next shift discover a repair. Time is the same clock used to
// price the walk back here. An absent trader cannot stock a closed stall.
import {ensure,page} from '../../project.mjs'
import {yes,open,end} from '../lines.mjs'
import {aftermath} from '../districts/traces.mjs'

const pending=id=>'due-'+id
const visible=id=>'later-'+id
// Map, source fixture, hours to take effect, placed object, offsets,
// scale and the new description on the original fixture.
export const results=[
  ['klamath','inn-stove',4,'black-pot',42,21,.82,'A fresh kettle steams at the edge of the stove, and the soup smells of onions this time.'],
  ['flats','shed-vat',22,'hide',64,43,.74,'A whole hide lies by the rinse tub, supple on both sides.'],
  ['pegs','steam-machine',6,'blanket',35,27,.83,'A wrung-out blanket lies folded in a neat square—getting the brown stain out will have to wait.'],
  ['stooks','calve-cow',7,'sacks',-67,34,.61,'A second feed sack went down as fast as the first, and both heads are begging for a third.'],
  ['den','bread-sink',3,'bucket-lid',-51,34,.86,'A new pail holds clean wet cloths, one bearing a crisp handprint in flour.'],
  ['den','repairs-drive',12,'tyre',52,37,.8,'A cart wheel sits up on blocks for service—the brake finally holds a load.'],
  ['slice','sell-till',12,'empty-slatted-box',36,29,.8,'An empty crate catches the change now—ordinary wood doing the job of the old rigged magnet.'],
  ['spine','kitchen-oven',8,'tray',40,32,1.35,'A fresh baking tray sits cooling with a few crumbs and not a single broken crust.'],
  ['scrip','tank-unit',18,'drum',51,22,.73,'They set a steel drum underneath to catch the flow, and it’s already more than half full.'],
  ['airline','tower-samples',30,'crate',54,27,.72,'Someone packed up the duplicate ore samples to sell to tourists—never mind there hasn’t been a tourist in years.'],
  ['cisterns','wet',6,'pewter-cup',-28,11,1.38,'A second, spotless cup now hangs tied right to the handle of the first.'],
  ['towelling','plant-pipe',6,'wooden-stool',46,27,.8,'They saved the newly dry corner for a stool—no drip, no mildew.'],
  ['reno','shop-irons',4,'tray',51,18,.94,'The lamp shines down on a surgical tray—and the little bone saw is spotless. Suspiciously spotless.'],
  ['east-side','house-oven',8,'split-wood',-57,30,.72,'A neat bundle of kindling sits tied up for resale; the cook can get by on gas for a while.'],
  ['keys','laundry-return',20,'empty-box',-42,20,.73,'A cardboard box waits under the return slot with a cartoon sock drawn on the side.'],
  ['mangle','water',14,'bottles',98,-29,1.1,'They’re bottling clean water between shifts now, and a price sign has gone up over the tap.'],
  ['school','step',5,'book',27,17,1.19,'A primer sits propped open beside the repaired step, showing the words for bell, door, and hand in three different scripts.'],
  ['supper','mend-bed',9,'bedroll',74,25,.8,'Two bedrolls lie side by side—somebody sat up all night beside the patient.'],
  ['pens','dam',6,'rope-end',69,30,.96,'The worn halter lies in the dirt while the new collar sits neatly padded and sewn shut.'],
  ['beds','wash-drain',9,'rush-mat',57,12,.79,'Somebody spread a sleeping mat right where the wash water used to collect.']
].map(([room,prop,hours,proto,dx,dy,size,text])=>({room,id:'job-'+room+'-'+prop,hours,text,prop,proto,dx,dy,size}))

export const traces=results.map(t=>[t.room,t.prop,visible(t.id),t.proto,t.dx,t.dy,t.size])
export function settleIn(root){
  aftermath(root,traces)
  for(const {room,prop,id,text} of results){
    const o=page(root,room).objects.find(o=>o.id===prop)
    ensure(o?.action?.dialogue===id,'Shift without its repair '+id)
    const d=root.dialogues[id]
    d.nodes.later=end(text)
    d.opening.unshift(open(yes(visible(id)),'later'))
  }
}

// One change in local stock from the deal you actually made. Cash-only
// purchases have no effect. No free item is credited to the player.
export const supply=[
  ['dw-socket',18,'rope',1,'Spliced enough scrap offcuts together for one more road coil.'],
  ['dw-flint',9,'healingPowder',1,'A clean vial saved a dose of powder that would’ve gone damp.'],
  ['dw-cork',20,'beer',1,'One bottle of beer survived the night out by the back door.'],
  ['g-weld',6,'flare',1,'Turned up a working flare tucked under the last crate wrap.'],
  ['g-lenny',8,'healingPowder',1,'Had fewer bedsores to dress today, so a little healing powder went back on the shelf.'],
  ['g-jane',4,'meatJerky',1,'Trimmed closer to the block this morning and got an extra strip of jerky out of it.'],
  ['minutes-game',8,'mutatedFruit',1,'One of the bruised fruit came out sound, so it’s back on the stand.'],
  ['heaps-drum',16,'rope',1,'Had time to cut the lifting rope to size and put the rest out for sale.'],
  ['apron-trays',6,'meatJerky',-1,'Gave a strip of jerky to a worker who lost his lunch.'],
  ['m-bertie',12,'iguanaOnAStick',1,'Managed to roast an extra iguana stick without burning it.'],
  ['m-agnes',18,'mutatedFruit',1,'Got one more piece of fruit to market before the hens pecked it.'],
  ['pens-break',24,'rope',1,'Emptying the cattle lot left us with a spare length of tie rope.'],
  ['soak-glove',12,'rope',1,'Got a dry length of tie rope to spare.'],
  ['r-issuer',6,'beer',-1,'Pulled a beer off the shelf just to keep a loudmouth quiet.'],
  ['arcade-load',16,'rope',1,'The return freight load needed one less tie-down rope.'],
  ['chips-washer',12,'healingPowder',-1,'Had to patch up a regular who got shoved out of line.'],
  ['flats-outfitter',18,'rope',1,'Untangled another usable run of line out of those knots.'],
  ['bottles-pour',4,'beer',-1,'The doorman took a bottle for holding the seat by the post.'],
  ['soles-stuff',20,'rope',1,'Had enough leather for ten pairs without cutting into the last coil of rope.'],
  ['dowry-house',6,'rotGut',-1,'An actual cousin turned up, so we had to pour him a drink.']
].map(([seller,hours,item,delta,text])=>({seller,id:'terms-'+seller,hours,item,delta,text}))

const shifts=new Map([...results,...supply].map(t=>[t.id,t]))
export function startShift({api,visit:v},effect){
  const t=shifts.get(effect.once)
  if(!t||t.seller&&v.flags[t.id]!==(t.delta<0?'tip':'labor'))return
  // String form also covers players well past the winter deadline.
  if(v.flags[pending(t.id)]==null)v.flags[pending(t.id)]=String(api.state.clockMin+t.hours*60)
}
export function nextShift({visit:v,api,map}){
  const f=v.flags,s=api.state
  let moved=false
  for(const {id,seller,room,item,delta} of shifts.values()){
    const due=f[pending(id)],key=visible(id)
    if(!due||f[key]||!v.rewards[id]||s.clockMin<Number(due))continue
    if(seller){
      if(!map.actors?.some(a=>a.id===seller&&a.shop))continue
      const bag=s.merchants?.['stall-'+seller]?.bag
      if(!bag||v.deaths[seller]||v.away?.[seller]||!api.present?.().some(t=>t.id===seller&&!t.dead&&!t.hostile))continue
      const amount=(bag[item]||0)+delta
      if(amount>99999||amount<0){
        // Never borrow from future deliveries if the stock is already gone.
        f[key]='dry'
        continue
      }
      if(amount)bag[item]=amount
      else delete bag[item]
    }else if(room!==v.here)continue
    f[key]=true
    moved=true
  }
  return moved
}

export function mention({visit:v},a,line,shut){
  const t=supply.find(t=>t.seller===a.id)
  if(!t||!line||shut||line.pen||line.plate||v.flags[visible(t.id)]!==true)return
  return {...line,text:line.text+'\n“'+t.text+'”'}
}
export function verifyShifts(v,clock){
  if(!v)return
  for(const {id,hours,seller,delta} of shifts.values()){
    const due=v.flags?.[pending(id)],seen=v.flags?.[visible(id)]
    if(due==null&&seen==null)continue  // compatible with earlier F06 exports
    ensure(v.rewards?.[id]&&typeof due==='string'&&String(Number(due))===due&&Number.isSafeInteger(Number(due))&&
      Number(due)>=hours*60&&Number(due)<=clock+hours*60&&
      (!seller||v.flags[id]===(delta<0?'tip':'labor'))&&
      (seen==null||(seen===true||seller&&seen==='dry')&&Number(due)<=clock),'Invalid shift record '+id)
  }
}
