// Human traces follow the most recent use of each stop. Keep the old
// marker and lamp IDs for earlier encounter records and edited copies.
import {lamp,flat,low,narrow,look} from './fixtures.mjs'

const signals={
  ambush:['flash-red',495,536,'red','broken-grid',474,559],
  axle:['oil-light',726,489,'soft','rim',694,503],
  toll:['oil-light',845,574,'honey','mat',845,592],
  courier:['oil-light',962,507,'soft','bucket-lid',997,525],
  wheel:['coal-light',586,413,'red','black-pot',551,426],
  screen:['floor-lock-lamp',1151,605,'cool','hose',1098,604],
  camp:['oil-light',1000,482,'honey','bucket-lid',993,552],
  flour:['coal-light',1422,832,'red','bucket-lid',1454,859],
  choir:['oil-light',924,531,'honey','bucket-lid',879,548],
  clinic:['iron-examination-lamp',990,398,'soft','mat',996,411],
  dogs:['oil-light',1268,427,'honey','mounds',1328,430],
  poster:['oil-light',817,551,'soft','mat',801,588],
  copper:['flash-red',1059,351,'red','hose',977,373],
  survey:['oil-light',598,330,'honey','bedroll',677,324],
  stake:['flash-red',986,368,'red','ground-crack',1022,405]
}
const bank={...low,slope:-.24}
const details={
  ambush:[
    ['blackened-bunchgrass',597,573],['claw-scrub',667,551],['tyre',536,772],
    ['discarded-skull',511,740,'Axle charm','A bleached jawbone wired to the bumper — it chatters whenever the truck’s gun fires.']
  ],
  axle:[
    ['freight-bay-boxes',1160,367,bank],['empty-slatted-box',1163,435,low],
    ['blanket',875,526,'Mail sling','An old medical blanket stamped “RETURN WITH PATIENT.”']
  ],
  caravan:[
    ['tapped-barrel',703,502,low],['blanket',1029,549,'Water blanket','Three drivers’ names stitched into the wool — two of them crossed out.']
  ],
  traveler:[
    ['garden-tree',1553,355,narrow],['rim',1513,377,'Hoop','A wheel rim wrapped in twine and sticky with jam — some kid’s makeshift toy.'],
    ['axle',1203,501],['jack',1229,483]
  ],
  inspection:[
    ['bund',1277,445,bank],['bund',1424,399,bank],
    ['folding-gate',1246,527,narrow],['slat-case',1174,432,'Toll box','A heavy brass lock on an empty cash box, with a crumpled banknote caught in the hinge.']
  ],
  rats:[
    ['broken-farm-wall',532,260,bank],['barn-door-panel',629,232,low],
    ['sludge-stones',1155,468],['racks',993,267,low],
    ['abandoned-shop-cabinet',1499,922,bank],['claw-scrub',801,905],
    ['dried-corn',968,910,'Spill','Giant rats have dragged a neat trail of corn kernels straight from the flour wagon to the cellar door.'],
    ['empty-slatted-box',945,283,low]
  ],
  dogs:[
    ['bedroll',1218,494,'Dog bed','A dead man’s jacket folded into a bed with the sleeves tucked in and the pockets licked clean.'],
    ['tombstone',681,290,bank],['rough-cross',791,261,narrow],['rough-cross',915,235,narrow],
    ['mounds',782,285],['mounds',920,253]
  ],
  poster:[
    ['empty-box',602,512,bank],['claw-scrub',572,536],['black-cross',1290,818,low],
    ['abandoned-shop-cabinet',796,368,bank],['discarded-skull',697,384,'Model','A sun-bleached skull used as a sketching model — its nose is broken in just the right spot.']
  ],
  coasters:[
    ['old-icebox',1010,394,low],['empty-slatted-box',803,591,low],
    ['cracked-vinyl-seat',687,617,low],['tyre',762,673],
    ['bottles',692,570,'Empty bottles','The beer inside costs a cap; the intact glass bottle costs a week’s pay.']
  ],
  courier:[
    ['loose-ironstone',1240,221],['claw-scrub',1016,380],['salt-bush',1196,899],
    ['claw-scrub',910,471],['bedroll',1106,391,'Courier’s roll','Under the top blanket there’s no padding at all — just extra room stuffed with mail.']
  ],
  wheel:[
    ['winder-wheel',569,514,low],['depot-crates',972,354,bank],
    ['bedroll',714,333],['bedroll',586,304],['blanket',773,262,'Short blanket','Three workers’ names stitched along one edge — the fourth has been cut out with a knife.'],
    ['petrified-stump',1459,354,low]
  ],
  screen:[
    ['cracked-vinyl-seat',1126,760,low],['cracked-vinyl-seat',1031,782,low],
    ['empty-slatted-box',1250,759,low],['blanket',1123,858,'Reserved seating','A good wool blanket with a neat hole burned right through it the size of a film reel.']
  ],
  survey:[
    ['bedroll',763,284],['blanket',813,349,'Unpacked bedding','A traveler’s blanket slit down the middle so the surveyors could drive their boundary post through it.'],
    ['peg-post',832,319,narrow],['empty-slatted-box',1238,527,low]
  ],
  stake:[
    ['loose-ironstone',877,489],['peg-post',600,646,narrow],
    ['empty-slatted-box',718,437,'Spent stakes','Old boundary pegs pulled up by the crawler — every single one still damp on its western end.']
  ],
  signal:[
    ['vent-pipe-return',638,232,narrow],['sludge-stones',701,418],
    ['coal-spall',1156,720],['blackened-bunchgrass',1270,708],
    ['spout',1559,948,bank],['blackened-bunchgrass',1511,912],
    ['discarded-skull',1420,891,'Salt line','A clean white ring of mineral crust circles the skull’s eye sockets — the floodwater stood higher last month.']
  ],
  clinic:[
    ['bivouac',691,292,{slope:-.22}],['black-pot',1090,393,low],['blanket',918,476],
    ['bedroll',682,443,'Overflow bed','A spare bedroll with a rough medical cross stitched onto it using a bootlace.'],
    ['white-needle-grass',1333,930],['sludge-stones',927,712]
  ],
  choir:[
    ['bucket-lid',1117,490],['dead-well',1329,358,bank],['three-tap-pipe',720,340,low],
    ['tip-wagon',1422,484,low],['salt-bush',1513,768],
    ['pale-split-stone',1018,673,'Stepping stones','Every second creek stone has circular grooves worn into it — just the width of a heavy water bucket.']
  ],
  toll:[
    ['rock-cairn',659,570,low],['empty-slatted-box',982,430,bank],
    ['pale-split-stone',1062,655,'Loose chippings','Sharp gravel sorted by hand and dumped in the ruts to make wagons pay for “road repairs.”']
  ],
  camp:[
    ['loose-ironstone',677,371],['empty-slatted-box',1127,408,low],
    ['sludge-stones',855,666],['mat',960,451,'Clean patch','Five tidy cup rings pressed into the dust — the smallest ring is still damp.']
  ],
  flour:[
    ['mine-rubble-fan',481,875,{...bank,scale:.81}],['empty-slatted-box',1594,905,low],
    ['salt-bush',1110,860],['pale-split-stone',957,454],
    ['mat',1512,848,'Baking cloth','Handfuls of flour spilled across the cloth — whoever’s measuring rations here can’t judge weight by eye.']
  ],
  copper:[
    ['open-breaker-bank',779,310,bank],['electric-switch-bank',1274,273,bank],
    ['burnt-gear',557,410,low],['tied-track',355,573],
    ['empty-slatted-box',532,503,low],['hose',935,399,'Live return','Tiny blue arc burns pit the dirt right where the last lineman dropped the live cable.'],
    ['flint-spill',1218,836],['blackened-bunchgrass',1537,836]
  ]
}

export function edges(b,card){
  const {land,id}=card
  const rig=signals[id]
  if(rig){
    const [bulb,x,y,tone,piece,i,j]=rig
    b.put('beacon',bulb,x,y,{...flat,...lamp(id==='clinic' ? .82 : .5,tone,186)})
    b.put('tin',piece,i,j,flat)
  }
  for(const [proto,x,y,style,line] of details[id]){
    const fields=line?{...flat,...look(style,line)}:style||flat
    b.put('verge-'+proto+(line?'-look':'-'+x),proto,x,y,fields)
  }
  if(land==='field'){
    for(const [row,n] of [[0,7],[1,5],[2,6]])for(let i=0;i<n;i++){
      const proto=(i+row)%4===0?'pink-silage-corn':row===0?'thin-sweetcorn':'dried-corn'
      b.on('corn-'+row+'-'+i,proto,-4+i*.8,11.1+.81*row,{...flat,scale:.85+.04*((i*3+row)%5)})
    }
    for(let i=0;i<7;i++)b.on('windrow-'+i,i%2?'crop-ears':'dry-plant',.2+i*.83,-.5,flat)
  }
  if(land==='graves'){
    b.wall('graveyard',1,12,'u',['wire-corral','wire-corral'])
    b.wall('bank',-1,0,'u',['wire-corral','wire-corral'])
  }
  if(id==='rats')b.wall('stable',1,-2,'u',['boards','blast-hole-u','boards'])
  if(id==='copper')b.wall('pole-return',2,-1,'v',['rust','rust','rust'])
  if(id==='wheel')b.wall('fallow',2,0,'u',['wire-corral','wire-corral'])
  if(id==='screen'){
    b.wall('studio',5,2,'u',['boards','boards','boards'])
    b.on('silver','blank-projection-screen',6.45,2.03,{...flat,offset:[0,-98],scale:1.73,depth:8,castsShadow:false})
  }
}
