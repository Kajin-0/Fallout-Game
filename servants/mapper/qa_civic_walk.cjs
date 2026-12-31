'use strict'
// Private M01. Fixture the papers and party, then use normal player
// clicks. Watch the actual authorisation request before it moves anyone.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,pass,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  await d.ev(()=>{
    state.bag.downtownPass=1
    state.story.downtownCleared=true
    state.clockMin=540
    const check=window.travelToZone
    window.firstSteps=[]
    window.travelToZone=(...args)=>{
      if(args[4])window.firstSteps.push([ACTIVE_ZONE_ID,player.x,player.y,route.length])
      return check(...args)
    }
  })
  const streets=['outerCourtyard','vcDowntown','vcCouncil','vcDowntown','outerCourtyard']
  for(let i=1;i<streets.length;i++){
    const from=streets[i-1],to=streets[i]
    const aim=await d.ev(([from,to])=>{
      const z=SERVANTS_ZONES[from]
      travelToZone(from,z.landingFrom(to),true)
      const e=z.exits.find(e=>e.to===to)
      if(isPointOnExit2274(player))throw Error('Occupied arrival grid')
      if(!state.companion){
        const q=player.cell.near.find(c=>!isPointOnExit2274(c)&&freeGround(c,player))
        state.companion={id:'fixture',name:'Escort',skin:'Jacket',hp:24,maxHP:24,ac:6,dt:0,dr:0,
          bag:{},tactic:'aggressive',weapon:null,zoneId:from,cell:q,x:q.x,y:q.y,dir:1}
      }
      const options=[]
      for(const tile of e.tiles){
        if(exitAtPoint2274(tile)!==e)throw Error('Hover mismatch')
        if(Math.abs(tile.x-player.x)>740||Math.abs(tile.y-player.y)>340)continue
        const path=accessiblePath(player.cell,tile)
        const j=path.findIndex(c=>e.tiles.includes(c))
        if(j<0||!freeGround(tile,null))continue
        options.push({diff:path.length-j-1,first:[path[j].x,path[j].y],aim:[tile.x,tile.y]})
      }
      return options.sort((a,b)=>b.diff-a.diff)[0]
    },[from,to])
    assert(aim)
    await d.frames(8)
    assert.equal(await d.ev(()=>ACTIVE_ZONE_ID),from)
    await d.cross(...aim.aim,to)
    await d.frames(7)
    const [calls,clear]=await d.ev(()=>{
      const a=state.companion
      return [window.firstSteps,!isPointOnExit2274(player)&&a.zoneId===ACTIVE_ZONE_ID&&
        a.cell!==player.cell&&!isPointOnExit2274(a)&&!player.moving&&!route.length]
    })
    assert.equal(calls.length,i)
    assert.deepEqual(calls.at(-1),[from,...aim.first,0])
    assert(clear)
    pass(from+' to '+to,aim)
  }
},'frontier.html?m01=1')
