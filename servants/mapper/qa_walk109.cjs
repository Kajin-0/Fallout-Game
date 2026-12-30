'use strict'
// Verify the packed selector against independent render receipts. The encounter
// and equipment are test fixtures. No live inventory or progression changes.
const fs=require('node:fs'),path=require('node:path')
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const read=(root,name)=>JSON.parse(fs.readFileSync(path.join(root,'pages',name+'.json')))
const {GATE_109_WALK:walk,GATE_109_PALETTE:palette,GATE_109_COMBAT:combat}=process.env
const receipt=process.env.GATE_109_EQUIPMENT
const packed=receipt?JSON.parse(fs.readFileSync(receipt)):[]
const steps=Array.from({length:12},(_,i)=>read(walk,i?'step'+String(i).padStart(2,'0'):'held').frames)
const rows=fs.readdirSync(path.join(palette,'pages')).filter(n=>/^109-\d+\.json$/.test(n)).map(n=>{
  const name=n.slice(0,-5),b=Number(name.slice(4))
  const override=packed.find(row=>row.block===b)
  if(override)return override
  const {group,page,frames,keys,times,contact}=read([4,5,6,7,8,10,11,40].includes(b)?combat:palette,name)
  return {group,page,frames,keys,times,contact,block:b,name:read(palette,name).name}
})

boot(async({p,engine,pass,assert})=>{
  assert.equal(rows.length,39)
  if(receipt){
    assert.deepEqual(packed.map(r=>r.block),[4,...Array.from({length:26},(_,i)=>12+i)])
    assert.equal(packed.reduce((n,r)=>n+6*r.frames[0].length,0),2910)
  }
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(async()=>{
    const a=frontierTrial,id='trail-range-dig-0-relief'
    await a.testWire()
    if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
    else await a.enter(id,'city')
    a.field.advance=()=>{}
  })
  const f=await engine(p)
  const counts=await f.evaluate(async({rows,steps})=>{
    const view=restoredCast,walk=view.walk109
    const live=getZoneHumanCombatants().find(t=>t.skin==='SuperMutant'&&!t.weapon)
    if(!live||walk.loaded()!==12)throw Error('Expected cold unarmed landing')
    const weapons={Heavy:'flamer',Minigun:'vindicatorMinigun',Rocket:'rocketLauncher'}
    const images=new Set()
    let cells=0,travel=0,seen,dodges=0,anchors=0
    const g={drawImage(im,...rect){seen={im,rect}}}
    for(const group of new Set(rows.map(r=>r.group))){
      const t={...live,weapon:weapons[group]}
      if(t.weapon){
        await sheetCast.load(t.skin,group)
        ;(await view.prepare([t]))()
      }
      for(const row of rows.filter(r=>r.group===group)){
        for(let dir=0;dir<6;dir++){
          t.dir=dir
          const moving=row.block===1
          const count=moving?120:row.frames[dir].length
          for(let i=0;i<count;i++){
            let phase=(i+.5)/count
            if(row.times){
              const u=row.times[i]
              phase=(row.block===7?(u<=4?u*5/4:5+(u-4)*6/7):u)/row.keys
            }
            if(moving)walk.move(t,row,((i+6)%120)/120,1.75)
            const pose=[group,row.name,phase],strip=sheetCast.sample(t,pose)
            if(strip.block!==row.block||strip.contact!==row.contact)throw Error('Native strip '+row.name)
            seen=null
            sheetCast.draw(t,0,0,g,pose)
            const expected=moving?steps[i%12][dir][Math.floor(i/12)]:row.frames[dir][i]
            const [x,y,w,h,ox,oy]=expected,k=strip.k/2
            const rect=[x,y,w,h,Math.round(-ox*k),Math.round(-oy*k),w*k,h*k]
            if(!seen||rect.some((v,j)=>seen.rect[j]!==v))throw Error([group,row.name,dir,i])
            if(row.name==='Dodge'){
              dodges++
              if(!row.times||Number.isInteger(row.times[i]))anchors++
            }
            if(moving){
              if(!(seen.im instanceof ImageBitmap)||walk.cell(t)!==i)throw Error('Walk fallback')
              images.add(seen.im);travel++
            }else{
              if(!seen.im.src?.endsWith('/restored/'+row.page))throw Error('Page '+row.page)
              cells++
            }
          }
        }
      }
    }
    return {cells,travel,pages:images.size,dodges,anchors}
  },{rows,steps})
  assert.deepEqual(counts,{cells:receipt?4440:2940,travel:720,pages:12,dodges:receipt?552:258,anchors:198})
  pass('109 native registrations, adaptive exposures and distance samples',counts)
},'frontier.html?m01=1&dev=1')
