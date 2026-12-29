'use strict'
// Actual installed cast and private pages, with explicit renderer-only requests.
// Never writes a player weapon, actor record, action or clock.
const fs=require('node:fs'),path=require('node:path')
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const folder=process.env.GATE_REVIEWED_PAGES,approved=JSON.parse(fs.readFileSync(path.join(folder,'selection.json')))
const locations=[
  ['SuperMutant',109,'dig-0-relief'],['Ghoul',105,'dig-0-shift'],
  ['Deathclaw',100,'talons-1'],['Brahmin',102,'convoy-0-cattle']
]

async function inspect([skin,rows]){
  const live=getZoneHumanCombatants().find(t=>t.skin===skin&&!t.young)
  if(!live)throw Error('Missing map occupant '+skin)
  const assert=(condition,why)=>{if(!condition)throw Error(skin+' '+why)}
  const before=JSON.stringify([live.hp,live.weapon,state.hp,state.combat.ap,live.x,live.y])
  const view=window.restoredCast, prior=view.active()
  assert(prior.includes(skin+'/Body/'+(skin==='Deathclaw'?'idle':'Idle')),'cold landing')
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=512
  const g=canvas.getContext('2d'),blit=g.drawImage
  const weapons={Knife:'ripper',Spear:'spear',Rifle:'huntingRifle',Heavy:'flamer',
    Minigun:'vindicatorMinigun',Rocket:'rocketLauncher'}
  let count=0,seen,paints
  g.drawImage=function(image,...args){
    seen=[image.src.split('/').pop(),...args.slice(0,4)]
    paints++
    blit.call(g,image,...args)
  }
  const sample=skin==='Deathclaw'?roadFauna:sheetCast
  const bounds=JSON.stringify(sample.box(live))
  const crew=mapperSession.zone.mapper.scene.map.actors
  try{
    for(const group of new Set(rows.map(r=>r.group))){
      const equipped={...live,weapon:weapons[group],dead:false,prone:false,ko:0,downed:false}
      const pin=await view.prepare([equipped])
      if(skin!=='Deathclaw')await sheetCast.load(skin,group)
      pin()
      for(const row of rows.filter(r=>r.group===group)){
        for(let d=0;d<6;d++){
          const frames=row.frames[d]
          equipped.dir=d
          for(let j=0;j<frames.length;j++){
            paints=0
            const code=[row.page,d,j].join('/')
            if(skin==='Deathclaw'){
              assert(view.draw(equipped,group,row.name,d,j,armorSize/62,256,380,g),code)
            }else{
              const pose=[group,row.name,(j+.5)/frames.length]
              const f=sheetCast.sample(equipped,pose)
              assert(f.block===row.block && f.key===j && f.contact===row.contact,code+' strip')
              assert(sheetCast.draw(equipped,256,380,g,pose),code)
            }
            assert(paints===1 && seen[0]===row.page && frames[j].slice(0,4).every((v,k)=>seen[k+1]===v),code)
            count++
          }
        }
      }
    }
  }finally{(await view.prepare(crew))()}
  assert(bounds===JSON.stringify(sample.box(live)),'target bounds')
  assert(before===JSON.stringify([live.hp,live.weapon,state.hp,state.combat.ap,live.x,live.y]),'mutated state')
  return {skin,count,actions:rows.length,landing:prior,weapon:live.weapon}
}

boot(async({p,engine,pass,file})=>{
  const driver=await district(p)
  await driver.pick(/^Take /)
  await driver.still()
  await driver.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  for(const [skin,id,layout] of locations){
    if(!approved[skin])continue
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    const rows=Object.keys(approved[skin].pages).map(b=>
      JSON.parse(fs.readFileSync(path.join(folder,id+'-'+b+'.json'))))
    const f=await engine(p)
    const result=await f.evaluate(inspect,[skin,rows])
    fs.writeFileSync(file(skin+'.json'),JSON.stringify(result))
    pass(skin,[result.actions,result.count,result.weapon])
  }
},'frontier.html?m01=1&dev=1')
