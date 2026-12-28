import {street} from './street.mjs'
import {step,flat,low,light,roof,talk,node,leave,yes} from '../author.mjs'
import {open} from '../lines.mjs'

// North of the inhabited wards. Everything comes off the crane at the
// west throat. Machines go around either side of the common wash tank.
export const trades=['strip','glass','acid','fan','cloth','rim']
export function breakers(root,reg,path){
  const b=street(root,reg,'gecko','breakers','Gecko · Second shifts',{
    surface:'ore',w:3728,main:13,cross:7,via:'west',spur:'north'})
  b.block('strip','hoist',-5,6,{roof:'metal-roof'})
  b.block('glass','assay',2,6,{roof:'zinc',stock:[
    ['bottles','jars',.71,.73,low],['heat','heater',1.21,2.25],['tube','spare-board-stock',3.26,.65],
    ['stock','bottles',3.64,1.65,flat],['back','torn-backed-stool',4.22,3.19,low]]})
  b.block('acid','inverter',11,5,{roof:'rib',back:'tin',returning:'rust'})
  b.block('fan','spring',-7,16,{roof:'corrugation',back:'scrap',returning:'braced',floor:'plates',stock:[
    ['drive','motor',1.18,1.1],['head','vent-pipe-return',4.37,.8],
    ['blade','clad-extractor',4.06,2.47,low],['belt','rim',.63,2.78,low]]})
  b.block('cloth','mender',2,17,{floor:'boards-floor',roof:'zinc'})
  b.block('rim','winder',10,16,{roof:'metal-roof',stock:[
    ['seat','jack',1.61,1.28,low],['hearth','forge-desk',3.83,.78],
    ['inner','tyres',.89,3.78,low],['plate','tyre',4.11,3.37,low]]})
  for(const [work,asset] of [['glass','ceramic-chimney'],['fan','duct'],['acid','clad-extractor'],['rim','vent-stack']]){
    const o=b.get(work+'-lid-1-1')
    b.put(work+'-duct',asset,o.x+77,o.y+9,{...roof({scale:.86}),group:o.group,bundle:work})
  }
  step(b,[['track','siding-rail',-6.22,11.2,low],['rod','cantilever-beam',-7.13,11.34],
    ['lead','ore-carrier',-.88,12.33,low],['tub','bathtub',8.39,13.33,low],
    ['filter','iron-grate',9.48,12.82,flat],['return','intake-elbow',8.68,12.2,low],
    ['black','oil',7.72,12.02,flat],['put','boxes-on-skid',11.56,11.89,low],
    ['valves','spark-coils',12.57,12.21],['tyre','tyre',14.55,15.18,low],
    ['tire','tyres',13.96,14.38,low],['wire','reel',7.45,16.71,low],
    ['sheet','shirt-pole',6.42,20.32],['step','earth-line',15.87,18.43,flat]])
  b.lamp('iron',-.13,15.1,'bent-lantern')
  b.lamp('heat',10.29,9.66,'square-lamp')
  b.wall('breaker',11.1,10.4,'u',['link-u','link-u',1.7,'link-u','link-u','link-u'])
  b.wall('lip',15.57,16,'v',['safety-v','safety-v'])
  b.story('tub','Communal wash tub','A baby tooth, an axle nut, and six good buttons glint at the bottom of a tub slick with rainbow coolant oil.')
  b.story('lead','Machinery handcart','The handcart bears the same stenciled bunk number as the town flophouse, and its iron rail is worn smooth where some exhausted ghoul rests his chin.')
  function work(id,name,line,note,after,minutes){
    const o=b.operate(id,name,line,note,after)
    o.action.apply.minutes=minutes
    o.action.verb='Work · '
  }
  work('strip-lever','Flywheel puller','A heavy steel flywheel puller is clamped to the rusted shaft, its screw threads packed with grime.',
    'You crank the puller until the seized flywheel pops free, spilling a pile of rusted washers onto the floor.',['iron-coupling',-104,-5,{scale:.74}],4)
  work('glass-heat','Glass kiln','A small brick kiln glows hot enough to melt glass, its mouth sized for lamp tubing.',
    'You stoke the furnace up to temperature. Leticia steps in and draws out two clear glass tubes.',['bottles',-12,35],6)
  work('acid-pilot','Battery test rig','A tangle of salvaged copper wires runs from an acid-filled wash boiler to a pair of test lamps and a toggle switch.',
    'You flip the test switch. One lamp burns steady while the second spits a puff of acrid smoke and dies.',['glass-light',61,4,{...light(.6),scale:.69}],2)
  work('fan-drive','Industrial blower','Caked rock dust has jammed the heavy exhaust fan and scored a deep groove around the hub.',
    'You heave on the blades until the fan breaks free, kicking up a cloud of dust and sweeping a clean arc across the floor.',['shavings',99,-14],3)
  work('cloth-machine','Belt stitcher','The foot treadle is worn smooth from bare feet, and a heavy needle sits halfway through a strip of salvaged tire rubber.',
    'You pump the treadle to finish the last three stitches. The patched drive belt should hold up for another day on the pumps.',['reel',34,27,{scale:.6}],5)
  work('rim-seat','Tire bead breaker','Two stubby iron levers are wedged against a rusted truck rim to pry the tire off.',
    'You lean on the levers until the tire pops off the rim with a wet thwack, sending a rusted ball bearing bouncing across the dirt.',['rim',34,40],3)
  const glass=talk(root,'bell-glass','“Grab that glass pipe when I pass it over—and catch the cool end, unless you want to smell your own fingers cooking.”',[leave()],
    {pair:node('“Two clean tubes—one for the reactor plant, one for the clinic. When both places swear it’s an emergency, which one gets yours?”',leave())},
    [open(yes('breakers-glass-heat'),'pair')])
  b.at('bell-glass','Leticia','Glassblower · ghoul','Vest',3.74,7.62,glass)
  b.local('carrier','Herbert','Teamster','Jacket',6.67,13.61,
    '“Everybody fights over the clean parts, so I haul the broken junk out to the scrap pit. Come spring, they’ll be desperate enough to dig it back up and call it good parts again.”',null,{appearance:'D'})
  b.finish(2.91,13)
  path('heaps',[18.26,14.12,-.25],'breakers',[-9.2,13.38,2.91])
}
