// The same person can have more to say after the player returns. The
// stamp is the number of arrivals THEN, not the number of conversations.
// Loading a slot, or closing and reopening the counter, never advances it.
import {exit,say,once} from './counter.mjs'

// These are small opportunities, never promises of cargo beyond what
// was actually carried. A lunch cannot replace a load of winter grain.
export const encounters=[
  ['supper','m-bertie','unload-cart-toast','Did you settle that bet?',
    '“I won the bottlecap, and he swallowed it.” A kid holds up a pair of iron tongs.',
    'Wait for him to cough and pinch the cap free.','Bertie hangs the cap high up out of reach.',8,1],
  ['meter','g-weld','unload-cart-bell','Does that shift bell actually ring?',
    '“Sure does—on the minute and on the half-minute. Know a knot that won’t slip?”',
    'Tie a non-slip loop in the pull rope.','The next work shift comes piling in all at once.',14,1],
  ['tables','tables-soda','unload-cart-peel','Where did all the fruit seeds go?',
    'She keeps them soaking in a damp glass. “Folks here plant the oddest things, and every last one expects a harvest.”',
    'Trade her a piece of fruit for another glass.','She clears a sunny spot on the windowsill.',2,1,{bag:{mutatedFruit:-1}}],
  ['pens','pens-break','unload-cart-shade','That awning looks chewed up.',
    '“The brahmin liked the shade fine—then they ate the corner right off it.”',
    'Hold the canvas taut while he takes up the slack.','There’s just enough shade left under the corner for the dog.',24,1],
  ['slice','slice-used','unload-cart-salt','Did that stew feed the watchman?',
    '“He’s asking for a cot now. No idea where hired hands get these fancy ideas.”',
    'Help carry a spare cot inside.','The room’s so cramped the back door only opens from the bed.',26,1],
  ['flats','flats-outfitter','unload-cart-proof','Did you get the pine pitch off?',
    '“Came right off—along with a strip of my skin.” His stitching needle went straight through his thumb.',
    'Wash and bandage his thumb.','He should have the use of that hand back by next week.',11,1,{xp:7}],
  ['scrip','scrip-left','unload-cart-wick','Did I miss the parade?',
    '“Parade truck wouldn’t turn over—and I already laid all the flags out.”',
    'Help roll the flags up before the next dust storm.','He claps twice, painfully slow. “Now you’ve really seen it all.”',19,1],
  ['dropper','dropper-house','unload-cart-paste','Did you find a use for that healing powder?',
    '“Read the label—it says one dose to a glass. He took that to mean a full glass of powder.”',
    'Draw a tiny spoon on the rest of the packets.','The new dosage drawings are tiny, but nobody can misread them.',31,1],
  ['beds','r-rent','unload-cart-bunk','Raise the room rates again?',
    '“My tenants are charging me now—they figured out what the empty bottles bring in deposit.”',
    'Wash out the empty bottles for the return crate.','The boarders pass the hat and toss you a few caps.',30,0,{caps:3}],
  ['return','g-lin','unload-cart-lunch','How long did that saw blade last?',
    '“An hour—barely longer than their lunch break.” A metal sliver is jammed deep in the saw teeth.',
    'Work the sliver loose one tooth at a time.','She tests the cleared blade on a softer bar of scrap steel.',18,1],
  ['dowry','dowry-house','unload-cart-table','Any sober relatives left at the wedding?',
    '“Just one—too small to reach the table, and he’s already climbed it.” The toddler is wide awake.',
    'Make a rattle out of an empty bottle and some pebbles.','For the first time all night, the wedding presents are safe.',9,1],
  ['soak','soak-glove','unload-cart-stretch','Get those work gloves trimmed even?',
    '“Close enough for slaughtering. Wanna try ’em on?” He points at a rack of identical left-handed gloves.',
    'Sit and sort through the reject bin for right-handed mates.','He pulls three matching pairs ready for the kill floor.',35,1],
  ['meter','g-ned','tap-dry','Where did all the wash water go?',
    'He taps the rusty return valve. “Try scrubbing a pipe with whatever sludge dribbles out the dirty end.”',
    'Set a catch pan under the pipe elbow.','A slow, clean drip starts up—at least he can rinse his mug.',12,1],
  ['harp','g-buckle','g-sheets','What happened to those loaned bedsheets?',
    '“Counted every row coming off the clothesline and came up a pillowcase short.”',
    'Help untangle the damp sheets knotted inside each other.','The missing pillowcase shakes loose—in two shredded halves.',16,1],
  ['return','g-cole','g-saw','Anybody fixing that brake shoe?',
    '“Three times a shift. Look where the cotter pin’s chewing into the metal.”',
    'Tap a thin metal shim into the gap.','He finally takes his good hand off the emergency shutoff.',27,1,{xp:9}],
  ['hall','g-ida','g-traced','Is the cold side of the plant still frozen?',
    '“Still iced up as of this morning.” Ida is passing a tin cup around to buy spare insulated gloves.',
    'Drop $4 into the collection tin.','She gives the tin a grateful shake and heads for the next shift.',1,1,{caps:-4}],
  ['supper','m-val','m-voted','What do you do with all those voting cups?',
    '“Wash ’em in clean water. Nobody wants to catch whatever the next farm over has.”',
    'Help dry and stack the cups.','By the last shelf, you can tell each family’s farm just by the chipped handles.',33,1],
  ['barn','m-clove','m-lamp-out','Holding school out in the yard?',
    '“Indoor class is hopeless—they spend the whole hour staring out the window. Out here I can’t get them to look up.” The kids are scratching words into the dirt.',
    'Help trace the spelling letters in the dirt.','The kids come up with six different ways to spell “machine gun,” every one of them loud.',40,1],
  ['scales-m','m-holt','m-mark','Two wagons on one weigh scale?',
    '“Sure—one right after the other, though the brahmin teams have other ideas.”',
    'Hold the lead brahmin steady while he weighs the first wagon.','The new hitching rail gets a thorough workout.',26,1],
  ['platform','r-pride','help-line','Need a hand with that stew pot?',
    '“Hold it steady while I scrape the bottom—anything you can pry off the sides with a spoon is yours.”',
    'Brace the heavy iron pot while she scrapes.','It’s a hot meal, long as you aren’t picky about burnt crusts.',24,0,{heal:4}],
  ['siding','r-stripe','wheel-jam','What broke on the rail siding this time?',
    '“Same old story—the last three gear teeth sheared off, and the supplier only sells ’em in sets of four.”',
    'Sort through the scrap teeth for a clean match.','He raps the fitted gear teeth with his knuckle—solid, no rattle.',37,1],
  ['siding','r-bee','bess-free','Still weighing ore dirt?',
    '“Paying out the double shift. Miners who haul out of that cage half-dead forget what their backs are worth.”',
    'Read the scale weights aloud so everyone hears.','One exhausted miner turns right back around to claim the odd cap he’s owed.',21,1],
  ['slice','miller','slice','That bread heel was tough as leather.',
    '“Dull knives—slice it any thinner and I’d lose my fingertips.”',
    'Crank the grindstone while he hones his blade.','The next clean slice goes straight to an old drifter with no front teeth.',14,1],
  ['den','dray','den-free','How’s the freight-box trade going?',
    'Dray rubs a long scuff on his boot. “Only empty crates this morning. Give me a hand stripping these straps off.”',
    'Cut the hand-restraint loops off the wagon bed.','He drops the cut straps straight down a privy hole. “Wrong size.”',22,1],
  ['pegs','pegs-rent','k-home','How soaked were those blankets?',
    '“Soaked heavy enough for two men.” The damp bedding sags low on the clothesline.',
    'Help wring out the heavy wool blankets.','A few kernels of yellow grain wash out in the grey water.',24,1],
  ['bath','k-owner','k-key','Anybody miss that bathhouse key?',
    '“Bathers keep asking for it to lock the changing screens, even though it doesn’t fit a single lock in here.”',
    'Rig a simple slide-bolt on the inside of the screen.','A customer tests the latch the second you step back.',25,1],
  ['stooks','k-stock','k-lean','How’s the first trapper camp going to eat?',
    '“Off the trap line, same as the old days—can’t afford to wait around for the first pelt sale.”',
    'Leave a strip of meat jerky for the trail.','It won’t feed the whole camp, but it’ll get their scouts down the ridge.',1,1,{bag:{meatJerky:-1}}],
  ['airline','airline-shifts','bh-vent','Which way is the mine air flowing now?',
    'She holds her open palm over the floor grate. “Better this way—though now we actually have to sweep.”',
    'Brush the caked dust off the lower air screens.','You pull a rat’s nest of shredded work rags out from around the fan housing.',25,1],
  ['bonds','porter','met-supper','Anything left behind from that upstairs supper?',
    '“Two hats, an overcoat, and a full set of false teeth.” The clack as he empties the next pocket is unmistakable.',
    'Help sort the lost items by table.','One lucky match—and a pair of silver plates quietly goes missing.',17,0,{xp:10}],
  ['redline','redline-driver','list','Anyone driving tonight’s run for the kitchens?',
    '“Short a driver—I told ’em my eyes are shot at night.” He’s wiping his spectacles, one lens missing completely.',
    'Chip in $6 toward a replacement lens.','He holds both hands wide apart to show how big the print is on a freight manifest.',2,1,{caps:-6},'public']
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
