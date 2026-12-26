'use strict'
// Six distinct palette regions. Traverse every directed link exactly once
// through the real Use cursor. The complete digraph has an Euler circuit.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,snap,engine,assert,file,pass})=>{
  await p.locator('#loading').waitFor({state:'hidden'})
  const menus=await p.evaluate(async()=>{
    const W=await import('./world.mjs'),X=await import('./project.mjs')
    const reg=W.prototypes(await(await fetch('kit/catalog.json')).json())
    const regions=['press','lock','yard','stores','camp','turbines']
    const ground=['sand','alkali','boards-floor','cement','old-grain','grid-rib']
    const props=[...reg.values()].filter(a=>a.layer==='props'&&!a.tags.includes('wall')&&a.width<=134)
    const maps=regions.map((id,n)=>{
      const m={...W.blank(reg,1672,1008),id,title:'Load test '+id,elevation:n-3,spatial:1,spawn:[9,11]}
      for(const k in m.terrain)m.terrain[k]=ground[n]
      // A different set of shelving samples per map. Keep the paths clear.
      for(let k=0;k<44;k++)m.objects.push({id:'sample-'+k,proto:props[6*k+n].id,solid:false,
        x:88+k%11*146,y:[230,342,804,948][Math.floor(k/11)]})
      return m
    })
    const root=X.create('travel-proof','Crossings',maps[0])
    root.maps=maps
    const pin=(i,j)=>{
      const m=maps[i],h=W.neighbors(m,W.hex(m,...m.spawn))[j]
      return {map:m.id,id:'to-'+regions[j],cell:[h.col,h.row]}
    }
    for(let n=0;n<6;n++)for(let j=n+1;j<6;j++)X.link(root,pin(n,j),pin(j,n),{minutes:n+j})
    X.validate(root,reg)
    localStorage.setItem('servants.mapper.v1.project.draft',JSON.stringify(root))
    localStorage.setItem('servants.mapper.v1.active',root.entry)
    return maps.map(m=>X.manifest(m,reg))
  })
  await p.reload()
  await p.locator('#loading').waitFor({state:'hidden'})
  const cold=await p.evaluate(()=>performance.getEntriesByType('resource')
    .filter(x=>x.name.includes('/kit/art/')).map(x=>x.name.split('/').pop().split('.')[0]))
  assert(cold.every(k=>menus[0].pieces.includes(k)||k==='oil'))
  assert(cold.length>=44)
  pass('Initial requests confined to editor working set',cold.length)
  const bootAt=Date.now()
  await p.keyboard.press('F5')
  const f=await engine()
  const bootMs=Date.now()-bootAt
  const initial=await f.evaluate(()=>{
    // Journeys now advance during actual foot travel as well as crossings.
    // Count movement time independently of the persisted minute and remainder.
    const tick=window.tickDistrictClock
    window.walkSeconds=0
    window.tickDistrictClock=dt=>{window.walkSeconds+=Math.min(dt,.1);tick(dt)}
    const rs=performance.getEntriesByType('resource')
    return {engineRequests:rs.length,engineResources:rs.reduce((n,r)=>n+r.encodedBodySize,0),
      minute:mapperSession.visit.minute,stats:mapperSession.stats()}
  })
  const rows=menus.map(m=>m.id),go=Object.fromEntries(rows.map(a=>[a,rows.filter(b=>a!==b)]))
  const path=[],stack=[rows[0]]
  while(stack.length){
    const next=go[stack.at(-1)].shift()
    if(next)stack.push(next)
    else path.unshift(stack.pop())
  }
  const times=[],directed=new Set()
  let minutes=0
  for(let i=1;i<path.length;i++){
    const from=path[i-1],to=path[i],m=menus.find(m=>m.id===to)
    const t=Date.now()
    await f.locator('[data-zone-prop=way-to-'+to+']').click()
    await f.waitForFunction(id=>mapperSession.visit.here===id&&!mapperSession.busy,to)
    const result=await f.evaluate(expected=>{
      const s=mapperSession,z=s.zone,st=s.stats()
      return {ms:s.telemetry.trips.at(-1).ms,expected,here:s.visit.here,visits:s.area.visits,
        decoded:st.retained,loaded:st.loaded,evicted:st.evictions,resident:st.retainedBytes,peak:st.peakBytes,budget:st.budget,
        visible:st.visible,working:st.pinned.region,pending:st.pending,regions:Object.keys(SERVANTS_ZONES).filter(k=>k.startsWith('mapper-')),
        plate:document.getElementById('plate')===z.mapper.ground&&z.mapper.ground.width===z.width&&
          z.mapper.ground.height===z.height&&document.querySelectorAll('#plate').length===1,
        attached:s.api.player.cell===z.mapper.scene.at(s.api.player)}
    },to)
    result.totalMs=Date.now()-t
    assert.equal(result.working,m.pieces.length)
    assert.equal(result.here,to);assert(result.attached&&result.plate)
    assert.deepEqual(result.regions,['mapper-'+to]);assert(result.visible>0&&!result.pending)
    assert(result.resident<=result.budget&&result.decoded<=192)
    times.push(result);directed.add(from+'>'+to)
    minutes+=rows.indexOf(from)+rows.indexOf(to)
    if(i===1||i===30)await snap('arrival-'+i)
  }
  const end=await f.evaluate(()=>({stats:mapperSession.stats(),log:mapperSession.telemetry,
    walking:walkSeconds,remainder:mapperSession.visit.walked,engineMinute:state.clockMin,minute:mapperSession.visit.minute,visits:Object.values(mapperSession.visit.regions).map(r=>r.visits)}))
  assert.deepEqual(end.log.errors,[]);assert.equal(directed.size,30)
  assert(end.walking>5)
  const walked=Math.floor(end.walking/5)
  assert(Math.abs(end.remainder-(end.walking-5*walked))<1e-6)
  assert.equal(end.minute,initial.minute+minutes+walked)
  assert.equal(end.engineMinute,end.minute)
  assert.deepEqual(end.visits.sort(),[5,5,5,5,5,6])
  assert(end.stats.evictions>0&&end.stats.loaded>=264)
  const stats=a=>{
    const list=a.map(r=>r.ms).sort((a,b)=>a-b)
    return {median:list[Math.floor(list.length*.5)],p95:list[Math.ceil(list.length*.95)-1],max:list.at(-1)}
  }
  const summary={bootMs,engineResources:initial.engineResources,engineRequests:initial.engineRequests,edges:directed.size,
    first:stats(times.filter(r=>r.visits===1)),returns:stats(times.filter(r=>r.visits>1)),retained:end.stats.retained,
    evictions:end.stats.evictions,loaded:end.stats.loaded,maxResident:Math.max(...times.map(r=>r.resident))}
  fs.writeFileSync(file('regions.json'),JSON.stringify({menus,path,times,initial,end,summary},null,2))
  pass('All crossings, plates, camera-visible pieces, reused maps, elapsed game time, bounded retained set',summary)
  await p.keyboard.press('F5');await p.locator('iframe').waitFor({state:'detached'})
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.project.draft')).maps.length),6)
  await snap('after-eviction')
})
