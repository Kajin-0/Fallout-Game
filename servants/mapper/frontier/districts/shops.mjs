import {square,survey} from './register.mjs'
import {chamber} from './outside.mjs'
import {light,flat,repeat} from '../author.mjs'

function spittoon(root,reg){
  const b=survey(square(root,reg,'tavern','vcSpittoon','The Spittoon',{interior:true,h:1072}),reg)
  chamber(b,'staggered-pine-boards',['boards','boards','board-door','boards','lattice','scrap','tin','tin'],repeat('boards-end',9),29,483)
  b.section('bottles',260,432,'u',['boards','boards'])
  b.set([
    ['bar','pub-counter',467,457,b.side(68,24)],['return','pub-end',614,417,b.side(46,22)],
    ['drink','drinks-machine',1014,326,b.side(58,23)],['seat','leather-stool',1174,537,b.side(21,13)],
    ['beer','pot-stove',1452,542,{...b.side(40,17),...light(.57)}]])
  b.marks({
    glasses:['low-table',780,586,b.side(53,22)],stoolBar:['stool',391,530,b.side(21,12)],
    cheap:['lounge-chair',1209,677,b.side(30,16)],burn:['cocoa-rug',648,722],
    purse:['lidded',1004,393,{scale:.81}],money:['register',381,475,{scale:.88}],
    bells:['alarm',892,278,{scale:.89}],redSun:['old-logo',1054,277,{scale:.85}],
    ad:['bar-arrow',1111,352,b.glow()],arc:['cantilever-beam',817,223,{scale:.92}],
    cup:['pewter-cup',935,695,{scale:.72}],nail:['worn-chair',850,550,b.side(26,12)],
    backbar:['pub-end',723,378,b.side()],date:['oil-light',810,306,b.glow()],
    stash:['slat-case',682,489,{scale:.76}],wait:['bottles',974,473,{scale:.84}],
    deadDrop:['interior-door-veneer',210,476],swill:['stool',612,526,b.side(20,12)]
  },{
    tap:['tap-set',447,411],bottleCrate:['crate',338,650,b.side()],
    casks:['twins',1179,393,b.side()],booth:['lounge-seat',1324,478,b.side(60,21)],
    spittoonExitDoor:['metal-step-and-rail',459,697,{scale:1.13}],
    nixonDollShelf:['curio',558,401,b.side()],gamblingTable:['card-table',1092,658,b.side(60,28)]
  })
}
function maintenance(root,reg){
  const b=survey(square(root,reg,'service','vcMaintenance','Maintenance · The machine shop',{interior:true}),reg)
  chamber(b,'tiled',['rivets','plating','rivets','tin','tin'],['plating-v','braced','cable-v','cross','shadow-v','rust'],41,460)
  b.set([['drive','tool-bench',360,475,b.side(71,25)],['test','console-back',851,355,b.side(54,19)]])
  // Keep the little Look surfaces separate from the mod bench, parts
  // picker and terminal. Their skill-dependent readings use the old keys.
  b.marks({
    mend:['motor',313,449,{scale:.67}],vise:['jack',402,450,{scale:.49}],
    vent:['louvered-air-intake',348,397,{scale:.81}],rackLight:['workshop-sidelights',687,292,b.glow()],
    blackBox:['red-slab',637,426,{scale:.63}],dents:['drawers',464,495,{scale:.77}],
    storeRoof:['overhead',831,250,{scale:.65}],hinge:['press',1034,439,{scale:.61}],
    yardLine:['hanging-warning-triangle',746,478,{scale:.7}],swarf:['book',546,509,{scale:.61}],
    bar:['low-table',564,578,b.side(47,21)],rivet:['rim',1318,576,{scale:.78}],
    spares:['green-supply-case',919,727,b.side(36,20)],wash:['broken-round-window',1221,380,{scale:.77}],
    tube:['conduit-support',694,757,{scale:.84}]
  },{
    spanners:['tool-rack-base',480,357,{scale:.68}],calipers:['instrument-on-plinth',609,340,{scale:.6}],
    drill:['press',555,358,{scale:.62}],solder:['tester',736,362,{scale:.61}],
    copper:['reel',959,341,{scale:.78}],lockers:['empty-bunk-room-racks',1077,360,{...b.side(51,22),scale:.85}],
    bins:['case',1124,465,{scale:.66}],insulators:['spark-coils',1149,399,{scale:.56}],
    oil:['twins',1214,498,{...b.side(),scale:.73}],hose:['hose',1352,404,{scale:.82}],
    welder:['acetylene',1270,550,{...b.side(),scale:.67}],gas:['gas-rack',1434,565,{...b.side(),scale:.79}],
    fuses:['electric-switch-bank',1373,505,{scale:.7}],boxes:['boxes',1197,624,b.side()],
    toolbox:['toolchest',580,690,b.side(47,16)],drain:['iron-grate',875,565],
    maintExitDoor:['access-stairs',406,656],weaponBench:['work-bench',544,437,b.side(59,16)],
    maintTerminal:['crt',839,329,b.glow(.91)]
  })
}
function vault(root,reg){
  const b=survey(square(root,reg,'medbay','vcVault8','Vault 8 · Level 1',{level:-1,interior:true,h:1024}),reg)
  chamber(b,'alloy',['port-light','plating','port-light','tin','tin'],['plating-v','shadow-v','sockets','cable-v','shadow-v','sockets'],47,418)
  b.section('check',772,539,'u',['sockets-u','sockets-u','post-u'])
  b.set([
    ['return','coolant-mixer',1044,679,b.side(48,21)],['tube','cobalt-case',959,535,b.side(39,18)],
    ['key','red-pilot-light',790,522,{...flat,...light(.72)}]])
  b.marks({
    leftBed:['stretcher',331,501,b.side(54,24)],vials:['steri-bin',248,420,b.side(32,16)],
    mix:['supply-plinth',343,392,b.side(36,18)],dosimeter:['dosage-meter',527,257,b.glow(.81)],
    dewar:['gas-rack',677,272,{scale:.8}],glove:['red-table',745,281,{scale:.78}],
    loose:['pressure-dial-side',912,305,{scale:.74}],record:['relay-front',1094,338,b.side(47,22)],
    cupboard:['locker-with-steel-door',1372,624,b.side(39,15)],
    seat:['office-executive-chair',1224,492,b.side(19,12)],parcel:['files',1385,515,b.side(32,21)],
    smile:['monitor-wheel',1378,432,b.glow(.63)],ribs:['sunburst-iron-grate',825,565,{scale:.62}],
    stripe:['hanging-warning-triangle',610,621,{scale:.64}],apron:['iron-grate',911,362],
    tissue:['waste-stand',169,453,{scale:.68}],sill:['heater-grate',418,755]
  },{
    serviceLift:['entry-keypad',669,527,{...b.side(32,14),...light(.48)}],
    intake:['worktop-u',745,565,b.side(42,18)],bed:['exam-bench',611,302,b.side(52,25)],
    files:['reading-desk',1087,531,b.side(43,23)],vault8ExitDoor:['metal-step-and-rail',470,766],
    vault8AutoDoc:['diagnostic-pallet',470,390,{...b.side(),...light(.7)}],
    vault8MedLocker:['green-locker',799,350,b.side(36,17)],
    vault8Computer:['colour-frequency-console',1244,421,{...b.side(57,25),...light(.58)}],
    vault8WaterChips:['boxes',1268,589,b.side()]
  })
}
export function shops(root,reg){
  spittoon(root,reg);maintenance(root,reg);vault(root,reg)
}
