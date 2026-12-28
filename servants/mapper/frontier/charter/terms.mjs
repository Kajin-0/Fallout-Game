// Local counter-offers. The customer may walk away or go through the
// ordinary barter screen instead. A seller cannot pledge an empty shelf.
import {apply,matches} from '../../ledger.mjs'
import {tradingHours} from '../../rotations.mjs'
import {say,exit,close} from './counter.mjs'

// Stock, cash ask, concession, work if the player cannot talk it down.
// A kickback is an alternative to the work and leaves a bad taste.
export const terms=[
  ['dw-socket','rope',30,24,45,'Any short lengths?','Short? If it was any shorter I’d have to sell you two. I could use somebody to twist the ends.',
    'Those ends cost you the sale twice already.','Splice the cut ends.','Mind the green strands. That’s where the well ate it.'],
  ['dw-flint','healingPowder',25,19,32,'How much for what’s left in the mortar?','Bring me clean glass. The dry kind. I can’t put this stuff in a wet bottle.',
    'I’ll take it in the paper.','Wash the vials and dry them.','One dose. If you sneeze it’s two half doses.'],
  ['dw-cork','beer',7,5,18,'Is the last one warm?','Same price warm or cold. Say, you figured out that back door yet?',
    'Warm goes sour. Sour goes down the sink.','Wedge the back door shut.','Bottoms up. Check the bottom first.'],
  ['g-beth','healingPowder',23,18,35,'Got a cut rate with the bath?','Water’s cheap. Towels are cheap. People who can get stains out cost the earth.',
    'You save a towel if I stop bleeding.','Work out the stains.','Keep clear of the steam till it cakes.'],
  ['g-weld','flare',40,31,50,'How much light do I get?','Depends. You want to help strip the grease paper first?',
    'Past the date on that paper.','Unwrap the signal kit.','If it lights at all, it’ll light all at once.'],
  ['g-lenny','healingPowder',22,17,30,'What does a shift in the clinic buy?','About what you could put on a thumbnail. We need the cots turned.',
    'You’ll save on bed space if I can walk.','Turn the mattresses.','You left one of the good ones facing up. I do that myself.'],
  ['g-jane','meatJerky',7,4,24,'Any meat left on the ends?','Enough for a sandwich, if you bring a little sandwich. Somebody has to scrape the block.',
    'Sell the ends now while they still bend.','Scrape the butcher block.','Here. Chew the way the lines go.'],
  ['minutes-game','mutatedFruit',14,10,30,'What about the fruit with the spots?','The fruit’s fine. The spots are the trouble. Know how to sort out a bad one?',
    'Tell the card players it’s a marked deck.','Sort out the bruises.','Got a bargain there. Missed one.'],
  ['heaps-drum','rope',31,23,48,'That piece on the hoist for sale?','Carries its own weight. Value of the rope depends on who takes it down.',
    'Sell now and save on a new hook.','Unreeve the spare tackle.','You bought the smell, too.'],
  ['apron-trays','boxOfNoodles',42,33,52,'Anybody cancel lunch?','One. My man’s first in line for it. He’s punctual for a fellow who owes me money.',
    'Cash before the whistle beats another IOU.','Slip a few dollars in with the tray.', 'Didn’t see you come through. Neither did he.',3],

  ['m-bertie','iguanaOnAStick',24,19,34,'Do you sell the odd ones?','Six toes or five, they sit the same on a plate. You handy with the spit?',
    'Count the toes. That’s one and a half for the price of two.','Mind the fire.','Anyone asks, that was a drumstick.'],
  ['m-dove','healingPowder',24,18,34,'Got anything cheaper than stitches?','If I did I’d lose the sewing trade. You good at threading needles?',
    'Let me take care of the small holes myself.','Thread the fine needles.','You brought your own blood. Good.'],
  ['m-agnes','mutatedFruit',12,9,20,'Any seconds in the crate?','No seconds till I sort them. The chickens keep trying to help.',
    'Buy a second now. Sell me the rest at harvest.','Hold the chickens off.','Watch your fingers till you’re off the place.'],
  ['porches-milk','boxOfNoodles',41,34,45,'You keeping the last box?','The box, yes. Need something to carry a clutch of eggs.',
    'Fold another out of the stiff wrapping.','Weave a little straw basket.','Pretty fancy eating. Directions on four sides.'],
  ['pens-break','meatJerky',7,5,19,'How much for the tough piece?','Tough? Don’t let her hear you. That was her cousin.',
    'I’ll keep quiet if you make it a little cheaper.','Bring the feed sacks in.','Face the road when you eat.'],
  ['soak-glove','rope',32,24,42,'That line ever going to come down?','When the last hide dries. Or somebody pays to dry it on a frame.',
    'Bill the next man for a clean line as well.','Move the hides to a frame.','It’ll soften when it rains. Might take a while.'],

  ['r-issuer','flare',43,34,55,'Can I get one at crew rates?','Crew rates are for crew. I’ve got a book full of crew. Nobody ever asks to see it.',
    'Write off a cracked one against spoilage.','Pay to keep the book closed.','One less thing to count tonight.',4],
  ['r-rent','beer',7,5,25,'Bottle come with a pillow?','It can if you know how to stuff one. Half the beds here sleep two to a pillow.',
    'I’ll leave the bottle on the sill. Save you the deposit.','Pick the twigs out of the ticking.','Don’t sleep on the cap.'],
  ['r-wade','meatJerky',7,4,26,'Is that jerky or saddle leather?','Depends where you bite. You staying to see the last team off?',
    'My saddle costs less by the pound.','Take a turn at the hitching rail.','Change your mind, it makes a fair heel.'],
  ['downtown-pawn','beer',9,6,26,'What’s a forfeited drink go for?','Principal and interest. There’s good money in unclaimed bottles if you label them right.',
    'Interest stopped when the owner quit drinking.','Tie new tags to the empties.','He won’t be coming back for that one.'],
  ['tables-soda','iguanaOnAStick',26,20,44,'Did the customer walk out?','Had to. Lost his return fare. Left me holding the kitchen order.',
    'Drop the table charge and I’ll take it.','Carry the empty trays.','No tip. Just as well I didn’t iron my apron.'],
  ['arcade-load','rope',32,24,40,'Who’s getting the last coil?','Man who’ll take a little weight off my hands. Three boxes and a broken cart.',
    'I can save you a trip if you cut the price.','Take a box under each arm.','Third one’s empty. Just building my reputation.'],

  ['arcs-bar','rotGut',8,5,22,'Anything underneath the good stuff?','There’s a jar under the sink for the things I don’t want in the sink.',
    'I’m doing you a favor. That’ll eat the jar.','Wash the long glasses.','Open it outdoors.'],
  ['chips-washer','antidote',63,50,62,'Who gets the next dose?','Someone with a number. Machine’s broke. I take numbers in the order I see them.',
    'There’s a number on every dollar I’ve got.','Pay for a better place in line.','Next. That would be you.',6],
  ['scrip-left','healingPowder',25,20,38,'What’s the going rate for dust?','Mine’s got a little medicine in it. I take honest money and clean bottles.',
    'I’ll pay in silver if you waive the exchange.','Scrub the bottle necks.','You keep the stopper. A souvenir of our prosperity.'],
  ['flats-outfitter','rope',31,23,48,'What do you use on the light sled?','Line just like this one. I lend it out and get it back in knots.',
    'That’s a lot of joins for the price.','Untangle the traces.','The shortest bit held longest.'],

  ['bottles-pour','whiskey',34,25,42,'Can I buy before the show?','Patrons only. A small consideration makes you a patron. Cost of the show just went up.',
    'Sell me a seat with a bad view.','Put a little cash under the coaster.','You’re sitting behind the post.',4],
  ['soles-stuff','rope',32,25,44,'What are you using in the soles?','Old rope cut into inch lengths. There’s one piece here I haven’t started on.',
    'I’m buying it before you have to cut it.','Cut the other scraps to size.','Take it before I remember what I paid.'],
  ['dropper-house','healingPowder',25,19,38,'Does that scoop measure a dose?','It measures a scoop. You want to pay for what you get, we weigh it out.',
    'You can leave it a grain light.','Clean the balance pans.','Hold your breath while I tip it.'],
  ['dowry-house','beer',8,5,20,'Could I buy one without an invitation?','No wedding, no beer. Unless, of course, you’re family.',
    'I’m the cousin who puts the chairs away.','Buy in on the happy side.','They never did meet all the cousins.',2]
].map(([id,item,ask,net,minutes,topic,pitch,offer,work,receipt,bribe])=>({id,item,ask,net,minutes,topic,pitch,offer,work,receipt,bribe,key:'terms-'+id}))

function sale(session,a,t){
  const {visit:v,api}=session
  const person=api.actor(a.id),stock=api.state.merchants?.['stall-'+a.id]
  if(!a.shop||a.id!==t.id||!session.map.actors.includes(a)||!v.seen[a.id]||v.rewards[t.key]||
     v.flags.signed||v.deaths[a.id]||v.away?.[a.id]||!person||person.hostile||person.dead||
     session.closing?.(a)||session.opinion?.(a)<0||tradingHours(a,api.state.clockMin,session))return
  if(stock?.bag[t.item]>0)return stock
}
const haggle=(api,a)=>api.skill('barter')>=(a.shop.barter||30)||api.skill('speech')>=(a.shop.barter||30)+12
function buy(session,a,t,how){
  const shop=sale(session,a,t),{api}=session
  if(!shop||how==='offer'&&!haggle(api,a))return false
  const tip=how==='tip',cost=how==='ask'?t.ask:t.net+(tip?t.bribe:0)
  if(!apply(session,{once:t.key,bag:{[t.item]:1},caps:-cost,minutes:how==='labor'?t.minutes:1,set:{[t.key]:how}}))return false
  shop.caps+=cost
  if(!--shop.bag[t.item])delete shop.bag[t.item]
  if(tip)api.karma(-1)
  return true
}
export function bargain(session,a,line,node,shut){
  if(!a.shop)return
  const t=terms.find(e=>e.id===a.id)
  if(!t)return
  const {api,visit:v}=session
  if(node==='deal-paid'&&v.rewards[t.key])return close('“'+t.receipt+'”')
  if(shut||!sale(session,a,t))return
  if(node==='deal'){
    const low=api.stat('intelligence')<4,special=t.bribe?'tip':'labor'
    const pay=(label,how)=>({label,exchange:()=>buy(session,a,t,how),next:'deal-paid'})
    return say('“'+t.pitch+'”  '+api.item(t.item)+'  ·  $'+t.ask,
      haggle(api,a)&&pay((low?'Too much.':t.offer)+'  $'+t.net+'.','offer'),
      pay(t.work+(t.bribe?'  $'+(t.net+t.bribe)+' including $'+t.bribe+' under the table.':'  $'+t.net+', '+t.minutes+' min.'),special),
      pay((low?'Pay.':'I’ll take one.')+'  $'+t.ask+'.','ask'),exit('Never mind.'))
  }
  if(!line||node||line.plate||line.pen||line.choices.length>=9)return
  const i=line.choices.findIndex(c=>c.trade&&matches(session,c.when))
  if(i<0)return
  const choices=line.choices.slice()
  choices.splice(i+1,0,{label:t.topic,next:'deal'})
  return {...line,choices}
}
