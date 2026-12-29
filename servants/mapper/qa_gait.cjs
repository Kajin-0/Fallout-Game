'use strict'
// Real player, pathfinder and renderer. Replay at an exact sample interval,
// independent of screenshot throughput. Optional lossless video goes outside Git.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('playwright')
const root=new URL(process.argv[2]||'http://127.0.0.1:8174/mapper/')
assert.equal(root.hostname,'127.0.0.1')
const mode=process.argv[3]||'original'
const fps=Number(process.argv[4])||60,film=process.argv.includes('--film')
assert(['original','stride','plant'].includes(mode)&&[25,60,120].includes(fps))
assert(process.env.GATE_PROOF)
const out=path.resolve(process.env.GATE_PROOF)
assert(!out.startsWith(path.resolve(__dirname,'../..')+path.sep))
fs.mkdirSync(out,{recursive:true})
const name=path.join(out,mode+'-'+fps)
const seed=227402
const names=['NE','E','SE','SW','W','NW']
async function install({mode,fps,film,seed}){
  const next=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f===frame?0:next(f)
  await new Promise(resolve=>next(()=>next(resolve)))
  if((maleMotion.gait?.mode||'original')!==mode)throw Error('Wrong gait control')
  if(playerSkin()!=='Vault'||armorSize!==148)throw Error('Vault 148 required')
  const canvas=document.createElement('canvas')
  canvas.width=704;canvas.height=416
  const g=canvas.getContext('2d'),plate=document.querySelector('#plate')
  const h=castFrame, draw=drawCast
  let actor=false,last,frames=0
  drawCast=function(...args){
    actor=!!args[6]
    try{return draw(...args)}finally{actor=false}
  }
  castFrame=function(gc,skin,row,key,x,y,size,...rest){
    if(actor&&gc===ctx){
      const m=gc.getTransform()
      last={skin,row,key,ax:m.e+x,ay:m.f+y,size}
    }
    return h(gc,skin,row,key,x,y,size,...rest)
  }
  let rng=seed
  Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
  const locate=(x,y)=>{
    const c=cells.find(n=>n.x===x&&n.y===y)
    if(!c)throw Error('No cell at '+[x,y])
    return c
  }
  const move=(x,y,run)=>{
    player.running=run
    navigate(locate(x,y))
    return route.map(p=>[p.x,p.y])
  }
  const setup=(x,y,d)=>{
    const c=locate(x,y)
    maleMotion.interrupt()
    Object.assign(player,{cell:c,x,y,moving:false,running:false,step:-1,phase:0,dir:d<3?1:-1,row:[-1,0,1,1,0,-1][d]})
    route=[];plan=null;particles.length=0;pointer=null
  }
  window.lane=async({d,run,tag,combat=false,leg=false})=>{
    const dx=[42,84,42,-42,-84,-42][d],dy=[-32,0,32,32,0,-32][d]
    const straight=tag==='straight'
    const a=straight?[831-dx*3,544-dy*3]:[831,544]
    const b=straight?[831+dx*3,544+dy*3]:tag==='vertical'?[831,288]:tag==='short'?[915,544]:[1335,544]
    setup(...a,d)
    if(combat){
      if(!inBattle())startCombat()
      state.combat.ap=5;state.combat.freeMoveAP=1;state.crippled=leg?'leg':null
      setYardMode16('move',true)
    }
    const rows=[],inputs=[],dt=1/fps,record=film&&straight
    now=70.25
    const frame0=frames
    let tick=0
    const read=async()=>{
      last=null
      renderScene16(dt)
      if(!last)throw Error('Player not drawn')
      const {x,y,step,phase,moving,running}=player
      const {ap,freeMoveAP}=state.combat
      rows.push({tick,x,y,step,phase,moving,running,ap,freeMoveAP,remaining:route.length,...last})
      if(record){
        g.drawImage(plate,479,274,704,416,0,0,704,416)
        g.drawImage(ctx.canvas,479,274,704,416,0,0,704,416)
        await parent.sendPng(canvas.toDataURL('image/png').split(',')[1])
        frames++
      }
    }
    const press=(to,fast)=>inputs.push({tick,to,fast,route:move(...to,fast)})
    for(let j=0;j<(record?Math.ceil(fps*.15):1);j++){now+=dt;await read()}
    press(b,run)
    if(!player.moving)throw Error('No path '+tag)
    while(player.moving&&tick<fps*8){
      tick++
      if(tag==='turn'&&tick===Math.round(.4*fps))press([999,352],run)
      if(tag==='replan'&&tick===Math.round(.28*fps))press([621,448],!run)
      now+=dt;advance(dt);await read()
    }
    if(player.moving)throw Error('Stuck '+tag)
    const end=tick
    for(let j=0;j<Math.ceil(.25*fps);j++){tick++;now+=dt;await read()}
    return {d,run,tag,a,b,inputs,end,rows,frame0,frames:frames-frame0,combat,leg}
  }
  const bounds=ctx.canvas.getBoundingClientRect()
  return {zone:ACTIVE_ZONE_ID,origin:[479,274],capture:[704,416],native:[ctx.canvas.width,ctx.canvas.height],
    css:[bounds.x,bounds.y,bounds.width,bounds.height],scale:sceneScale,armorSize}
}
async function main(){
  const errors=[]
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  let pipe,exit
  try{
    const p=await browser.newPage({viewport:{width:1536,height:960}})
    p.on('pageerror',e=>errors.push(String(e)))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
    await p.route('**/*',r=>/^https?:/.test(r.request().url())&&new URL(r.request().url()).origin!==root.origin?r.abort():r.continue())
    if(film){
      pipe=spawn(process.env.FFMPEG_BIN||'ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','-','-c:v','libx264rgb','-threads','3','-preset','ultrafast','-crf','0',name+'.mkv'],{stdio:['pipe','ignore','inherit']})
      exit=once(pipe,'close')
      await p.exposeFunction('sendPng',async s=>{if(!pipe.stdin.write(Buffer.from(s,'base64')))await once(pipe.stdin,'drain')})
    }
    await p.goto(root.href)
    await p.locator('#loading').waitFor({state:'hidden'})
    await p.locator('#new').click()
    await p.locator('#play').click()
    await p.locator('iframe').waitFor()
    await p.locator('#starting').waitFor({state:'hidden',timeout:75000})
    const f=p.frames().find(f=>f.url().includes('playtest.html'))
    if(await p.locator('#gait').count()){
      assert.equal(await p.locator('#gait').inputValue(),'plant')
      await p.locator('#gait').selectOption(mode)
    }
    const camera=await f.evaluate(install,{mode,fps,film,seed})
    const cases=[]
    const check=async(d,run,tag='straight',combat=false,leg=false)=>{
      const c=await f.evaluate(params=>window.lane(params),{d,run,tag,combat,leg})
      const last=c.rows.at(-1)
      if(tag==='straight'||tag==='short'||tag==='vertical'){
        assert.deepEqual([last.x,last.y],c.b)
        const ideal=c.inputs[0].route.length*(run?.18:.32)
        assert(Math.abs(c.end/fps-ideal)<1/fps+1e-6)
        if(tag==='vertical'){
          // Samples straddling a hex boundary can contain two headings.
          // Each uninterrupted diagonal must face its own direction.
          for(const [i,r] of c.rows.entries()){
            const prev=c.rows[i-1]
            if(!r.moving||!prev?.moving||prev.remaining!==r.remaining||prev.x===r.x)continue
            assert.equal(r.row,r.x>prev.x?0:5)
          }
        }
        if(tag==='straight'){
          assert.equal(c.inputs[0].route.length,6)
          for(const r of c.rows.filter(r=>r.moving))assert.equal(r.row,d)
        }
      }
      if(combat){assert.equal(last.ap,0);assert.equal(last.freeMoveAP,0);assert.equal(last.x,831+(leg?3:6)*84)}
      assert.equal(last.moving,false)
      assert.equal(last.key,0)
      console.log('PASS',tag,names[d],run?'run':'walk',c.inputs[0].route.length,c.end,c.frames)
      cases.push(c)
    }
    for(const d of [0,1,2,3,4,5]) for(const run of [false,true])await check(d,run)
    for(const run of [false,true])for(const tag of ['short','turn','replan','vertical'])await check(1,run,tag)
    await check(1,false,'combat',true)
    await check(1,false,'leg',true,true)
    assert.deepEqual(errors,[])
    fs.writeFileSync(name+'.json',JSON.stringify({camera,seed,mode,fps,cases,errors}))
    console.log('PASS real renderer and path timing',cases.length,JSON.stringify(camera))
  }finally{
    if(pipe){pipe.stdin.end();assert.equal((await exit)[0],0)}
    await browser.close()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
