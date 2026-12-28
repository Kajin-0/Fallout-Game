// A rest stop must be sighted before it becomes a destination. These
// arrivals add no paid line, town permit or clock exception. Each point
// has one irreversible choice in the existing party ledger.
import {place} from './sidings.mjs'
import {flat,low,light,look,narrow,talk} from './author.mjs'
import {claim,open,yes,end,opt,leave} from './lines.mjs'
import {heavy} from './settlement.mjs'

const post={...narrow,foot:[18,10]}
const tree={foot:[32,14]}
const pile={...heavy,foot:[70,29]}
const waste={...flat,scale:.77}
const bank={...low,foot:[36,18]}
const focus=(label,desc,more=low)=>({...more,...look(label,desc)})
export function forkChoice(root,key,prompt,choices){
  const opening=[],nodes={}
  const offer=choices.map(([id,line,reply,apply,when])=>{
    opening.push(open(yes(key,id),id))
    nodes[id]=end(reply)
    return opt(line,claim(key,{...apply,set:{[key]:id,[key+'-'+id]:true}}),id,when)
  })
  return talk(root,key,prompt,[...offer,leave()],nodes,opening)
}
export function outlying(root,reg){
  function find(id,title,x,y,r,hint,soil,orientation){
    const stop=place(root,reg,id,title,x,y,r,hint,soil)
    if(orientation)root.routes.sites[id].side=orientation
    const key='turn-'+id
    function point(proto,x,y,verb,label,desc,text,choices,fx,props=low){
      stop.point('touch',proto,x,y,props,label,desc,forkChoice(root,key,text,choices),verb)
      for(const [i,[piece,u,v,k]] of fx.entries()){
        stop.b.put('memory-'+i,piece,u,v,{...flat,effectFlag:key+'-'+choices[i][0],...k})
      }
    }
    return {...stop,point}
  }
  {
    const {point,set}=find('sail','White Sail',645,83,22,
      'A torn canvas sail flaps above a dry salt pan beside a long table set for six.',
      (x,y)=>Math.abs(y+x*.28-814)<69?'trail':x>930||y<470?'salt':'dirt')
    set(['shirt-pole',634,435,post],['short-pole',778,390,post],['short-pole',1284,520,post],
      ['short-pole',964,632,post],['rust-splash',1165,341,flat],['bent-pole',1591,446,post],
      ['bottles',912,468,low],['ceramic-sinks',1146,493,pile],['bathtub',1322,436,low],
      ['sacks',1455,484,bank],['splayed-salt-spines',882,783,waste],
      ['card-table',687,518,focus('Dinner for six','Six tin spoons laid out neatly — each with a fresh drain hole drilled right through the bowl.')],
      ['blanket',614,558,flat],['lumber',1224,698,bank])
    point('tapped-barrel',969,539,'Taste','Drinking barrel','White crusted salt has bloomed all around the wooden bung.',
      'Salt brine has eaten straight through the wall separating the freshwater tank from the evaporation vat — yet somebody left a clean drinking dipper hanging on the poisoned side.',[
        ['red','Knock the tap out and drain both poisoned tanks. [3 min]','The last bitter drop splashes across your boot, drying into a sharp white salt star.',{minutes:3}],
        ['rig','Rig a solar still from the salt pans to drip clean water. [2 hours]','It drips barely faster than a thirsty man can lick — and a line of travelers is already forming in the dust.',{minutes:120,xp:12}]],
      [['oil',991,600],['bend-pipe',1087,566,{scale:.74}]])
  }
  {
    const {point,set}=find('echo','Choir Gap',862,266,25,
      'Desert wind howls down a narrow ridge cut lined with iron pipes — sounding weirdly like a shouting match.',
      (x,y)=>Math.abs(y+.4*x-889)<83?'trail':y+.4*x>889?'ash':'fell')
    for(const [i,x] of [563,676,798,945,1103,1253].entries())
      set([i===4?'bent-pole':'vent-stack',x,573-i*51,post])
    set(['mine-rubble-fan',390,472,pile],['cone-rock',1215,704,pile],['stones',1368,693,bank],
      ['crystalline-slab',1053,702,pile],['halfshaft',739,731,flat],['loose-ironstone',1628,599,low],
      ['speaking-tube',1348,264,focus('Bass pipe','Every iron vent pipe carries a small child’s handprint low on the rust.')],
      ['bedroll',868,398,flat],['tap-set',1016,430,bank],['crow-rock',749,876,heavy])
    point('float-valve',879,507,'Turn','Pitch wheel','A row of plugged vent pipes climbs straight up the ridge saddle.',
      'The wind blowing across the pipes plays the first three notes of a factory lunch whistle — while one leaky pipe keeps up a miserable groan after the rest stop.',[
        ['bind','Plug the groaning pipe with the old bedroll. [5 min]','The gap settles into a pleasant chord — and down on the flats below, an entire work shift knocks off early for lunch.',{minutes:5}],
        ['warn','Open the valves all the way to turn the pass into a storm horn. [13 min]','The whole ridge screams in the gale — travelers can hear its windstorm warning well before the first blind bend.',{minutes:13,xp:6}]],
      [['blanket',1112,416,{scale:.67}],['standpipe',822,552,{scale:.68}]])
  }
  {
    const {set,point}=find('chairs','Two Bits',667,357,19,
      'One outdoor barber chair and four waiting seats sit in the scrub, sunlight glinting off a hidden lens in a parked car.',
      (x,y)=>Math.abs(y-x*.19-339)<48?'trail':x+y<982?'tilth':'dirt','below')
    set(['chair',565,461,low],['wooden-stool',716,414,low],['ash-chair',859,369,low],
      ['iron-trade-lamps',1100,336,post],['half-washstand',1343,501,low],['rush-mat',988,550,flat],
      ['car-door',791,725,bank],['cabriolet',1077,762,heavy],['shirt-pole',1192,436,post],
      ['bottles',1303,479,low],['green-bush',537,809,waste],['thorns',681,842,waste],
      ['red-chair',416,501,focus('First seat','One chair leg is too short — someone propped it level with a folded wedding invitation.')])
    point('plank-barber-chair',992,491,'Sit','Barber chair','A worn bootlace runs secretly from the foot rest to a tin cash box.',
      'A faded sign reads: “Two bits for a shave, four bits for a photo, one dollar so we don’t print your mug in our ad.” Nobody’s running the stand anymore.',[
        ['sit','Try the foot rest to see what the string triggers. [2 min]','A mechanical shutter clicks, and a small lens panel snaps open and shut behind the parked car’s windshield.',{minutes:2}],
        ['take','Pry open the tin cash box and take the change. [+4 Caps]','The jammed drawer spits out four caps and half of somebody’s shaved eyebrow.',{caps:4}]],
      [['flash-red',1058,696,{scale:.6}],['empty-box',920,556,{scale:.56}]])
  }
  {
    const {set,point,b}=find('ladle','Low Bridge',608,226,19,
      'A shaded drainage channel under the road is still wet, marked with tiny bare footprints climbing the muddy bank.',
      (x,y)=>Math.abs(y+.3*x-797)<67?'trail':Math.abs(x-.76*y-526)<122?'ash':'dirt')
    b.wall('rail',-.8,1.97,'u',['round-rail','round-rail',1.3,'round-rail'])
    set(['overflow-sluice',712,266,pile],['iron-grate',792,338,flat],['iron-grate',846,396,flat],
      ['bare-fountain',746,527,heavy],['oil',1091,720,flat],['green-reeds',1239,808,waste],
      ['green-reeds',1264,790,waste],['rock',937,556,bank],['mounds',1148,725,low],
      ['carpenter-board',1276,458,flat],['standpipe-west',1063,460,post],
      ['pewter-cup',639,512,focus('Ladle','A tin drinking cup stamped with a junior Vault City citizen’s name and number, carefully scratched out.')])
    point('foot-tap',936,456,'Trace','Standpipe','The shutoff handle has been filed smooth, and a hidden rubber hose dives straight into the sand.',
      'The official water meter on the main reads zero — someone tapped a secret, unmetered line straight to a drinking cup just outside Vault City’s toll fence.',[
        ['cover','Bury the bootleg hose under reeds so patrols won’t spot it. [19 min]','You pack damp mud and fresh clumps of rushes over the trench until the secret tap disappears.',{minutes:19,standing:{families:1}}],
        ['break','Strip the official water meter for parts. [+3 Caps, 5 min]','A brass spring snaps inside the housing, and the dial cheerfully starts spinning backwards.',{caps:3,minutes:5}]],
      [['green-reeds',985,509],['spark-coils',1053,526,{scale:.61}]])
  }
  {
    const {set,point}=find('lash','Flood Mark',513,211,18,
      'Flash-flood sand is buried up to the windows — only the bright top rail of a farm wagon pokes above the crust.',
      (x,y)=>Math.abs(y-x*.25-302)<123?'ash':x<820?'dirt':'salt')
    set(['wreck-cart',859,480,heavy],['sunk-wheel',999,533,bank],['stripped-tree-post',695,511,low],
      ['smashed-fence-section',1173,581,low],['sacks',1332,611,bank],['tyre',1564,621,low],
      ['snag',468,372,tree],['snag',609,332,tree],['tree',1497,826,tree],['shavings',1151,744,flat],
      ['stone-loop',455,854,low],['rock',727,725,low],
      ['pallets',1122,485,focus('Baby raft','A patched quilt knotted tight across floating pallets, with tiny wet tracks leading safely uphill.')])
    point('bent-pole',566,545,'Examine','Crest marks','Generations of flash-flood high-water marks have been notched into this bent timber.',
      'Road crews keep raising the causeway and measuring flood height off the buried old grade — leaving the new bridge sitting a full foot below the highest flood notch.',[
        ['cut','Score the true flood line high on the post where crews can see it. [24 min]','Measured properly, your new warning notch stands clearly above the buried wagon roof.',{minutes:24,xp:10}],
        ['wood','Split the weathered marker post for dry firewood. [8 min]','You split an armful of dry kindling off the top — and uncover an even older, higher flood notch buried under the bark.',{minutes:8}]],
      [['yellow-board',592,545,{scale:.67}],['split-wood',531,585]])
  }
  {
    const {set,point}=find('tin','The Rattle',416,293,25,
      'Rows of empty tin cans march along the ridge on tight alarm strings — and something hidden underground keeps jingling them.',
      (x,y)=>Math.abs(x+.68*y-1168)<123?'fell':Math.abs(y-697)<61?'trail':'dirt')
    for(let i=0;i<6;i++)set(['can-stack',627+119*i,482-29*i,{...flat,scale:.53}])
    set(['ground-crack',952,447,flat],['burnt-patch',788,489,flat],['black-pot',707,504,low],
      ['snag',608,489,tree],['snag',1314,323,tree],['black-pot',975,660,low],
      ['bedroll',566,593,flat],['torn-tree',1505,621,tree],['stone-loop',1222,779,bank],
      ['empty-satchel',455,568,focus('A trapper’s bag','Coils of twine, punctured soda cans, and a gruesome handful of milk teeth.')])
    point('caved-hole',910,532,'Listen','Burrow','The alarm cans only rattle whenever you turn your back.',
      'A litter of small burrow creatures huddles down in the dark, one little snout snared tightly in a trip-cord while thumbnail-sized teeth chew frantically at the knot.',[
        ['cord','Cut the cord from this end to free the trapped litter. [4 min]','Six quick thumps patter underground, then something much bigger yanks the loose wire down into the dark.',{minutes:4,xp:6}],
        ['supper','Re-bait the burrow mouth for the trapper. [10 min]','The smallest tin alarm can slips free and rattles all the way down into the dark hole.',{minutes:10}]],
      [['reel',928,581,{scale:.62}],['can-stack',912,521,{scale:.85}]])
  }

{
    const {set,point}=find('char','Slow Fire',151,257,21,
      'Thin blue smoke seeps up beneath a stand of junipers. The ash lies knee-deep, though no open flame is visible.',
      (x,y)=>Math.hypot(x-1050,(y-551)*1.6)<330?'ash':y+.34*x>1128?'trail':'grass')
    for(const [i,x] of [337,454,716,922,1339,1508].entries())set([i===4?'snag':'juniper',x,281+i%3*65,tree])
    set(['chimney',900,432,pile],['burnt-patch',964,563,flat],['chimney',1128,489,pile],
      ['split-wood',755,556,bank],['handcart',611,631,low],['black-pot',936,679,low],
      ['coal-spall',1227,596,low],['torn-tree',1301,783,tree],['lumber',1496,845,low],
      ['torn-backed-stool',552,581,focus('Smoker’s stool','All four legs have been sawed short so the charcoal burner can sit below the choking smoke.')])
    point('mineral-flue-mouth',984,577,'Feel','Earth kiln','A baked clay air damper dangles loose from its snapped wire.',
      'Damp timber is slow-baking into charcoal under a sealed turf mound. A few more minutes of air leaking through that crack and the whole kiln will flare up and burn to useless ash.',[
        ['clay','Pack mud over the cracked kiln damper to save the charcoal batch. [18 min]','The leak seals shut, and the last thin wisp of blue smoke hugs the ground all the way to the trees.',{minutes:18,standing:{redding:1}}],
        ['burn','Rake out the best finished charcoal chunks before it burns up. [6 min]','The turf roof collapses safely in — leaving you enough hot coals to outlast a freezing night.',{minutes:6,xp:4}]],
      [['mounds',977,608,{scale:.57}],['coal-spall',839,627]])
  }
  {
    const {set,point}=find('wheel','The Eel Run',239,218,23,
      'Rotted waterwheel planks are stacked across a shallow farm canal, silver flashes darting under every board.',
      (x,y)=>Math.abs(841-x*.24-y)<81?'tilth':x<471||x>1400?'grass':'dirt')
    for(let i=0;i<7;i++)set(['green-reeds',536+153*i,803-36*i,waste])
    set(['lumber',836,381,pile],['broken-farm-wall',721,482,pile],['lumber',1127,669,bank],
      ['sunk-wheel',1054,518,low],['vent-pipe-return',1204,373,post],['handcart',1306,363,low],
      ['gauge-post',796,607,post],['oil',864,651,flat],['cart',386,495,pile],
      ['shirt-pole',511,481,focus('A white shirt','A neat row of small animal bones sewn along the hem — weighted just right to cast as a fish net.')])
    point('iron-grate',918,578,'Lift','A wicker gate','A fresh iron hinge holds the wooden fish trap shut, backing up the creek upstream.',
      'Half a dozen trapped silver eels batter themselves against the wicker weir. Chalk tallies on the post track every pound the farm takes.',[
        ['spill','Pull the hinge pin and let the trapped eels run upstream. [9 min]','The silver eels shoot upstream in a flash, and the backed-up ditch drops a clean inch.',{minutes:9,xp:7}],
        ['save','Wedge the fish gate tighter for Modoc’s next haul. [4 min]','The farm ditch fills right up — though one determined eel wriggles straight through the single gap you missed.',{minutes:4,standing:{modoc:1}}]],
      [['rock',835,609,{scale:.53}],['carpenter-board',927,591,{scale:.73}]])
  }
  {
    const {point,set}=find('ring','Stump Court',293,88,21,
      'A neat ring of sawn tree stumps encircles a weathered school desk, thick roots pushing up straight through the drawers.',
      (x,y)=>Math.hypot(x-983,(y-563)*1.7)<411?'dirt':Math.abs(y+.38*x-878)<49?'trail':'grass','below')
    for(let j=0;j<9;j++){
      const a=j*.68
      set(['stripped-tree-post',980+379*Math.sin(a),557+190*Math.cos(a),{...bank,scale:.61}])
    }
    set(['juniper',421,608,tree],['tree',663,352,tree],['juniper',1300,810,tree],
      ['tree',1567,428,tree],['green-bush',795,312,flat],
      ['old-school-desk',1037,500,focus('Complaints','Old town verdicts are carved deep across the desk wood — one whole side left strangely blank.')])
    point('foreman-mallet',918,584,'Preside','Gavel','One unfinished docket is carved into the wood: THE PEOPLE V. THE STATE TREE.',
      'The charge against the pine tree is loitering, and the defendant has declined to answer. Pressed into a soft patch of wood is a very small child’s handprint.',[
        ['fine','Fine it one pine cone and close the docket. [4 min]','As if on cue, a single pine cone thumps down onto the desk. The court accepts payment in full.',{minutes:4}],
        ['adjourn','Adjourn the case for another hundred years. [2 min]','You tuck the battered chair neatly back under the desk — let the next century’s judge sort it out.',{minutes:2}]],
      [['black-pot',1126,522,{scale:.57}],['worn-chair',985,462]])
  }
  {
    const {point,set}=find('blue','Blue Camp',313,427,22,
      'Every stone ringing this roadside cookfire is wrapped tightly in clean blue cloth — the only clean fabric in camp.',
      (x,y)=>y+x*.23>954?'tilth':x<780||x+y<1340?'fell':'grass')
    set(['carved-shaft',1476,393,pile],['smashed-fence-section',1336,494,post],['rock-cairn',637,412,bank],
      ['stone-loop',962,623,low],['black-pot',962,594,low],['bunk',1166,436,bank],
      ['split-wood',748,681,low],['bedroll',1139,748,flat],['bottles',1236,686,low],
      ['juniper',415,353,tree],['tree',1587,766,tree],['thorns',1509,810,waste],
      ['long-mat',667,552,focus('Bandages','Each clean strip ends in a metal uniform button — someone cut up a good coat to bandage a patient.',flat)])
    point('shielded-cookpot',842,595,'Unwrap','Hot stones','Smooth river stones still radiating gentle warmth, each painted with a charcoal number.',
      'A camp bunk has been rigged into a makeshift stretcher, the blue cloth keeping hot rocks from blistering a sick traveler’s feet. One rock is still warm.',[
        ['heat','Burn the last firewood to reheat the stones for the next patient. [35 min]','You wrap the warm stones back in blue cloth and tuck the warmest one right where a patient’s hands would go.',{minutes:35,standing:{clinic:1}}],
        ['rest','Borrow the warm stretcher bunk for a quick nap. [85 min, +3 HP]','You catch a solid rest — until the sharp smell of scorching blue coat wool jolts you awake.',{minutes:85,heal:3}]],
      [['oil-light',899,641,{...light(.58),scale:.7}],['blanket',1164,439]])
  }
  {
    const {point,set}=find('glass','Singing Fence',642,487,26,
      'Sunlight flashes off clusters of glass bottles wired to the base of every roadside boundary post.',
      (x,y)=>Math.abs(y+.26*x-844)<40?'trail':x-y>310?'dirt':'ash')
    for(let i=0;i<7;i++)set([i===4?'shirt-pole':'right-board',471+i*151,587-i*37,post],
      ['bottles',529+i*151,594-i*37,{...low,scale:.78}])
    set(['loose-ironstone',830,448,waste],['crystalline-slab',1267,756,low],['salt-bush',461,866,waste],
      ['sacks',639,384,bank],['torn-tree',885,329,tree],['tyres',1180,657,low],
      ['empty-box',1112,662,focus('Postage','A faded freight bill: two caps a crate to bring full bottles in, three caps to haul the empties back out.')])
    point('radio-u',922,632,'Tune','Receiver','Turning the old radio dial actually spins one of the glass bottles on a wire.',
      'Seven crates of glass bottles hum seven different wind notes down the fence line. Unless the tuning is just right, a guard dog at the far end of the wire howls non-stop.',[
        ['tune','Find a pitch the distant dog likes. [32 min]','One contented bark drifts back up the fence — until the very next desert gust blows the whole fence out of tune again.',{minutes:32,xp:8}],
        ['cut','Strip the copper tuning wire for scrap. [+2 Caps, 7 min]','Two caps were wedged in as spacers between the contacts. Silence falls — until someone out in the scrub starts calling for the dog.',{minutes:7,caps:2}]],
      [['amber-flask',859,612,{scale:.75}],['reel',989,694,{scale:.7}]])
  }
  {
    const {point,set}=find('knot','Last Knot',107,349,19,
      'A thick mining rope vanishes down a dark fissure in the hillside, seven small tin worker tags knotted to this end.',
      (x,y)=>x-y<120?'grass':Math.abs(y-x*.23-410)<60?'trail':'fell')
    set(['tree',646,402,tree],['juniper',382,511,tree],['snag',482,479,tree],
      ['forked-ore-seam',1228,438,pile],['caved-hole',1211,589,flat],['ladder',1236,613,post],
      ['tin-marker',1091,513,post],['crystalline-slab',1450,730,low],['rock',642,772,bank],
      ['stones',1330,411,low],['bucket-lid',788,608,low],['leather-stool',771,498,low],
      ['reel',931,506,focus('Belay','Each safety tether is barely an arm’s length long — right above a thirty-foot drop.')])
    point('tip-wagon',964,632,'Haul','Tip wagon','The heavy rope is wound tightly around the cart’s rear axle like a makeshift winch.',
      'A heavy burlap bag dangles halfway down the dark shaft, shifting whenever you take up slack. A busy column of ants marches straight down the rope.',[
        ['haul','Crank the wagon axle until the dangling bag comes up. [24 min]','Seven neatly packed miners’ lunches — too bad the ants beat everyone to them.',{minutes:24,xp:6}],
        ['down','Ease it all the way down to whoever’s still waiting below. [7 min]','You feel two quick, grateful tugs from the dark below — then the rope goes slack.',{minutes:7}]],
      [['sacks',1128,628],['halfshaft',956,727]])
  }
}
