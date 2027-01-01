'use strict'
// Separate from recording. Let the actual play loop drive every simulation step.
const {chromium}=require('playwright')
const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict')
const {open,hash}=require('./session.cjs')
const [dir,out,first,last,url,prior]=process.argv.slice(2)
const read=id=>JSON.parse(fs.readFileSync(join(dir,id+'.json')))
async function run(spots){
  const raf=()=>new Promise(requestAnimationFrame)
  for(let i=0;i<35;i++)await raf()
  if(player.x!==spots[0][0]||player.y!==spots[0][1])throw Error('Spawn')
  const intervals=[],actual=[]
  let prev=await raf()
  const start=prev
  for(const [x,y] of spots.slice(1)){
    player.running=false
    navigate(cells.find(c=>c.x===x&&c.y===y))
    if(!player.moving)throw Error('Rejected target')
    actual.push(...route.map(c=>[c.x,c.y]))
    do{
      const now=await raf()
      intervals.push(now-prev)
      prev=now
      if(now-start>90000)throw Error('Stall')
    }while(player.moving)
    if(player.x!==x||player.y!==y)throw Error('Wrong target')
  }
  return {intervals,elapsed:prev-start,hz:intervals.length*1000/(prev-start),actual,sceneScale,
    width:lastWidth,height:lastHeight,playerSize:armorSize}
}
async function main(){
  if(prior)assert.notEqual(new URL(prior).origin,new URL(url).origin)
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--renderer-process-limit=2']})
  try{
    for(const [i,log] of read('manifest').entries()){
      if(i+1<Number(first)||i+1>Number(last))continue
      const samples=[]
      for(const arm of (i%2?[1,0,0,1]:[0,1,1,0])){
        const page=await browser.newPage({viewport:{width:1120,height:720},deviceScaleFactor:1})
        const errors=[]
        page.on('pageerror',e=>errors.push(String(e)))
        const doc=arm?read(log.name).root:read(log.name+'-before')
        assert.equal(hash(doc),log.hashes[arm])
        const f=await open(page,!arm&&prior?prior:url,doc)
        await page.mouse.move(550,315)
        const r=await f.evaluate(run,log.spots)
        await page.keyboard.press('F5')
        await page.locator('#session').waitFor({state:'hidden'})
        await page.close()
        assert.deepEqual(errors,[])
        assert.deepEqual(r.actual,log.path.slice(1).map(([i,j])=>[75+84*i+42*(j&1),32*j]))
        if(samples.length)for(const k of ['sceneScale','playerSize','width','height','actual'])assert.deepEqual(r[k],samples[0][k])
        console.log(log.name,arm,r.intervals.length,r.hz.toFixed(2))
        samples.push({...r,arm,...prior?{runtime:arm?'candidate':'baseline'}:{}})
      }
      const arms=[0,1].map(arm=>{
        const runs=samples.filter(r=>r.arm===arm)
        const dt=runs.flatMap(r=>r.intervals).sort((a,b)=>a-b)
        return {fps:1000*dt.length/runs.reduce((t,r)=>t+r.elapsed,0),p95:dt[Math.ceil(dt.length*.95)-1],n:dt.length}
      })
      const loss=100*(1-arms[1].fps/arms[0].fps)
      fs.writeFileSync(join(out,'live-'+log.name+'.json'),JSON.stringify({chrome:browser.version(),samples,arms,loss}))
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
