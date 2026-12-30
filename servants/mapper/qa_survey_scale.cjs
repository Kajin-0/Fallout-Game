'use strict'
// Browser-side checks through the real playtest and the installed local art.
const {boot}=require('./checks.cjs')
boot(async({p,snap,assert,pass,engine})=>{
  const f=await engine()
  const report=await f.evaluate(()=>{
    const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],m=z.mapper
    const {map,reg}=m.scene
    const list=map.objects.filter(o=>o.container)
    const matched=list.every(o=>{
      const t=z.zoneProps['part-'+o.id]
      return t?.name===o.label&&t?.examine===o.examine
    })
    const uses=[...map.objects.map(o=>o.proto),...Object.values(map.terrain)]
    return {height:armorSize,requested:z.actorSize,matched,containers:list.length,
      names:new Set(list.map(o=>o.label)).size,painted:uses.filter(k=>reg.get(k).coat).length,
      count:uses.length,stops:map.survey.scroll.length,player:[player.x,player.y]}
  })
  assert.equal(report.height,197)
  assert.equal(report.requested,report.height)
  assert(report.matched&&report.names>2&&report.containers>2&&report.painted>0&&report.stops)
  pass('Actual actor scale, archive names and registered surfaces',report)
  await snap('street')
  const camera=async(dx,dy)=>f.evaluate(([dx,dy])=>{
    panBy26(dx,dy)
    const {width,height}=field.getBoundingClientRect()
    const x=(width/2-offsetX)/sceneScale,y=(height/2-offsetY)/sceneScale
    const {scene,limitView}=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
    const pins=scene.map.survey.scroll,xs=pins.map(([i,j])=>75+84*i+42*(j&1)),ys=pins.map(([,j])=>j*32)
    const bounded=x>=Math.min(...xs)-.01&&x<=Math.max(...xs)+.01&&y>=Math.min(...ys)-.01&&y<=Math.max(...ys)+.01
    const stop=limitView(x,y)
    return {bounded,x:Math.round(x),y:Math.round(y),drift:Math.hypot(stop.x-x,stop.y-y)}
  },[dx,dy])
  for(const [dx,dy,label] of [[-1,-1,'north-west'],[1,-1,'north-east'],[1,1,'south-east'],[-1,1,'south-west']]){
    const edge=await camera(dx*50000,dy*50000)
    assert(edge.bounded&&edge.drift<.01,JSON.stringify(edge))
    await snap(label)
    const back=await camera(-dx*100,-dy*100)
    assert((edge.x-back.x)*dx>0&&(edge.y-back.y)*dy>0)
    pass('Limited free pan and immediate reversal '+label,edge)
  }
  await p.keyboard.press('Home')
  await f.waitForFunction(()=>Math.abs((field.getBoundingClientRect().width/2-offsetX)/sceneScale-player.x)<1)
  const same=await f.evaluate(()=>[player.x,player.y])
  assert.deepEqual(same,report.player)
  const check=await p.evaluate(async()=>{
    const {loadKit,surface}=await import('./render.mjs')
    const {ground,tops}=await import('./survey/surfaces.mjs')
    const W=await import('./world.mjs')
    const kit=await loadKit({survey:true,lazy:true})
    const {reg}=kit
    const controls=[]
    for(const layer of ['terrain','roof','walls','props']){
      for(const source of ['registration','extra']){
        const piece=[...reg.values()].find(p=>p.layer===layer&&p.coat&&p[source])
        if(piece)controls.push(piece)
      }
    }
    await kit.prepare(['sand','zinc',...controls.map(p=>p.id)])
    const alpha=[]
    for(const p of controls){
      const {base}=p.coat,img=kit.art.get(p.id).image
      const ref=new Image()
      ref.src=new URL('kit/'+base.art,location.href)
      await ref.decode()
      const {width:w,height:h}=img
      const g=surface(w,h).getContext('2d',{willReadFrequently:true})
      g.imageSmoothingEnabled=false
      g.drawImage(ref,0,0,w,h)
      const source=g.getImageData(0,0,w,h).data
      g.clearRect(0,0,w,h)
      g.drawImage(img,0,0)
      const result=g.getImageData(0,0,w,h).data
      let holes=0,changed=0
      for(let i=0;i<source.length;i+=4){
        if(source[i+3]!==result[i+3])holes++
        if(source[i]!==result[i]||source[i+1]!==result[i+1]||source[i+2]!==result[i+2])changed++
      }
      alpha.push({layer:p.layer,holes,changed})
    }
    // Check the inner rectangle of two assembled native-kit panels.
    // The transparent outer edge of the overall diamond is intentional.
    const map={origin:[0,0],width:4096,height:4096,survey:{},terrain:{}},roofs=[]
    for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++){
      map.terrain[[u,v]]='sand'
      roofs.push(W.describe({proto:'zinc',group:'test',...W.project(map,u,v)},reg,map))
    }
    const s={map,reg,roofs}
    const g=surface(600,300).getContext('2d',{willReadFrequently:true})
    g.translate(300,150)
    ground(s,kit.art).surveyFloor(g)
    const pixels=()=>g.getImageData(0,0,600,300).data
    let groundHoles=0,roofHoles=0
    const floor=pixels()
    for(let i=0;i<floor.length;i+=4)if(floor[i]===16&&floor[i+1]===15&&floor[i+2]===12)groundHoles++
    g.clearRect(-300,-150,600,300)
    const cover=tops(s,kit.art).get('test')
    g.drawImage(cover.top,cover.x,cover.y+256,cover.w,cover.h)
    const roof=pixels()
    for(let i=3;i<roof.length;i+=4)if(!roof[i])roofHoles++
    return {alpha,groundHoles,roofHoles}
  })
  pass('Registered silhouette and mixed-lattice seam samples',check)
  assert.equal(check.alpha.length,8)
  assert(check.alpha.every(e=>!e.holes&&e.changed))
  assert.equal(check.groundHoles+check.roofHoles,0)
},'game.html?survey=survey-vctydwtn')
