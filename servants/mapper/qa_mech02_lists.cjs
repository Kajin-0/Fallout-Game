'use strict'
const {boot}=require('./checks.cjs')
const large=process.argv.includes('--large')
const observe=process.argv.includes('--observe')
boot(async({p,assert,pass,open,launchURL})=>{
  // In the large run append disposable data to the lists after all gates
  // have been evaluated. The real scroll containers and reader are intact.
  async function load(){
    if(large)await p.route('**/data/dialogs.js*',async route=>{
      const response=await route.fetch(),source=await response.text()
      const changed=source.replace('const footTelemetry =',`
        for(let i=0;i<96;i++){
          quests.push({title:'Objective '+i,note:'Fixture note '+i})
          docCatalog.push({id:'fixture_'+i,title:'Note '+i,kind:'Note',text:'Archive page '+i})
        }
        const footTelemetry =`).replace("crtHtml =\n        '<h4>AUTOMAPS",`
        for(let i=0;i<96;i++)accessible.push(['fixture_'+i,'Survey '+i])
        crtHtml =
        '<h4>AUTOMAPS`)
      await route.fulfill({response,body:changed})
    })
    await p.goto(launchURL)
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:65000})
    await p.locator('.choices button').filter({hasText:'Take Nolan'}).first().click()
    await p.waitForFunction(()=>stableTurn2274())
  }
  const inspect=()=>p.evaluate(()=>{
    const expected=Object.keys(goods).filter(k=>state.bag[k]&&goods[k].transcript)
    const result={}
    for(const [tab,selector] of [['map','[data-travel]'],['status','.pip21-quest'],['archives','[data-doc-open]']]){
      openPipBoy21(tab)
      const list=pane.querySelector('.pip21-crt-body'),all=[...list.querySelectorAll(selector)]
      const sample=[]
      for(const i of [0,Math.floor(all.length/2),all.length-1]){
        const el=all[i]
        el.scrollIntoView({block:'center',behavior:'instant'})
        const a=list.getBoundingClientRect(),b=el.getBoundingClientRect()
        const visible=b.bottom>a.top&&b.top<a.bottom&&a.height>0&&b.height>0
        sample.push([i,el.textContent.slice(0,38),visible])
      }
      result[tab]={n:all.length,overflow:list.scrollHeight>list.clientHeight,sample}
      if(tab==='archives'){
        result.missing=expected.filter(k=>!all.some(el=>el.dataset.docOpen===k))
        result.notes=all.filter(b=>b.dataset.docOpen.startsWith('scrap_')).length
        for(const i of [0,Math.floor(all.length/2),all.length-1]){
          const el=pane.querySelectorAll('[data-doc-open]')[i]
          const name=el.textContent
          el.click()
          if(pane.querySelector('.pip21-hdr')?.textContent!==name)throw Error('Failed to open '+name)
          pane.querySelector('[data-reader-nav="back"]').click()
        }
      }
      hide()
    }
    return result
  })
  await load()
  await p.evaluate(()=>{
    for(const [id,item] of Object.entries(goods))if(item.transcript)state.bag[id]=1
    Object.assign(state.story,{annexAccess:true,tunnelsDiscovered:true,ridgeDiscovered:true,
      cisternDiscovered:true,citizenshipPassed:true,day3Summoned:true,courtScraps:{mug:true,hem:true,bread:true}})
  })
  const before=await inspect()
  console.log('Lists',JSON.stringify(before))
  await p.keyboard.press('F6')
  await p.waitForFunction(()=>!!localStorage.getItem('lastdraw21.slot.0'))
  p=await open({},true)
  await load()
  await p.keyboard.press('F7')
  await p.waitForFunction(()=>stableTurn2274()&&state.story.courtScraps?.hem===true)
  const after=await inspect()
  assert.deepEqual(after,before)
  for(const k of ['status','archives','map']){
    assert(after[k].sample.every(a=>a[2]),k)
    if(large)assert(after[k].overflow&&after[k].n>96)
  }
  assert.equal(after.notes,3)
  if(!observe)assert.deepEqual(after.missing,[])
  pass('First, middle and last, including reader navigation after a browser restart',large?'larger fixture':'installed lists')
},'../index.html',true)
