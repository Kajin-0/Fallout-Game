import {street,west,east} from '../districts/street.mjs'
import {flat,low,light,yes,no,weapon} from '../author.mjs'
import {interior,part,person,readouts,desk,shade,upright,bulk,bulb,rail,retained} from './plans.mjs'
import {pocket,job} from './counter.mjs'

// South depot and No. 3 retain every original prop and cell, including
// Pride's practice supper, the lift bell and the older wash boss (r-bess).
// Halpern is a different person. She is down at the machine floor.
export function railhead(root,reg,link){
  pocket(root,{'map-three':'Cylinder · South camp',weight:'Unfiled brass lunch weight',ledger:'Assay leak ledger',
    'yard-key':'Order key · local clearance',axle:'Bent wheelbarrow pin',ore:'Title to the mine shift',
    'water-key':'Paz’s water gate key',vote:'Assay office · countersigned weights'})
  job(root,'gold','The Weight of Gold','Two lift runs, three lunches. Somebody is getting more than their share.',[
    ['Match a lunch tin to the test weight at the depot.',yes('weighed')],
    ['Follow the gilt to the assay office on No. 3 siding.',yes('leak')],
    ['Ride the No. 3 cage. Watch which lamps go out.',yes('ore-tap')],
    ['Look for the other two survey bells. Return to the condemned yard.',yes('yard-result'),yes('ore-tap')]
  ],{cut:'The last two machines went quiet. The first two had already done their work.',
    endured:'The fourth machine stopped at the white line. Check the names at the siding.',
    missed:'The freight yard ran its test without you. The case number went to the bank.'})
  const b=retained(root,reg,'platform')
  const line=no('line-gone')
  person(root,b,'ladle','Lindqvist','Serving the line','Vest',-3.31,14.69,
    'A split knuckle. She turns the ladle so the blood is on her side.',{
      ...weapon('pistol',1,14,57),hp:45,when:{all:[line,no('beatrice-held'),no('beatrice-fled')]},faction:'underwriters',
      onDeath:{set:{'beatrice-dead':true}},dir:2})
  person(root,b,'cooper','Fen','Cooper','Jacket',-5.02,13.13,
    'A cooper with one hand and two bowls. The second bowl is wrapped in a shirt.',{when:line,dir:0,appearance:'C'})
  person(root,b,'spoons','Ivy','Last in line','Skirt',-.85,14.63,
    'The spoons hang in a little net. Each has a different head stamped in the bowl.',{when:line,dir:4})
  person(root,b,'off-shift','Paz','Off duty','Leather',-.44,15.84,
    'One sleeve is stiff with starch. It won’t fold at the elbow.',{when:line,ai:'guard',hp:37,appearance:'B',...weapon('pistol',2,17)})
  person(root,b,'vern','Vern Harlan','Water surveyor','LongHairJacket',3.03,12.41,
    'His left heel barely touches the ground. He holds a map down with the stock of his rifle.',{
      ...weapon('huntingRifle',2,15,70),appearance:'D',hp:43})
  person(root,b,'cassidy','Cass','Cassidy Caravans','Vest',8.82,13.88,
    'There’s a folded freight bill inside the cracked brim of her hat.',{hp:38,dir:4,...weapon('huntingRifle',2,20,64)})
  // All three forms of access survive an absent clerk. This is the same
  // calibration bench used by the night porter, not a second set of shims.
  part(root,b,'fare','Survey on a bench','Two cage runs in a shift book. A lunch ticket for a third trip is still under the string.','r-tins','Compare')
  part(root,b,'embark','Cassidy test scale','A gold fleck under the weigh pan. No one has swept this side of the scale.','r-weigh','Weigh')
  part(root,b,'stove','Guard pot','A smaller stove behind the serving hatch. You can stand a fork up in this stew.','r-pot','Serve')
  part(root,b,'fork','Freight stop','The passengers sit on sacks. Little boot prints around the weigh fork.','r-haul','Lift')
  const s=retained(root,reg,'siding')
  part(root,s,'assay-balance','Sly O’Malley’s night safe','A heavy dial under the scale pan. Each number has a dab of yellow beside it.','r-safe','Turn')
  part(root,s,'chance','Wash rail','A bundle of fresh towels and a wheel from a very small barrow.','r-stretcher','Wash')
  person(root,s,'rail-wash','Lindqvist','Wash rail','Vest',12.83,12.01,
    'The red in her sleeves has started to run.',{...weapon('pistol',1,14,57),hp:45,when:yes('wash-present'),dir:4,
      faction:'underwriters',onDeath:{set:{'beatrice-dead':true}}})
  part(root,s,'cart','Wagon with a false bottom','Two steps for grown-ups. Five little ones scratched in the wood of the third.','r-search','Search')

  const c=interior(root,reg,'redding','jack','No. 3 · Machine floor','adit',-1,[-2,5,13,8])
  c.wall('grate',3,5,'v',['safety-v'])
  c.wall('pump',3,10,'v',['safety-v'])
  c.lay([['valve','hand-valve',2.46,7.57,shade],['fly','winder-wheel',8.87,5.95,desk],
    ['mill','reciprocating-pump',.08,5.91,bulk],['oil','oil',.12,6.67,flat],['vice','toolchest',6.1,6.07,upright],
    ['tap','dial-panel-u',6.42,10.32,bulb()],['box','lever',7.61,10.3,shade],
    ['shoes','coal-spall',9.61,10.16,flat],['steel','halfshaft',4.64,7.24,low],
    ['post','cantilever-beam',4.86,7.37],['fold','stool',1,9.5,low],
    ['lift','grey-cage',4.88,10.72,upright],['wet','long-drain',.07,10.86,flat],
    ['cage','call-bell-standard',3.52,11.45,bulb(.58)]])
  for(let u=-2;u<11;u++)c.floor(u,8,'narrow-tram-channel')
  c.lamp('wet-lamp',-.77,6.62,'oil-light')
  part(root,c,'tap','Cage counter','A thumbprint in the grease beside a slot the width of the estate cylinder.','r-tap','Compare')
  part(root,c,'valve','Sump cock','A loose length of chain runs down toward the sump. The drain to the ore yard is big enough to crawl through.','r-jack','Turn')
  readouts(c,[['steel','Drill steel','There are a dozen hammer marks on one end. It took more than one person to jam this lift.'],
    ['vice','Tools on a raft','Oak handles, lashed in a bundle with wire. Somebody expects a flood.']])
  person(root,c,'halpern','Bess Halpern','Strike at the lift','Vest',4.42,8.21,
    'She rests a hand on the wedged drill steel. She has her thumb on the catch.',{dir:1,hp:31})
  person(root,c,'shift-buyer','Pit factor','Bishop’s pit buyers','Jacket',-.5,8.2,
    'A man in new boots. He has a sheet of names and a line for the price.',{appearance:'A',faction:'buyers'})
  c.finish(7.81,8.75)
  link('siding',[8.43,7.81,.53],'jack',[9,9.2,-.24],3,{out:'No. 3 cage · Machine floor',back:'Cage · No. 3 siding'})
  link('jack',[-.9,11.74,2.86],'drift',[6.63,15.08,.61],5,{out:'Crawl the sump',back:'Sump · machine floor'})

  const x=street(root,reg,'redding','bullion','Redding · Bullion road',{surface:'ore',main:11,via:'west',cross:8,spur:'south'})
  x.block('patrol','guard',-3,4)
  x.block('lease','bolt',9,16)
  x.lay([['cut','truck',7.4,11.24,bulk],['axe','jack',6.52,11.98,low],
    ['bar','empty-box',9.22,11.7,low],['heat','camp-coals',8.64,10.47,{...flat,...light()}],
    ['safe','rock',3.76,11.6,{foot:[74,32]}],['mask','rock',2.64,10.48],
    ['hinge','steel-locker-reverse',13.22,8.26],['crest','mine-rubble-fan',12.72,10.58],
    ['cut2','burnt-frame',1.12,17.65],['cloth','blanket',.28,16.3,flat]])
  part(root,x,'cut','Armored carrier','A great gout of yellow paint under the belly. Fresh cuts in the footplate.','r-truck','Look under')
  readouts(x,[['lease-bed','Torn blanket','Two indentations in the blanket and an oily S between them. Somebody set a rifle down to sleep.'],
    ['patrol-key','Locker','The lower door is full of red dust. Beside the upper hinge a little mirror faces the road.']])
  for(const [key,u,v,dir] of [['west',5.71,9.53,3],['east',10.31,12.55,5]])
    x.local(key,'Brotherhood knight','Cutting detail','T51b',u,v,'“We’ve got a prisoner wedged under the cab. Don’t touch the axle.”',
      null,{when:yes('cutting'),faction:'knights',ai:'guard',hp:74,dir,...weapon('laserRifle',11,45,73)})
  x.lamp('marker',8.25,16.14)
  x.finish(3.18,11.33)
  link('siding',[15.44,12.47,-.24],'bullion',west,13)

  const y=street(root,reg,'redding','condemned','Redding · Condemned car yard',{surface:'ash',main:12,cross:5,via:'west'})
  y.block('box','yardoffice',-2,4)
  y.block('bunk','lodgings',8,17)
  for(const row of [9,14])rail(y,'rail-'+row,-8,row,26)
  y.lay([['signal','signal-back',2.39,10.52,bulb()],['ladder','hook-ladder',-.92,9.02,shade],
    ['crossing','bundle-of-long-rails',-.21,13.5,desk],['tank','bound-storage-tank',-1.91,16.29,bulk],
    ['stairs','metal-step-and-rail',-.88,16.96,desk],['gondola','hopper',5.64,9.12,bulk],
    ['block','tanker',10.17,9.09,bulk],['bunk-car','hopper',6.14,14.03,bulk],
    ['pod','tanker',11.78,14,bulk],['lever','lever',8.37,11.74,shade],
    ['net','stool',-.31,16.88,low],['cable','feed-pipe',7.89,10.63,low],
    ['mail','truck',2.3,17.47,bulk],['stain','oil',5.76,9.57,flat]])
  y.wall('sacks',-5,11,'u',['wire-corral','wire-corral'])
  y.wall('end',12.91,10.83,'v',['safety-v'])
  for(let i=0;i<4;i++){
    const u=4.4+(i%2)*5.63,v=i<2?9.8:14.74
    y.on('warning-'+i,'red-pilot-light',u,v,bulb(.57))
    y.on('scorch-'+i,'scorch',u+.1,v+.22,{...flat,effectFlag:'burn-'+i})
    y.on('smoke-'+i,'camp-coals',u+.61,v+.03,{...flat,effectFlag:'burn-'+i,...light(.84)})
  }
  part(root,y,'signal','Rail board','Four little brass bells on a common bar. The notice says VACANT.','yard-board','Listen')
  part(root,y,'lever','Control lead','Runs through both fire doors. The lead hangs too high to reach from the ground.','yard-lead','Climb')
  part(root,y,'stairs','Tower ladder','The rung below the platform has broken away.','yard-steps','Climb')
  part(root,y,'mail','Mail truck','A pair of leather gloves is still on the wheel.','yard-truck','Drive')
  readouts(y,[['ladder','Ladder','Tags go up on the right, people down on the left. There’s space for two people at a time.'],
    ['bunk-tray','Hot meal','There’s a lid on the stew. The week’s dust on it hasn’t been disturbed.']])
  y.local('yardmaster','Yardmaster','Revenue test','Jacket',-.5,7.43,'“How do you tell a drill from the real thing? In a drill you know when to stand up.”',
    null,{when:{any:[yes('beatrice-dead'),yes('beatrice-held')]},faction:'underwriters',...weapon('pistol',1,16)})
  y.finish(-3.28,12.62)
  link('siding',[-8.06,15.25,2.9],'condemned',east,2)
  link('platform',[6.58,9.79,-.24],'condemned',west,4)
}
