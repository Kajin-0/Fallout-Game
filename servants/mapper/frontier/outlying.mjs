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
      'A sail has torn loose above a salt pan. The crew has set the table for six.',
      (x,y)=>Math.abs(y+x*.28-814)<69?'trail':x>930||y<470?'salt':'dirt')
    set(['shirt-pole',634,435,post],['short-pole',778,390,post],['short-pole',1284,520,post],
      ['short-pole',964,632,post],['rust-splash',1165,341,flat],['bent-pole',1591,446,post],
      ['bottles',912,468,low],['ceramic-sinks',1146,493,pile],['bathtub',1322,436,low],
      ['sacks',1455,484,bank],['splayed-salt-spines',882,783,waste],
      ['card-table',687,518,focus('Dinner for six','Six spoons, each with a new hole drilled in the bowl.')],
      ['blanket',614,558,flat],['lumber',1224,698,bank])
    point('tapped-barrel',969,539,'Taste','Drinking barrel','Patches of white have bloomed all around the bung.',
      'The brine has eaten through the wall between the two tanks. Someone has hung a clean dipper on the bad side.',[
        ['red','Knock the tap out. Lose both tanks.','The last drop leaves a little white star on your boot.',{minutes:3}],
        ['rig','Make a still out of the pans. 2 hours.','It drips about as fast as a man can lick. A line is forming in the dust.',{minutes:120,xp:12}]],
      [['oil',991,600],['bend-pipe',1087,566,{scale:.74}]])
  }
  {
    const {point,set}=find('echo','Choir Gap',862,266,25,
      'A gust blows down a cut in the ridge. It sounds remarkably like an argument.',
      (x,y)=>Math.abs(y+.4*x-889)<83?'trail':y+.4*x>889?'ash':'fell')
    for(const [i,x] of [563,676,798,945,1103,1253].entries())
      set([i===4?'bent-pole':'vent-stack',x,573-i*51,post])
    set(['mine-rubble-fan',390,472,pile],['cone-rock',1215,704,pile],['stones',1368,693,bank],
      ['crystalline-slab',1053,702,pile],['halfshaft',739,731,flat],['loose-ironstone',1628,599,low],
      ['speaking-tube',1348,264,focus('Bass pipe','Every pipe has a child’s handprint low on the iron.')],
      ['bedroll',868,398,flat],['tap-set',1016,430,bank],['crow-rock',749,876,heavy])
    point('float-valve',879,507,'Turn','Pitch wheel','A row of plugged pipes climbs the saddle.',
      'The wind plays the first three notes of the lunch whistle. One pipe keeps up a miserable moan after the others quit.',[
        ['bind','Stuff it with the old bedroll.','An agreeable chord. Down on the flats a whole shift takes an early lunch.',{minutes:5}],
        ['warn','Open the valves all the way.','The gap screams. You can hear its warning well before the first bend.',{minutes:13,xp:6}]],
      [['blanket',1112,416,{scale:.67}],['standpipe',822,552,{scale:.68}]])
  }
  {
    const {set,point}=find('chairs','Two Bits',667,357,19,
      'One barber chair. Four empty seats. The sun catches a mirror in the back of a car.',
      (x,y)=>Math.abs(y-x*.19-339)<48?'trail':x+y<982?'tilth':'dirt','below')
    set(['chair',565,461,low],['wooden-stool',716,414,low],['ash-chair',859,369,low],
      ['iron-trade-lamps',1100,336,post],['half-washstand',1343,501,low],['rush-mat',988,550,flat],
      ['car-door',791,725,bank],['cabriolet',1077,762,heavy],['shirt-pole',1192,436,post],
      ['bottles',1303,479,low],['green-bush',537,809,waste],['thorns',681,842,waste],
      ['red-chair',416,501,focus('First seat','One leg is too short. Someone has folded a wedding invitation under it.')])
    point('plank-barber-chair',992,491,'Sit','Barber chair','A boot lace runs from the foot rest to a tin cash box.',
      'For a quarter you get a shave. For a half you get your picture taken. For a dollar it won’t be used in the ad. There’s nobody here but you.',[
        ['sit','Try the foot rest.','You hear a shutter. A square of light opens and closes in the front of the car.',{minutes:2}],
        ['take','Take the change.','The box coughs up four coins and half an eyebrow.',{caps:4}]],
      [['flash-red',1058,696,{scale:.6}],['empty-box',920,556,{scale:.56}]])
  }
  {
    const {set,point,b}=find('ladle','Low Bridge',608,226,19,
      'A channel under the road is still wet. Little bare footprints climb its bank.',
      (x,y)=>Math.abs(y+.3*x-797)<67?'trail':Math.abs(x-.76*y-526)<122?'ash':'dirt')
    b.wall('rail',-.8,1.97,'u',['round-rail','round-rail',1.3,'round-rail'])
    set(['overflow-sluice',712,266,pile],['iron-grate',792,338,flat],['iron-grate',846,396,flat],
      ['bare-fountain',746,527,heavy],['oil',1091,720,flat],['green-reeds',1239,808,waste],
      ['green-reeds',1264,790,waste],['rock',937,556,bank],['mounds',1148,725,low],
      ['carpenter-board',1276,458,flat],['standpipe-west',1063,460,post],
      ['pewter-cup',639,512,focus('Ladle','A junior citizen’s name and number, very carefully struck out.')])
    point('foot-tap',936,456,'Trace','Standpipe','The handle has been filed flush. A fresh hose goes into the sand.',
      'The meter on the main says zero. An unmetered line runs to a drinking cup just outside the toll fence.',[
        ['cover','Bury the new hose.','You plant little clumps of rushes over the scars.',{minutes:19,standing:{families:1}}],
        ['break','Part out the meter.','A spring snaps. The dial begins counting backward.',{caps:3,minutes:5}]],
      [['green-reeds',985,509],['spark-coils',1053,526,{scale:.61}]])
  }
  {
    const {set,point}=find('lash','Flood Mark',513,211,18,
      'Sand up to the windows. Only the top of a farm wagon is still bright.',
      (x,y)=>Math.abs(y-x*.25-302)<123?'ash':x<820?'dirt':'salt')
    set(['wreck-cart',859,480,heavy],['sunk-wheel',999,533,bank],['stripped-tree-post',695,511,low],
      ['smashed-fence-section',1173,581,low],['sacks',1332,611,bank],['tyre',1564,621,low],
      ['snag',468,372,tree],['snag',609,332,tree],['tree',1497,826,tree],['shavings',1151,744,flat],
      ['stone-loop',455,854,low],['rock',727,725,low],
      ['pallets',1122,485,focus('Baby raft','A quilt has been knotted across these boards. Small wet tracks lead away from them.')])
    point('bent-pole',566,545,'Examine','Crest marks','High water marks have been notched into the wood.',
      'Somebody keeps raising the road and measuring from the old grade. The new bridge sits a foot below the highest cut.',[
        ['cut','Score the true flood line.','From here the notch clears the top of the wagon.',{minutes:24,xp:10}],
        ['wood','Split the post for kindling.','You split a dry armful off the top. There’s another notch under the bark.',{minutes:8}]],
      [['yellow-board',592,545,{scale:.67}],['split-wood',531,585]])
  }
  {
    const {set,point}=find('tin','The Rattle',416,293,25,
      'Rows of tin cans walk along a ridge on two strings. Something moves them from below.',
      (x,y)=>Math.abs(x+.68*y-1168)<123?'fell':Math.abs(y-697)<61?'trail':'dirt')
    for(let i=0;i<6;i++)set(['can-stack',627+119*i,482-29*i,{...flat,scale:.53}])
    set(['ground-crack',952,447,flat],['burnt-patch',788,489,flat],['black-pot',707,504,low],
      ['snag',608,489,tree],['snag',1314,323,tree],['black-pot',975,660,low],
      ['bedroll',566,593,flat],['torn-tree',1505,621,tree],['stone-loop',1222,779,bank],
      ['empty-satchel',455,568,focus('A trapper’s bag','Twine, pop cans and a handful of milk teeth.')])
    point('caved-hole',910,532,'Listen','Burrow','The cans only ring when you turn your back.',
      'There’s a litter down there. One little nose is tangled up in a cord. Teeth the size of your thumbnail work at the knot.',[
        ['cord','Cut the cord from this end.','You hear six small thumps. Something big drags the loose wire down into the dark.',{minutes:4,xp:6}],
        ['supper','Bait the hole for the trapper.','The smallest tin rattles all the way to the bottom.',{minutes:10}]],
      [['reel',928,581,{scale:.62}],['can-stack',912,521,{scale:.85}]])
  }

{
    const {set,point}=find('char','Slow Fire',151,257,21,
      'Blue smoke under a line of junipers. The ash is knee deep but nothing seems to be burning.',
      (x,y)=>Math.hypot(x-1050,(y-551)*1.6)<330?'ash':y+.34*x>1128?'trail':'grass')
    for(const [i,x] of [337,454,716,922,1339,1508].entries())set([i===4?'snag':'juniper',x,281+i%3*65,tree])
    set(['chimney',900,432,pile],['burnt-patch',964,563,flat],['chimney',1128,489,pile],
      ['split-wood',755,556,bank],['handcart',611,631,low],['black-pot',936,679,low],
      ['coal-spall',1227,596,low],['torn-tree',1301,783,tree],['lumber',1496,845,low],
      ['torn-backed-stool',552,581,focus('Smoker’s stool','The legs are cut short so your head is below the smoke.')])
    point('mineral-flue-mouth',984,577,'Feel','Earth kiln','A clay damper is hanging off its wire.',
      'Damp wood smolders under a crust of turf. A few more minutes of air and the charcoal will go up with it.',[
        ['clay','Pack mud over the crack.','The last wisp hugs the ground all the way to the trees.',{minutes:18,standing:{redding:1}}],
        ['burn','Rake out the best pieces.','The turf settles. You saved enough for a long cold night.',{minutes:6,xp:4}]],
      [['mounds',977,608,{scale:.57}],['coal-spall',839,627]])
  }
  {
    const {set,point}=find('wheel','The Eel Run',239,218,23,
      'Old waterwheel timbers are piled across a shallow channel. There’s a silver flash under every plank.',
      (x,y)=>Math.abs(841-x*.24-y)<81?'tilth':x<471||x>1400?'grass':'dirt')
    for(let i=0;i<7;i++)set(['green-reeds',536+153*i,803-36*i,waste])
    set(['lumber',836,381,pile],['broken-farm-wall',721,482,pile],['lumber',1127,669,bank],
      ['sunk-wheel',1054,518,low],['vent-pipe-return',1204,373,post],['handcart',1306,363,low],
      ['gauge-post',796,607,post],['oil',864,651,flat],['cart',386,495,pile],
      ['shirt-pole',511,481,focus('A white shirt','A line of bones is sewn along the hem. Just enough weight to work as a net.')])
    point('iron-grate',918,578,'Lift','A wicker gate','The hinge is new. The water backs up on the upstream side.',
      'Half a dozen little silver eels beat their heads against the gate. There’s a chalk mark for every pound the farm takes.',[
        ['spill','Pull the hinge and let them run.','They vanish upstream. The water sinks an inch.',{minutes:9,xp:7}],
        ['save','Wedge it tighter for the next haul.','The ditch runs full. An eel works its way through the one crack you missed.',{minutes:4,standing:{modoc:1}}]],
      [['rock',835,609,{scale:.53}],['carpenter-board',927,591,{scale:.73}]])
  }
  {
    const {point,set}=find('ring','Stump Court',293,88,21,
      'A wide circle of stumps surrounds a single desk. Deep roots have grown up through the drawers.',
      (x,y)=>Math.hypot(x-983,(y-563)*1.7)<411?'dirt':Math.abs(y+.38*x-878)<49?'trail':'grass','below')
    for(let j=0;j<9;j++){
      const a=j*.68
      set(['stripped-tree-post',980+379*Math.sin(a),557+190*Math.cos(a),{...bank,scale:.61}])
    }
    set(['juniper',421,608,tree],['tree',663,352,tree],['juniper',1300,810,tree],
      ['tree',1567,428,tree],['green-bush',795,312,flat],
      ['old-school-desk',1037,500,focus('Complaints','Somebody has carved all the verdicts into the wood. One side is blank.')])
    point('foreman-mallet',918,584,'Preside','Gavel','One last case. THE PEOPLE V. THE STATE TREE.',
      'The charge is loitering. The tree has declined to answer. A soft patch in the wood bears the print of a very small hand.',[
        ['fine','Fine it one pine cone.','A cone falls on the desk. The court accepts payment in full.',{minutes:4}],
        ['adjourn','Continue the case for a hundred years.','You put the chair back at the desk. Let the next judge sort it out.',{minutes:2}]],
      [['black-pot',1126,522,{scale:.57}],['worn-chair',985,462]])
  }
  {
    const {point,set}=find('blue','Blue Camp',313,427,22,
      'All the stones around this cookfire are wrapped in blue cloth. It’s the only clean thing here.',
      (x,y)=>y+x*.23>954?'tilth':x<780||x+y<1340?'fell':'grass')
    set(['carved-shaft',1476,393,pile],['smashed-fence-section',1336,494,post],['rock-cairn',637,412,bank],
      ['stone-loop',962,623,low],['black-pot',962,594,low],['bunk',1166,436,bank],
      ['split-wood',748,681,low],['bedroll',1139,748,flat],['bottles',1236,686,low],
      ['juniper',415,353,tree],['tree',1587,766,tree],['thorns',1509,810,waste],
      ['long-mat',667,552,focus('Bandages','Each strip ends at a different metal button. Somebody cut up a good coat for these.',flat)])
    point('shielded-cookpot',842,595,'Unwrap','Hot stones','The stones hold a gentle heat. Each bears a number.',
      'A bunk bed is rigged as a stretcher. The cloth keeps the rocks from blistering a sick man’s feet. One rock is still warm.',[
        ['heat','Use the last fuel and heat the rest.','You put the warmest one where his hands would go.',{minutes:35,standing:{clinic:1}}],
        ['rest','Borrow the stretcher for a nap.','You wake up to the smell of a coat beginning to smoke.',{minutes:85,heal:3}]],
      [['oil-light',899,641,{...light(.58),scale:.7}],['blanket',1164,439]])
  }
  {
    const {point,set}=find('glass','Singing Fence',642,487,26,
      'The sun catches glass at the foot of each property sign.',
      (x,y)=>Math.abs(y+.26*x-844)<40?'trail':x-y>310?'dirt':'ash')
    for(let i=0;i<7;i++)set([i===4?'shirt-pole':'right-board',471+i*151,587-i*37,post],
      ['bottles',529+i*151,594-i*37,{...low,scale:.78}])
    set(['loose-ironstone',830,448,waste],['crystalline-slab',1267,756,low],['salt-bush',461,866,waste],
      ['sacks',639,384,bank],['torn-tree',885,329,tree],['tyres',1180,657,low],
      ['empty-box',1112,662,focus('Postage','Two dollars a crate to bring the bottles in. Three dollars to send the empty crates back.')])
    point('radio-u',922,632,'Tune','Receiver','The tuning knob turns one of the bottles.',
      'Seven crates of bottles give you seven pitches. The wind has to be just right or the dog at the far end of the wire starts howling.',[
        ['tune','Find a pitch it likes.','You get one contented bark. At the next gust the whole fence goes out of tune again.',{minutes:32,xp:8}],
        ['cut','Salvage the wire for two bits.','Two coins were holding the contacts apart. For a while there is silence. Then someone out there starts calling for the dog.',{minutes:7,caps:2}]],
      [['amber-flask',859,612,{scale:.75}],['reel',989,694,{scale:.7}]])
  }
  {
    const {point,set}=find('knot','Last Knot',107,349,19,
      'A heavy rope disappears into a cut in the bank. On this end there are seven small tin tags.',
      (x,y)=>x-y<120?'grass':Math.abs(y-x*.23-410)<60?'trail':'fell')
    set(['tree',646,402,tree],['juniper',382,511,tree],['snag',482,479,tree],
      ['forked-ore-seam',1228,438,pile],['caved-hole',1211,589,flat],['ladder',1236,613,post],
      ['tin-marker',1091,513,post],['crystalline-slab',1450,730,low],['rock',642,772,bank],
      ['stones',1330,411,low],['bucket-lid',788,608,low],['leather-stool',771,498,low],
      ['reel',931,506,focus('Belay','Each man got a safety line as long as his arm. The drop is a good thirty feet.')])
    point('tip-wagon',964,632,'Haul','Tip wagon','The rope is wound around the rear axle.',
      'A bag hangs halfway down. Something heavy inside it shifts every time you take the slack up. A line of ants runs down the rope.',[
        ['haul','Turn the axle till the bag comes up.','Seven packed lunches. A shame about the ants.',{minutes:24,xp:6}],
        ['down','Ease it all the way down.','Two quick pulls. Then the rope goes slack.',{minutes:7}]],
      [['sacks',1128,628],['halfshaft',956,727]])
  }
}
