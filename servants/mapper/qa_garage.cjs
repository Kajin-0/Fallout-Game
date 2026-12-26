'use strict'
// Walk each authored route using the real game canvas and real simulation clock.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const root=new URL(process.argv[2]||'http://127.0.0.1:8174/mapper/')
assert.equal(root.hostname,'127.0.0.1')
const dir=path.resolve(process.env.GATE_PROOF||'.')
assert(process.env.GATE_PROOF && !dir.startsWith(path.resolve(__dirname,'../..')+path.sep))
fs.mkdirSync(dir,{recursive:true})
const report=[],errors=[]
const pass=(test,data=true)=>{report.push({test,data});console.log('PASS',test,JSON.stringify(data))}
const file=name=>path.join(dir,name)
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name+'.json')))
async function run(){
  const W=await import('./world.mjs')
  const D=await import('./drafting.mjs')
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-dev-shm-usage']})
  const ctx=await browser.newContext({viewport:{width:1672,height:1044}})
  const p=await ctx.newPage()
  const key=k=>p.keyboard.press(k),click=id=>p.locator('#'+id).click()
  const ready=()=>p.locator('#loading').waitFor({state:'hidden'})
  const frame=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
  const snap=async name=>{await frame();await p.screenshot({path:file(name+'.png')})}
  const draft=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.draft')))
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  p.setDefaultTimeout(11000)
  await ctx.route('**/*',r=>{
    const url=new URL(r.request().url())
    if (url.origin===root.origin || ['data:','blob:'].includes(url.protocol)) return r.continue()
    errors.push(url.origin);return r.abort()
  })
  let last=''
  try {
    await p.goto(root.href);await ready()
    assert.equal(await p.textContent('#mapTitle'),read('mile-nine-b').title)
    const catalog=await p.evaluate(async()=>await (await fetch('kit/catalog.json')).json())
    const reg=W.prototypes(catalog)
    const old=W.prototypes({...catalog,pieces:catalog.pieces.slice(0,65)})
    const orig=read('mile-nine')
    const layout=doc=>doc.objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>[o.id,o.x,o.y,o.group])
    assert.deepEqual(layout(read('mile-nine-a')),layout(read('mile-nine-b')))
    W.validate(read('mile-nine-a'),old)
    assert.throws(()=>W.validate(read('mile-nine-b'),old))
    pass('A uses only 65 originals, B uses expanded art, shared roof plan')
    for (const id of ['mile-nine-a','mile-nine-b']) {
      const doc=read(id),g=W.compile(doc,reg)
      const k=id.slice(-1).toUpperCase()
      const shot=name=>snap(k+'-'+name)
      assert.deepEqual(D.survey(g).warnings,[])
      for(const prop of ['width','height','origin','hexY'])assert.deepEqual(doc[prop],orig[prop])
      assert(g.cells.some(c=>c.x===915&&c.y===352),'cot approach')
      assert(g.cells.some(c=>c.x===411&&c.y===608),'yard access')
      assert(g.cells.some(c=>c.x===1293&&c.y===448),'water access')
      for(const [x,y,a,b] of [[915,608,873,576],[1167,480,1125,448],[663,672,705,640]]) {
        const c=g.cells.find(n=>n.x===x&&n.y===y),d=g.cells.find(n=>n.x===a&&n.y===b)
        assert(c&&d)
        for (const [from,to] of [[c,d],[d,c]]) {
          const blocked=x===663
          assert.equal(from.near.includes(to),!blocked)
          assert.equal(W.blocker(g.solids,from,to),blocked?'fore-post':null)
          assert.equal(W.blocker(g.sight,from,to),blocked?'fore-post':null)
        }
      }
      pass(k+' two open thresholds and a solid wall in both directions',{cells:g.cells.length,objects:g.entries.length})
      await click('open');await click(id);await click('save')
      assert.deepEqual(await draft(),doc)
      await p.reload();await ready()
      assert.deepEqual(await draft(),doc)
      await p.selectOption('#family','Workshop')
      await shot('01-workbench')
      await click('collision');await click('paths')
      await p.locator('#field').hover({position:{x:506,y:441}})
      await shot('02-collision')
      await click('paths');await click('collision');await click('roof')
      await shot('03-roof')
      await click('roof')
      const time=performance.now()
      await key('F5')
      await p.locator('iframe').waitFor()
      await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
      const f=p.frames().find(f=>f.url().includes('playtest.html'))
      assert(f)
      const live=await f.evaluate(()=>{
        const z=SERVANTS_ZONES[ACTIVE_ZONE_ID], g=z.mapper
        window.pathLog=[]
        const log=t=>{
          pathLog.push([t,player.x,player.y,player.phase,Number(player.moving),Number(player.running),g.reveal.get('works')||0])
          window.pathFrame=requestAnimationFrame(log)
        }
        window.pathFrame=requestAnimationFrame(log)
        return {id:z.id,size:z.actorSize,skin:playerSkin(),map:g.scene.map,shared:g.cells.every((c,i)=>cells[i]===c),cells:cells.length}
      })
      assert.equal(live.id,'mapper-'+id);assert.equal(live.size,148);assert.equal(live.skin,'Vault')
      assert.deepEqual(live.map,doc)
      assert(live.shared && live.cells===g.cells.length)
      const ms=Math.round(performance.now()-time)
      const position=()=>f.evaluate(()=>[player.x,player.y])
      const point=async(x,y)=>{
        const b=await f.locator('#scene').boundingBox()
        await p.mouse.click(b.x+b.width*x/1672,b.y+b.width*y/1672)
      }
      const walk=async(x,y,run=false)=>{
        last=k+' '+x+','+y
        if(run)await p.keyboard.down('Shift')
        await point(x,y)
        try {
          await f.waitForFunction(([x,y])=>!player.moving && player.x===x && player.y===y,[x,y])
        }catch(e){
          throw Error('Cannot reach '+last+' from canvas. Stopped at '+await position()+'. '+e.message)
        }finally{if(run)await p.keyboard.up('Shift')}
      }
      const revealed=n=>f.waitForFunction(n=>SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.reveal.get('works')===n,n)
      const deny=async()=>{
        const start=await position()
        await point(702,656)
        await frame()
        assert.deepEqual(await position(),start)
        assert(await f.evaluate(()=>!player.moving && !route.length))
      }
      await shot('04-street')
      await deny()
      await walk(747,480)
      await revealed(1)
      await shot('05-service')
      await deny()
      const index=()=>f.evaluate(()=>pathLog.length)
      const begin=await index()
      await walk(1125,448)
      const finish=await index()
      await shot('06-counter')
      await walk(915,352);await shot('07-quarters')
      await walk(1125,448);await walk(1251,544);await revealed(0)
      await shot('08-return')
      await walk(1125,448);await revealed(1)
      await walk(747,480);await walk(915,736);await revealed(0)
      const circuit=await index()
      await f.locator('[data-zone-prop="part-parts-box"]').click()
      await f.locator('#modal[open]').waitFor()
      const dest=W.approach(g,g.ids.get('parts-box').o)
      assert.deepEqual(await position(),[dest.x,dest.y])
      assert.match(await f.locator('#modal').innerText(),/spark plugs/)
      await shot('09-parts')
      await f.getByText('Close the lid.',{exact:true}).click()
      await f.locator('#modal').waitFor({state:'hidden'})
      await walk(1293,448);await shot('10-water')
      await walk(411,608,true);await shot('11-yard')
      const samples=await f.evaluate(()=>{cancelAnimationFrame(pathFrame);return pathLog})
      fs.writeFileSync(file(k+'-steps.json'),JSON.stringify(samples))
      assert(samples.slice(begin,finish).every(s=>s[6]>.99),'inside route must stay under roof')
      assert(samples.some(s=>s[4]&&s[5]),'actual running in yard')
      const crosses={bay:[],office:[]}, errands={bay:[],office:[]}
      let indoors=false
      for(let i=1;i<samples.length;i++){
        const prev={x:samples[i-1][1],y:samples[i-1][2]}, next={x:samples[i][1],y:samples[i][2]}
        const hit=W.blocker(g.solids,prev,next)
        assert(!hit,'foot path intersected '+hit)
        const [u,v]=W.unproject(doc,prev), [j,h]=W.unproject(doc,next)
        for (const [name,front,l,r] of [['bay',5,0,3],['office',4,4,6]]) {
          if ((v>=front)===(h>=front))continue
          const at=u+(j-u)*(front-v)/(h-v)
          if(at<=l || at>=r) continue
          assert.equal(h<v,!indoors,'threshold crossings must alternate')
          indoors=h<v
          const trips=i<circuit?crosses:errands
          trips[name].push(indoors?'in':'out')
        }
      }
      assert.deepEqual(crosses,{bay:['in','out'],office:['out','in']})
      // After the prescribed circuit, the shortest route to the yard can
      // cut through either threshold. Require complete trips back outside.
      assert.equal(indoors,false)
      assert.deepEqual(await position(),[411,608])
      await key('F5')
      await p.locator('#session').waitFor({state:'hidden'})
      assert.deepEqual(await draft(),doc)
      pass(k+' live Vault, both routes, reveal and close, chest, run and return',{ms,crosses,errands,frames:samples.length,approach:[dest.x,dest.y]})
    }
    assert.deepEqual(errors,[])
    pass('Local resources only, no console, HTTP or page errors')
  }catch(e){
    await snap('failure')
    console.error('Last route',last)
    throw e
  }finally{
    fs.writeFileSync(file('garage.json'),JSON.stringify({report,errors},null,2))
    await browser.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
