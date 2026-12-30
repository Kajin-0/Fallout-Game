// A counter is a specific work face, never a general relaxation of reach.
import {hex,occupancy,paths} from '../../world.mjs'

export const posts={
  curtisBar:{duty:'tap',fixture:'survey-131868',proto:'sv-w8-474',staff:[140,138],dir:2,
    customers:[[140,141],[141,141]],barriers:['survey-131868','survey-131780'],hours:[6,20]},
  courtyardTrader:{duty:'trade',fixture:'survey-72492',proto:'sv-s505-495',staff:[99,133],dir:3,
    customers:[[99,136],[99,137]],barriers:['survey-72492'],hours:[6,20]},
  followersMedic:{duty:'triage',fixture:'triage',proto:'sv-s287-37',staff:[125,127],dir:3,
    customers:[[124,128],[125,128]],hours:[0,24]},
  fieldClerk:{duty:'fees',fixture:'field-reserves',proto:'sv-s685-675',staff:[140,172],dir:3,
    customers:[[140,174],[139,173]],hours:[6,20]}
}
const on=(p,q)=>p.x===q.x&&p.y===q.y
const at=(s,xy)=>s.at(hex(s.map,...xy))
export function station(map,id){
  const post=posts[id]
  if(!post)return {}
  const {x,y}=hex(map,...post.staff)
  return {x,y,dir:post.dir,_homeX:x,_homeY:y,_homeDir:post.dir}
}
export function onDuty(post,minute){
  const hour=Math.floor(minute/60)%24
  return hour>=post.hours[0]&&hour<post.hours[1]
}
function clear(s,t,post,c){
  if(!c||!on(t,hex(s.map,...post.staff))||s.trace(c,t,'sight'))return false
  const face=s.trace(c,t,'interact')?.id
  if(!post.barriers)return !face
  return post.barriers.includes(face)&&!s.trace(c,t,'interact',face)
}
export function service(m){
  const s=m.scene,talk=m.talk
  const serving=t=>!t.dead&&!t.moved&&!t.hostile&&posts[t.id]&&on(t,hex(s.map,...posts[t.id].staff))
  const faces=t=>posts[t.id].customers.map(p=>at(s,p)).filter(c=>clear(s,t,posts[t.id],c))
  m.atCounter=(t,p)=>serving(t)&&faces(t).includes(p.cell)
  m.talk=(t,from)=>{
    if(!serving(t))return talk(t,from)
    const occupied=occupancy(s,m.actors())
    const queue=faces(t).filter(c=>!occupied.has(c))
    if(queue.includes(from))return from
    const {cost}=paths(from,{occupied})
    return queue.filter(c=>cost.has(c)).sort((a,b)=>cost.get(a)-cost.get(b))[0]
  }
  m.closed=id=>{
    const post=posts[id]
    if(!post)return
    if(id==='curtisBar'&&state.story.murderStage===1)return
    if(!onDuty(post,state.clockMin))return ({
      curtisBar:'Last pour was at eight. Curtis opens again at six.',
      courtyardTrader:'Bram opens the shop at six and closes at eight at night.',
      fieldClerk:'Taggart has put the forms away. The Field Post opens at six.'
    })[id]
    const t=state.npcCombat['outerCourtyard:'+id]
    if(t&&id==='courtyardTrader'&&!serving(t))return 'The counter is unattended.'
    if(t&&!t.moved&&!serving(t))return 'Give them a moment to get back to the counter.'
  }
}

// Validate a compiled floor with public leaves open. The definition of
// the job is independent of the actor under review, including on old saves.
export function reviewOccupations(s,people,book,minute,exceptions=new Set()){
  const errors=[],busy=occupancy(s,people)
  const reach=paths(s.start,{occupied:busy}).cost
  for(const [id,post] of Object.entries(book)){
    const records=people.filter(t=>t.id===id)
    if(records.length>1)errors.push(id+' has multiple occupants')
    if(!onDuty(post,minute)||exceptions.has(id))continue
    const t=records[0],anchor=s.ids.get(post.fixture)?.o,p=hex(s.map,...post.staff)
    const gap=anchor&&Math.hypot(anchor.x-p.x,(anchor.y-p.y)*1.6)
    const fail=why=>errors.push(id+' / '+post.duty+' at '+post.fixture+' — '+why)
    if(!anchor||anchor.proto!==post.proto||gap>158)fail('missing or misplaced support')
    if(!t||!on(t,p)||!at(s,post.staff)?.near.length){fail('wrong working side');continue}
    if(t.dir!==post.dir)fail('faces away from customers')
    for(const xy of post.customers){
      const c=at(s,xy)
      if(!clear(s,t,post,c)||busy.has(c)||!reach.has(c)||Math.hypot(c.x-p.x,(c.y-p.y)*1.45)>190)
        fail('blocked public approach '+xy)
    }
  }
  return errors
}

// Sample after eligibility, before roof masking. A camera cut can cover a
// body. It cannot change which resident is in the room or on the approach.
export function reviewHandoff(s,id,skin,samples){
  const errors=[]
  let last
  for(const {actors,absent,covered,drawn} of samples){
    const matches=actors.filter(a=>a.id===id)
    if(absent&&!matches.length){last=null;continue}
    if(matches.length!==1||matches[0].skin!==skin){
      errors.push(id+' lost, duplicated or changed body')
      continue
    }
    const t=matches[0],to=s.at(t),from=last&&s.at(last)
    if(!covered&&!drawn)errors.push(id+' missing from open view')
    if(last&&to!==from&&!from?.near.includes(to)&&
        !(from==null&&Math.hypot(last.x-t.x,last.y-t.y)<=86))
      errors.push(id+' skipped a step')
    last=t
  }
  return errors
}
