'use strict'
// Give this test two real archived F04 export directories. Use the same
// browser origin for both modes and check that their quick slots stay apart.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const compass=require('./survey_driver.cjs')
const fs=require('node:fs'),path=require('node:path')
boot(async ctx=>{
  const {p,assert,url,snap,pass}=ctx
  const d=compass(ctx)
  let release
  for(const [which,dir] of [['release',process.argv[3]],['apron',process.argv[4]]]){
    if(which==='apron')await p.goto(new URL('frontier.html?pilot=1',url).href)
    const a=await district(p)
    await a.pick(/^Take /)
    await a.still()
    const key=k=>'servants.frontier.'+k+'.frontier.r1.quick'
    const read=k=>p.evaluate(k=>localStorage.getItem(k),key(k))
    for(const [label,zone] of [['annex','processingAnnex'],['council','vcCouncilChamber'],['scales','vcCouncilChamber']]){
      const file=path.join(dir,label+'.frontier.json')
      const src=JSON.parse(fs.readFileSync(file,'utf8'))
      assert.equal(src.city.zoneId,zone)
      await d.key('F7')
      await d.show('#saves')
      await d.el('#source').setInputFiles(file)
      await d.hide('#saves')
      await d.hide('#starting')
      if(label==='scales')await ctx.engine(p)
      else await (await district(p)).still()
      const out=await d.saved()
      assert.equal(out.city.zoneId,zone)
      assert.equal(out.location,src.location)
      for(const k of ['x','y'])assert.equal(out.city.player[k],src.city.player[k])
      for(const k of ['clockMin','xpEarned','bag','hands','armor','rounds','hp','caps','profile'])
        assert.deepEqual(out.state[k],src.state[k],label+' '+k)
      for(const k of ['origin','heat','act1Outcome','tomaSaved','servantAccess','innerPass','imprisoned','custody','fitchContradictions'])
        assert.equal(out.state.story[k],src.state.story[k],k)
      assert.equal(out.road.seed,src.road.seed)
      assert.equal(out.road.filed,src.road.filed)
      assert.deepEqual(out.road.visits,src.road.visits)
      if(which==='apron')assert.equal(await read('release'),release)
      if(label==='scales'){
        assert.equal(out.field.visit.here,'scales')
        assert.deepEqual(out.field.at.cell,src.field.at.cell)
      }
      await snap(which+'-'+label,p)
      pass(which+' · '+label,{zone,xp:out.state.xpEarned,minute:out.state.clockMin,location:out.location})
    }
    if(which==='release')release=await read('release')
    else assert.notEqual(release,await read('apron'))
  }
},'frontier.html')
