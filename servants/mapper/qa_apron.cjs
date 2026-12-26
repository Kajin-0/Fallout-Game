'use strict'
const fs=require('node:fs')
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const pilot=!process.argv.includes('--legacy')
boot(async({p,snap,assert,pass,file})=>{
  const d=await district(p,snap)
  const plates={}
  async function view(name){
    await d.still()
    await d.key('Home')
    await d.frames(6)
    await snap(name,p)
    const {area,jpg,info}=await d.ev(()=>{
      const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],m=z.mapper
      renderScene16()
      const c=document.createElement('canvas')
      c.width=z.width;c.height=z.height
      const g=c.getContext('2d')
      g.drawImage(document.getElementById('plate'),0,0,c.width,c.height)
      g.drawImage(ctx.canvas,0,0,c.width,c.height)
      const graph=new Set([player.cell])
      for(const h of graph)for(const q of h.near)graph.add(q)
      const key=p=>[p.x,p.y]
      const actors=(z.zoneActors||[]).map(a=>[a.id,a.skin,!!a.hiddenWhen,!!a.showWhen])
      const exits=(z.exits||[]).map(e=>[e.id,e.to||'road',graph.has(nearest(e.x,e.y))])
      return {area:z.id,jpg:c.toDataURL('image/jpeg',.96),info:{exits,actors,props:Object.keys(z.zoneProps||z.targets||z.fittings),total:state.room?house.length:cells.length,
        reachable:graph.size,objects:m?.scene.map.objects.length,at:key(player),mode:!!m?.scene.map.spatial}}
    })
    fs.writeFileSync(file(name+'-world.jpg'),Buffer.from(jpg.split(',')[1],'base64'))
    plates[area]=info
    assert.equal(info.mode,pilot&&area!=='processingAnnex')
    assert(info.exits.every(x=>x[2]),JSON.stringify(info.exits))
    pass(area+' · reachable exit anchors and scene registration',[info.at,info.reachable,info.total,info.objects])
  }
  try{
    await d.pick(/^Take /)
    await view('01-gate')
    await d.cross(660,882,'outerCourtyard')
    await view('02-yard')
    await d.cross(145,745,'processingGate')
    pass('Two-way walk between gate and yard')
    await d.workDetail()
    await view('03-annex')
    const result=await d.ev(()=>[state.xpEarned,state.hands,state.armor,state.rounds,!!state.story.tomaSaved,!!state.story.conduitOpened])
    assert.deepEqual(result,[275,['pistol',null],'jacket',2,true,true])
    const reference=process.argv.find(a=>a.startsWith('--compare='))
    if(reference){
      const previous=JSON.parse(fs.readFileSync(reference.slice(10)))
      assert.deepEqual(result,previous.result)
      for(const id of Object.keys(previous.plates)){
        for(const k of ['actors','props','exits'])assert.deepEqual(plates[id][k],previous.plates[id][k])
      }
      pass('Same residents, exit targets, story props, parcel and decisions as legacy')
    }
    pass('Toma, key, locker, storm grate, Stacks, clinic, fitter, Vance, Annex, repair, parcel and gear',result)
    fs.writeFileSync(file('districts.json'),JSON.stringify({plates,result},null,2))
  }catch(e){
    await snap('failed',p)
    console.log(await d.ev(()=>[ACTIVE_ZONE_ID,player.x,player.y,modal.open,state.history.slice(-4)]))
    throw e
  }
},'frontier.html'+(pilot?'?pilot=1':''))
