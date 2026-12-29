// A second way to steal, off the counter instead of out of somebody’s
// pockets. This is one distraction per counter, not a second copy of stock.
import {page,ensure} from '../../project.mjs'
import {use} from '../author.mjs'
import {apply} from '../../ledger.mjs'
import {say,close,exit} from './counter.mjs'
import {lines} from './plans.mjs'

export const chances=[
  ['yard','bay-press','dw-socket','lighter',8,'Press jaw','A pocket lighter holds the work ticket down.','Let the ticket slip under the jaw and palm the lighter.'],
  ['square','clinic-sinks','dw-flint','healingPowder',14,'Clinic basin','A packet of medicine lies between the towels.','Fold the powder into a towel and take it.'],
  ['square','saloon-edge','dw-cork','beer',3,'Rinsing end','Full bottles go on the left. Empties go on the right.','Move a full bottle across and claim it as yours.'],

  ['meter','freight-scales','g-weld',3,0,'Weighing money','There’s a little catch under the change tray.','Trip the catch and pocket three dollars in loose change.'],
  ['harp','care-jar','g-lenny','healingPowder',9,'Clinic canister','A white packet rests just inside a little tin throat.','Put two fingers through and fish out the powder.'],
  ['harp','harp-bottles','g-jane','beer',4,'Short stack','A cold bottle sweats behind a row of brown glass.','Put an empty in its place and take the beer.'],
  ['return','stores-cover','g-lin','radX',-4,'Lid under canvas','The yard’s pills are wrapped in oiled paper. A corner sticks out.','Pull the corner until a dose of Rad-X comes free.'],
  ['minutes','union-game','minutes-game',4,-2,'Table money','There’s a coin slot for the house cut and a screw hole next to it.','Tilt the table and shake four dollars into your lap.'],
  ['heaps','copper-spool','heaps-drum','rope',-6,'Winding stock','One short coil of rope sits ready for pickup, held by a loose slipknot.','Carry the rope out on your arm like a delivery.'],
  ['apron','canteen-racks','apron-trays','boxOfNoodles',10,'Tray shelf','The return shelf and the food shelf meet behind the jars.','Reach through with a tray and hook a box of noodles.'],

  ['supper','shop-till','m-bertie',2,10,'Produce till','Small coins have worked through a split in the till.','Widen the split and let two dollars drop down your cuff.'],
  ['supper','mend-rack','m-dove','healingPowder',5,'Dry goods rack','One long sleeve dangles over the medicine basket.','Reach down the sleeve and take the powder.'],
  ['acres','beck-desk','m-agnes','mutatedFruit',11,'Windfall board','Fruit for sale lines the windowsill. The wind is rising.','Bump the sill and catch the first fruit under your coat.'],
  ['porches','inn-beer','porches-upstairs','beer',0,'Cooling row','Every room gets a bottle. One room is between tenants.','Slip the spare beer into your bag.'],
  ['cellars','meal-sink','cellars-soup','boxOfNoodles',3,'Soup rinse','A breakfast order hangs in a sling below the tap.','Cut the string and stash the box of noodles.'],

  ['platform','depot-stall','r-issuer','flare',6,'Freight desk','One signal flare keeps the dispatch sheets from blowing off.','Leave a stick under the cord and take the flare.'],
  ['beds','house-stool','r-rent',2,14,'Rent stool','Small change rolls under the foot rail when a tenant pays up.','Kneel to tie your boot and come up two dollars richer.'],
  ['hoof','loading','r-wade','meatJerky',7,'First load','Lunch for the unloading crew lies just inside the lip of the cart.','Bury a strip of jerky under your own supplies.'],
  ['downtown','doc-screen','downtown-pull','healingPowder',0,'Screen pocket','A little cloth pocket lets pills pass unseen from one side to the other.','Keep the powder that comes through.'],
  ['arcade','grain-jars','arcade-feed','mutatedFruit',4,'Tall glass','A distorted reflection hides the bottom layer of fruit.','Pick the last piece up from behind the jar.'],

  ['slice','van','slice-used','lockpicks',-12,'Secondhand cart','A little ring of steel picks dangles below the tailboard.','Lift the ring without letting the picks knock together.'],
  ['arcs','parade','arcs-bar',3,3,'Drinks pool','A strip of paper curls over the bar’s share of the take.','Drag three dollars back with the strip.'],
  ['flats','dead','flats-outfitter','meatJerky',7,'Hanging lunch','A line of stiff black meat runs from a dead tree to the outfitter’s post.','Break off the strip nearest the tree.'],
  ['scrip','book-bins','scrip-left','healingPowder',6,'Sample bin','A folded twist of healing powder peeks out from under the sample bin’s false bottom.','Slip it between two fingers and leave the lid open.'],

  ['commercial','sign','commercial-guns','fmj223',-9,'Cartridge display','They use real rounds to hold down the price slips.','Roll a rifle round into your palm.'],
  ['bottles','last-beer','bottles-pour','whiskey',-5,'Private reserve','The good stuff stands in squat bottles behind the rotgut.','Slide the whiskey down your boot.'],
  ['soles','rack','soles-stuff','rope',-2,'Hanging coils','The heavy display rope ends in a bundle of loose coils.','Loop a coil under your belt as you pass.'],
  ['induction','trade-bins','induction-hardware','smallCell',-11,'Used batteries','The test cells look just like the duds. One is still warm.','Slip the live cell into a pocket.'],
  ['seconds','salt','seconds-house','healingPowder',8,'White tins','Two packets of healing powder sit out for display, three are stacked for sale, and one rests loosely on the lid.','Tuck the loose powder inside your sleeve.'],
  ['dowry','pie','dowry-house','rotGut',5,'Wedding lunch','A bottle of rotgut wrapped in a white napkin; someone tried chewing the knot loose.','Take the bottle and leave the wrapping behind.']
].map(([map,prop,owner,take,bonus,name,look,tryIt])=>({map,prop,owner,take,bonus,name,look,tryIt,id:'lift-'+owner}))

export function layOut(root){
  for(const c of chances){
    const m=page(root,c.map),o=m?.objects.find(p=>p.id===c.prop)
    ensure(o&&!o.action&&!o.examine&&!o.door&&!o.container&&m.actors.some(a=>a.shop&&a.id===c.owner),'Missing counter '+c.map+' '+c.prop)
    Object.assign(o,use(c.name,c.look,lines(root,c.id,c.look),'Inspect'))
    o.action.skill='steal'
    o.action.fail=c.look
  }
}

const conscious=t=>!!t&&t.hp>0&&!t.dead&&!t.ko&&!t.stun
function available({session,s,d,v,f},c){
  const till=s.merchants?.['stall-'+c.owner]
  if(v.here!==c.map||v.rewards[c.id]||f.signed||d[c.owner]||!till||
    !session.map.actors.some(a=>a.id===c.owner&&a.shop)||!session.api.present().some(t=>t.id===c.owner&&conscious(t)&&!t.hostile))return
  if(typeof c.take==='number'?till.caps>=c.take:till.bag?.[c.take]>0)return till
}
function eyes({session,api,d,s}){
  const spots=[],local=api.present()
  for(const a of session.map.actors){
    if(d[a.id]||s.companion?.id===a.id||a.faction==='creature'||/^(Rat|Scorpion|Dog)$/.test(a.skin))continue
    const t=local.find(n=>n.id===a.id)
    if(!conscious(t)||t.blind||t.resting||t.escape||t.hostile||!t.isNpc||t.isRat||t.isDog)continue
    const n=api.distance(t,api.player)
    if(n>5||session.zone.mapper.trace(t,api.player,'sight'))continue
    spots.push({t,n})
  }
  return spots.sort((a,b)=>a.n-b.n)
}
export function lift(x,c){
  const {session,api,s,t}=x
  const shop=available(x,c),m=session.zone.mapper,item=session.zone.zoneProps['part-'+c.prop]
  if(!shop||api.battle()||!item||!m.closeTo(item,api.player))return false
  const watch=eyes(x),w=watch.find(({t})=>t.id===c.owner)?.t||watch[0]?.t
  const penalty=w?((w.perception??5)-5)*4+Math.min(15,5*(watch.length-1)):0
  const attempt=api.skillRoll('steal',c.bonus+(s.sneak?15:0)-penalty)
  const cash=typeof c.take==='number',pay=cash?{caps:c.take}:{bag:{[c.take]:1}}
  const outcome=attempt.ok?'taken':w?'caught':'fumbled'
  if(!apply(session,{once:c.id,set:{[c.id]:outcome},...(attempt.ok?pay:{})}))return false
  if(attempt.ok){
    if(cash)shop.caps-=c.take
    else if(--shop.bag[c.take]===0)delete shop.bag[c.take]
    return true
  }
  api.hide()
  api.sound('denied')
  if(w){
    s.sneak=false
    t.caughtBy??={}
    t.caughtBy[w.id]=true
    api.say(w,'Hey! Thief!')
    api.note(w.name+' saw you. Nothing changed hands.')
    session.stolen(w,!!(w.weapon||w.brawler||w.faction==='vcSecurity'))
  }else api.note('Your fingers slip—so much for that chance.')
  return false
}
function counter(x,c,source){
  if(x.v.here!==c.map||source?.id!==c.prop)return close('Nothing here worth grabbing.')
  const status=x.f[c.id]
  if(status)return close(status==='taken'?'The spot is empty.':status==='caught'?'They’ll be watching for that trick.':'You missed your chance.')
  if(!available(x,c))return close('Nothing left unattended on the counter today.')
  return say(c.look+' '+(eyes(x).length?'Someone nearby has a clear line of sight on you.':'Nobody is looking right now.'),
    {label:c.tryIt,exchange:()=>lift(x,c)},exit('Keep your hands to yourself.'))
}
export const rack=Object.fromEntries(chances.map(c=>[c.id,(x,key,source)=>counter(x,c,source)]))
