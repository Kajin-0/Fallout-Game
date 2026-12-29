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
 assert.equal(info.preview[0][0],'issue-waist.webp')
 assert.deepEqual(info.field,[['issue-waist.webp','free/Idle',0]])
 pass('First creation and live frames',info.field)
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
    if(!fall?.unfinished||fall.source?.[0]!==133||!fall.pose.startsWith('body/'))
     throw Error('Missing terminal did not retain female sheet')
   }
  }finally{motion20=before}
  return [result.length,cast.usage().failed]
 })
 assert.deepEqual(checks,[126,0])
 pass('Held pose, 18 native gesture keys, interaction poses and same-actor fallback in six directions')
},'frontier.html?m01=1')
