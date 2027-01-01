// Pure checks and landing choices shared by the district installer and QA.
// Keep closed rooms physically separate. Doors can still be worked from
// the other side. No exit may be bonded to a different town or script.
import * as W from '../../world.mjs'
import {ensure,unlocked} from '../../project.mjs'
import {checkTown,extensions} from './passages.mjs'

const distance=(a,b)=>Math.hypot(b.x-a.x,(b.y-a.y)*1.54)
export const pair=c=>[c.x,c.y]
export function free(cells,p,other=()=>true){
  // Search a close ring first. Testing a clear landing may involve a
  // sight ray across thousands of bins. Preserve nearest and tie order.
  const local=cells.length>2048
  for(let bound=local?192:Infinity;;bound=Infinity){
    let result,best=bound
    for(const c of cells){
      if(Math.abs(c.x-p.x)>=best||Math.abs(c.y-p.y)*1.54>=best)continue
      const d=distance(c,p)
      if(d<best&&other(c)){best=d;result=c}
    }
    if(result||bound===Infinity)return result
  }
}
function available(scene,m,p){
  const taken=new Set(m.actors.map(a=>scene.at(a)))
  return free(scene.cells,p,c=>c.near.length>=3&&!taken.has(c)&&distance(c,p)>123)
}
export function surveyTown(drafts,reg,book,details,required){
  const maps=checkTown(drafts,required),index=new Map()
  for(const [id,src] of maps){
    const z=book[id]
    // A live hinge edits its own record. Keep the authored defaults
    // independent so the initial grid can be handed to the first visit.
    const m=structuredClone(src)
    const draft={...m,objects:m.objects.map(o=>o.door?{...o,door:{...o.door}}:o)}
    const s=W.compilePlay(m.survey?unlocked(draft):draft,reg)
    ensure(s.start&&s.cells.length>16,'Blocked start in '+m.title)
    const at=site=>s.at(W.hex(m,...site))
    const occupied=new Set([s.start])
    const posts=new Map()
    for(const a of m.actors){
      const cell=s.at(a)
      ensure(cell&&!occupied.has(cell)&&s.cells.includes(cell),'Clear the post for '+a.id)
      occupied.add(cell)
      if(z){
        ensure(a.script&&z.zoneActors?.some(t=>t.id===a.script)&&!posts.has(a.script),'Restore cast binding for '+a.id)
        posts.set(a.script,a)
      }else{
        ensure(!a.script&&(!a.reply||typeof a.reply==='string'&&a.reply.length<600),'Invalid district introduction at '+a.id)
      }
    }
    const refs=new Map(),signs=new Map()
    for(const e of s.entries){
      for(const [k,table] of [['counter',refs],['detail',signs]])if(e.o[k]){
        const key=e.o[k]
        ensure(typeof key==='string'&&!table.has(key),'Duplicate '+k+' in '+m.title)
        table.set(key,e)
      }
      if(e.o.action){
        const key=m.id+'-'+e.o.id,action=e.o.action
        ensure(action.apply?.once===key&&action.apply.set?.[key]===true&&action.apply.minutes===1&&
          typeof action.apply.note==='string'&&Object.keys(action).every(k=>['apply','verb'].includes(k))&&
          Object.keys(action.apply).every(k=>['once','set','minutes','note'].includes(k)),
          'City fixtures need their original service binding · '+e.o.id)
      }
    }
    if(z){
      ensure(m.width>=z.width&&m.height>=z.height&&(m.survey||z.gridYStart===m.hexY),'Keep the original district grid in '+m.title)
      ensure(posts.size===(z.zoneActors||[]).length,'Restore the original posts in '+m.title)
      const props=z.zoneProps||z.targets||z.fittings||{},entries=details.places.get(id)
      ensure(refs.size===Object.keys(props).length&&Object.keys(props).every(k=>refs.has(k)),'Missing work station in '+m.title)
      ensure(signs.size===entries.length&&entries.every(t=>signs.has(t.detail)),'Missing examination surface in '+m.title)
    }else ensure(!refs.size&&!signs.size,'Unexpected script in '+m.title)
    const gates=new Map()
    for(const e of m.exits){
      const c=at(e.cell)
      ensure(c&&s.cells.includes(c)&&!occupied.has(c),'Clear the crossing at '+e.id+' in '+m.title)
      occupied.add(c)
      const to=drafts.find(q=>q.id===e.to).district
      gates.set(to,c)
    }
    index.set(id,{m,s,posts,refs,signs,gates,add:[]})
  }
  for(const [key,here] of index){
    // Retain the hand-tuned polygons until a surveyor actually moves a
    // crossing. The reciprocal landing then follows the moved mouth.
    here.placements=new Map()
    for(const mark of here.m.exits){
      if(mark.crossing!=='carpet')continue
      const other=drafts.find(m=>m.id===mark.to),to=other.district
      const moved=other.exits.find(e=>e.id===mark.target).moved
      if(!mark.moved&&!moved)continue
      const c=here.gates.get(to),there=index.get(to),patch={}
      if(mark.moved){
        Object.assign(patch,{x:c.x,y:c.y,radius:45,poly:undefined,hexes:[pair(c)]})
        if(here.m.survey)patch.pushBack=pair(available(here.s,here.m,c)||here.s.start)
      }
      if(moved){
        const entry=available(there.s,there.m,there.gates.get(key))
        ensure(entry,'Clear the landing at '+mark.to)
        patch.spawn=pair(entry)
      }
      here.placements.set(to,patch)
    }
  }
  for(const [from,to] of extensions){
    const lane=(a,b)=>{
      const here=index.get(a),there=index.get(b)
      const at=here.gates.get(b)
      const arrival=available(there.s,there.m,there.gates.get(a))
      ensure(arrival,'No clear way into '+b)
      here.add.push({to:b,id:'lane-'+there.m.id,kind:'town',label:there.m.title,
        x:at.x,y:at.y,radius:45,hexes:[pair(at)],spawn:pair(arrival)})
    }
    if(index.has(from)&&index.has(to)){lane(from,to);lane(to,from)}
  }
  return index
}

// Avoid placing an item, a casualty, a waiting follower or a trap in a
// newly solid wall. The earlier save stays intact on its own shelf.
export function migrateLot(state,id,s,cells=s.cells,actors=[]){
  if(!state)return []
  const moved=[]
  const grid=new Set(cells)
  const posts=new Map(actors.map(a=>[a.id,a]))
  const currentBook=state.story?.districtGrid?.[id]
  const occupied=new Set()
  const settle=(t,tag,person=false)=>{
    if(!Number.isFinite(t?.x)||!Number.isFinite(t.y))return
    const old=s.at(t)
    const usable=c=>grid.has(c)&&(!person||!occupied.has(c))
    let cell=old
    if(!usable(old)||W.blocker(s.solids,t)){
      cell=free(cells,t,usable)
      ensure(cell,'Clear the saved position of '+tag)
      moved.push(tag)
      Object.assign(t,{x:cell.x,y:cell.y})
    }
    if(person)occupied.add(cell)
    if('cellIdx' in t)t.cellIdx=cells.indexOf(cell)
    // The dog saves a short movement vector, never a live graph node.
    if(t.isDog){
      if(t.step&&(!s.at(t.step)||s.trace(t,t.step,'move')||cell!==old))t.step=null
    }else if(t.isNpc)t.cell=cell
  }
  for(const k of ['drops','traps'])for(const d of state[k]||[])if(d.zoneId===id)settle(d,k)
  for(const t of Object.values(state.npcCombat||{}))if(t.zoneId===id&&!t.journey?.to){
    const a=posts.get(t.id)
    // Only the first import of an older room relocates an undisturbed
    // civilian to the corresponding new post. Preserve combat moves.
    // Off-screen deaths and alarms in v21 can contain a verdict but
    // no position. Restore only the missing location from the post.
    const missing=!Number.isFinite(t.x)||!Number.isFinite(t.y)
    if(a&&(missing||!currentBook&&!t.journey&&!t.hostile&&!t.dead&&!t.moved&&!t.isRat)){
      t.x=a._homeX??a.x;t.y=a._homeY??a.y
    }
    if(!Number.isFinite(t.x)||!Number.isFinite(t.y))continue
    t.dir??=a?._homeDir??a?.dir??2
    // His first step starts on the bedroll, deliberately outside the
    // travel graph. Never snap a saved rise or dismount onto the lane.
    if(!(id==='outerCourtyard'&&t.id==='tomaStacks'&&state.story.tomaRecovery?.phase==='bed'))
      settle(t,t.id,!t.dead)
    if(!a)continue
    Object.assign(a,{x:t.x,y:t.y})
    // A saved walker may be part-way along a leg. Resume from the next
    // visible mark in its circuit, never along a chord through the wall.
    if(a.patrol?.length&&!t.moved&&!t.dead&&a._patrolIdx==null){
      const pts=a.patrol.map(([x,y],i)=>({x,y,i}))
      const start=free(pts,t,p=>!s.trace(t,p,'move'))
      if(start){
        const next=pts[(start.i+1)%pts.length]
        a._patrolIdx=s.trace(t,next,'move')?start.i:next.i
        a._pauseT=0
      }
    }
  }
  const cp=state.companion
  if(cp?.waitingZone===id||cp?.zoneId===id)settle(cp,'companion',!cp.dead)
  if(id==='outerCourtyard'&&state.dog)settle(state.dog,'dog')
  if(state.story)(state.story.districtGrid??={})[id]=true
  return moved
}

export function shift(s,a){
  if(!a.patrol?.length)return
  const stops=a.patrol.map(k=>s.at(W.hex(s.map,...k)))
  const path=[]
  const start=s.at(a)
  let here=start
  for(const end of [...stops,start]){
    const leg=W.route(here,end)
    ensure(leg,'Blocked patrol for '+a.name)
    // Walk straight visible stretches as one continuous leg. The city
    // clock pauses a patrol at its actual stops, not at every hex.
    let mark=here
    for(let i=0;i<leg.length;i++){
      if(i+1<leg.length&&!s.trace(mark,leg[i+1],'move'))continue
      mark=leg[i]
      path.push(pair(mark))
    }
    here=end
  }
  if(!path.length)return
  path.pop()
  return [pair(start),...path]
}

// Only the public work routes identify safe automatic thresholds. A door
// strip alone is insufficient evidence of power or public access.
export function sliderStep(entry,pads,cell,people,{powered,curfew,openedHere}){
  const leaf=entry?.o,door=leaf?.door
  if(!door||door.locked||leaf.lock||leaf.action||leaf.counter||!powered||curfew||
      !entry.p?.tags?.some(k=>/^vcdoor0[1-6]$/.test(k)))return
  const near=p=>p&&pads.some(q=>W.hexDistance(p,q)<=1)
  if(!door.open){
    if(pads.some(p=>p.x===cell.x&&p.y===cell.y))return true
  }else if(openedHere&&!near(cell)&&!people.some(a=>near(a)||near(a.nextCell)||near(a.escape?.to)))return false
}
