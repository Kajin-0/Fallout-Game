// Installed animation pages remain addressable by their original frame index.
// The kit never replaces a pose. Item IDs and magazine types are independent
// of the three byte-identical sidearm banks. test_motion.mjs proves the aliases.
export const canonical=path=>path.replace(/-(?:pistol223|plasmaPistol)-/,'-pistol-')
const specialist=new Set(['smg10','huntingRifle','spear'])
export function describePages(human,run){
  const unique=new Map()
  for(const [list,paths] of [['human',human],['run',run]]){
    paths.forEach((path,index)=>{
      const source=canonical(path)
      const row=unique.get(source)||{list,source,indices:[]}
      const m=/^art\/(human|run)\/([^-]+)-([^-]+)-/.exec(source)
      if(m)[, ,row.skin,row.kind]=m
      row.shared=!specialist.has(row.kind)
      row.indices.push(index)
      unique.set(source,row)
    })
  }
  return [...unique.values()]
}
export function plan(people,look,held,bag,goods,family){
  const equipped=new Set([look||'Vault','Vault'])
  const carrying=new Set()
  const hands=new Set()
  const add=(skin,id,isPlayer=false)=>{
    const key=family(id)
    if(!specialist.has(key))return
    hands.add(skin+'/'+key)
    if(isPlayer)carrying.add(skin+'/'+key)
  }
  for(const [k,n] of Object.entries(bag||{}))if(n&&goods[k]?.skin)equipped.add(goods[k].skin)
  // Include both hand slots, unequipping, changing suit and opening a pack.
  // The outgoing gun can be holstered by the newly equipped suit.
  for(const skin of equipped){
    for(const id of held||[])add(skin,id,true)
    for(const [k,n] of Object.entries(bag||{}))if(n)add(skin,k,true)
  }
  for(const a of people||[])if(a){
    const skin=a.skin||'Peasant'
    add(skin,a.weapon)
    // During a handover either pack can supply the outgoing look or
    // weapon. Outside the menu only reserve the actual party skin.
    if(a.isParty){
      const available=new Set([skin])
      const items=Object.keys({...a.bag,...bag})
      if(bag){
        if(a.defaultSkin)available.add(a.defaultSkin)
        for(const id of items)if(goods[id]?.skin)available.add(goods[id].skin)
      }
      for(const next of available)for(const id of items)add(next,id)
    }
  }
  return {hands,carrying}
}
export function shelves({human,run,pages,loader,goods,family,districts,limit=192*1048576}){
  const all=describePages(human,run)
  const extra=new Map(),pending=new Map()
  let accesses=0,loads=0,evicted=0,peak=0,bytes=0,core=0,active=new Set()
  const always=plan(districts,null,null,{},goods,family)
  const includes=(row,wanted)=>row.shared||
    (row.list==='human'?wanted.hands:wanted.carrying).has(row.skin+'/'+row.kind)
  for(const row of all)row.pinned=includes(row,always)
  function acquire(row){
    if(row.image){
      accesses++
      if(!row.pinned){extra.delete(row);extra.set(row,row.bytes)}
      return
    }
    if(!pending.has(row)){
      const key=row.list==='human'?'Human motion ':'Run '
      const job=loader(key+row.indices[0],row.source,60000).then(im=>{
        for(const i of row.indices)pages[row.list][i]=im
        row.image=im
        row.bytes=im.naturalWidth*im.naturalHeight*4
        loads++
        if(row.pinned)core+=row.bytes
        else{
          extra.set(row,row.bytes)
          bytes+=row.bytes
          peak=Math.max(peak,bytes)
        }
      }).finally(()=>pending.delete(row))
      pending.set(row,job)
    }
    return pending.get(row)
  }
  const initial=()=>Promise.all(all.filter(r=>r.pinned).map(acquire))
  const prune=()=>{
    for(const [row,size] of extra){
      if(bytes<=limit)break
      if(active.has(row))continue
      for(const i of row.indices)delete pages[row.list][i]
      row.image=null
      extra.delete(row)
      evicted++
      bytes-=size
    }
  }
  // Reserve in advance. Commit and evict only after a transition has
  // reached its destination. The live scene is always allowed to exceed
  // the soft budget, including its held weapon and holster transition.
  function ensure(state,actors=[],commit=false,available=false){
    const team=state.companion
    const roster=team?[...actors,{...team,isParty:true}]:actors
    const wanted=plan(roster,goods[state.armor]?.skin,state.hands,available?state.bag:null,goods,family)
    const selection=all.filter(row=>!row.pinned&&includes(row,wanted))
    if(commit)active=new Set(selection)
    const jobs=selection.map(acquire).filter(Boolean)
    if(jobs.length)return Promise.all(jobs).then(()=>{if(commit)prune()})
    if(commit)prune()
  }
  function stats(){
    return {installed:run.length+human.length,unique:all.length,aliases:run.length+human.length-all.length,
      core:all.filter(r=>r.pinned).length,coreRGBA:core,requested:all.filter(r=>r.image).map(r=>r.source),
      pinned:active.size,accesses,loads,evicted,peakExtraRGBA:peak,extraRGBA:bytes,limit,pending:pending.size}
  }
  return {initial,ensure,stats}
}
