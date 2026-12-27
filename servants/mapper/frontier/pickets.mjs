// Two local duties, carried by their editable jurisdiction polygons. A
// booked coach or road walk already has a contracted watch. The check below
// belongs to open-country travelers and ends at the correct survey boundary.
import {status,currentCall} from './roads.mjs'
import {announce} from './almanac.mjs'
import {ensure} from '../project.mjs'
import {integer,object} from '../content.mjs'
import {position} from './bearing.mjs'
import {chart} from './country.mjs'

export const lines={
  water:{hazard:'ambush',
    title:'Blue rag line',ink:'#92d9df',
    text:'A fitter holds up a greasy strip. “Tie one on. The next shift will wave you past the hot returns.”',
    choices:{
      rinse:{label:'Rake the screens · 1 hour',minutes:60,side:'gecko',
        note:'You fish a wedding shoe out of the screen. The fitter knows the size. She ties a rag to your pack.'},
      wrap:{label:'Buy a clean wrap · $3',cost:3,note:'A blue strip for the road. Clean for another fifty yards.'}
    },
    hint:'Runners mark a safer path inside the watershed and warn you of ambushes.',
    danger:'Unmarked · more trouble on the spillways.'
  },
  rail:{hazard:'flour',
    title:'The freight cordon',ink:'#e5af83',
    text:'A cattle guard lifts a hot branding iron. “Two dollars a beast. Tell me if I get the head count wrong.”',
    choices:{
      ring:{label:'Take the donkey shift · 90 min',minutes:90,side:'freight',
        note:'You haul the crossing bell up to the next cut. The night crew teaches you the all-clear.'},
      stamp:{label:'Stamp the pack · $2',cost:2,note:'The deputy burns a little bear into the leather. He lets you blow it out.'}
    },
    hint:'The cordon steers you away from the flour patrol. City warrants still travel.',
    danger:'Unmarked · the flour patrol checks the cuts.'
  }
}
export function checkLines(sv,r,now){
  if(sv.lines===undefined)return
  ensure(object(sv.lines)&&Object.entries(sv.lines).every(([id,item])=>
    Object.hasOwn(lines,id)&&integer(item?.seen,r.filed,now)&&
    (item.duty==null?item.served==null:Object.hasOwn(lines[id].choices,item.duty)&&
      integer(item.served,item.seen+(lines[id].choices[item.duty].minutes||0),now))),
    'Invalid duty on the survey')
}
export const jurisdiction=cell=>Object.hasOwn(lines,cell.area?.id)?cell.area.id:''
export function sightLine(r,id,now){
  const all=r.survey.lines??={}
  if(all[id])return false
  all[id]={seen:now}
  announce(r,now,lines[id].title+' · '+lines[id].danger+' Keep walking or stop to make terms.')
  return true
}
export const localHazard=cell=>lines[jurisdiction(cell)]?.hazard
export function protection(r,cell){
  const id=jurisdiction(cell),known=r.survey?.lines?.[id]
  if(!known)return 0
  if(id==='water')return known.duty?-11:6
  return known.duty?-8:4
}
export function service(routes,r,s){
  if(!r.survey||currentCall(r)||(!r.trip?.walk&&!r.survey.camp))return
  const cell=chart(routes).at(position(routes,r))
  const id=jurisdiction(cell),record=r.survey.lines?.[id]
  if(!record)return
  const line=lines[id],wanted=id==='rail'&&status(s,r)==='Wanted'
  const options=record.duty?[]:Object.keys(line.choices).filter(k=>k!=='stamp'||!wanted)
  return {line,id,record,wanted,options}
}
export function settle(routes,r,s,standing,key,tick){
  const post=service(routes,r,s)
  ensure(post?.options.includes(key),'No such offer on this ground.')
  const choice=post.line.choices[key],price=choice.cost||0
  ensure(s.caps>=price,'Short of caps.')
  if(choice.minutes)tick(choice.minutes)
  s.caps-=price
  if(choice.side&&standing)standing[choice.side]=Math.min(100,(standing[choice.side]||0)+3)
  post.record.duty=key
  post.record.served=s.clockMin
  announce(r,s.clockMin,choice.note)
  return choice.note
}
