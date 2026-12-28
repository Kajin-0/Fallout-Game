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
  b.story('tub','The common wash','A milk tooth, an axle nut and six good buttons shine through a rainbow of cooling oil.')
  b.story('lead','Machinery carriage','The wagon has the same number as a bed in town. There’s a worn spot where a man might rest his chin.')
  function work(id,name,line,note,after,minutes){
    const o=b.operate(id,name,line,note,after)
    o.action.apply.minutes=minutes
    o.action.verb='Work · '
  }
  work('strip-lever','Flywheel puller','A worm gear walks a great steel claw along the shaft.',
    'The wheel breaks loose. A small mountain of washers comes with it.',['iron-coupling',-104,-5,{scale:.74}],4)
  work('glass-heat','Glass oven','The mouth of the fire is just wide enough for a length of tubing.',
    'The glass worker takes your place at the fire and draws out two clear tubes.',['bottles',-12,35],6)
  work('acid-pilot','Battery test','A bundle of wires runs out of a wash boiler. One pair has a switch.',
    'One lamp burns strong. The second coughs out a tuft of smoke.',['glass-light',61,4,{...light(.6),scale:.69}],2)
  work('fan-drive','Blower','Rock dust has scored a line across the hub.',
    'With a shove the blades come round. A fine clean crescent opens in the dirt.',['shavings',99,-14],3)
  work('cloth-machine','Belt stitcher','The treadle is smooth from bare feet. The needle still has a chunk of tire on it.',
    'The last three stitches go through. Enough belt for another day of pumping.',['reel',34,27,{scale:.6}],5)
  work('rim-seat','Bead breaker','Two stubby handles. One rusted rim.',
    'The bead comes off with a wet pop. The ball inside it bounces away.',['rim',34,40],3)
  const glass=talk(root,'bell-glass','“Catch that pipe when I pass it to you. The one without the hot end.”',[leave()],
    {pair:node('“One for the plant. One for the hospital. When they both say it’s urgent, who gets yours?”',leave())},
    [open(yes('breakers-glass-heat'),'pair')])
  b.at('bell-glass','Leticia','Lamp glass · ghoul','Vest',3.74,7.62,glass)
  b.local('carrier','Herbert','Teamster','Jacket',6.67,13.61,
    '“Everybody wants the good parts. I take the rest out to the pit. Good parts all over again, come spring.”',null,{appearance:'D'})
  b.finish(2.91,13)
  path('heaps',[18.26,14.12,-.25],'breakers',[-9.2,13.38,2.91])
}
