import {journey,locate} from './bearing.mjs'

// Signed projection onto each town's through-road. A diversion can change
// the side of entry. A scheduled march or a paid seat still uses the post.
const roads={
  yard:{slope:-.48,west:[[5,36],'Garage end'],east:[[30,19],'East pump road']},
  supper:{slope:.55,west:[[5,28],'Tavern lane'],east:[[31,36],'Creek track']}
}
export function roadGate(routes,t){
  const id=routes.sites[t?.to]?.map,line=roads[id]
  if(!t?.walk||!line||t.done!==t.minutes)return
  const path=journey(routes,t)
  const [x,y]=locate(path,Math.max(0,t.minutes-180)),[u,v]=t.walk.goal
  const [cell,title]=(x-u)+(y-v)*line.slope<0?line.west:line.east
  return {cell,title}
}
