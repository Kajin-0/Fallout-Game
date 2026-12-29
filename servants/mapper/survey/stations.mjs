// Art bindings on native campaign pages only. The counter pin is the
// interaction address. Its drawing offset registers the wall control above
// the back of the work surface without moving that address.
import {describe} from '../world.mjs'

const stations={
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
    if(foot.length)out.foot=foot.map(v=>v/(out.scale??1))
    return {...out,solid,sight,slope}
  })}
}
