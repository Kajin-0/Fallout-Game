'use strict'
// Real creation and arrival. Exercise the installed presentation boundary
// separately with controlled clocks. Never write the probes into a save.
const {boot}=require('../../mapper/checks.cjs')
const {district}=require('../../mapper/district_driver.cjs')
boot(async({p,assert,pass})=>{
 const d=await district(p)
 await d.pick(/^Modify/)
 await d.ev(()=>{
  window.issueProbe={preview:[],field:[]}
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   if(this.canvas.id==='cc22-canvas'&&image.src?.includes('/VaultFemale/'))
    issueProbe.preview.push([image.src.split('/').pop(),...args.slice(0,4)])
   return draw.call(this,image,...args)
  }
  const hero=castMotion.hero
  castMotion.hero=function(){
   const f=hero(...arguments)
   if(state.profile.sex==='female'&&!issueProbe.field.length)
    issueProbe.field.push([f?.page?.src?.split('/').pop(),f?.pose,f?.key])
   return f
  }
 })
 await d.f.locator('[data-ccsex=female]').click()
 await d.frames(5)
 await d.f.locator('[data-ed-verb="Done"]').click()
 await d.still()
 const info=await d.ev(()=>issueProbe)
 const rest=info.preview[0][0]
 if(process.env.VF02)assert.match(rest,/^issue-(?:vf02-survey|vf03-r02-free-Survey)-[0-9a-f]{16}\.webp$/)
 else assert.equal(rest,'issue-waist.webp')
 assert.deepEqual(info.field,[[rest,'free/Idle',0]])
 pass('First creation and live frames',info.field)
 if(process.env.VF02){
  const clips=await d.ev(async()=>{
   const c=castMotion,g=document.createElement('canvas').getContext('2d')
   await c.prepare('VaultFemale',null,true)
   const pages=[],draw=g.drawImage.bind(g)
   g.drawImage=(img,...args)=>{pages.push([img.src.split('/').pop(),...args.slice(0,4)]);draw(img,...args)}
   const moving=player.moving,phase=player.phase,running=player.running
   const result=[]
   try{
    for(let dir=0;dir<6;dir++){
     const idle=c.lookup('VaultFemale','free/Idle',0,dir)
     c.inventory(g,dir,0,0,227,null)
     if(JSON.stringify(pages.at(-1))!==JSON.stringify([idle.page.src.split('/').pop(),...idle.layers[0].slice(0,4)]))
      throw Error('Unexpected inventory source')
     player.moving=true;player.running=false
     for(let k=0;k<8;k++){
      player.phase=(k+.01)/8
      const step=c.hero(g,'Vault',dir,1,0,0,227,1)
      if(step.key!==k||step.pose!=='free/Walk'||step.d!==dir||
         step.page!==c.lookup('VaultFemale','free/Walk',k,dir).page||
         !/\/issue-(?:(?:vf02|vf03-r01)-walk|vf03-r02-free-Walk)-[0-9a-f]{16}\.webp$/.test(step.page.src))throw Error('Stride')
     }
     player.moving=false
     const stopped=c.hero(g,'Vault',dir,0,0,0,227,0)
     if(stopped.page!==idle.page||stopped.pose!=='free/Idle'||stopped.key)throw Error('Stop')
     const punch=c.lookup('VaultFemale','free/Punch',0,dir)
     if(!/\/issue-(?:vf02-punch|(?:vf03-r02|vf04)-free-Punch)-[0-9a-f]{16}\.webp$/.test(punch.page.src))throw Error('Wrong punch')
     result.push(dir)
    }
   }finally{Object.assign(player,{moving,running,phase})}
   return result
  })
  pass('VaultFemale inventory, eight walk keys, stop and punch page',clips)
 }
 const checks=await d.ev(async()=>{
  const cast=castMotion
  await cast.prepare('VaultFemale',null,true)
  const g=document.createElement('canvas').getContext('2d')
  g.canvas.width=g.canvas.height=512
  const result=[]
  const before=motion20
  try{
   for(let d=0;d<6;d++){
    const check=(pose,raw=0)=>{
     const f=cast.hero(g,'Vault',d,raw,236,381,227,0)
     if(f?.pose!==pose||f.d!==d||!f.page.src.includes('/VaultFemale/issue-')||
        f.source?.[0]!==133||f.unfinished)throw Error('Unexpected frame '+pose+' '+f?.pose)
     result.push([pose,f.key])
     return f
    }
    const first=check('free/Idle','@pistol/Fire:4')
    for(let i=0;i<18;i++){
     const f=check('free/Survey','@free/Survey:'+i)
     if(i!==f.key||i===17&&JSON.stringify(first.layers)!==JSON.stringify(f.layers))
      throw Error('Gesture endpoint')
    }
    for(const n of [9,11]){
     motion20={clock:.4,step:0,lead:0,frames:n}
     check(n===9?'free/Pickup':'free/Use')
    }
    motion20=before
    const fall=cast.fallen(g,'NoSuchClip',0,5,d,236,381,227)
    if(!fall||(!fall.unfinished&&!/\/issue-(?:vf02|vf03-r02)-body-/.test(fall.page.src))||fall.source?.[0]!==133||!fall.pose.startsWith('body/'))
     throw Error('Missing terminal did not retain female sheet')
   }
  }finally{motion20=before}
  return [result.length,cast.usage().failed]
 })
 assert.deepEqual(checks,[126,0])
 pass('Held pose, 18 native gesture keys, interaction poses and same-actor fallback in six directions')
 // Place a durable opponent on each neighboring hex in a disposable game.
 // Use the real attack dispatcher, combat clock and unit renderer.
 const result=await d.ev(()=>{
  const old=castMotion.hero,rows=[]
  let seen
  castMotion.hero=function(...args){seen=old(...args);return seen}
  const snap=()=>{seen=null;unit(player,false);return [seen?.pose,seen?.key,seen?.d]}
  const home=cells.find(e=>e.near.length===6&&e.near.every(n=>!traceChannel(e,n,'shot'))&&Math.hypot(e.x-player.x,e.y-player.y)<360)
  if(!home)throw Error('no hex')
  Object.assign(player,{x:home.x,y:home.y,cell:home})
  const random=Math.random
  Math.random=()=>.27
  for(let i=0;i<6;i++){
   initCombat()
   const c=state.combat,opp=c.foe,t=home.near.find(n=>toward(n.x-home.x,n.y-home.y)===i)
   Object.assign(opp,{cell:t,x:t.x,y:t.y,engaged:true,hp:100,maxHP:100})
   Object.assign(player,{dir:i<3?1:-1,row:i<3?i-1:4-i})
   state.active=0
   state.profile={...state.profile,level:1,unarmed:140,skills:{...state.profile.skills,unarmed:140}}
   const peace=snap()
   const idlePage=seen.page,idleLayers=JSON.stringify(seen.layers)
   const rest=()=>{
    const pose=snap()
    if(seen.page!==idlePage||JSON.stringify(seen.layers)!==idleLayers||seen.source?.[0]!==133)
     throw Error('Changed female idle artwork in direction '+i)
    return pose
   }
   if(!startCombat(false,opp))throw Error('start '+i)
   const ready=rest()
   attackTarget(false,opp)
   const keys=new Set()
   for(let n=0;n<100&&(c.queue||c.action);n++){
    const [name,key,dir]=snap()
    if(name==='free/Punch'&&dir===i)keys.add(key)
    battleTick(.02)
   }
   rows.push({i,peace,ready,keys:[...keys],after:rest(),active:c.active,done:!c.action,hp:opp.hp})
  }
  Math.random=random
  castMotion.hero=old
  return rows
 })

 for(const row of result){
  for(const name of ['peace','ready','after'])assert.deepEqual(row[name],['free/Idle',0,row.i])
  assert(row.active&&row.done&&row.hp<100)
  assert.deepEqual(row.keys,[0,1,2,3,4,5,6,7,8])
 }
 pass('All nine punch keys and matching unarmed rest before, during and after each strike',result.map(r=>r.i))
},'frontier.html?m01=1')
