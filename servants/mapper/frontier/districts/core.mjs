import {square,survey} from './register.mjs'
import {chamber} from './outside.mjs'
import {light,flat,strut} from '../author.mjs'

// The Downtown walk continues through Customs. Keep the original exits,
// arrest square, testimony sites and the service court off the east side.
function boulevard(root,reg){
  const b=survey(square(root,reg,'citizens','vcDowntown','Vault City · Citizen’s Walk',
    {w:2624,h:1512,surface:'public',main:7,cross:1}),reg)
  b.paint((u,v,p)=>{
    if(p.x<474&&p.y>560&&p.y<895||p.x>1695&&p.y>625&&p.y<857)return 'wild-lawn'
    if(p.x>1470&&p.y<585)return u===11?'steel-line':'alloy'
    if(p.x>2040&&p.y>1030||p.x<900&&p.y>1160)return 'wild-lawn'
    if(v===6||v===8||u===-2||u===4)return 'paved-walk'
    if(v===7||u>-2&&u<4)return 'pavers'
    if(u<0&&v<=0||p.x<1100&&p.y<463)return 'tiled'
    return p.x>1600||p.y>1030?'cement':['limestone-swirl','warm-marble-cloud','travertine-vein'][Math.abs(2*u+v)%3]
  })
  // A custody alcove north of the offices, a centre aisle and then
  // the supervised turn into the Vault. There is no through lift.
  b.section('bay',303,322,'u',['stonework','plating','stonework','port-light'])
  b.section('sill',303,322,'v',['cast-end','sandstone-v'])
  b.section('hold',495,466,'u',['fire-window','staff-door-u'])
  b.section('end',1244,87,'v',['cast-end','cast-end'])
  b.section('inner',1500,279,'u',['mint-portal','port-light'])
  b.section('flank',2076,135,'v',['sockets','shadow-v','cable-v'])
  b.section('wing',2332,327,'u',['port-light'])
  b.section('porch',1319,858,'u',['relay-u','shutter'])
  b.section('works',1525,871,'u',['stonework','pane-u','stonework'])
  b.section('gate',53,1058,'u',['upright-u',2.6,'stonework'])
  b.block('dormer','guard',9,11,{roof:'ash-white-corrugation',floor:'alloy'})
  b.set([
    ['rim','baluster',1510,300,{...b.side(27,14),scale:1.18}],
    ['pilot','blue-light',1790,257,{...strut(104,83),...light(.64)}],
    ['clerks','baluster',102,1055,b.side(24,14)],
    ['gate-stop','baluster',343,993,b.side(24,14)],
    ['reserve','garden-tree',677,1217,b.side(32,15)],
    ['hedge','green-bush',715,1223,b.side(24,14)],
    ['turn','garden-tree',2140,1249,b.side(32,15)],
    ['seats','hall-bench',2039,1183,b.side(60,22)],
    ['customs','clean-desk',559,996,b.side(60,24)],
    ['check','square-lamp',434,980,{...b.side(17,10),...light(.64)}],
    ['guard','court-lamp',147,980,{...b.side(17,10),...light(.64)}],
    ['water','bare-fountain',1296,731,b.side(96,41)],
    ['kernels','planter',1218,740,b.side(30,14)],
    ['border','planter',1363,714,b.side(30,14)],
    ['bench','hall-bench',1546,728,b.side(64,25)]])
  b.marks({
    lower:['field-bed',1056,376,b.side(57,23)],upper:['upper-bunk-with-shelf',1068,290,{scale:.67}],
    cot:['mattress',507,327,{scale:.76}],flap:['fluted-bronze-vent',699,215,{scale:.72}],
    grounder:['ignition-cutoff',542,367,{scale:.83}],retained:['files',864,384,{scale:.71}],
    prize:['steel-locker-reverse',1144,438,b.side(45,17)],
    office:['clean-steel-desk',847,548,b.side(57,23)],vtrack:['long-drain',1738,485],
    pit:['red-column',1876,258,{scale:.9}],stele:'end-2',spit:['square-lamp',184,416,b.glow()],
    summer:['louvered-air-intake',1655,787,b.side()],palm:['green-bush',400,840,b.side()],
    razor:['iron-grate',407,633],coupon:['tarnished-plaque',914,1112],ledge:'works-3',
    fine:['garden-tree',315,806,b.side(32,19)],stoolPigeon:['planter',111,849,b.side(41,20)]
  },{
    forceFieldEmitter:['relay-press',745,459,b.side(37,21)],correctionsArmory:['green-locker',961,453,b.side(38,18)],
    vault8Gate:['silo-wall',1669,301,{foot:[98,36],offset:[-27,-54],scale:1.19,sight:true,solid:true,depth:71}],
    patronRegistry:['kiosk',1424,414,{...b.side(),...light(.5)}],
    maintenanceDoor:['metal-step-and-rail',1510,928,b.side(29,14)],probateCrimeScene:['blanket',615,814]
  })
  b.story('dormer-key','Guard uniform locker','Five spools of white thread and a shaving brush are lined up neatly beside every pair of polished boots.')
}
function plaza(root,reg){
  const b=survey(square(root,reg,'plaza','vcCouncil','Vault City · Council gardens',{surface:'public'}),reg)
  b.paint((u,v,p)=>{
    if(p.y<483)return 'pink-marble'
    if(p.y>440&&p.x>417&&p.x<1227)return u===4?'paved-walk':'pavers'
    return v===6||v===7?'pavers':'wild-lawn'
  })
  // A covered public portico gives the Council a roofline behind
  // the steps. It has no way into the chamber. Access remains at
  // the guarded podium under the original summons rules.
  const gallery={group:'portico',bundle:'portico'}
  const front={...gallery,cutaway:true}
  b.wall('dome',-1,1,'u',['stonework',['inside-door',{label:'Public portico',door:{open:true}}],
    'fire-window','marble-skirting','stonework',['brick-grate-u',{behind:['return']}]],front)
  b.wall('wings',9,-2,'v',['cast-end','sandstone-v'],gallery)
  b.wall('west',-1,-2,'v',['cast-end','sandstone-v'],front)
  b.wall('rear',-1,-2,'u',['stonework','pane-u','marble-skirting','stonework','pane-u','marble-skirting','stonework'],gallery)
  for(let u=-1;u<9;u++)for(let v=-2;v<1;v++){
    b.floor(u,v,v===0?'travertine-vein':'tiled')
    b.on('portico-'+(u+1)+'-'+(v+2),v===0?'zinc':'cast-path',u,v,gallery)
  }
  const top={...gallery,onRoof:true}
  b.set([
    ['column','garden-column',421,489,b.side(38,17)],['return','garden-column',1301,281,b.side(38,17)],
    ['left','garden-tree',149,665,b.side(31,16)],['right','garden-tree',1488,447,b.side(31,16)],
    ['lamp','court-lamp',1096,419,{...b.side(24,11),...light(.81)}]])
  b.marks({
    gold:['dome-silo-cap',703,372,{scale:1.42,...top}],northFan:['vent-stack',442,354,{scale:.81,...top}],
    shroud:['army-strongbox',356,403,{scale:.71,...top}],seal:['dedication',565,444,{scale:.78}],mortar:'dome-1',
    councilBus:'dome-3',washTub:['metal-step-and-rail',712,438,{scale:.95}],
    equal:['hall-bench',139,531,b.side(61,21)],two:['hall-bench',1475,830,b.side(66,24)],
    block:['hall-bench',1342,736,b.side(67,27)],skirt:['planter',821,500,b.side(63,21)],
    litter:['iron-grate',339,512],meet:['yellow-board',501,490,{scale:.82}],
    garland:['garden-tree',1410,659,b.side(27,17)]
  },{auctionPodium:['podium',924,465,{...b.side(30,17),...light(.49)}]})
}
function chamberFloor(root,reg){
  const b=survey(square(root,reg,'chamber','vcCouncilChamber','Central Council · Chamber',{interior:true}),reg)
  chamber(b,'limestone-swirl',['stonework','pane-u','stonework','stonework','pane-u','stonework'],
    ['cast-end','cast-end','cast-end','cast-end','sandstone-v'],58,401)
  for(let i=2;i<9;i++)b.floor(i,4,'wine-damask')
  b.set([
    ['desk','clean-steel-desk',754,360,b.side(62,23)],
    ['desk-edge','desk',1046,324,{...b.side(61,21),scale:.93}],
    ['visitors','hall-bench',982,755,b.side(51,23)],['front','hall-bench',826,724,b.side(51,23)]])
  b.marks({
    gear:['circular-tablet',725,192,{scale:.94}],left:['lounge-chair',820,267,b.side(22,15)],
    dais:['plaster-elbow-counter',897,360,{...b.side(58,17),scale:.76}],
    glow:['blue-light',476,316,b.glow()],riser:['metal-step-and-rail',534,426,{scale:.7}],
    shadow:['runner',879,548],word:['hitch',689,508],water:['potting-bed',389,426,b.side(29,17)],
    bellCord:['engine-room-cables',1110,227,{scale:.64}],sealTag:['hall-post',659,248,{scale:.76}],
    sitting:['garden-tree',1327,519,b.side(31,17)],quiet:['hitch',787,584]
  },{
    auctionLectern:['podium',798,461,{...b.side(29,16),...light(.73)}],
    chamberHatch:['square-hatch',533,483],chamberRelay:['comm-box',1013,291,b.side(25,13)],
    chamberExitDoor:['access-stairs',1128,652,{...b.side(44,15),scale:.84}]
  })
}
export function core(root,reg){
  boulevard(root,reg);plaza(root,reg);chamberFloor(root,reg)
}
