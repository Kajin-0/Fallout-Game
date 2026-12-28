// Abandoned settlements, not new quest hubs. There is no line, ferry
// or rumour to them. Each can be left as found. The extra choice at the
// machine is knowledge acquired in another house on the same street.
import {quarter,shade,bulk,bar,desk,bulb} from './plans.mjs'
import {flat,low,talk,use} from '../author.mjs'
import {claim,opt,yes,open,leave,end} from '../lines.mjs'
import {way} from '../settlement.mjs'
import {ensure} from '../../project.mjs'

const tree={...shade,foot:[42,22]}
const lid={...low,foot:[44,24]}
export const missingPlaces=[
  ['coldmill','Cold Mill',88,285,'Three cold smokestacks rising behind a double row of fir trees.'],
  ['oldrung','Old Rung',360,269,'A short ladder lying flat on the rim of a shale pit.'],
  ['nesting','The Nests',260,29,'Green planks tucked high between oak trunks, with a stovepipe poking out of a branch fork.'],
  ['nettle','Nettle Flat',500,265,'Dried red flood mud crusting the top halves of every window.'],
  ['spoonful','Five Stoves',577,451,'Five white salt trails across the flat, all leading straight to the same little row of shacks.'],
  ['ironfold','Iron Fold',827,59,'Sparks snapping up on the ridge—a loose copper coil still whips in the wind.']
]

function waystation(root,reg,spec,street){
  const [id,title,x,y,hint]=spec
  ensure(!Object.hasOwn(root.routes.sites,id),'Duplicate post '+id)
  const {lane}=quarter(root,reg,id)
  const b=lane('vacant-'+id,title,street)
  root.routes.sites[id]={x,y,title,hint,map:b.m.id,hidden:true,find:true,radius:17}
  if(id==='nesting'||id==='ironfold')root.routes.sites[id].side='below'
  b.trace=(clue,task,tryIt,useIt,show,start,marker)=>{
    const [src,subject,desc,handle,discover]=clue
    const key='trace-'+id,cmd='leave-'+id
    const learn=talk(root,key,desc,[opt(handle,claim(key,{set:{[key]:true}}),'read'),leave()],
      {read:end(discover)},[open(yes(key),'read')])
    Object.assign(b.get(src),use(subject,desc,learn,'Examine'))
    const [mechanism,line]=task
    const reply=([label,words,effect],name,when)=>opt(label,claim(cmd,
      {...effect,set:{[cmd]:name,[cmd+'-'+name]:true}}),name,when)
    const action=talk(root,cmd,line,[reply(tryIt,'alone'),reply(useIt,'together',yes(key)),leave('Leave it as it is.')],
      {alone:end(tryIt[1]),together:end(useIt[1])},[open(yes(cmd,'alone'),'alone'),open(yes(cmd,'together'),'together')])
    const o=b.get('focus')
    Object.assign(o,use(mechanism,line,action))
    for(const [index,[piece,dx,dy,settings]] of show.entries()){
      b.put('after-'+index,piece,o.x+dx,o.y+dy,{...flat,effectFlag:cmd+'-'+(index?'together':'alone'),...settings})
    }
    b.on('trail','right-board',...marker,way('Out of town','Foot tracks in your own size. The way back to open country.'))
    b.finish(...start)
  }
  return b
}

export function missing(root,reg){
  const town=(n,street)=>waystation(root,reg,missingPlaces[n],street)
  const m=town(0,{surface:'gravel',via:'west',cross:5,half:2})
  m.block('fore','lodge',-3,5)
  m.block('mill','winder',8,6)
  m.block('lower','bolt',-5,16)
  m.wall('shelter',8,17,'u',['boards','boards','shutter','boards'])
  m.furnish([
    ['flue','bent-mast',10.67,16.71,shade],['ash','coal',8.89,17.46,lid],
    ['focus','impeller',6.91,9.16,bulk],['back','pipe',5.97,8.48,bar],['ice','spill',6.26,9.48,flat],
    ['run','lumber',.49,14.91,desk,'Milled plank','The last log through the mill was cut into one long, narrow board—too thin to hold a man’s weight.'],
    ['run-two','pallets',-.91,15.15,bulk],['bank','grey-tree',1.51,9.24,tree],
    ['stump','palm-stump',3.09,7.51,lid],['hole','ground-crack',4.45,6.11,flat],
    ['pine','tree',7.5,18,tree],['pine-b','tree',5.97,18.79,tree],['hedge','juniper',6.8,19.13,tree]])
  m.story('lower-fire','Cookpot','Filled with damp sawdust—the scrapings at the bottom smell sharp with pine pitch.')
  m.lamp('roof',9.55,16.02,'bent-lantern')
  m.trace(['fore-meal','Plank table','Wide gaps were left between every pair of place settings—almost like something used to run straight down the middle.','Check the notched edges.',
    'Two-inch guide notches cut cleanly into both ends: a long plank slides straight through here to turn the whole table into a heavy lever brace.'],
    ['Ice wheel','A jammed toothed ice-cutter wheel over the frozen sluice trough. The blade is sharp, with a handle slot on the shaft end.'],
    ['Turn the blade by hand.','The jammed wheel slips and slices skin off your palm, scraping one thin white groove across the dry trough.',{harm:1}],
    ['Slide the long plank through the table notches and crank from the other side.','With solid leverage the frozen wheel breaks free—meltwater surges down the trough and flushes out two bloody old bandages from whoever cut themselves here before.',{xp:24,minutes:14}],
    [['shavings',28,7],['spill',52,21]],[2.47,12.48],[-3.37,10.33])

  const l=town(1,{surface:'ore',via:'east',main:11,cross:4})
  l.block('rent','bunkhouse',7,15)
  l.get('rent-bed').x+=20
  l.block('office','assay',-5,5)
  l.block('drain','spring',9,5)
  l.wall('crater',-6,14,'u',['rail','rail',1,'rail'])
  l.wall('fall',1,16.93,'v',['safety-v','safety-v'])
  l.furnish([
    ['focus','ladder',.34,14.65,bar],['down','stair-hole',-.81,14.67,lid,'Shaft stairs','Small paw prints stop dead at the bottom step—a stray cat still checks this pit every week and turns back.'],
    ['earth','mounds',-3.05,15.27,flat],['pit','mine-rubble-fan',-2.05,17.78,bulk],
    ['block','rock',3.22,17.31,bulk],['tooth','cone-rock',1.06,7.24,tree],['rim','stones',1.33,8.19,flat],
    ['bare','crow-rock',5.81,7.59,lid],['iron','barrier-block',8.69,10.28,bulk],
    ['light','square-lamp',6.46,16.94,bulb(.47)]])
  l.story('drain-valve','White powder','White chemical crystals crusted under every pipe seal—bitter on the tongue, like crushed aspirin.')
  l.trace(['office-lamp','Lamp rack','One more miner’s lamp slot than there are bunks across the street.','Take a look at the lower shelf.',
    'The extra slot opens into a hidden crawl space underneath—a streak of black lamp soot leads right over the lip and out toward the shaft ladder.'],
    ['Bucket ladder','Too short to reach the pit floor, with a tuft of cat hair snagged on the bottom rung.'],
    ['Drop it straight down the shaft.','It clangs onto a stone ledge three feet down; the echo flushes a whole flock of birds out of the pumphouse.',{minutes:1}],
    ['Hook the short ladder across the cradle lip as a bridge. 20 min.','Bridged across the gap, the ladder reaches a hidden sleeping nook tucked below the last lamp—where the stray cat has left a proud little pile of dead mice.',{minutes:20,xp:19}],
    [['stones',-33,-9],['bucket-lid',22,-4]],[4,16], [5.86,18.31])

  const f=town(2,{surface:'pasture',cross:6,spur:'south',main:13})
  f.block('family','casal',-4,7)
  f.block('sick','croft',9,6)
  f.block('depot','seed',-4,15)
  f.furnish([
    ['focus','hitch',2.51,9.07,desk],['far','tree',4.41,7.16,tree],['belt','hose',3.72,8.1,flat],
    ['oak','tree',7.12,6.51,tree,'Oak lookout','Three planks nailed high enough to clear winter snowdrifts, with a rusty stovepipe lashed against a thick branch.'],
    ['flue','vent-stack',7.72,6,shade],['bare','snag',-1.95,5.14,tree],['roots','mounds',1.46,10.22,flat],
    ['low','juniper',8.52,17.81,tree],['dead','grey-tree',10.26,17.68,tree],['swale','potting-bed',11.2,16.64,bulk],
    ['stack','sacks',2.93,16.33,desk],['glass','oil-light',2.34,15.62,bulb(.47)]])
  f.story('sick-bed','Mattress','A neat row of tiny rips, every one patched shut with pine needles.')
  f.trace(['family-chest','Blanket chest','Packed to the brim with little round discs of thick cut felt.','Dig down under the felt discs.',
    'Buried beneath the felt sits a carved wooden slingshot notched to mount cleanly in a fork on the hitching rail—ammo and all.'],
    ['Hitching rail','A charred wooden lever pokes out of one of the makeshift treehouses high in the branches.'],
    ['Kick the hitching rail hard.','A shower of dry seeds patters onto your shoulders, and nothing up in the trees stirs.'],
    ['Mount the slingshot and snap a felt disc into the tree fork.','One crisp chime rings out, setting off a clatter of wooden signal slats all through the branches—and up above, a curtain twitches shut, or maybe just the wind.',{minutes:5,xp:13}],
    [['shavings',-13,4],['split-wood',27,17,{scale:.72}]],[2.03,13.4],[.42,11.82])

  const n=town(3,{surface:'gravel',via:'east',main:14,cross:3})
  n.block('row','croft',-5,6)
  n.block('fire','mess',7,6)
  n.block('old','bolt',9,16)
  n.wall('levee',-4,16.98,'u',['rail','rail','rail',2,'rail'])
  n.wall('line',7,1.07,'v',['boards-end','boards-end'])
  n.furnish([
    ['focus','sluice-tube',6.12,15.66,desk],['wet','spill',6.01,14.63,flat],['bar','turn-elbow',5.22,16.94,bar],
    ['earth','ground-crack',6.97,16.39,flat],['earth-two','earth-line',.27,11.08,lid],
    ['cart','wreck-cart',2.07,8.5,bulk,'Road cart','Red flood clay packed inside the wheel hubs, and dry river weeds knotted halfway up the whip stock.'],
    ['wheel','tyre',.39,8.9,lid],['g','wooden-stool',2.58,16.17,low],
    ['dry','dead-well',6.77,8.23,bulk],['thorns','green-reeds',5.93,8.75,flat]])
  n.lamp('last',7.88,16.61)
  n.story('row-spade','Empty box','Caked with dried river mud—pencil sketches and measurements for building a skiff are scribbled inside the lid.')
  n.trace(['fire-sink','Mud-caked sink','Flood silt covers the walls, yet the bottom basin of the sink is scrubbed spotless.','Feel along the rim behind the sink.',
    'The sink tilts free from the wall—behind it hangs an iron counterweight wired through a wall hole straight out toward the irrigation gate.'],
    ['Head gate','Two wire pull loops control the clogged sluice valve—the upper loop runs back toward the kitchen sink.'],
    ['Unhook the lower wire loop by hand.','A thin trickle breaks through the mud—enough clean drinking water to last the next traveler an hour or two.',{minutes:5}],
    ['Run the sink counterweight down onto the lower loop. 25 min.','Something buried deep in the mud coughs, groans, and flips open—within minutes the whole irrigation ditch is running clean and clear.',{xp:26,minutes:25}],
    [['spill',-42,7],['green-reeds',-51,14]],[3.23,19.4],[2.64,21])

  const s=town(4,{surface:'ash',main:12,half:2,spur:'north'})
  s.block('dine','draught',-4,5)
  s.block('side','lodgings',6,6)
  s.block('house','casal',11,6)
  s.block('stall','grocer',-4,15)
  s.get('side-basin').x+=5
  s.get('stall-bins').x-=5
  s.block('cot','bolt',9,15)
  for(let i=0;i<5;i++)s.on('bed-'+i,'mounds',2.83+.86*i,16-.4*i,flat)
  s.furnish([
    ['focus','register',2.45,13.76,desk],['meal','bottles',2.34,14.29,lid],
    ['f','pot-stove',1.51,14.8,bulb(.46)],['boil','black-pot',1.76,14.91,flat],
    ['b','old-back',2.99,9.77,bar,'Bench','Two grease-darkened spots worn into opposite ends—the only seat left on the street.'],
    ['lost','shavings',3.55,10.05,flat],['pile','tapped-barrel',7.25,15.95,bulk],
    ['post','snag',6.61,18.11,tree],['r','split-wood',7.25,17.94,low]])
  s.story('stall-jars','Canning shelf','Two tidy rows of salt—slim glass jars on the left, twisted paper cones on the right.')
  s.trace(['dine-bar','Counter','A neat row of finger-sized holes runs across the far end—even a blind man could trace them to the other side.','Feel the pattern in the holes.',
    'Five holes, gap, two holes—repeating over and over. The exact same 5-and-2 combination is scratched around the lock of the outdoor cash register.'],
    ['Street till','An old register with five colored keys and two white release buttons; windblown salt fills the open top tray.'],
    ['Slide out the top salt tray.','A gust catches the loose salt and blows it right back into five bright white trails across the dust.',{minutes:1}],
    ['Hold down all five colored keys and press both white buttons.','Five signal bells chime inside the five empty kitchens, and a hidden bottom drawer pops open—two sealed rations of jerky, still wrapped in wax paper.',{bag:{meatJerky:2}}],
    [['shavings',15,7],['lunch',41,3]],[6.95,12.7],[10.68,11.42])

  const t=town(5,{surface:'ore',main:11,spur:'south',cross:5})
  t.block('ore','winder',-4,5)
  t.block('top','spring',9,4)
  t.block('school','chapel',-4,15)
  t.wall('wire',8,14.36,'u',['safety-u','safety-u',1,'safety-u'])
  t.wall('end',8,14.36,'v',['safety-v','safety-v'])
  t.furnish([
    ['focus','bent-mast',9.17,16.57,tree],['line','reel',10.85,15.89,desk],
    ['flash','flow-light',9.92,16.53,bulb(.71)],['spare','iron-straps',8.52,17.87,flat],
    ['peak','cone-rock',3.41,6.23,bulk,'Weather stone','Tiny beads of fused glass crust the rock face nearest the wire—and the stone still feels warm.'],
    ['rib','cobble-bank',4.72,6.65,bar],['cut','ground-crack',6.25,6.34,flat],['ledge','rock',7.71,6.19,bulk],
    ['pallets','pallets',2.55,14.63,bulk],['wheels','iron-hub',3.16,14.22,lid]])
  t.story('ore-bobbin','Copper spool','Fine copper wire wound onto the bobbin in a frantic rush, with a snapped needle jammed in the core.')
  t.trace(['school-lectern','School lectern','Two carved notches and a long scorched arc along the wood.','Fit the loose wooden strut back into the notch.',
    'It’s a makeshift knee-operated telegraph switch—copper wire runs up the school wall and straight out to the ridge mast.'],
    ['Wireless mast','Every time the wind whips the loose copper wire against the iron mast, a bright blue spark snaps across the gap.'],
    ['Snap off the loose section of wire.','The sparks die instantly—and somewhere down the quiet street, an empty door swings shut on its own.',{minutes:4}],
    ['Seat the wire back in its groove and tap the school switch. 15 min.','Sharp electric clicks echo all the way up the ridge—and on the third signal pulse, the bell in the empty schoolhouse rings out clear as day.',{minutes:15,xp:15}],
    [['shavings',5,12],['iron-hub',31,3,{scale:.57}]],[4.67,18.7],[3.12,20.33])
}
