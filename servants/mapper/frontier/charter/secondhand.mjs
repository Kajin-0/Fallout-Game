// The same person can have more to say after the player returns. The
// stamp is the number of arrivals THEN, not the number of conversations.
// Loading a slot, or closing and reopening the counter, never advances it.
import {exit,say,once} from './counter.mjs'

// These are small opportunities, never promises of cargo beyond what
// was actually carried. A lunch cannot replace a load of winter grain.
export const encounters=[
  ['supper','m-bertie','unload-cart-toast','Settle that bet?',
    '“I won the cap. He swallowed it.” A boy holds up a pair of tongs.',
    'Wait for him to cough. Pinch the cap out.','Bertie hangs it up out of reach.',8,1],
  ['meter','g-weld','unload-cart-bell','Does it ring?',
    '“Sure does. On the minute. On the half minute. Know a knot that won’t slip?”',
    'Tie a loop in the end.','The next shift comes in all at once.',14,1],
  ['tables','tables-soda','unload-cart-peel','Where did the pips go?',
    'She has them in a damp glass. “Some people here plant the oddest things. Every one of them expects a return.”',
    'Give her a bit of fruit for another glass.','She makes room in the window.',2,1,{bag:{mutatedFruit:-1}}],
  ['pens','pens-break','unload-cart-shade','A little shade goes a long way.',
    '“They liked the shade fine. Then they ate the corner.”',
    'Hold it taut while he takes up the slack.','There’s enough room under the corner for the dog.',24,1],
  ['slice','slice-used','unload-cart-salt','That feed the watchman?',
    '“He’s asking for a bed now. I don’t know where people get these ideas.”',
    'Lend a hand carrying a cot.','The back door can only be opened from the bed.',26,1],
  ['flats','flats-outfitter','unload-cart-proof','Get the pitch off?',
    '“Came right off. So did a little hide.” The needle has gone through a thumb.',
    'Wash and bind it.','He ought to have the use of it by next week.',11,1,{xp:7}],
  ['scrip','scrip-left','unload-cart-wick','Did I miss the parade?',
    '“Truck wouldn’t turn over. Laid the flags out, too.”',
    'Roll them up before the next dust storm.','He claps twice, very slowly. “Now you’ve seen it all.”',19,1],
  ['dropper','dropper-house','unload-cart-paste','You find a use for the powder?',
    '“Read the directions. It says one to a glass. He took that to mean one glass of it.”',
    'Draw a spoon on the other packets.','The new directions are very small.',31,1],
  ['beds','r-rent','unload-cart-bunk','Raise the rates again?',
    '“Customers are charging me now. They figured out the return on the empties.”',
    'Wash the bottles for the return load.','The boarders pass the hat.',30,0,{caps:3}],
  ['return','g-lin','unload-cart-lunch','How long did it last?',
    '“An hour. Longer than their lunch break.” There’s a sliver in the blade of the saw.',
    'Back it out one tooth at a time.','She tests it on a much softer piece of steel.',18,1],
  ['dowry','dowry-house','unload-cart-table','Any sober relations?',
    '“One. Too young to reach the table. He’s had it all.” The child is wide awake.',
    'Make a rattle from the empty bottle.','For the first time all night the presents are safe.',9,1],
  ['soak','soak-glove','unload-cart-stretch','Get the backs even?',
    '“Near enough for work. You want to try them on?” A rack of identical left gloves.',
    'Sit and sort through the rejects for mates.','He finds three pairs for the kill floor.',35,1],
  ['meter','g-ned','tap-dry','Where did the water go?',
    'He shows you the return cock. “Try washing out a line with what comes out of the dirty end.”',
    'Set a pan under the elbow.','A steady drip. He can rinse a cup with that.',12,1],
  ['harp','g-buckle','g-sheets','What about the sheets on loan?',
    '“Counted a row of them coming off the line. Came up a pillow short.”',
    'Help turn out the ones stuck inside each other.','The missing one comes out in two pieces.',16,1],
  ['return','g-cole','g-saw','Anyone fixing the shoe?',
    '“Fixing it three times a shift. Look where the pin’s biting.”',
    'Tap in a shim.','He takes his good hand off the emergency lever.',27,1,{xp:9}],
  ['hall','g-ida','g-traced','Cold side still cold?',
    '“As of this morning.” Ida is passing a tin around to buy a spare set of gloves.',
    'Put $4 in the tin.','She gives it a shake and goes on to the next shift.',1,1,{caps:-4}],
  ['supper','m-val','m-voted','What do you do with all the cups?',
    '“Wash them in the good water. Nobody wants to catch what the other fellow’s got.”',
    'Dry the cups.','By the last shelf you can tell the farms by the feel of the handles.',33,1],
  ['barn','m-clove','m-lamp-out','Back to school?',
    '“Class out here today. Inside they spend the hour looking out. Here I can’t get them to look up.” A spelling lesson in the dirt.',
    'Help trace the letters.','Six different ways to spell a machine gun. All of them loud.',40,1],
  ['scales-m','m-holt','m-mark','Two loads on one scale?',
    '“Sure. One after the other. The teams have other ideas.”',
    'Stand at the head of one team.','A new hitching rail gets a good workout.',26,1],
  ['platform','r-pride','help-line','Want a hand with that pot?',
    '“Hold it while I scrape. Anything you can get off the side with a spoon is yours.”',
    'Get an arm around the pot.','A meal, if you’re not too particular.',24,0,{heal:4}],
  ['siding','r-stripe','wheel-jam','What broke on the siding?',
    '“Same thing as always. Last three teeth. They sell them in sets of four.”',
    'Sort the old ones for a good match.','He taps the new teeth with his knuckle. No rattle.',37,1],
  ['siding','r-bee','bess-free','Still weighing dirt?',
    '“Paying the double shift. Men who came up out of that cage have forgotten what they’re worth.”',
    'Read the weights aloud.','One man turns around and comes back for the odd penny.',21,1],
  ['slice','miller','slice','That heel was hard.',
    '“Bad knives. Cut it any thinner and I’d lose the ends of my fingers.”',
    'Turn the grindstone.','The next heel goes to a man with no front teeth.',14,1],
  ['den','dray','den-free','How’s the box trade?',
    'He has a long scuff down one boot. “Only empty ones this morning. Help me get the straps off.”',
    'Strip the hand loops off the freight bed.','He drops them down a privy. “Wrong size.”',22,1],
  ['pegs','pegs-rent','k-home','How wet were they?',
    '“Wet enough for two.” The bedding sags on the line.',
    'Wring out the heavy blankets.','A little yellow grain comes out in the water.',24,1],
  ['bath','k-owner','k-key','Anybody miss that key?',
    '“Bathers keep asking for it to lock the screens. Doesn’t fit a thing round here.”',
    'Rig a bolt from the inside.','It gets a test just as you step out.',25,1],
  ['stooks','k-stock','k-lean','How will the first camp eat?',
    '“Off the trap line, like they used to. Can’t afford to wait for the first hide.”',
    'Leave a strip of jerky.','A little something for the walk out. It won’t feed the camp.',1,1,{bag:{meatJerky:-1}}],
  ['airline','airline-shifts','bh-vent','Which way is the air going?',
    'She spreads her fingers over a grate. “Better this way. Now we have to sweep.”',
    'Brush the dust off the lower screens.','You find a little nest of cloth round the housing.',25,1],
  ['bonds','porter','met-supper','Get anything left over from supper?',
    '“Two hats, a coat and an entire set of teeth.” The clack as he turns out the next pocket is unmistakable.',
    'Help sort them by table.','A lucky match. A pair of plates goes missing.',17,0,{xp:10}],
  ['redline','redline-driver','list','Anyone running for the kitchens?',
    '“Short a driver. I told them my eyes are no good at night.” He’s cleaning his glasses. One lens is missing.',
    'Pay $6 toward a lens.','He holds both hands up to show the size of the print on a manifest.',2,1,{caps:-6},'public']
].map(([map,id,need,topic,scene,option,answer,minutes,rep,extra,equals])=>({
  map,id,need,topic,scene,option,answer,minutes,rep,extra,equals,flag:'errand-'+id,stamp:'since-'+id
}))

const triggers=new Map(encounters.map(row=>[row.id,row]))
const matches=(f,row)=>row.equals?f[row.need]===row.equals:!!f[row.need]
const times=(v,row)=>v.regions[row.map]?.visits||0

export function markVisit({v,f}){
  for(const row of encounters)if(!f[row.stamp]&&matches(f,row)){
    f[row.stamp]=Math.max(1,times(v,row))
  }
}

export function again(session,source,line,node,shut){
  const v=session.visit,f=v.flags
  const row=triggers.get(source.id)
  if(shut||!row||row.map!==v.here||!f[row.stamp]||times(v,row)<=f[row.stamp]||
      !matches(f,row)||f.signed||v.deaths[row.id]||v.away?.[row.id]||session.opinion?.(source)<0)return
  if(f[row.flag]){
    if(node==='errand-paid')return say(row.answer,exit('Leave.'))
    return
  }
  if(node==='errand'){
    const {flag,option,minutes,rep,extra,scene}=row
    const cost=minutes>1?' ('+minutes+' min)':''
    const standing=rep?{[session.map.site]:rep}:undefined
    return say(scene,once(flag,option+cost,{[flag]:true},'errand-paid',{minutes,standing,...extra}),exit('Some other time.'))
  }
  if(!line||node||line.pen||line.plate)return
  const choices=line.choices.slice()
  choices.splice(Math.max(0,choices.length-1),0,{label:row.topic,next:'errand'})
  return {...line,choices}
}
