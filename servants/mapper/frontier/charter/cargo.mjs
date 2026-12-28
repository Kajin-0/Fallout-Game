// A paid carry is small enough to ride in the ordinary pack. The seller
// never knows whether the customer survived, paid up or got a substitute.
// Only the local shop is live. Charge both tills exactly once.
import {apply,matches} from '../../ledger.mjs'
import {tradingHours} from '../../rotations.mjs'
import {say,exit} from './counter.mjs'

export const consignments=[
  ['toast','g-jane','m-bertie','beer',5,12,'Bertie in Modoc, by the wedding tables. Her brother bet her we couldn’t make beer out of this water.','We couldn’t. He never said anything about the foam.'],
  ['bell','m-dove','g-weld','rope',25,35,'Weld on Meter Row in Gecko. His bell pull burned off again.','The loud end’s up where the firemen can hear it.'],
  ['peel','porches-milk','tables-soda','mutatedFruit',10,19,'Eloise at the Long Odds in Redding wants fruit for her little drinks.','Peel on a fancy one, pulp in a plain one. That’ll do six.'],
  ['shade','heaps-drum','pens-break','rope',25,36,'Clifford at the north pens in Modoc. Canvas shade, one missing tie.','Cows take a lot of shade. You’d never think it till you try to share.'],
  ['salt','flats-outfitter','slice-used','meatJerky',5,16,'Dry goods at the bakery end of the Den. For the man who minds the back door.','He’s paid by the hour. He eats by the minute.'],
  ['proof','arcs-bar','flats-outfitter','rotGut',5,15,'The trapper selling boots on the Klamath lines wants a bottle of something that’ll take the shine off.','That ought to get the last of the pitch off my needle.'],
  ['wick','offices-fit','scrip-left','flare',35,49,'Clearance clerk in the company store at Broken Hills. Last signal on the last truck.','Driver insists on a parade. He gets the one light.'],
  ['paste','scrip-left','dropper-house','healingPowder',20,33,'Commercial Row in New Reno. Apothecary wants dry stock, still in the twist.','Two kinds of powder mixed together. Saves on labels.'],
  ['bunk','bottles-pour','r-rent','beer',5,13,'Clem at the hot sheets in Redding’s making up the night shift’s pay.','A cool one on every pillow. The luxury rate.'],
  ['lunch','arcade-feed','g-lin','meatJerky',5,12,'Lin, Gecko return yard. Her gang eats between shifts. They don’t get long.','We take it in turns to chew.'],
  ['table','apron-trays','dowry-house','soda',3,15,'The woman running the scales on the East Side of Reno needs something for the folks who can’t drink.','One little bottle for the entire sober side of the family.'],
  ['stretch','soles-stuff','soak-glove','rope',25,34,'Armando at the Modoc tan pits. To put a proper stretch on the backs.','That stiff stuff shears right through a hide. This’ll do.']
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
    return say('“'+sale.order+' They offered $'+price+'. You buy it here for $'+cost+'. If they’re gone, you keep it.”'+
      (out?' There’s none left in stock.':''),!out&&{label:'Buy one '+goods+' for $'+cost+'.',exchange:()=>exchange(session,source,sale,true)},exit('No deal.'))
  }
  if(!line||key||!line.choices.some(c=>c.trade&&matches(session,c.when)))return
  const label=bought?'You sent for '+goods+'?':v.flags[sale.key]==='carried'?'Who wanted the '+goods+'?':'Anyone buying out of town?'
  const i=line.choices.findIndex(c=>c.trade)
  return {...line,choices:[...line.choices.slice(0,i+1),{label,next:'haul'},...line.choices.slice(i+1)]}
}
