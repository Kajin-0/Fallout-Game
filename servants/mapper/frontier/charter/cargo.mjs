// A paid carry is small enough to ride in the ordinary pack. The seller
// never knows whether the customer survived, paid up or got a substitute.
// Only the local shop is live. Charge both tills exactly once.
import {apply,matches} from '../../ledger.mjs'
import {tradingHours} from '../../rotations.mjs'
import {say,exit} from './counter.mjs'

export const consignments=[
  ['toast','g-jane','m-bertie','beer',5,12,'Take this to Bertie by the wedding tables in Modoc. Her brother bet her we couldn’t brew beer out of this water.','Turns out we couldn’t—though he never said a word about the foam.'],
  ['bell','m-dove','g-weld','rope',25,35,'Weld on Meter Row in Gecko needs rope—his bell pull burned off again.','Good. The loud end hangs up where the firemen can hear it.'],
  ['peel','porches-milk','tables-soda','mutatedFruit',10,19,'Eloise at the Long Odds in Redding wants mutated fruit for her fancy drinks.','Peel for a fancy cocktail, pulp for a plain one. This’ll make six.'],
  ['shade','heaps-drum','pens-break','rope',25,36,'Clifford at the north pens in Modoc needs rope—his canvas shade is missing a tie.','Brahmin hog a lot of shade. You’d never guess it till you try sharing with ’em.'],
  ['salt','flats-outfitter','slice-used','meatJerky',5,16,'Run this to the dry goods shop by the Den bakery—it’s for the guy watching their back door.','He gets paid by the hour and eats by the minute.'],
  ['proof','arcs-bar','flats-outfitter','rotGut',5,15,'The trapper selling boots along the Klamath lines wants a bottle strong enough to strip the shine off brass.','That ought to cut the last of the pine pitch off my stitching needle.'],
  ['wick','offices-fit','scrip-left','flare',35,49,'The clearance clerk at the Broken Hills company store wants a flare—last signal for the last truck.','Driver insists on a send-off parade. One flare’s all he gets.'],
  ['paste','scrip-left','dropper-house','healingPowder',20,33,'The apothecary on Commercial Row in New Reno wants dry healing powder, still twisted in paper.','Two kinds of powder mixed together—saves me money on labels.'],
  ['bunk','bottles-pour','r-rent','beer',5,13,'Clem at the Redding flophouse is putting together the night shift’s pay.','One cold beer on every pillow. That’s what we call the luxury rate.'],
  ['lunch','arcade-feed','g-lin','meatJerky',5,12,'Take this to Lin at the Gecko return yard. Her crew eats between shifts and never gets long.','Thanks—half the time we have to take turns chewing.'],
  ['table','apron-trays','dowry-house','soda',3,15,'The woman running the dowry scales on Reno’s East Side needs soda for the guests who can’t drink liquor.','One little bottle for the whole sober half of the family.'],
  ['stretch','soles-stuff','soak-glove','rope',25,34,'Armando at the Modoc tanning pits wants rope to put a proper stretch on the hides.','That stiff wire rope slices right through a hide. This’ll do the trick.']
].map(([key,from,to,item,cost,price,order,answer])=>({key:'cart-'+key,from,to,item,cost,price,order,answer}))

function exchange(session,source,bill,taking){
  const {visit:v,api}=session,{key,item,cost,price}=bill
  const live=api.actor(source.id),till=api.state.merchants?.['stall-'+source.id]
  const accept=taking?v.flags[key]==null:v.flags[key]==='carried'
  if(!till||!live||live.dead||live.hostile||!accept||v.deaths[source.id]||
    !session.map?.actors?.includes(source)||session.closing?.(source)||tradingHours(source,api.state.clockMin,session))return false
  const pay=taking?-cost:price,qty=taking?1:-1
  if(taking&&!till.bag[item])return api.warn('Sold the last one.'),false
  if(till.caps<pay)return api.warn('Not enough in the till.'),false
  const effect={once:key+(taking?'-out':'-in'),bag:{[item]:qty},caps:pay,set:taking?{[key]:'carried'}:{[key]:'paid',['unload-'+key]:true},
    note:taking?bill.order:'Paid in full.'}
  if(!apply(session,effect))return false
  till.caps-=pay
  till.bag[item]=(till.bag[item]||0)-qty
  if(!till.bag[item])delete till.bag[item]
  return true
}
export function freight(session,source,line,key,shut){
  if(!source.shop||shut||session.visit.flags.signed)return
  const {api,visit:v}=session
  const order=consignments.find(b=>b.from===source.id)
  const bought=consignments.find(b=>b.to===source.id&&v.flags[b.key]==='carried')
  const sale=bought||order&&v.flags[order.key]!=='paid'&&order
  if(!sale)return
  const shop=api.state.merchants?.['stall-'+source.id]
  const {item,cost,price,answer}=sale
  const goods=api.item(item)
  if(key==='haul'){
    if(bought){
      const empty=shop?.caps<price
      return say('“'+answer+'” '+(empty?'The till is short. Try after you buy something.':'They count out $'+price+'.'),
        !empty&&{label:'Hand over the '+goods+'. Take $'+price+'.',exchange:()=>exchange(session,source,sale,false)},exit('Keep it for now.'))
    }
    if(v.flags[sale.key]==='carried')return say('“'+sale.order+' They offered $'+price+'.”',exit('Thanks.'))
    const out=!shop?.bag[item]
    return say('“'+sale.order+' They offered $'+price+'. Buy it here for $'+cost+'—and if they’re gone when you get there, you keep it.”'+
      (out?' We’re out of stock right now.':''),!out&&{label:'Buy one '+goods+' for $'+cost+'.',exchange:()=>exchange(session,source,sale,true)},exit('No deal.'))
  }
  if(!line||key||!line.choices.some(c=>c.trade&&matches(session,c.when)))return
  const label=bought?'You sent for '+goods+'?':v.flags[sale.key]==='carried'?'Who wanted the '+goods+'?':'Anyone buying out of town?'
  const i=line.choices.findIndex(c=>c.trade)
  return {...line,choices:[...line.choices.slice(0,i+1),{label,next:'haul'},...line.choices.slice(i+1)]}
}
