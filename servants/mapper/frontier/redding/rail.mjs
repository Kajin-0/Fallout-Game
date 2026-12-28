import {door,light,lamp,strut,stock,look,flat,low,narrow,use,repeat,roof,weapon} from '../author.mjs'
import {ward,shop,way,heavy,cool} from '../settlement.mjs'

// The platform and the low siding share a rail gauge. Walking over a
// sleeper is safe. The hoppers have full footprints of their own.
function spur(b,u,v,count){
  for(let i=0;i<count;i++)b.on('rail-'+i,'tied-track',u+i,v,{...flat,depth:-35})
}

export function depot(root,reg){
  const b=ward(root,reg,'redding','platform','Redding · South depot',3408,1952)
  root.routes.sites.redding.map=b.m.id
  b.wear(227491,(u,v,n)=>{
    if(v>=8&&v<11)return n<.1?'tread':'shale'
    if(v>10&&v<15&&u>=-4&&u<13)return u<3?'cement':'plates'
    if(u>=3&&u<7||v===14||v===15)return n>.17?'dust':'beige-rut'
    if(u>=-6&&u<2&&v>=15&&v<21)return n>.13?'tread':'loam'
    if(v>=2&&v<8&&u>=1&&u<9)return 'cement'
    return n>.74?'stamp':'loam'
  })
  spur(b,-10,9.48,34)
  const stores=b.room('depot',3,4,6,4,{style:'hall',floor:'plates',roof:'metal-roof',name:'Quartermaster',
    plan:{front:['tin',door('tin-bay','Quartermaster'),...repeat('tin',3)]}})
  stores.list([
    ['rear','army-issue-strongbox',1.26,1.27,stock('Field locker','A worn regimental prayer book, two rubber boot heels, and a tin of cobbler’s nails.')],
    ['stock','boxes-on-skid',4.75,.94],['loan','racks',3.42,.62],
    ['paint','depot-crates',4.28,3.45,low],['stall','desk',2.14,2.44,{...low,...cool()}],
    ['seat','padded',2.13,1.25,narrow],['cabinet','files',.6,3.25],
    ['open','square-lamp',1,4.21,{...narrow,...cool(),landmark:'NCR · stores'}]
  ])
  // Keep the serving side and the cheap seats free for the later line.
  const mess=b.room('mess',-5,16,6,4,{style:'brick',floor:'mortar',roof:'shingles',
    name:'South kitchen',plan:{back:[...repeat('common-brick-u',4),door('freight','The kitchen')],
    right:['common-brick',door('open-frame','Back lane'),'common-brick']}})
  mess.list([
    ['pantry','sacks',.83,.76,low],['stove','pot-stove',1.84,.93,{...low,...lamp(.75,'honey',192,{outage:'r-nothing'})}],
    ['steam','chimney',1.86,.98,roof()],['spare','black-pot',1.95,1.63,narrow],
    ['cold','old-icebox',.76,2.97],['scrub','ceramic-sinks',3.31,3.41,low],
    ['slice','prep-table',3.1,1.56,low],['serve','tray',3.21,1.51,strut(45,36)]
  ])
  b.lay([
    ['weight','board-table',1.83,11.81,{...low,landmark:'Receiving'}],
    ['scale','register',1.86,11.83,strut(42,42)],['mark','pallets',.02,11.7,low],
    ['bond','sacks',.02,11.7,{...strut(11,29),effectFlag:'r-sack'}],
    ['spot','court-lamp',.77,11.03,{...narrow,...light(.87,260)}],
    ['truck','truck',8.21,12.3,{...heavy,foot:[103,43],...look('Motor pool','The rear axle bears a ranch cattle brand, and four chalk strokes mark the windshield — though there are only three spare tires.') }],
    ['pump','petrol-bowser-with-hose',6.68,11.36,narrow],
    ['fork','fork',11.15,13.51,low],['embark','freight-bay-boxes',10.26,11.29],
    ['light','court-lamp',12.15,11.21,{...narrow,...cool(256)}],
    ['fare','hall-bench',-1.82,12.15,{...low,...look('The enlisted bench','Someone lengthened the waiting bench by the width of one very broad hat — the wooden splice is older than the paint.')}],
    ['wait','empty-pew-u',-4.11,12.12,low],['wind','square-board',-3.32,11.17,narrow],
    ['hatch','board-table',-2.53,15.41,{...low,landmark:'Mess',
      ...use('Serving hatch','A dried soup stain shaped like a palm print marks the sill beside three pots and two cookfires.','r-hatch','Knock')}],
    ['stove','shielded-cookpot',-3.86,15.53,low],['seat','stool',-4.36,14.77,narrow],
    ['elbow','prep-table',-5.71,14.51,low],['wash','basin',-5.94,15.79,low],
    ['bells','signal-back',14.75,10.47,{...narrow,landmark:'No. 3 →'}],
    ['tie','bundle-of-long-rails',14.17,7.79,low],
    ['chock','hopper',-3.26,9.42,{...low,foot:[58,28]}],
    ['well','bare-fountain',6.76,18.9,low],['lean','torn-tree',7.73,19.1,narrow],
    ['tower','bound-storage-tank',8.13,17.93,heavy],['cistern','hand-valve',7.54,18.54,narrow],
    ['tank','tanker',11.68,6.17,heavy],['service','tyre',10.65,7.39,flat],
    ['remit','depot-crates',-.71,7.63,low],
    ['camp','right-board',7.1,20.9,{...narrow,landmark:'Camp'}],
    ['map','way-board',-5.9,11.53,way('Modoc road','The cattle trail climbs north to Modoc; the lane beside the kitchen leads down to the boarding camp.')]
  ])
  b.wall('platform',9,14.9,'u',['safety-u','safety-u'])
  b.wall('back',-5,7,'u',repeat('wire-corral',4))
  b.spawn(-3,13.24)
  b.at('r-receiver','Nell Slate','Receiving clerk','Vest',2.31,11.02,'r-receiver',{dir:3})
  b.at('r-post','Sgt. Key','Republic detail','Combat',.12,13.63,'r-post',{dir:3,ai:'guard',hp:55,
    appearance:'C',faction:'republic',...weapon('huntingRifle',5,35,65)})
  b.resident('r-issuer','Book','Quartermaster','Jacket',4.17,5.68,
    '“Name’s short for Pocketbook. Some NCR pioneer once promised they’d name a town after me, and running this depot’s as close as I got.”',
    {...shop(94,54,{ammo:6,flare:2,healingPowder:2,beer:1,wrench:1}),appearance:'B'})
  b.at('r-pride','Pride','Mess cook','Peasant',-2.32,18.81,'r-pride',{appearance:'D'})
  return b
}

export function siding(root,reg){
  const b=ward(root,reg,'redding','siding','Redding · No. 3 siding',3264,1824)
  b.wear(227492,(u,v,n)=>{
    if(v>=8&&v<11||v>=14&&v<17)return n>.12?'shale':'tread'
    if(v>=11&&v<14&&u<9)return u>=-3?'cement':'tread'
    if(v>=11&&v<14||u>=4&&u<7)return n>.28?'tread':'dust'
    return n>.61?'tread':'stamp'
  })
  spur(b,-10,9.48,33)
  for(let i=0;i<17;i++)b.on('spur-'+i,'tied-track',i-7,15.49,{...flat,depth:-40})
  const office=b.room('assay',-4,4,5,4,{style:'board',floor:'boards-floor',name:'Assay alley',
    roof:'long-wood',plan:{front:['siding','boards',door('board-door','Assay'),'boards']}})
  office.list([
    ['balance','metered-parts-hopper',1.56,1.78,{...low,...light(.84)}],
    ['crib','register',3.78,.83,low],['stove','pot-stove',.83,.69,narrow],['vent','chimney',1,1,roof()],
    ['rack','open-home-filing',.71,2.94,narrow],['test','prep-table',4.37,2.86,low]
  ])
  b.wall('ore',5.2,4,'u',['blast','shutter'])
  b.wall('head',12.2,4,'v',['shutter-v','shutter-v'])
  b.lay([
    ['lift','water-shaft',7.46,6.67,{...heavy,foot:[88,41],...look('No. 3','An open mine shaft. Three worn boot soles sit lined up on an iron bar under the hoist cage.')}],
    ['upright','cantilever-beam',6.23,6.87,narrow],
    ['drum','winder-wheel',5.47,6.92,{...low,foot:[40,18],offset:[0,-58]}],
    ['hoist','hoisting-hook',7.47,6.86,strut(188,96)],
    ['light','square-lamp',8.91,5.47,{...narrow,...cool()}],
    ['bell','call-bell-standard',5.27,8.01,{...narrow,scale:1.25,...light(.83,163),landmark:'Lift bell',
      ...use('Lift bell','A short, frayed stub of wire hangs from the bell handle, smeared with white laundry soap.','r-winder','Check')}],
    ['fan','mine-rubble-fan',10.72,6.83,{...heavy,foot:[106,53]}],
    ['rock','forked-ore-seam',10.23,4.82,heavy],['pile','coal-spall',9.55,7.08,low],
    ['ore','ore-carrier',9.92,9.48,{...low,foot:[56,26]}],
    ['weight','coal',11.52,9.48,{...low,foot:[56,26]}],
    ['hand','overhead',3.94,11.68,narrow],['shaft','coal-spall',6.64,11.56,low],
    ['half','pale-split-stone',13.37,5.63,heavy],['rise','cobble-bank',14.37,7.8,{...heavy,foot:[97,37]}],
    ['cave','mine-rubble-fan',12.71,3.32,{...heavy,foot:[106,56]}],['duct','silo-wall',3.22,4.46,heavy],
    ['tubes','worn-waste-hopper',3.56,5.01,heavy],['coal','sludge-stones',9.95,3.14,low],
    ['wraps','iron-straps',2.06,8.2,{...low,landmark:'Filter wraps',
      ...use('Relief crate','Clean white cotton filter wraps, sealed dry — one hem carries the red thread the caravan drivers use.','r-relief','Check')}],
    ['train','signal-back',3.15,8,narrow],['chance','beam-stand',13.71,12.19,low],
    ['cart','hopper',-4.14,15.43,{...low,foot:[56,27]}],
    ['stock','bundle-of-long-rails',1.65,17.55,low],
    ['lamp','bent-mast',.14,11.74,{...narrow,...light()}],
    ['cage','grey-cage',.3,11.57,{...low,...look('Assay alley','Tiny seed trays and fresh wildflowers mark where the miners buried their old canary warning birds.')}],
    ['cage2','grey-cage',-.32,11.63,{...narrow,scale:.85}],
    ['fines','spent-fuel',-5.69,11.2,narrow],
    ['bed','stone-loop',-4.63,17.18,low],['outside','coal-spall',-6.98,12.35,low],
    ['stop','block-heap',10.33,15.54,{...heavy,foot:[75,42]}],
    ['ranch','right-board',6.64,19.69,{...narrow,landmark:'Split Hoof'}]
  ])
  b.spawn(-5.74,13.38)
  b.resident('r-neck','Longneck','Cage tender','Peasant',4.14,7.62,
    '“Silence on the bell means lower the cage — problem is, a cut wire sounds the exact same as silence.”',{appearance:'A',dir:2})
  b.resident('r-bee','Sweet Bee','Assayer','Skirt',-.92,5.72,
    '“If I stamp a chunk of ore as worth two caps, it’s worth two caps — mostly because I’m the one who has to pay you for it.”')
  b.resident('r-stripe','Red Gus','Haulage','Leather',7.59,13.17,
    '“Little ore carts up here, heavy rail cars down in the condemned yard. Know what the bosses call us in the middle? Freight.”',
    {appearance:'C',dir:4})
  return b
}
