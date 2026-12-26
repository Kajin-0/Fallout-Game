'use strict'
// Seeded renderer test. Run unchanged against each loopback host. Headless
// Canvas times include a forced pixel read. They are not monitor refresh rates.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const url=new URL(process.argv[2]||'http://127.0.0.1:8174/mapper/')
assert.equal(url.hostname,'127.0.0.1')
const home=path.resolve(process.env.GATE_PROOF||'.')
assert(process.env.GATE_PROOF&&!home.startsWith(path.resolve(__dirname,'../..')+path.sep))
fs.mkdirSync(home,{recursive:true})
const cases=[500,2000,5000,10000]
async function test(){
  const br=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-precise-memory-info']})
  try{
    const tools=await br.newBrowserCDPSession(),errors=[]
    async function memory(){
      const info=(await tools.send('SystemInfo.getProcessInfo')).processInfo
      let total=0,renderer=0
      for(const p of info)try{
        const text=fs.readFileSync('/proc/'+p.id+'/smaps_rollup','utf8')
        const kb=+text.match(/^Pss:\s+(\d+)/m)[1]
        total+=kb
        if(p.type==='renderer')renderer+=kb
      }catch{}
      return {browserPssKiB:total||null,renderersPssKiB:renderer||null}
    }
    const info=await tools.send('SystemInfo.getInfo')
    const p=await br.newPage({viewport:{width:1366,height:768}})
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(new URL('kit/catalog.json',url).href)
    const start=await p.evaluate(async root=>{
      const [W,R]=await Promise.all(['world','render'].map(name=>import(root+name+'.mjs')))
      const set=['brush','tyre','oil','drum','crate','bench','tree','tin','rock','tyres','hydrant','sump','mat','axle','bottles']
      const t=performance.now(),kit=await R.loadKit({lazy:true})
      const f=performance.now()
      await kit.prepare?.([...set,'loam'])
      const ready=performance.now()
      window.trial={W,R,kit,set}
      return {installed:kit.reg.size,decoded:kit.art.size,
        sourceBytes:[...kit.reg.values()].reduce((n,k)=>n+(kit.art.has(k.id)?k.pixels[0]*k.pixels[1]*4:0),0),
        catalogMs:f-t,firstReadyMs:ready-t,requests:performance.getEntriesByType('resource').length}
    },url.href)
    const report={version:br.version(),gpu:info.gpu.devices.map(g=>g.deviceString),...start,memory:await memory(),sizes:[]}
    console.log('MEASURED',JSON.stringify(report))
    for(const count of cases){
      const summary=await p.evaluate(async n=>{
        const {W,R,kit,set}=trial
        const seed=227403
        let s=seed
        const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
        const stats=xs=>{
          const sorted=xs.slice().sort((a,b)=>a-b)
          const q=v=>Math.round(sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*v)-1)]*1000)/1000
          return {median:q(.5),p95:q(.95),p99:q(.99),max:q(1)}
        }
        const map=W.blank(kit.reg,4096,2560),a=W.hex(map,...map.spawn)
        for(let i=0;i<n;i++){
          let x=70+Math.floor(random()*3880),y=250+Math.floor(random()*2210)
          // Through lanes and a protected central junction are kept clear.
          if(Math.abs(x-a.x)<113)x+=x<a.x?-160:160
          if(Math.abs(y-a.y)<85)y+=y<a.y?-130:130
          map.objects.push({id:'load-'+i,proto:set[Math.floor(random()*set.length)],x,y,solid:i%6===0})
        }
        const now=()=>performance.now(),t0=now()
        const scene=W.compile(map,kit.reg),t1=now()
        const picture=R.artwork(scene,kit.art),t2=now()
        picture.base.getContext('2d').getImageData(0,0,1,1)
        const t3=now()
        const plane=R.surface(1366,768),g=plane.getContext('2d',{willReadFrequently:true})
        const frames=[],batches=[],image=[],queue=[],picks=[],samplePath=[],cells=scene.cells
        const queueAt=()=>{
          const l=[];picture.enqueue(l,g,null,0,false);return l.length
        }
        for(let i=0;i<128;i++){
          const x=Math.round(1480-1360*Math.cos(i*Math.PI/64))
          const y=Math.round(1020+738*Math.sin(i*Math.PI/32))
          g.setTransform(1.25,0,0,1.25,-x*1.25,-y*1.25)
          const begin=now()
          picture.draw(g,false)
          const pixel=g.getImageData(682,383,1,1).data
          frames.push(now()-begin)
          image.push(pixel[0]*65536+pixel[1]*256+pixel[2])
          if(!(i%8))queue.push(queueAt())
        }
        let selected=0,totalDistance=0
        const pts=Array.from({length:4096},()=>({x:random()*map.width,y:random()*map.height}))
        for(let i=0;i<pts.length;i+=32){
          const t=now()
          for(let k=0;k<32;k++)if(R.pick(scene,kit.art,pts[i+k],false))selected++
          picks.push((now()-t)/32)
        }
        // Identical BFS on each physical graph, plus a timed batch of true
        // point/segment obstruction tests. Save checksums for comparison.
        let blocked=0
        const probes=pts.map(p=>({x:p.x+150*random()-75,y:p.y+92*random()-46}))
        for(let i=0;i<pts.length;i+=32){
          const t=now()
          for(let k=i;k<i+32;k++)if(W.blocker(scene.solids,pts[k],probes[k]))blocked++
          batches.push((now()-t)/32)
        }
        for(let i=0;i<125;i++){
          const start=cells[Math.floor(random()*cells.length)],end=cells[Math.floor(random()*cells.length)]
          const t=now(),queue=[start],cost=new Map([[start,0]])
          for(const c of queue){
            if(c===end)break
            for(const other of c.near)if(!cost.has(other)){
              cost.set(other,1+cost.get(c));queue.push(other)
            }
          }
          samplePath.push(now()-t)
          totalDistance+=cost.get(end)
        }
        const metric={seed,count:n,solids:scene.solids.length,cells:cells.length,compileMs:t1-t0,
          floorMs:t2-t1,floorWithReadMs:t3-t1,frameMs:stats(frames),queued:stats(queue),
          selectionMs:stats(picks),obstructionMs:stats(batches),bfsMs:stats(samplePath),selected,blocked,totalDistance,
          heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576)}
        return {metric,frames,image,queue,preview:plane.toDataURL().split(',')[1]}
      },count)
      assert(summary.metric.cells>100&&summary.metric.selected>0&&summary.metric.totalDistance>0)
      summary.metric.memory=await memory()
      fs.writeFileSync(path.join(home,'pan-'+count+'.png'),Buffer.from(summary.preview,'base64'))
      delete summary.preview
      report.sizes.push(summary)
      console.log('PASS',JSON.stringify(summary.metric))
      fs.writeFileSync(path.join(home,'stress.json'),JSON.stringify(report,null,2))
    }
    assert.deepEqual(errors,[])
  }finally{await br.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
