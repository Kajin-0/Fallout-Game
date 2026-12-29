// Art bindings on native campaign pages only. The counter pin is the
// interaction address. Its drawing offset registers the wall control above
// the back of the work surface without moving that address.
import {describe} from '../world.mjs'

const stations={
  meter:{
    clean:['drum','drum',{x:1738,y:745}],
    second:['drum','drum',{x:1685,y:705}],
    throat:['feed-bank','pipes',{scale:1,bundle:'feed-station'}],
    'riders-lamp':['radio','iron-examination-lamp']
  },
  harp:{
    // The lit lens belongs beside the table, clear of its working top.
    'care-lamp':['overhead','iron-examination-lamp',{offset:[-41,-14],depth:52}],
    'care-jar':['steri-bin','bucket-lid']
  },
  school:{
    'kid-cold':['clean-desk','office']
  },
  dressings:{
    'dent-desk':['clean-desk','old-school-desk'],
    // Retain the examinable board on the east jamb, clear of the door.
    white:['clinic-sign','clinic-sign',{scale:.78,offset:[-128,-87],depth:112,group:'dent-roof1',cutaway:true,castsShadow:false}]
  },
  return:{
    'brake-stand':['tool-bench','low-table']
  },
  breakers:{
    'glass-heat':['heater','communal-stove']
  },
  hall:{
    pillar:['vent-stack','lock-shaft']
  },
  gardens:{
    'radio-book':['reading-desk','office'],
    'glaze-desk':['ceramic-sinks','prep-table'],
    'signal-desk':['clean-desk','office'],
    honey:['basin','black-pot']
  },
  stacks:{
    'see-rags':['boxes','boxes',{x:929}]
  },
  'processing-apron':{
    'see-cistern-pipe':['air-return','vent-face',{offset:[34,-106],scale:.78}]
  },
  lab:{
    lift:['sealed-quarantine-chest','square-hatch',{scale:.67}],
    'wash-desk':['clean-desk','old-school-desk']
  },
  annex:{
    'at-console':['crt','crt',{scale:2,offset:[-15,-39]}]
  },
  service:{
    'at-maint-terminal':['crt','crt',{scale:2,offset:[-14,-40],depth:60,castsShadow:false}],
    test:['console-back','office'],
    drive:['tool-bench','prep-table'],
    'see-mend':['motor','motor',{offset:[20,-41],depth:60,castsShadow:false}],
    'see-vise':['jack','jack',{offset:[-22,-18],depth:60,castsShadow:false}],
    'at-weapon-bench':['work-bench','low-table'],
    'at-calipers':['instrument-on-plinth','switchboard',{scale:.76,offset:[38,-15],depth:54}],
    'at-spanners':['tool-rack-base','carpenter-board',{scale:1,offset:[0,-102],depth:46,castsShadow:false}],
    'at-insulators':['spark-coils','ceramic-bank',{scale:1}],
    'at-lockers':['empty-bunk-room-racks','green-locker',{scale:1}],
    'see-rack-light':['workshop-sidelights','blue-light',{scale:1,offset:[0,-124]}]
  }
}

export function fitStations(m,reg){
  if(m.survey||!Object.hasOwn(stations,m.id))return m
  const bindings=stations[m.id]
  return {...m,objects:m.objects.map(o=>{
    if(!Object.hasOwn(bindings,o.id))return o
    const [old,proto,options]=bindings[o.id]
    if(o.proto!==old||!reg.has(proto))return o
    const {foot,solid,sight,slope}=describe(o,reg,m)
    const out={...o,proto,...options}
    // Keep the designed work side, picking pin and movement/shot channels.
    if(solid&&foot.length)out.foot=foot.map(v=>Math.round(v/(out.scale??1)))
    return {...out,solid,sight,slope}
  })}
}
