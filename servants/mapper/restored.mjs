import {joinedPage,paintJoined,releaseJoined} from './actor_layers.mjs'
// A page changes only the painted surface. Pose selection and registration
// for aiming, movement and damage stay with the installed native strip.
import {weaponClass} from './sheets.mjs'
const installed = /* private restored clips */ null
import {channel,exposure} from './walk109.mjs'
const ids = {SuperMutant:109,Ghoul:105,Deathclaw:100,Brahmin:102,RoadLocal:106}
const key = (skin,group,name) => skin+'/'+group+'/'+name
const sequences = new Set(['Shot','Shot2','Shot3','Launch','Burst','Flame'])

async function decode(file) {
  const image = new Image()
  image.src = new URL('../art/restored/'+file,import.meta.url).href
  await image.decode()
  return image
}

// Sheet 106 only. Keep unsupported actions on their own original strips.
// A partial facing, wrong clock or missing contact invalidates the whole page.
function passenger(row) {
  const spec={Idle:[0,10],Walk:[1,12],Hit:[3,5],Punch:[5,12]}[row.name]
  const times=row.times
  return row.group==='Body' && spec && spec[0]===row.block && spec[1]===row.keys &&
    Array.isArray(times) && times[0]===0 && times.at(-1)===row.keys &&
    times.every((t,i)=>Number.isFinite(t)&&(!i||t>times[i-1])) &&
    (row.name!=='Punch'||times.includes(5)) &&
    row.frames.every(line=>line.length===times.length) &&
    (!row.supports || (row.name==='Walk' && row.supports.length===6 &&
      row.supports.every(line=>line.length && line.length===row.supports[0].length)))
}

function valid(row,image) {
  if(row.sid===106 && !passenger(row))return false
  return image && row.width===image.naturalWidth && row.height===image.naturalHeight &&
    row.frames.length===6 && row.frames.concat(row.supports??[]).every(line => line.length &&
      line.every(([u,v,w,h,x,y]) => Number.isFinite(x+y) && u>=0 && v>=0 && w>0 && h>0 &&
        u+w<=row.width && v+h<=row.height))
}

export function restoredCast(banks=installed, load=decode, budget=64*1024*1024) {
  const walk109=channel(banks?.SuperMutant?.find(r=>r.block===1)?.walk)
  let active = new Map()
  const warm = new Map()
  async function prepare(crew) {
    const want = new Map(), next = new Map()
    for (const t of crew) {
      if (!Object.hasOwn(ids,t.skin)) continue
      const groups = want.get(t.skin) || new Set(['Body'])
      const g = weaponClass(t.weapon)
      if (g) groups.add(g)
      if (t.bag?.spear) groups.add('Spear')
      want.set(t.skin,groups)
    }
    const prepareWalk=walk109.prepare(want.has('SuperMutant'))
    const todo=[], incomplete=new Set()
    for (const [skin,groups] of want) {
      for (const row of banks?.[skin] || []) {
        if (row.sid!==ids[skin] || !groups.has(row.group)) continue
        const id = key(skin,row.group,row.name)
        const previous = warm.get(id)
        if (previous) next.set(id,previous)
        else todo.push({id,skin,row})
      }
    }
    // A failed discharge must not change actor art half way through the
    // raise/fire/lower sequence. Leave the whole sequence with its strip.
    async function worker() {
      while (todo.length) {
        const {id,skin,row} = todo.shift()
        try {
          const image = await load(row.page)
          if (!valid(row,image)) throw Error('Invalid page')
          next.set(id,{row,image:joinedPage(image,row.sid===106&&!!row.supports)})
        } catch {
          if (sequences.has(row.name)) incomplete.add(skin+'/'+row.group)
        }
      }
    }
    const [landWalk]=await Promise.all([prepareWalk,worker(),worker(),worker()])
    for (const group of incomplete) for (const name of sequences) next.delete(group+'/'+name)
    // A grounded hold must match the first recovery cell. Fall back by
    // landing side if either page is absent, truncated or failed to decode.
    for(const [side,last,count] of [['Chest',18,63],['Back',30,53]]){
      const drop=key('SuperMutant','Body','Drop'+side)
      const stand=key('SuperMutant','Body','Stand'+side)
      const a=next.get(drop)?.row,b=next.get(stand)?.row
      if(a?.frames.every(line=>line.length===last+1) &&
         b?.times?.length===count && b.frames.every(line=>line.length===count))continue
      next.delete(drop)
      next.delete(stand)
    }
    // The caller owns the landing. A failed trip never mutates active pins.
    return () => {
      landWalk()
      active=next
      for (const [id,item] of active) {
        warm.delete(id)
        warm.set(id,item)
      }
      let room=budget
      for (const [id,{row}] of [...warm].reverse()) {
        const size=row.width*row.height*4
        if (!active.has(id) && size>room) { releaseJoined(warm.get(id).image); warm.delete(id) }
        else room-=size
      }
    }
  }
  function draw(t,group,name,dir,i,scale,x,y,g,phase,view) {
    if(t.skin==='SuperMutant'&&group==='Body'&&name==='Walk'&&!t.weapon&&
       walk109.draw(t,dir,scale,x,y,g))return true
    const action=active.get(key(t.skin,group,name))
    if(action?.row.times)i=exposure(action.row,phase,i)
    const contact=view&&action?.row.supports?.[dir]?.[view.id]
    const frame=contact||action?.row.frames[dir]?.[i]
    if (!frame) return false
    const [u,v,w,h,ox,oy]=frame, k=scale/2
    const place=contact?v=>v:Math.round
    paintJoined(g,action.image,u,v,w,h,place(x-ox*k),place(y-oy*k),w*k,h*k)
    return true
  }
  return {prepare,draw,walk109,active:()=>[...active.keys()]}
}
