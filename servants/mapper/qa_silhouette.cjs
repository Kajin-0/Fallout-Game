'use strict'
// Run armed stance and attack frames through the actual world and mask.
// Force a live repaint immediately after each cached draw, then compare
// the full rim, including transparent pixels and the antialiased edge.
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx
  const {site}=await studio(ctx)
  const io=await site('trail-inspection','city')
  const data=await io.f.evaluate(()=>{
    const [guard,helper]=getZoneHumanCombatants()
    helper.hostile=false
    guard.hostile=true
    startCombat(false,guard)
    maleMotion.dress(guard,.5)
    const raw=drawHumanCombatant,paint=ctx.drawImage
    let reuse=true,rim,painted=false,checked=0,hits=0
    drawHumanCombatant=function(t,...args){
      if(t===guard&&typeof args.at(-1)==='function'){
        painted=true
        const check=args.at(-1)
        args[args.length-1]=(...key)=>{
          const same=reuse&&check(...key)
          if(same)hits++
          return same
        }
      }
      return raw.call(this,t,...args)
    }
    ctx.drawImage=function(surface,...args){
      if(painted&&surface.width===512&&surface.height===512){
        rim=surface;painted=false
      }
      return paint.call(this,surface,...args)
    }
    function draw(force){
      rim=null;painted=false;reuse=!force
      renderScene16(0)
      if(!rim)throw Error('Rim unavailable')
      return rim
    }
    const capture=canvas=>new Uint32Array(canvas.getContext('2d').getImageData(0,0,512,512).data.buffer)
    const shapes=new Set()
    try{
      for(let i=0;i<6;i++){
        guard.dir=i
        for(const part of [null,.14,.27,.52]){
          state.combat.action=part?{kind:'npcShoot',attacker:guard,target:player,weapon:'pistol',t:part,span:.62,wind:.24}:null
          draw(false)
          const expected=capture(draw(false)),actual=capture(draw(true))
          let count=0,fingerprint=0
          for(let j=0;j<actual.length;j++){
            if(expected[j]!==actual[j])throw Error('Stale rim '+[i,part,j])
            if(actual[j]){count++;fingerprint=(fingerprint+j*actual[j])%2147483647}
          }
          if(!count)throw Error('Empty silhouette')
          checked++;shapes.add(fingerprint)
        }
      }
      return {checked,hits,distinct:shapes.size}
    }finally{
      drawHumanCombatant=raw
      ctx.drawImage=paint
    }
  })
  assert.equal(data.checked,24)
  assert(data.hits>=24)
  assert(data.distinct>=18)
  pass('Guard outline equals the live mask on six facings across draw and fire',data)
},entry)
