// The registry always exists. Decoded pieces belong to bounded regional and
// workspace working sets, separate from browser-managed HTTP and GPU caches.
export function residency(reg,decode,{budget=96*1024*1024,limit=192,lanes=6}={}){
  // A walk between two large surveys can involve many small sprites.
  // Borrow count slots only. The byte budget, active pins and number
  // of parallel decodes are identical throughout the crossing.
  const normalLimit=limit
  function reserveSurvey(count=0){
    const before=limit
    limit=count?Math.max(normalLimit,Math.min(960,count)):normalLimit
    if(limit<before)prune()
  }
  const art=new Map(),pending=new Map(),scopes=new Map(),recent=new Set()
  const loaded=new Set(),jobQueue=[]
  let resident=0,running=0,evictions=0,requests=0,peak=0,lastView=[]
  const bytes=p=>p.pixels[0]*p.pixels[1]*4
  const installedRGBA=[...reg.values()].reduce((n,p)=>n+bytes(p),0)
  function pin(owner,ids=[]){
    if(ids.length)scopes.set(owner,new Set(ids))
    else scopes.delete(owner)
  }
  function prune(){
    // Never discard a live map, the unsaved editor or an armed tool, even
    // when an author deliberately makes a region larger than the allowance.
    if(art.size<=limit&&resident<=budget)return
    const pins=new Set()
    for(const set of scopes.values())for(const id of set)pins.add(id)
    for(const id of recent){
      if(art.size<=limit&&resident<=budget)break
      if(pins.has(id)||!art.has(id))continue
      resident-=art.get(id).bytes
      art.delete(id)
      recent.delete(id)
      evictions++
    }
  }
  function retain(ids,scope='region'){
    pin(scope,ids)
    if(scope==='region')limit=normalLimit
    prune()
  }
  function advance(){
    while(running<lanes&&jobQueue.length){
      const {id,ok,fail}=jobQueue.shift()
      running++
      decode(reg.get(id)).then(record=>{
        loaded.add(id)
        art.set(id,record)
        resident+=record.bytes
        peak=Math.max(peak,resident)
        ok()
      },fail).finally(()=>{
        pending.delete(id)
        running--
        advance()
      })
    }
  }
  function need(id){
    recent.delete(id);recent.add(id)
    if(art.has(id))return
    if(!reg.has(id))throw Error('No registered piece '+id)
    if(!pending.has(id)){
      requests++
      pending.set(id,new Promise((ok,fail)=>jobQueue.push({id,ok,fail})))
      advance()
    }
    return pending.get(id)
  }
  async function prepare(ids){
    await Promise.all([...new Set(ids)].map(need))
  }
  // Keep the visible region pinned while walking. Only use the remaining
  // allowance for the destination, first refreshing pieces already shared.
  async function warm(ids,live){
    const held=new Set()
    for(const scope of scopes.values())for(const id of scope)held.add(id)
    for(const id of ids)if(art.has(id)){need(id);held.add(id)}
    let room=budget
    for(const id of held)room-=art.get(id)?.bytes||0
    const queue=[]
    for(const id of ids){
      if(held.has(id))continue
      const p=reg.get(id)
      const bytesMax=bytes(p)*(p.layer==='terrain'?2:3.25)
      if(room<bytesMax)continue
      if(queue.length+held.size>=limit)break
      room-=bytesMax
      queue.push(id)
    }
    // Replenish each lane at its own rate. A single late image used
    // to hold back the next pair until another display interval.
    let cursor=0
    async function feed(){
      while(cursor<queue.length&&live()){
        await need(queue[cursor++])
        if(live())prune()
      }
    }
    await Promise.all(Array.from({length:Math.min(lanes,queue.length)},feed))
  }
  // Visible counts refer to the last submitted object list. Floor and roof
  // tile sources are flattened into their own surfaces at map preparation.
  art.inView=ids=>{lastView=ids}
  function stats(){
    return {installed:reg.size,installedRGBA,loaded:loaded.size,decodes:requests,pending:pending.size,
      retained:art.size,retainedBytes:resident,retainedRGBA:[...art.keys()].reduce((n,id)=>n+bytes(reg.get(id)),0),
      peakBytes:peak,budget,limit,evictions,recent:[...recent].slice(-24).reverse(),visible:lastView.length,
      visibleIds:[...new Set(lastView)],pinned:Object.fromEntries([...scopes].map(([k,s])=>[k,s.size])),
      gpuResident:null}
  }
  return {art,prepare,warm,retain,prune,pin,stats,reserveSurvey,ready:ids=>ids.every(k=>art.has(k))}
}

// Keep reusable surfaces and decoded source estimates in different queues.
// A reference held by the visible scene stays valid after eviction.
export function workingSet(limit){
  const kept=new Map()
  let bytes=0,hits=0,misses=0,evictions=0
  function remove(key){
    const old=kept.get(key)
    if(old){bytes-=old.size;kept.delete(key)}
  }
  return {
    read(key){
      const found=kept.get(key)
      if(!found){misses++;return}
      hits++
      kept.delete(key)
      kept.set(key,found)
      return found.value
    },
    write(key,value,size){
      remove(key)
      if(size>limit||!Number.isFinite(size)||size<0||!limit)return
      while(kept.size&&bytes+size>limit){
        remove(kept.keys().next().value)
        evictions++
      }
      kept.set(key,{value,size})
      bytes+=size
    },
    stats:()=>({count:kept.size,bytes,limit,hits,misses,evictions})
  }
}
