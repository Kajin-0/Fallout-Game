// Service stairs use the same exit carpets as street crossings. These
// rooms have only their own stair, so a side trip cannot grant passage
// through another gate or unlock a district on the regional survey.
import {street,cut} from './street.mjs'
import {project} from '../../world.mjs'
import {step,repeat,flat,light,low,look} from '../author.mjs'

const planks=['boards-floor','staggered-pine-boards','boards-floor','weathered-warehouse-boards']
const metal=['plates','steel-line','plates','grating-supports']
const brick=['cement','cement','rough-tiles','cement']
const cold=['alloy','tiled','alloy','plates']

function landing(root,reg,path,from,id,name,entries,floor,shell,plan){
  const m=root.maps.find(x=>x.id===from)
  const [base,uv,at,way,dx=0,dy=0]=entries
  const up=shell>0,level=up?1:-1
  const [u,v,w,d]=plan
  const b=street(root,reg,m.site,id,name,{level,inside:true,w:2288,h:1344})
  cut(b,[[u,v],[u+w,v],[u+w,v+d],[u,v+d]])
  b.paint((i,j)=>floor[Math.abs(i+(floor===metal?0:j>>2))%floor.length])
  const timber=floor===planks
  const back=timber?'boards':floor===cold?'sockets-u':'tin'
  const left=timber?'boards-end':floor===cold?'sockets':'rust'
  b.wall('back',u,v,'u',repeat(back,w))
  b.wall('west',u,v,'v',repeat(left,d))
  if(!up||shell===2)b.wall('east',u+w,v,'v',repeat(left,d))
  else b.wall('east',u+w,v,'v',repeat(timber?'twin-rail':'rails',d))
  if(up)b.wall('rail',u,v+d,'u',repeat(timber?'round-rail':'rail',timber?w:w/1.5))
  const sc=project(m,uv[0]+dx,uv[1]+dy)
  const out=(up?'Up':'Down')+' · '+name.split(' · ').at(-1)
  const backTitle=(up?'Down':'Up')+' · '+m.title.split(' · ').at(-1)
  if(base)m.objects.push({id:'way-'+id,proto:base,x:Math.round(sc.x),y:Math.round(sc.y),
    ...flat,...look(out,'The landing opens onto '+name+'.')})
  b.on('way',way,at[0]-.44,at[1]-.89,{...flat,...look(backTitle,'The light on the step comes from '+m.title+'.')})
  b.on('beacon',up?'oil-light':'bent-lantern',at[0]-1.02,at[1]-.75,{...low,...light(.53)})
  function tie(){
    b.finish(...at)
    path(from,uv,id,at,1,{out,back:backTitle})
  }
  return Object.assign(b,{tie})
}

function works(root,reg,path){
  let b=landing(root,reg,path,'minutes','lookout','Gecko · Card room balcony',
    ['iron-stair',[15.74,10.2,.68],[.36,7.46,-2.17],'stair-hole',-.25,-.86],metal,1,[-2,5,12,5])
  b.wall('fly',2.51,5,'v',['view-v'])
  step(b,[['watch','card-table',6.12,6.53,low],['home','leather-stool',7.28,6.22,low],
    ['away','worn-chair',4.99,6.83,low],['bell','tin-horn',7.85,9.18,low],
    ['safe','safe',.61,5.68],['cup','black-pot',5.69,7.23,flat],
    ['pole','bent-mast',9.19,5.74],['lead','feed-pipe',9.43,7.51,low]])
  b.story('safe','Toppled floor safe','A heavy steel cable feeds through a pried gap in the safe’s seam and vanishes down through the floorboards. The main door hasn’t opened in years.')
  b.story('cup','Card-room pot','A small pile of bottle caps sits beside an equally neat pile of dried ghoul scabs. Apparently it’s dealer’s choice up here.')
  b.operate('bell','Shift signal horn','A rusted pull-cord runs from the roof horn to a painted lunch sign.',
    'You yank the cord. A ragged signal flag snaps up, and far below on the yard, two mechanics in overalls drop their wrenches for lunch.',['fair-flags-u',-32,-80,{scale:.76}])
  b.tie()
  b=landing(root,reg,path,'heaps','jib','Gecko · Shear gantry',
    ['hook-ladder',[12.78,12.4,.72],[6.34,10.78,.66],'stair-hole',.45,-1.07],metal,1,[1,4,9,9])
  b.wall('rack',1,8.75,'u',['rail','rail',2.1,'rail','rail'])
  step(b,[['head','cantilever-beam',2.11,6.54],['motor','generator',2.51,4.96],
    ['stop','control-bed',6.22,5.86],['grip','lever',6.71,6.77,low],
    ['burr','shavings',3.36,7.48,flat],['cloth','torn-tarp',8.54,11.29,flat],
    ['lunch','black-pot',8.52,10.96,flat],['cool','drum',1.62,10.09,low]])
  b.story('lunch','Enamel cup','The handle has a lump of lead in it. A drink will sit level on a slope if you know which way to turn it.')
  b.operate('grip','Crane clutch lever','A heavy cast-iron clutch loop sits beside the crane controls, worn bright on the inside from years of pulling.',
    'You pull the clutch lever. The overhead crane claw pops open and drops a dented lunch tin onto the catwalk.',['case',-123,41,{scale:.59}])
  b.tie()
  b=landing(root,reg,path,'dressings','catch','Gecko · Sterilizer trap',
    ['square-hatch',[4.47,8.95,.67],[-.57,8.42,-2.14],'hook-ladder',-.57,-.62],cold,-1,[-3,4,11,7])
  b.wall('divide',1,4,'v',['view-v','sockets'])
  step(b,[['heat','boiler',-.61,4.64],['vent','vent-pipe-return',-2.47,4.86],
    ['waste','waste-feed-station',6.82,6.43],['pipe','return-pair',5.26,5.76,low],
    ['strainer','coolant-mixer',4.69,7.43,low],['wash','ceramic-sinks',2.2,4.73,low],
    ['paddle','stool',5.97,9.66,low],['bins','three-cartons',6.65,9.38,low]])
  b.story('bins','Empty supply cartons','The top carton once held surgical gloves. Someone carefully unpicked the seams and sorted the fingers into five neat rows of reusable stalls.')
  b.operate('strainer','Scalding tank','The pressure needle is stuck on HOT. The other two settings scratched into the dial read HOTTER and TALK TO DOC.',
    'You crack the drain valve and it spits out a yellowed tooth along with a splash of scalding water.',['spill',52,38])
  b.tie()
}

function farm(root,reg,path){
  let b=landing(root,reg,path,'porches','rafters','Modoc · Upstairs at the inn',
    [null,[.71,20.92,.6],[.1,10.22,.63],'boarded-stairway'],planks,2,[-2,4,12,8])
  b.wall('partition',3.32,4,'v',['boards-end','boards-end','boards-end',1.9,'boards-end'])
  b.wall('linen',5.14,9.92,'u',['boards','boards',1.69,'boards'])
  step(b,[['bed','narrow-bed-and-pillow',-.33,5.22,low],['carton','case',1.42,4.78,low],
    ['basin','ceramic-sinks',2.32,6.82,low],['table','reading-desk',7.57,5.49,low],
    ['guest','stool',7.19,6.66,low],['mirror','back-cabinet',9.27,5.22],
    ['towel','stores-of-linens',9.25,9.27],['mat','dark-runner',5.15,6.92,flat],
    ['tray','bottles',1.67,8.31,flat],['bath','bathtub',5.6,8.63,low]])
  b.story('bed','Split bedsheet','Someone sliced the top sheet straight down the middle so two budget travelers can share the bed at the single-guest rate.')
  b.story('table','Guest writing desk','Caravan travelers have been scratching their names and dates into the tabletop for years—starting far apart, then crowding together until there’s no bare wood left.')
  b.operate('basin','Washbasin drain','A tarnished brass valve underneath the washbasin is stamped DRAIN, though the pipe ends right at the floorboards.',
    'You twist the valve. Whoever is staying in the room downstairs gets a surprise shower, followed by an angry thump on the ceiling.',['spill',16,45])
  b.tie()
  b=landing(root,reg,path,'barn','sample','Modoc · Seed loft',
    ['ladder',[1.59,7.92,-2.1],[1.21,5.94,-2.14],'stair-hole',-.77,-.62],planks,1,[-1,4,9,6])
  b.wall('stop',3.48,4,'v',['boards-end','boards-end','boards-end'])
  step(b,[['test','tool-bench',5.11,5.06,low],['crop','crop-ears',6.06,5.58,flat],
    ['good','sacks',7.1,5.21,low],['bad','sacks',6.66,8.64,low],
    ['glass','jars',6.56,6.41,low],['cloth','torn-tarp',1.53,8.35,flat],
    ['fat','tray',2.74,8.63,low],['board','square-board',.16,8.4,low]])
  b.story('bad','Unmarked sack','The weevils have eaten right through the stenciled R in RESERVE on this seed sack.')
  b.operate('test','Seed sieve','A shallow wire-mesh sieve sits on the workbench, sized for testing a handful of seed corn at a time.',
    'You shake the sieve and five pale kernels drop onto the bench. A loft mouse darts out and makes off with one.',['shavings',-38,31])
  b.tie()
  b=landing(root,reg,path,'soak','brine','Modoc · Pickling cellar',
    ['stair-hole',[5.62,17.42,.66],[-1.48,6.53,-2.12],'iron-stair',-.19,-.98],brick,-1,[-4,4,12,6])
  b.wall('hide',1,6.42,'u',['tin','tin','tin',1.68,'tin','tin'])
  step(b,[['acid','drum',1.55,4.91],['drain','tapped-barrel',3,4.96],
    ['good','twins',6.88,4.94],['skins','torn-tarp',1.62,7.76,flat],
    ['rinse','bathtub',2.32,8.41,low],['worry','bottles',2.88,8.9,flat],
    ['key','hand-valve',6.97,7.39,low],['spring','feed-pipe',7.38,8.55,low],
    ['cart','tip-wagon',-2.61,8.67,low]])
  b.story('drain','Pickling brine barrel','A stray strip of rawhide hangs into the barrel’s bunghole, its tip crusted solid as glass with cured salt.')
  b.operate('key','Brine return valve','You can feel a steady vibration pulsing up through the iron valve wheel from the tannery pipes.',
    'You crack the wheel and the valve blasts a foul brown spray across the floor. Someone upstairs shouts, “Not that one!”',['scorch',-21,32])
  b.tie()
}

function pit(root,reg,path){
  let b=landing(root,reg,path,'tables','keyroom','Redding · Hotel gallery',
    ['boarded-stairway',[15.52,13.47,.67],[7.31,10.63,.6],'stair-hole',.14,-.94],planks,2,[-3,5,12,7])
  b.wall('suite',2.08,5,'v',['boards-end','boards-end','boards-end',1.84,'boards-end'])
  b.wall('baths',5.01,5,'v',['boards-end','boards-end','boards-end'])
  step(b,[['tub','salvaged-bath',3.24,5.93,low],['hook','shirt-pole',4.35,6.62],
    ['door','square-board',5.65,6.48,low],['bed','twin-beds-u',-1.12,6.55,low],
    ['side','leather-stool',.57,6.54,low],['pill','bottles',.85,6.72,flat],
    ['bench','lounge-chair',-1.42,10.36,low],['shade','dark-runner',.71,9.46,flat],
    ['win','card-table',7.41,6.52,low],['place','padded',6.69,7.72,low],
    ['bell','callbox',-2.43,8.26,light(.35)]])
  b.story('door','Room 22','Someone screwed a new brass “22” over a patched board on the door, right on top of the faint outline of the old “22” underneath.')
  b.story('pill','Sleeping tonic','The tonic bottle’s label recommends one spoonful at bedtime, though the glass sitting beside it is a full whiskey tumbler.')
  b.operate('bell','Room service pull','A frayed velvet bellpull disappears through a narrow brass slot in the hotel wall.',
    'You tug the cord and the whole thing comes loose in your hand. Two floors below, a service bell chimes once anyway.',['hanging-warning-triangle',26,47,{scale:.6}])
  b.tie()
  b=landing(root,reg,path,'headframe','tipple','Redding · High tipple',
    ['sheet-stairs',[10.81,11.9,.7],[.51,9.63,.65],'square-hatch',-.47,-.56],metal,1,[-2,5,12,6])
  b.wall('lip',2.6,5,'v',['safety-v'])
  b.wall('catch',5.86,8.41,'u',['rail','rail'])
  step(b,[['ramp','siding-rail',4.13,6.13,low],['cars','ore-carrier',6.44,6.49,low],
    ['hand','brass-lever-crate',8.64,6.32,low],['over','cantilever-beam',9.05,7.57],
    ['iron','coal',4.64,7.93,low],['board','dispatch-map-table',.62,6.33,low],
    ['roost','stool',1.47,6.82,low],['pot','black-pot',-.14,6.61,flat]])
  b.story('board','Ore tonnage ledger','Six columns of ore tonnage are logged in ink, while the seventh is tallied in erasable chalk. None of the buyers’ addresses at the bottom match any street in Redding.')
  b.operate('hand','Ore chute brake','The iron brake catches on the ore chute have been weighted down with a chunk of raw quartz.',
    'You trip the lever and a test chunk of ore drops into the crusher hopper, making the timber deck shudder six times.',['loose-ironstone',-96,7,{scale:.74}])
  b.tie()
  b=landing(root,reg,path,'arcade','change','Redding · Bonded scales',
    ['stair-hole',[8.03,7.82,-2.1],[-1.13,5.92,-2.15],'iron-stair',-.21,-.85],brick,-1,[-3,4,12,9])
  b.wall('cage',2.56,4,'v',['link-v','link-v','link-v','link-v','link-v'])
  b.wall('desk',2.56,9,'u',['link-u','link-u',2.36,'link-u','link-u'])
  step(b,[['weight','betting-counter',6.47,6.46,low],['measure','lever',6.13,7.21,low],
    ['gold','safe',7.85,4.83],['grey','grey-cage',3.5,4.62],
    ['dust','shavings',5.22,6.36,flat],['wages','clean-desk',-.34,10.53,low],
    ['place','padded-office-stool',.51,11.32,low],['curtain','bundled-crates',-2.14,11.14],
    ['red','tapped-barrel',7.57,10.89,low]])
  b.story('wages','Assayer’s book','The left page lists each ore load’s weight up at the mine; the right page lists what it weighed down here. The difference pays the assayer’s wages.')
  b.operate('measure','Gold scale','The balance needle starts noticeably short of zero, rigging every weigh-in in the house’s favor.',
    'You jiggle the pan and a rigged brass weight pops out of a hidden slot. The scale finally balances true.',['case',-11,29,{scale:.51}])
  b.tie()
}
export function levels(root,reg,path){
  for(const floor of [works,farm,pit])floor(root,reg,path)
}
