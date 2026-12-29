// Optional private renders. The battle clock, original target and actor state
// stay with the campaign. Never dispatch by shape, faction or shared rig.
const installed = /* local road pages */ null
const blocks = {
  Dog: [104, { bite: [5,11] }],
  Gecko: [115, { idle:[0,16], walk:[1,15], hit:[5,8], attack:[8,12],
    run:[9,11], fall:[10,3], down:[24,1], dodge:[4,16], rise:[22,12] }]
}

async function decode(file) {
  const image = new Image()
  image.src = new URL('../art/sculpt/' + file, import.meta.url).href
  await image.decode()
  return image
}

function valid(spec, row, images) {
  return spec && row.block === spec[0] && row.keys.length === spec[1] &&
    row.keys.every(views => views.length === 6 && views.every(pair =>
      pair.length === 2 && pair.every(([p,u,v,w,h,x,y]) => {
        const img = images[p]
        return img && w>0 && h>0 && u>=0 && v>=0 &&
          u+w<=img.naturalWidth && v+h<=img.naturalHeight &&
          Number.isFinite(x+y)
      })))
}

// Keep source phases and repeated keys. Map the contact *instant*, without
// modifying the simulated windup, damage callback or recovery time.
export function contactKey(a,count,contact) {
  const v = a.t < a.wind ? contact*a.t/a.wind :
    contact+(count-contact)*(a.t-a.wind)/(a.span-a.wind)
  return Math.min(count-1,Math.max(0,Math.floor(v)))
}

export function roadPages(banks=installed, load=decode) {
  let active = new Map()
  // Only two eligible actors. Retain complete sets within this separate
  // decoded-byte budget so leaving a road does not force a second decode.
  const warm = new Map()
  const memory = v => v.images.reduce((n,i)=>n+(i?4*i.naturalWidth*i.naturalHeight:0),0)
  async function prepare(actors,fromMap=false) {
    // Map NPCs are descriptors until modules.js creates combatants. The
    // Courtyard pet lives on state.dog and never receives roadDog.
    const next = new Map()
    const wanted = new Set(actors.filter(t => t.skin==='Gecko' ||
      (t.skin==='Dog' && (fromMap || t.roadDog))).map(t => t.skin))
    await Promise.all([...wanted].map(async skin => {
      const bank = banks?.[skin]
      const [actor, specs] = blocks[skin]
      if (bank?.actor !== actor || bank.order !== 'NE E SE SW W NW') return
      if (warm.has(skin)) { next.set(skin,warm.get(skin)); return }
      const images = await Promise.all(bank.pages.map(async file => {
        try { return await load(file) } catch { return null }
      }))
      const clips = new Map()
      for (const [name,row] of Object.entries(bank.clips))
        if (valid(specs[name],row,images)) clips.set(name,row)
      if (clips.size) next.set(skin,{images,clips})
    }))
    // No lazy substitution during an attack, or eviction during a failed
    // departure. The scene owner commits this alongside the original cast.
    return () => {
      active = next
      for(const [name,set] of next) {
        if(set.images.every(Boolean)) warm.set(name,set)
      }
      let bytes = [...warm.values()].reduce((n,v)=>n+memory(v),0)
      for(const [name,set] of warm){
        if(bytes<=104857600) break
        if(!active.has(name)){ warm.delete(name); bytes-=memory(set) }
      }
    }
  }
  function draw(t,clip,key,scale,x,y,g,action) {
    const bank = active.get(t.skin)
    const row = bank?.clips.get(clip)
    if (!row) return false
    if (clip==='bite' && (!t.roadDog || t.dead)) return false
    if (clip==='attack' || clip==='bite') {
      if (action?.attacker!==t || action.kind!=='npcPunch') return false
      key = contactKey(action,row.keys.length,row.contact)
    }
    const cells = row.keys[key]?.[t.dir??1]
    if (!cells) return false
    const blit = ([p,u,v,w,h,ox,oy],k) =>
      g.drawImage(bank.images[p],u,v,w,h,Math.round(x-ox*k),Math.round(y-oy*k),w*k,h*k)
    const k = scale*row.unit
    blit(cells[1],k*2)
    blit(cells[0],k)
    return true
  }
  function gecko(t,f,x,y,g,a,reduced) {
    let clip=f.name, key=f.i
    if (!reduced && !t.dead) {
      const acting=a?.attacker===t
      const move=(name,phase)=>{
        clip=name
        key=Math.max(0,Math.min(blocks.Gecko[1][name][1]-1,
          Math.floor(phase*blocks.Gecko[1][name][1])))
      }
      if (acting && a.kind==='npcStand') move('rise',a.t/a.span)
      else if (!t.prone && f.name==='walk' && t.breaking)
        move('run',acting?a.t/a.span:((t.movingPose-1)%8)/8)
      else if (f.name==='idle' && (a?.target===t || a?.mark===t) && a.pending?.hit===false)
        move('dodge',a.t/a.span)
    }
    return draw(t,clip,key,f.k,x,y,g,a)
  }
  function stats() {
    const rows = [...active.values()], pages = rows.flatMap(b=>b.images).filter(Boolean)
    return {actors:[...active.keys()], clips:rows.flatMap(b=>[...b.clips.keys()]),
      residentBytes:[...new Set([...warm.values(),...rows])].reduce((n,v)=>n+memory(v),0),
      pages:pages.length, bytes:pages.reduce((n,i)=>n+4*i.naturalWidth*i.naturalHeight,0)}
  }
  return {prepare,draw,gecko,stats}
}
