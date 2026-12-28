import {gate,court} from '../apron.mjs'
import {square,survey} from './register.mjs'
import {flat,low,light,repeat} from '../author.mjs'
import * as W from '../../world.mjs'

// The first two aprons reproduce the accepted pilot sight lines. Keep
// Toma, the crew lane, freight and the dog on their original ground.
function yard(root,reg,district,generate){
  const m=generate(reg)
  m.district=district
  root.maps.push(m)
  const put=(id,proto,x,y,attrs)=>{
    const o={id,proto,x,y,...attrs}
    m.objects.push(o)
    return o
  }
  return survey({m,put},reg)
}
function intake(root,reg){
  const b=yard(root,reg,'processingGate',gate)
  b.m.title='Vault City · Processing Gate'
  b.marks({
    district:['tarnished-plaque',1040,228,{scale:.81}],
    coil:'mesh-5',canvas:'eaves',mailSlot:'salvage-2',stoop:'salvage-3',
    bundles:['boxes',414,374,{scale:.61}],lash:['twins',475,394,{scale:.58}],hinges:'eave-1',
    cisternPipe:['louvered-air-intake',849,221,{scale:.84}],scanner:'red',wicket:'gap-1',
    queue:['hanging-warning-triangle',990,496,{scale:.54}],porter:'post-1',slab:'rim',
    sacks:['empty-box',156,542,{scale:.69}],warmth:'tinder',market:'shelter',dies:'beam'
  },{dose:'crock',cache:'chain',pump:'drain',keeper:'counter',hatch:'annex-shutter',console:'keypad'})
}

function courtyard(root,reg){
  const b=yard(root,reg,'outerCourtyard',court)
  b.m.title='Vault City · Outer Courtyard'
  // Continue the taproom around the corner to the edge of the civic
  // wall. Face the public door out onto the cattle rail.
  Object.assign(b.m.objects.find(o=>o.id==='post'),{proto:'grant-board',scale:.8})
  Object.assign(b.m.objects.find(o=>o.id==='triage'),{proto:'yard-doc',x:697,y:497,scale:.92})
  b.set([
    ['tap-entry','spittoon',1934,394,{...flat,depth:68,...light(.65,195)}],
    ['tap-end','braced',1690,284],['tap-return','scrap',1690,284],
    ['tap-return-2','scrap',1882,236],
    ['tap-post','gas-lamp',1798,377,{...b.side(16,10),...light(.76)}],
    ['tap-barrel','drum',1810,435,b.side(29,16)],
    ['tent-tie','canvas-wall',135,484,{...b.side(38,21),scale:.79}],
    ['tent-entry','rush-mat',233,593,{...flat,scale:.78}],
    ['queue-bar','barrier-block',180,115,b.side(37,20)],
    ['queue-bench','hall-bench',658,170,b.side(55,18)]
  ])
  b.marks({
    berth:'barracks-cot-a',wool:'barracks-cot-b',ration:'barracks-bucket',awningBed:'barracks-linen',
    fans:'barracks-vent',hatchMark:'barracks-lucky',firearm:'field-reserves',weigh:'field-stamp',
    bellLamp:'field-reading',safety:'field-filing',badge:'field-plant',
    camera:['enamel-signal-horn',1848,462,{scale:.8}],feet:'wheel',bean:'stop',hawk:'drums',
    sight:'gate-1',pin:'trader-2',shine:'west',pallet:'bags'
  },{
    stampPress:'field-press',courtyardAutoDoc:'triage',courtyardBountyBoard:'post',packRail:'hitch',
    packBrahmin:'bull',canvasStall:'board',bramBarrels:'rear',fenceDrums:'cycle',spittoonDoor:'tap-entry',ridgeTrailProp:'ridge-1'
  })
  b.set([
    ['stall-skirt','oilcloth',612,719,{...flat,offset:[0,-38],scale:.93}],
    ['sleeping','bivouac',84,634,{...flat,scale:.86}],
    ['tent-pole','incline',168,605,{...flat,scale:.89}],
    ['gate-post','fence-pier',214,119,flat],
    ['town-post','fence-pier',480,76,flat],
    ['press-lamp','plate-light',1528,307,{...flat,scale:.56,...light(.54)}]
  ])
}

// An interior plate is cut along the two far walls. The movement polygon
// follows their faces. It is separate from the outline of the screen.
export function chamber(b,deck,front,side,x=42,y=440,w=11,d=9){
  const m=b.m
  m.origin=[x,y]
  const margin=.16
  m.boundary=[[margin,margin],[w-margin,margin],[w-margin,d-margin],[margin,d-margin]].map(([u,v])=>{
    const p=W.project(m,u,v)
    return [Math.round(p.x),Math.round(p.y)]
  })
  b.paint((u,v)=>u>=0&&u<w&&v>=0&&v<d?deck:'road')
  b.section('long',x,y,'u',front)
  b.section('short',x+96*w,y-24*w,'v',side)
}
function annex(root,reg){
  const b=survey(square(root,reg,'annex','processingAnnex','Processing · Annex',{interior:true}),reg)
  chamber(b,'plates',['rivets','rivets','rivets','tin','tin'],[...repeat('cross',9)],35,399)
  b.set([
    ['desk','clean-steel-desk',660,340,b.side(137,25)],['returns','files',480,309,b.side()],
    ['board','relay-front',1306,430,b.side(69,30)],['live','signal-stack',1427,546,b.side(39,23)],
    ['landing','runner',620,531,flat]])
  b.marks({
    manifest:['receipt',749,294,{scale:.75}],rake:['padded',787,301,{scale:.85}],
    angle:['iron-examination-lamp',853,289,b.glow(.84)],inTray:'returns',
    file:['files',648,258,{scale:.84}],bodySlot:'desk',belly:['ignition-cutoff',982,274,{scale:.74}],
    back:['conduit-support',397,342,{scale:.89}],grill:['hanging-warning-triangle',1188,447,{scale:.66}],
    tubeLight:['workshop-sidelights',1195,296,b.glow(.91)],mouse:'long-1'
  },{
    hatch:['grey-braced-door',478,498,{scale:1.15}],console:['crt',649,288,{...light(.72,203)}],
    pump:['square-hatch',1060,455,{scale:1.38}]
  })
}
function stacks(root,reg){
  const b=survey(square(root,reg,'stacks','stacksTenements','The Stacks · Tenements',{surface:'gravel',w:2864,h:1504,cross:2,main:6,via:'east'}),reg)
  b.block('twelve','bunkhouse',10,5)
  b.block('eight','mender',10,11,{roof:'shingles'})
  b.block('eleven','lodge',1,13,{roof:'split-upper-batten'})
  b.section('hall',406,306,'u',['boards','board-door','lattice','boards','boards'])
  b.section('line',1078,138,'v',['rust','cross','cross'])
  b.section('animals',118,666,'v',['rails','rails'])
  b.marks({
    stew:['plank-table',667,382,b.side(53,21)],stool:['hall-bench',554,453,{scale:.64}],
    lantern:['oil-light',717,344,b.glow(.81)],fire:['camp-coals',806,394,{...b.side(33,15),...light(.54)}],
    handPrint:['shirt-pole',880,245],draw:['basin',781,286,{scale:.67}],dust:'hall-4',stake:'hall-2',
    ladder:['ladder',109,542],tins:['twins',202,494,b.side()],screw:['hose',307,507],
    tat:['tyre',411,313],nails:['can-stack',1554,509,{scale:.62}],hatchBox:['case',1108,540,{scale:.66}],
    shade:['stained-hide',978,210,{scale:.83}],rounds:['shirt-pole',1260,416],
    scorch:['burnt-frame',124,694,{...b.side(45,16),scale:.73}],
    fall:['block-heap',1478,664,{scale:.86}],pillows:['drum',1129,476,{scale:.77}],rags:['boxes',1003,856,b.side()]
  },{noticeBoard:['square-board',1153,374,b.side(28,14)],cellarHatch:['square-hatch',1015,505]})
  b.story('twelve-fold','Shared mattress','The lumpy straw mattress is still warm from the last sleeper, with a taut cord stretched across the middle to divide it into two narrow shifts.')
  b.story('eight-machine','Mending bench','A pile of work pants sits under the needle—patched so many times with older patches that not a scrap of the original cloth remains.')
  b.lamp('row',10.03,9.44)
}
function tunnels(root,reg){
  const b=survey(square(root,reg,'mains','maintenanceTunnels','The Stacks · Maintenance tunnels',{level:-1,interior:true}),reg)
  chamber(b,'steel-line',['scrap','rivets','rivets','port-light'],['cable-v','shadow-v','shadow-v','cable-v','cable-v','cable-v','cable-v'],65,396)
  b.section('panel',794,520,'u',['sockets-u','tin'])
  b.set([
    ['drip-pan','collector',1070,552,b.side(63,24)],['bleed','turn-elbow',1165,544,b.side()],
    ['bleed-line','feed-pipe',1274,506,b.side()],['intake','vent-pipe-return',1397,479,b.side()]])
  b.marks({
    tally:['tarnished-plaque',318,268],filing:['empty-box',345,372,b.side()],
    plan:['board-table',689,251,{scale:.8}],duct:['collar-bracket',805,251,{scale:.78}],
    dosage:['floor-lock-lamp',1044,275,b.glow()],offcut:['bucket-lid',518,251,{scale:.72}],
    battery:['flow-light',752,210,b.glow(.65)],drip:['spill',671,335],
    steam:['intake-elbow',1279,386,b.side(57,23)],knuckle:['endcap',893,273],
    foodRail:['iron-grate',504,334],eaters:['toolchest',422,366,{scale:.84}],
    bolt:['vent-face',309,540,{scale:.99}],shoulder:['glass-light',492,403,b.glow(.87)]
  },{
    tunnelCache:['steel-locker-hatch',438,333],geckoManifold:['manifold',1136,430,b.side(41,20)],
    stacksLadder:['ladder',540,633,b.side(24,13)],annexLadder:['access-stairs',953,411,b.side(44,27)],
    cisternDoor:['round-oak-door',420,646]
  })
}
export function outside(root,reg){
  intake(root,reg);courtyard(root,reg)
  annex(root,reg);stacks(root,reg);tunnels(root,reg)
}
