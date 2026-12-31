// Run with node --test, or with the installed kit directory as argv[2]
// to include the generated roster and the post-Auction road deck.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import {originalRoster} from './original_roster.mjs'
import {originalCast,facing} from './sheets.mjs'
import {restoredCast} from './restored.mjs'
import {prototypes} from './world.mjs'
import {families,registerTraffic,terrainFor,roadCard} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {book} from './frontier/roads.mjs'
import {deal} from './frontier/deck.mjs'

const skin='SuperMutant',names=['Idle','Down','DownFront']
test('target scan and off-field panels keep the active body, facing, prone side and fallback',async t=>{
  const rows=names.map((name,i)=>({sid:109,group:'Body',name,page:name,width:32,height:16,
    frames:facing.map((_,d)=>[[d,i,16,8,-3,7]])}))
  const clips=Object.fromEntries(names.map((name,i)=>[name,[i,1,null,facing.map((_,d)=>[0,d,i,4,2,-1,1])]]))
  const manifest={id:109,order:facing,groups:{Body:{pages:['old'],clips}}}
  const calls=[],g={drawImage:(image,...args)=>calls.push([image.name,...args])}
  const restored=restoredCast({[skin]:rows},async name=>({name,naturalWidth:32,naturalHeight:16}))
  for(const [k,v] of Object.entries({
    restoredCast:restored,Image:class {name='original';naturalWidth=16;naturalHeight=12;async decode(){}},
    fetch:async()=>({ok:true,json:async()=>manifest})
  })){
    const prev=globalThis[k]
    t.after(()=>{if(prev===undefined)delete globalThis[k];else globalThis[k]=prev})
    globalThis[k]=v
  }
  const crew=[{skin,dir:4}],view=originalCast(originalRoster,{height:()=>62})
  await view.prepare(crew)
  const panel=(s,d,n)=>view.panel109(s,d,n,g,120,100,200,120)
  assert(!panel('MutantLeather',1,'Idle'))
  assert(!panel('Leather',1,'Idle'))
  assert(panel(skin,3,'Idle'))
  assert.deepEqual(calls.pop(),['original',3,0,4,2,20,50,200,100])
  ;(await restored.prepare(crew))()
  for(const d of facing.keys())for(const [i,name]of names.entries()){
    assert(panel(skin,d,name))
    assert.deepEqual(calls.pop(),[name,d,i,16,8,20,50,200,100])
  }
  globalThis.document={createElement:()=>({getContext:()=>g})}
  t.after(()=>{delete globalThis.document})
  assert.equal(view.aim(crew[0]).width,400)
  assert.deepEqual(calls.pop(),['Idle',0,0,16,8,25,112.5,350,175])
  ;(await restored.prepare([{skin:'MutantLeather'}]))()
  assert.deepEqual(restored.active(),[])
  assert.equal(calls.length,0)
})

test('returning weapon banks use resident deltas without changing placement or loadout',()=>{
  const src=readFileSync(new URL('runtime.js',import.meta.url),'utf8')
  const code=src.slice(src.indexOf('function incomingBodies('),src.indexOf('async function enterRegion('))
  const actors={a:{skin:'Vault',weapon:'rocketLauncher'},b:{weapon:'flamer'}}
  const visit={regions:{stop:{actors}},dismissed:{}},npcCombat={}
  const select=vm.runInNewContext(code+';incomingBodies',{window:{mapperSession:{visit}},state:{npcCombat},npcKey:(z,id)=>z+':'+id})
  const zone={id:'mapper-stop',mapper:{scene:{map:{id:'stop'}}}}
  const crew=[Object.freeze({id:'a',skin}),{id:'b',skin:'MutantLeather'}]
  const run=()=>select(zone,crew)
  assert.equal(run()[1],crew[1])
  assert.equal(run()[0].skin,skin)
  assert.equal(run()[0].weapon,'rocketLauncher')
  npcCombat['mapper-stop:a']={weapon:'vindicatorMinigun'}
  assert.equal(run()[0].weapon,'vindicatorMinigun')
  visit.dismissed.a={weapon:'m60'}
  assert.equal(run()[0].weapon,'m60')
  visit.dismissed.a.weapon=null
  assert.equal(run()[0].weapon,null)
  assert(!Object.hasOwn(crew[0],'weapon'))
})

test('the actual portrait dispatcher honors explicit heads and both resting sides',()=>{
  const src=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
  const code=src.slice(src.indexOf('function renderNpcPortrait2274('),src.indexOf('window.renderNpcPortrait2274 ='))
  const calls=[],sheetCast={profile:s=>originalRoster[s],panel109:(...args)=>{calls.push(args.slice(0,3));return true}}
  const cv={width:240,height:368,dataset:{},getContext:()=>g}
  const g=new Proxy({createRadialGradient:()=>({addColorStop(){}}),drawImage:img=>calls.push(img)},
    {get:(obj,k)=>obj[k]??(()=>{})})
  const paint=vm.runInNewContext(code+';renderNpcPortrait2274',{
    window:{sheetCast},sheetCast,Appearance:{clean:s=>s},art:{faces:'face'}
  })
  for(const d of facing.keys()){
    assert.equal(paint(cv,{skin,dir:d}),'alive')
    assert.deepEqual(calls.pop(),[skin,d,'Idle'])
    assert.equal(paint(cv,{skin,dir:0,ko:1,downDir:d,faceDown:true}),'downed')
    assert.deepEqual(calls.pop(),[skin,d,'DownFront'])
    assert.equal(paint(cv,{skin,dead:true},{dir:d}),'dead')
    assert.deepEqual(calls.pop(),[skin,d,'Down'])
    assert.equal(cv.dataset.portraitSheet,'109')
  }
  paint(cv,{skin,portrait:'Vest'},{mode:'head'})
  assert.equal(calls.pop(),'face')
  assert.equal(cv.dataset.portraitSheet,undefined)
  assert.equal(calls.length,0)
})

const dir=process.argv[2]
if(dir)test('installed road identities and actual offers on both Broken Hills links',()=>{
  const read=name=>JSON.parse(readFileSync(dir+'/'+name))
  const root=read(readdirSync(dir).find(k=>/^charter-.*json$/.test(k)))
  const reg=prototypes(read('catalog.json'))
  registerTraffic(root.routes)
  assert.equal(originalRoster.SuperMutant.id,109)
  assert.equal(originalRoster.MutantLeather.id,121)
  const authored=root.maps.flatMap(m=>m.actors||[])
  assert.equal(authored.find(a=>a.id==='dw-latch').skin,'Vest')
  assert.equal(authored.find(a=>a.id==='trail-dogs-lead').skin,'Dog')
  const cards=families.flatMap(f=>f.variants.flatMap(v=>[v,...companies(v)]))
  const maps=cards.map(c=>terrainFor(c.map,reg))
  const expected=['dig-0-relief','dig-2-relief'].map(id=>'trail-range-'+id)
  const loads={carriers:null,claimers:null,escort:'m60',outrider:'vindicatorMinigun',salvo:'rocketLauncher'}
  for(const m of maps){
    const job=/^trail-range-pincer-[012]-(carriers|claimers|escort|outrider|salvo)$/.exec(m.id)
    if(job){
      assert.deepEqual(m.actors.filter(a=>a.skin===skin).map(a=>a.weapon),[loads[job[1]]])
      continue
    }
    const members=m.actors.filter(a=>a.skin===skin)
    assert.equal(members.length,Number(expected.includes(m.id)),m.id)
    for(const t of members)assert(t.name==='Scrap digger'&&!t.weapon)
  }
  const cast=id=>maps.find(m=>m.id==='trail-range-'+id).actors.map(t=>[t.skin,t.weapon||''].join('/')).sort()
  for(const i of [0,1,2]){
    const party=cast('dig-'+i+'-relief')
    assert(party.includes(i===1?'MutantLeather/':'SuperMutant/'))
    assert(party.includes('Leather/spear'))
    assert(party.filter(s=>s==='Radscorpion/').length>=2)
  }
  assert.deepEqual(cast('claim-0-watch'),['Dog/','FieldJacket/pistol'])
  assert.deepEqual(cast('claim-1-watch'),['Ghoul/huntingRifle','Ghoul/spear'])
  assert.deepEqual(cast('claim-2-watch'),['Ghoul/combatShotgun','MutantLeather/'])
  const first={}
  for(const [from,to] of [['city','hills'],['hills','city'],['reno','hills'],['hills','reno']]){
    const seeds=first[from+'/'+to]={}
    for(let seed=227400;seed<229400;seed++){
      const r=newRoad(seed),s={story:{act1Outcome:'scandal'},clockMin:740,caps:1500}
      if(seed===227400)assert.throws(()=>book(root.routes,r,s,to,'foot'),/No journey/)
      docket(r,s)
      r.at=from
      if(from==='city'&&seed===227400)assert.throws(()=>book(root.routes,r,s,to,'foot'),/No journey/)
      r.known[from]=r.known[to]=true
      const t=book(root.routes,r,s,to,'foot',(t,r,s)=>deal(root.encounters,t,r,s,26,true))
      for(const c of t.calls)if(c.company==='relief'){
        const page=roadCard(root,JSON.parse(JSON.stringify(c)))
        assert.equal(page.map,'trail-range-dig-'+c.variant+'-relief')
        assert(!roadCard(root,{...c,company:'watch'}))
        seeds[c.variant]??=seed
      }
      if(Object.keys(seeds).length===3)break
    }
    assert.deepEqual(Object.keys(seeds),['0','1','2'])
  }
  console.log({staticMaps:root.maps.length,staticEntries:authored.length,generatedMaps:maps.length,
    generatedEntries:maps.flatMap(m=>m.actors).length,fixed109:authored.filter(a=>a.skin===skin).length,first})
})
