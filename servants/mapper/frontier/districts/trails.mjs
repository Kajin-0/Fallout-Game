import {square,survey} from './register.mjs'
import {light,flat} from '../author.mjs'

function overflow(root,reg){
  const b=survey(square(root,reg,'overflow','vcOverflowCistern','Overflow · The blind sump',
    {level:-2,surface:'sub',interior:true,main:5,cross:1}),reg)
  b.m.boundary=[[247,572],[502,302],[1178,216],[1500,450],[1420,701],[785,883],[416,839]]
  b.paint((u,v,p)=>p.y<330||p.x<301||p.y>821?'road':v===5?'plates':u>=5?'grit':'scree')
  b.section('far',321,294,'u',['scrap','rivets','seam-u','scrap'])
  b.section('slope',1089,102,'v',['shadow-v','cross','plating-v','cable-v'])
  b.set([['bank','intake-housing',1303,314,b.side(77,39)],
    ['crown','cast-end',308,547],
    ['tunnel','basalt-spandrel',251,513],
    ['channel','steel-twin',788,848,{...b.side(78,18),scale:.87}],
    ['breaker','broken-ribbed-tank',1187,634,b.side(70,27)],
    ['siphon','sluice-tube',1238,681,b.side(65,25)]])
  b.marks({
    connar:['exposed-bones',1225,390,{scale:1.18}],spent:['shavings',976,373,{scale:.57}],
    mouth:['mineral-flue-mouth',1201,285,{scale:.99}],time:['tarnished-plaque',952,232,{scale:.67}],
    latch:['return-pair',599,303,b.side(57,23)],reflux:['standpipe',1441,541,b.side(38,19)],
    shale:['ladder',506,630,b.side(27,14)],stretch:['broken-grid',970,519],
    redGlow:['floor-lock-lamp',378,600,b.glow(.99)],wirewalk:['iron-grate',748,332],
    swillPool:['shallow-chemical-leak',451,767],tooth:['loose-ironstone',1138,329,{scale:.92}]
  },{cisternExitDoor:['old-descent',392,741,{scale:.94}],connarFootlocker:['army-strongbox',1011,332,b.side(40,17)]})
}
function ridge(root,reg){
  const b=survey(square(root,reg,'ridge','vcPerimeterRidge','Perimeter Ridge · Relay 04',
    {level:1,surface:'gravel',main:6,cross:0,via:'east',spur:'south'}),reg)
  b.m.boundary=[[124,316],[1050,272],[1500,437],[1567,803],[682,895],[179,862]]
  b.paint((u,v,p)=>v===5||u===1?'grit':p.y<295?'large-shingle':p.x>900&&p.y<500?'cement':'scree')
  b.section('bunker',899,320,'u',['rivets','shutter','tin'])
  b.section('cable',1475,176,'v',['plating-v','cross'])
  b.section('camp',115,300,'v',['corral-end','twin-rail','corral-end'])
  b.set([['far','talus-heap',103,651,b.side(65,31)],['rock','stalag',1588,662,b.side(59,28)],
    ['road','fine-grit-pile',657,685,flat],['hut','lean-to',135,489,b.side(47,17)]])
  b.marks({
    coldAsh:['camp-coals',255,371,{scale:.81}],stand:['sandbags-v',393,349,b.side(44,15)],
    foot:['slat-case',432,312,{scale:.78}],satellite:['bent-mast',1098,249,{scale:1.22}],
    masts:['signal-stack',1403,281,{scale:1.13}],cross:'bunker-2',doorSpring:['shutter-scar',1143,346,{scale:.91}],
    corner:'cable-1',crate:['cobalt-case',927,420,b.side()],
    run:['drum',933,519,b.side(27,21)],metering:['red-pilot-light',1350,415,b.glow(.62)],
    ambush:['loose-ironstone',324,715],bin:['crate',1224,614,b.side()]
  },{
    ridgeExitTrail:['way-board',682,828,b.side(21,14)],relayBeacon:['radio-u',1291,482,{...b.side(43,24),...light(.62)}],
    ridgeWaybill:['empty-satchel',769,686]
  })
}
export function trails(root,reg){
  overflow(root,reg);ridge(root,reg)
}
