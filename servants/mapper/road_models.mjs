// Optional private renders. The battle clock, original target and actor state
// stay with the campaign. Never dispatch by shape, faction or shared rig.
const installed = /* local road pages */ null
const blocks = {
  Dog: [104, { bite:[5,11], dodge:[2,6], hit:[3,6], rear:[4,6],
    riseFront:[7,9], rise:[8,10], downFront:[11,1] }],
  Rat: [120, { rise:[14,5] }],
  Gecko: [115, { idle:[0,16], walk:[1,15], hit:[5,8], rear:[6,8], attack:[8,12],
    run:[9,11], fall:[10,3], down:[24,1], dodge:[4,16], rise:[22,12],
    fallFront:[11,3], downFront:[25,1], riseFront:[21,12] }]
}

async function decode(file) {
  const image = new Image()
  image.src = new URL('../art/sculpt/' + file, import.meta.url).href
  await image.decode()
  return image
}

function valid(spec, row, images, layers=2) {
  return spec && row.block === spec[0] && row.keys.length === spec[1] &&
    row.keys.every(views => views.length === 6 && views.every(pair =>
      pair.length === layers && pair.every(([p,u,v,w,h,x,y]) => {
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
  // A large cast can displace an entire previous species. Keep reusable
  // individual pages within the same budget, without trimming active sets.
  const warm = new Map()
  const memory = v => v.images.reduce((n,i)=>n+(i?4*i.naturalWidth*i.naturalHeight:0),0)
  async function prepare(actors,fromMap=false) {
    // Map NPCs are descriptors until modules.js creates combatants. The
    // Courtyard pet lives on state.dog and never receives roadDog.
    const next = new Map()
    const wanted = new Set(actors.filter(t => t.skin==='Gecko' || t.skin==='Rat' ||
      (t.skin==='Dog' && (fromMap || t.roadDog))).map(t => t.skin))
    await Promise.all([...wanted].map(async skin => {
      const bank = banks?.[skin]
      const [actor, specs] = blocks[skin]
      if (bank?.actor !== actor || bank.order !== 'NE E SE SW W NW') return
      const prior=warm.get(skin)
      if(prior?.complete){next.set(skin,prior);return}
      const images = await Promise.all(bank.pages.map(async (file,i) => {
        if(prior?.images[i])return prior.images[i]
        try { return await load(file) } catch { return null }
      }))
      const clips = new Map()
      for (const [name,row] of Object.entries(bank.clips))
        if (valid(specs[name],row,images)) clips.set(name,row)
      // An optional page may fail during landing. Resolve the native
      // strip once here. Never switch sources in the middle of a rise.
      const standby=bank.standby
      const complete=images.every(Boolean)
      if(!complete && standby){
        const missing=Object.entries(standby.clips).filter(([key])=>!clips.has(key))
        if(missing.length){
          const sheet=await load(standby.file).catch(()=>null)
          for(const [key,row] of missing){
            const index=row.keys[0][0][0][0]
            if(images[index] && images[index]!==sheet)continue
            images[index]=sheet
            if(valid(specs[key],row,images,1))clips.set(key,row)
          }
        }
      }
      if (clips.size) next.set(skin,{images,clips,complete})
    }))
    // No lazy substitution during an attack, or eviction during a failed
    // departure. The scene owner commits this alongside the original cast.
    return () => {
      active = next
      for(const [name,set] of next){
        warm.delete(name)
        if(set.complete)warm.set(name,set)
      }
      let room=100*1024*1024
      for(const row of active.values())room-=memory(row)
      for(const [name,set] of [...warm].reverse()){
        if(active.has(name))continue
        const total=memory(set)
        if(total<=room){room-=total;continue}
        // Prefer expensive pages of the most recently used cast. Do not
        // mutate a set shared with a pending or cancelled landing.
        const images=[]
        const bytes=i=>i?i.naturalWidth*i.naturalHeight*4:0
        const order=Array.from(set.images.keys()).sort((i,j)=>bytes(set.images[j])-bytes(set.images[i]))
        for(const i of order){
          const size=bytes(set.images[i])
          if(size&&size<=room){images[i]=set.images[i];room-=size}
        }
        if(images.length)warm.set(name,{images,complete:false})
        else warm.delete(name)
      }
    }
  }
  function draw(t,clip,key,scale,x,y,g,action,bodyOnly=false) {
    const bank = active.get(t.skin)
    const row = bank?.clips.get(clip)
    if (!row) return false
    if (clip==='bite' && (!t.roadDog || t.dead)) return false
    if (clip==='attack' || clip==='bite') {
      if (action?.attacker!==t || action.kind!=='npcPunch') return false
      key = contactKey(action,row.keys.length,row.contact)
    }
    const dir=((t.dead||t.prone)?t.downDir:null)??t.dir??1
    const cells = row.keys[key]?.[dir]
    if (!cells) return false
    const blit = ([p,u,v,w,h,ox,oy],k) =>
      g.drawImage(bank.images[p],u,v,w,h,Math.round(x-ox*k),Math.round(y-oy*k),w*k,h*k)
    const k = scale*row.unit
    if (cells[1]&&!bodyOnly) {
      const ground=()=>blit(cells[1],k*2)
      if(globalThis.actorGround2274)globalThis.actorGround2274(g,ground)
      else ground()
    }
    blit(cells[0],k)
    return true
  }
  // Only requests from the existing combat clock. Companion and courtyard
  // behavior, special deaths and the normal back plate keep their owners.
  function response(t,k,x,y,g,a,reduced,rear,bodyOnly=false) {
    if(t.skin==='Dog'&&!t.roadDog)return false
    let pose,phase=0
    if(t.dead||t.prone){
      if(t.terminalPose||t.death)return false
      if(!t.dead&&!reduced&&a?.attacker===t&&a.kind==='npcStand'){
        pose=t.faceDown&&t.roadDog?'riseFront':'rise'
        phase=a.t/a.span
      }else if(t.faceDown&&t.roadDog)pose='downFront'
      else if(t.prone&&!t.dead)pose='rise'
    }else if(!reduced&&t.roadDog&&!t.attackPose&&!t.ko&&!t.downed){
      if(t.hitT>0){
        pose=rear(t)?'rear':'hit'
        phase=1-t.hitT/.28
      }else if(a?.mark===t&&a.kind==='npcPunch'&&a.pending?.hit===false&&
               !a.pending.fumble&&!a.wall&&!a.result?.blocked){
        pose='dodge'
        phase=(a.t-a.wind+.125)/.5
        if(phase<0||phase>=1)return false
      }
    }
    if(!pose)return false
    const row=active.get(t.skin)?.clips.get(pose)
    if(!row)return false
    const key=Math.min(row.keys.length-1,Math.max(0,Math.floor(row.keys.length*phase)))
    return draw(t,pose,key,k,x,y,g,a,bodyOnly)
  }
  function stats() {
    const rows = [...active.values()], pages = rows.flatMap(b=>b.images).filter(Boolean)
    return {actors:[...active.keys()], clips:rows.flatMap(b=>[...b.clips.keys()]),
      residentBytes:[...new Set([...warm.values(),...rows])].reduce((n,v)=>n+memory(v),0),
      pages:pages.length, bytes:pages.reduce((n,i)=>n+4*i.naturalWidth*i.naturalHeight,0)}
  }
  return {prepare,draw,stats,response}
}
