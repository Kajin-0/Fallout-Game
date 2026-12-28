import {hexAt} from '../world.mjs'
import {journey,locate} from './bearing.mjs'

// Signed projection onto each town's through-road. A diversion can change
// the side of entry. A scheduled march or a paid seat still uses the post.
const roads={
  yard:{slope:-.48,west:[[5,36],'Garage end'],east:[[30,19],'East pump road']},
  supper:{slope:.55,west:[[5,28],'Tavern lane'],east:[[31,36],'Creek track']}
}
export function roadGate(routes,t,map){
  const id=routes.sites[t?.to]?.map,line=roads[id]
  if(!t?.walk||!line&&!map||t.done!==t.minutes)return
  const path=journey(routes,t)
  const [x,y]=locate(path,Math.max(0,t.minutes-180)),[u,v]=t.walk.goal
  if(map&&map.id===id&&!map.district){
    // Choose from the actual last stretch. A detour around a ridge
    // can bring the party to a different entrance than a straight line.
    const dx=x-u,dy=y-v
    const side=Math.abs(dx)>Math.abs(dy)?(dx<0?'west':'east'):(dy<0?'north':'south')
    // The reciprocal exits of an open, exterior approach can be
    // followed inward from its outer end. A ticket still uses the post.
    const exit=map.exits?.find(e=>e.arrivalSide===side)
    if(exit)return {via:exit.to,title:exit.label}
    const mark=map.objects.find(o=>o.entrySide===side)
    if(mark){
      const c=hexAt(map,mark)
      return {cell:[c.col,c.row],title:mark.landmark}
    }
  }
  if(!line)return
  const [cell,title]=(x-u)+(y-v)*line.slope<0?line.west:line.east
  return {cell,title}
}
