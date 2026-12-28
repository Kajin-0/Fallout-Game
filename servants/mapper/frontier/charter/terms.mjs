// Local counter-offers. The customer may walk away or go through the
// ordinary barter screen instead. A seller cannot pledge an empty shelf.
import {apply,matches} from '../../ledger.mjs'
import {tradingHours} from '../../rotations.mjs'
import {say,exit,close} from './counter.mjs'

// Stock, cash ask, concession, work if the player cannot talk it down.
// A kickback is an alternative to the work and leaves a bad taste.
export const terms=[
  ['dw-socket','rope',30,24,45,'Got any short rope lengths going cheap?','Short? Any shorter and I’d have to sell you two. Tell you what—I could use somebody to twist the frayed ends.',
    'Those frayed ends already cost you two buyers.','Splice the frayed rope ends.','Watch out for the green strands—well water rotted ’em.'],
  ['dw-flint','healingPowder',25,19,32,'How much for what’s left in the mortar?','Bring me clean glass. The dry kind. I can’t put this stuff in a wet bottle.',
    'I’ll take it in the paper.','Wash the vials and dry them.','One dose. If you sneeze it’s two half doses.'],
  ['dw-cork','beer',7,5,18,'Is the last one warm?','Same price warm or cold. Say, you figured out that back door yet?',
    'Warm goes sour. Sour goes down the sink.','Wedge the back door shut.','Bottoms up. Check the bottom first.'],
  ['g-beth','healingPowder',23,18,35,'Got a discount on healing powder with a bath?','Water’s cheap and towels are cheap—finding hands who can scrub out stains costs a fortune.',
    'You’ll save a clean towel if I stop bleeding.','Scrub the stains out of the laundry.','Keep it clear of the steam or it’ll cake up.'],
  ['g-weld','flare',40,31,50,'How much burn time do I get out of a flare?','Depends—care to help me strip the grease paper off the crate first?',
    'Those flares are past the expiration date on the wrapper.','Unwrap and sort the signal kit.','If it lights at all, it’ll burn bright all at once.'],
  ['g-lenny','healingPowder',22,17,30,'What does a shift in the clinic buy?','About what you could put on a thumbnail. We need the cots turned.',
    'You’ll save on bed space if I can walk.','Turn the mattresses.','You left one of the good ones facing up. I do that myself.'],
  ['g-jane','meatJerky',7,4,24,'Any meat left on the ends?','Enough for a sandwich, if you bring a little sandwich. Somebody has to scrape the block.',
    'Sell the ends now while they still bend.','Scrape the butcher block.','Here. Chew the way the lines go.'],
  ['minutes-game','mutatedFruit',14,10,30,'What about the fruit with the spots?','The fruit’s fine. The spots are the trouble. Know how to sort out a bad one?',
    'Tell the card players it’s a marked deck.','Sort out the bruises.','Got a bargain there. Missed one.'],
  ['heaps-drum','rope',31,23,48,'Is that coil on the hoist for sale?','Still holds its own weight—price depends on whether you help me haul it down.',
    'Sell it to me now and save buying a new hoist hook.','Unreeve the spare tackle line.','Congrats—you bought the smell along with it.'],
  ['apron-trays','boxOfNoodles',42,33,52,'Anybody cancel their lunch order?','One guy—my regular’s first in line for it, awful punctual for a fellow who owes me caps.',
    'Cash up front beats another one of his IOUs.','Slip a little extra under the tray.','Never saw you walk past—and neither did he.',3],

  ['m-bertie','iguanaOnAStick',24,19,34,'Do you sell the odd ones?','Six toes or five, they sit the same on a plate. You handy with the spit?',
    'Count the toes. That’s one and a half for the price of two.','Mind the fire.','Anyone asks, that was a drumstick.'],
  ['m-dove','healingPowder',24,18,34,'Got anything cheaper than stitches?','If I did I’d lose the sewing trade. You good at threading needles?',
    'Let me take care of the small holes myself.','Thread the fine needles.','You brought your own blood. Good.'],
  ['m-agnes','mutatedFruit',12,9,20,'Got any bruised fruit selling cheap?','Not till I sort the crate, and the chickens keep trying to help.',
    'Cut me a deal on a bruised one now and I’ll buy more at harvest.','Shoo the chickens back while she sorts.','Keep your fingers tucked in till you’re off the yard.'],
  ['porches-milk','boxOfNoodles',41,34,45,'Are you holding onto the last box of noodles?','Just the cardboard box—I need something sturdy to carry a clutch of eggs.',
    'Fold an egg box out of heavy wrapping paper instead.','Weave her a small straw egg basket.','Fancy eating right there—cooking directions printed on all four sides.'],
  ['pens-break','meatJerky',7,5,19,'How much for the tough piece?','Tough? Don’t let her hear you. That was her cousin.',
    'I’ll keep quiet if you make it a little cheaper.','Bring the feed sacks in.','Face the road when you eat.'],
  ['soak-glove','rope',32,24,42,'Is that drying rope ever coming down?','Soon as the last hide dries—or somebody pays to move ’em onto a drying frame.',
    'Move ’em now and bill the next tanner for a clean line.','Move the drying hides onto a wooden frame.','It’ll soften right up when it rains—might be waiting a while, though.'],

  ['r-issuer','flare',43,34,55,'Can I get a flare at crew rates?','Crew rates are for crew. Course, I’ve got a roster packed with crew names nobody ever checks.',
    'Write off a cracked casing as spoilage.','Slip him caps to keep the roster closed.','That’s one less flare to count tonight.',4],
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
  ['chips-washer','antidote',63,50,62,'Who’s next in line for an antidote dose?','Whoever pulls the next ticket—course, the dispenser’s busted, so I call numbers in whatever order catches my eye.',
    'Every cap in my pocket has a lucky number on it.','Slip him extra for a better spot in line.','Next! Looks like that’s you.',6],
  ['scrip-left','healingPowder',25,20,38,'What’s the going rate for healing powder?','Mine’s got actual medicine in it, not just dust—I take honest coin and clean vials.',
    'I’ll pay in straight caps if you skip the scrip markup.','Scrub out the dirty bottle necks.','Keep the cork stopper—a souvenir of our boom times.'],
  ['flats-outfitter','rope',31,23,48,'What do you use on the light sled?','Line just like this one. I lend it out and get it back in knots.',
    'That’s a lot of joins for the price.','Untangle the traces.','The shortest bit held longest.'],

  ['bottles-pour','whiskey',34,25,42,'Can I buy before the show?','Patrons only. A small consideration makes you a patron. Cost of the show just went up.',
    'Sell me a seat with a bad view.','Put a little cash under the coaster.','You’re sitting behind the post.',4],
  ['soles-stuff','rope',32,25,44,'What are you using in the soles?','Old rope cut into inch lengths. There’s one piece here I haven’t started on.',
    'I’m buying it before you have to cut it.','Cut the other scraps to size.','Take it before I remember what I paid.'],
  ['dropper-house','healingPowder',25,19,38,'Does that scoop measure a dose?','It measures a scoop. You want to pay for what you get, we weigh it out.',
    'You can leave it a grain light.','Clean the balance pans.','Hold your breath while I tip it.'],
  ['dowry-house','beer',8,5,20,'Can I buy a beer without a wedding invitation?','No invitation, no beer—unless, of course, you’re family.',
    'I’m the cousin who stacks the chairs after everyone passes out.','Slip a little cash into the bride’s jar.','They never could keep track of all the cousins anyway.',2]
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
      haggle(api,a)&&pay((low?'Too much—take this.':t.offer)+'  $'+t.net+'.','offer'),
      pay(t.work+(t.bribe?'  $'+(t.net+t.bribe)+' including $'+t.bribe+' under the table.':'  $'+t.net+', '+t.minutes+' min.'),special),
      pay((low?'I’ll buy one.':'I’ll take one.')+'  $'+t.ask+'.','ask'),exit('Never mind.'))
  }
  if(!line||node||line.plate||line.pen||line.choices.length>=9)return
  const i=line.choices.findIndex(c=>c.trade&&matches(session,c.when))
  if(i<0)return
  const choices=line.choices.slice()
  choices.splice(i+1,0,{label:t.topic,next:'deal'})
  return {...line,choices}
}
