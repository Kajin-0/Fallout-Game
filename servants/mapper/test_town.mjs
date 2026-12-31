// Use the registered kit and the shipping project, including static occupancy,
// without an engine or a browser. The browser route tests exercise actual input.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {actorHeight,kitX} from './survey/grid.mjs'
import {artwork,fascia,roofAt,overhead} from './render.mjs'
import {crossesOpening} from './spatial.mjs'
import {destination} from './zone.mjs'
import {initialState} from './session.mjs'
import {apply,entry,matches,openGoals} from './ledger.mjs'
const source=readFileSync(new URL('./dry-wells.json',import.meta.url),'utf8')
const base=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const r=X.decode(source,base),reg=X.registry(base,r)
const pass=(k,data=true)=>console.log('PASS',k,JSON.stringify(data))
const report=X.audit(r,base)
assert.deepEqual(report.errors,[]);assert.deepEqual(report.warnings,[])
assert.deepEqual(X.decode(X.encode(r,base),base),r)
const total=key=>report.maps.reduce((n,a)=>n+(Array.isArray(a[key])?a[key].length:a[key]),0)
assert.equal(total('rooms'),14)
assert.equal(total('residents'),30)
assert.equal(total('merchants'),4)
assert.equal(total('exits'),10)
assert.equal(total('portals'),21)
assert.equal(total('containers'),26)
pass('Resident, room, container, exit and shop audit',report.maps)
// Exercise the small save-time standing query through both sides of every
// changed aperture, the cut-down gallery boundary and the outer guard row.
let confirmed=0,blocked=0
for(const base of r.maps)for(const open of [false,true]){
  const m=structuredClone(base)
  for(const o of m.objects)if(o.door)o.door={...o.door,open,locked:false}
  const s=W.compile(m,reg),floor=W.survey(m,reg)
  for(let row=-1;row<=Math.ceil(m.height/W.HEX.dy);row++)for(let col=-1;col<=Math.ceil(m.width/W.HEX.dx);col++){
    const available=s.byHex.has(col+','+row)
    assert.equal(floor.admits(W.hex(m,col,row)),available,m.id+' · '+col+','+row)
    if(available)confirmed++;else blocked++
  }
}
pass('Save-time floor membership agrees with the navigation graph',{confirmed,blocked})
for(const f of r.maps){
  const m=structuredClone(f)
  for(const o of m.objects)if(o.door)o.door={open:true}
  const s=W.compile(m,reg),occupied=W.occupancy(s,m.actors)
  assert.equal(occupied.size,m.actors.length)
  const start=W.paths(s.start,{occupied})
  assert.equal(start.cost.size,s.cells.length-occupied.size,'Disconnected by an initial resident on '+m.id)
  // Follow the incoming link as session.cross does. A projection across
  // a boot can call for a local fade without putting anyone in a room.
  const planes=new Map(s.roofs.map(e=>[e.group,{}]))
  const paint=artwork(s,new Map(),{base:{},roofs:planes})
  for(const link of m.exits){
    const label=m.id+' / '+link.id
    const back=X.landing(r,link).dest
    const arrival=X.landing(r,back)
    assert.equal(arrival.map.id,m.id)
    assert.deepEqual(arrival.cell,link.cell,label)
    const point=arrival.point,cell=s.at(point)
    assert(cell&&start.cost.has(cell)&&!occupied.has(cell),label)
    assert(W.route(cell,s.start,{occupied}),label)
    const lift=m.id==='works'&&link.id==='lift'
    const bay=m.id==='yard'&&link.id==='square'
    assert.deepEqual([...roofAt(s,cell)],lift?['pump']:[],label)
    assert.deepEqual([...overhead(s,cell)],lift?['pump']:bay?['bay']:[],label)
    // Sample every pixel up all three sightlines. Only the bay lip
    // projects over a boot, 4px at centre and 9px at the right edge.
    // Offset the screen point so a height of 194 never aliases W.ROOF.
    if(!lift)for(const side of [-1,0,1]){
      const lip=bay ? [0,4,9][side+1] : 0
      for(let h=1;h<=actorHeight;h++){
        const p={x:cell.x+side*13*kitX,y:cell.y-h}
        const cover=s.roofCells.get(W.address(m,p,W.heightOfRoof(m)))
        assert.equal(cover,h<=lip?'bay':undefined,label+' height '+h+' side '+side)
      }
    }
    // Exercise the real fade queue without rasterizing the registered art.
    paint.enqueue([],{},cell,.3)
    for(const group of planes.keys()){
      assert.equal(paint.reveal.get(group),Number(lift&&group==='pump'),label)
      const fade=(bay&&group==='bay')||(lift&&group==='pump')
      assert.equal(paint.behind.get(group),fade ? .98 : 0,label)
    }
  }
  if(m.id==='square'){
    const corner=W.hex(m,9,32)
    assert(!roofAt(s,corner).size&&!roofAt(s,corner,W.heightOfRoof(m)-26).size)
    assert(overhead(s,corner).has('counter'))
    pass('Service counter eave clears the torso without revealing its room')
  }
  const roofs=new Map()
  const routes=[]
  for(const e of s.entries){
    const o=e.o
    assert.notEqual(o.proto,'cistern','Contains an inherited label')
    if(o.container||o.action||o.door){
      assert(W.approach(s,destination(e),s.start,occupied),'No free approach '+o.id)
    }
    if(o.container){
      const c=o.contents
      assert(c&&(c.caps||Object.keys(c.bag||{}).length||Object.keys(c.tokens||{}).length),'Empty '+o.id)
    }
    if(!o.door)continue
    const face=W.describe({...o,door:{open:false}},reg)
    const c=s.cells.find(a=>!occupied.has(a)&&a.near.some(b=>!occupied.has(b)&&crossesOpening(e,a,b)))
    assert(c,'No crossing '+o.id)
    const n=c.near.find(b=>!occupied.has(b)&&crossesOpening(e,c,b))
    assert(!s.trace(c,n,'move'))
    assert(!s.trace(n,c,'shot'))
    const locked=W.compile({...m,objects:m.objects.map(a=>a.id===o.id?face.o:a)},reg)
    for(const channel of ['move','shot','sight','damage','light','interact']){
      assert.equal(locked.trace(c,n,channel)?.id,o.id,channel+' '+o.id)
      assert.equal(locked.trace(n,c,channel)?.id,o.id)
    }
    routes.push([o.id,[c.col,c.row],[n.col,n.row]])
  }
  for(const a of m.actors){
    assert(W.approach(s,a,s.start,occupied),a.id)
    for(const [i,j] of a.patrol||[]){
      const blocked=new Set(occupied)
      blocked.delete(s.at(a))
      assert(W.route(s.at(a),s.at(W.hex(m,i,j)),{occupied:blocked}),a.id+' patrol')
    }
  }
  for(const e of m.exits)assert(start.cost.has(s.at(W.hex(m,...e.cell))),e.id)
  const rooms=new Set(s.roofs.map(e=>e.group))
  for(const c of start.cost.keys()){
    const roof=s.roofCells.get(W.address(m,c))
    assert.deepEqual([...roofAt(s,c)],roof?[roof]:[])
    if(roof&&!roofs.has(roof))roofs.set(roof,[c.col,c.row])
    for(const n of c.near){
      assert(n.near.includes(c))
      assert(!s.trace(c,n,'move'))
    }
  }
  assert.deepEqual(new Set(roofs.keys()),rooms)
  for(const e of s.fittings)assert.equal(roofAt(s,e.o).values().next().value,e.group)
  // Registered courses rise to 256 instead of the old 194 draft plane.
  // The band is the scaled masonry shortfall plus three pixels of overlap.
  assert.equal(W.heightOfRoof(m),m.id==='under'?194:256)
  const masonry={square:['clinic',162],works:['lease',168]}[m.id]
  const bands=new Map()
  if(masonry){
    const [room,height]=masonry
    const face=s.groundObjects.find(e=>e.group===room&&e.o.cutaway&&e.course&&
      Math.abs(e.course.height-height*256/194)<1e-6)
    assert(face,room)
    bands.set(room,Math.ceil(256-face.course.height)+3)
  }
  assert.deepEqual(fascia(s),bands,m.id)
  pass(m.title+' · bidirectional apertures with occupants and all adjacent edges',{free:start.cost.size,rooms:Object.fromEntries(roofs),routes})
}

const totals={filter:[26,130],deal:[42,125],board:[42,115],wheel:[42,92],hush:[72,55],seizure:[42,78],burnt:[42,0]}
function game(overrides={}){
  const visit=initialState(r)
  const state={caps:r.hero.caps,bag:{...r.hero.bag},hp:r.hero.hp,hands:[r.hero.weapon,null],xp:0}
  const levels={repair:35,speech:45,barter:20,lockpick:25,traps:25,...overrides}
  const s={root:r,visit,api:{state,skill:k=>levels[k]||0,stat:()=>5,item:k=>k,note(){},warn(){},
    xp:n=>state.xp+=n,time:m=>visit.minute+=m,hurt:n=>state.hp-=n}}
  const proof=()=>JSON.stringify([visit,state])
  function play(id,...responses){
    const d=r.dialogues[id]
    let name=entry(s,d)
    for(const fragment of responses){
      const node=d.nodes[name],c=node.choices.find(c=>c.label.includes(fragment)&&matches(s,c.when))
      assert(c,id+' · '+name+' · unavailable '+fragment)
      if(!matches(s,c.test)){name=c.fail;continue}
      assert(apply(s,c.apply),id+' · '+name+' · rejected '+c.label)
      name=c.next
    }
    return name
  }
  const claim=(site,id)=>{
    const o=X.page(r,site).objects.find(o=>o.id===id)
    assert(apply(s,{...o.contents,once:id}))
  }
  const kill=id=>{
    const a=r.maps.flatMap(m=>m.actors).find(a=>a.id==='dw-'+id)
    visit.deaths[a.id]=true
    if(a.onDeath)assert(apply(s,a.onDeath))
  }
  return {visit,state,play,claim,kill,proof,s}
}
for(const [ending,[caps,xp]] of Object.entries(totals)){
  const {visit:v,state,play,claim,proof,s}=game()
  play('tap','drop')
  if(ending==='filter'){
    play('socket','keeps paying','trace it')
    assert.equal(v.tokens.cage,1)
    claim('yard','cage-keybox')
    assert.equal(v.tokens.seal,1)
  }
  play('split','Count')
  play('well','Wet')
  if(!v.journal.taste)play('split','who set')
  assert.equal(v.journal.taste.state,'open')
  assert(openGoals(s,'taste').slice(0,3).every(g=>g.done))
  switch(ending){
    case 'filter':play('controls','Fit the graphite','Pay $16');assert(!v.tokens.seal);break
    case 'board':play('public','Chalk','aloud');assert.equal(v.standing.clinic,-5);break
    case 'deal':play('trace','measured','every other');play('glass','alternate','Put the saving');break
    case 'hush':play('glass','silence','Give it');assert.equal(v.tokens.coupon,1);break
    case 'seizure':play('crow','pay always');play('glass','in charge','pistol');break
    case 'wheel':play('wheel','two cups','leak');play('priority','Town first');break
    case 'burnt':play('bypass','Try to','Burn both');assert.equal(state.hp,53);break
  }
  const j=v.journal.taste
  assert.equal(j.ending,ending);assert.equal(j.state,ending==='burnt'?'failed':'done')
  assert.equal(state.caps,caps);assert.equal(state.xp,xp)
  assert.equal(play('glass'),ending);assert.equal(play('socket'),ending);assert.equal(play('flint'),ending)
  const before=proof()
  for(const d of Object.values(r.dialogues))for(const node of Object.values(d.nodes))for(const c of node.choices)
    if(c.apply?.quest?.id==='taste')assert(!apply(s,c.apply))
  assert.equal(proof(),before)
  pass('Exclusive outcome, reactions, repeat claims denied · '+ending,{caps,xp,standing:v.standing})
}
{
  const {kill,play,state,visit:v}=game({speech:1,repair:1})
  for(const who of ['socket','glass','gauge','flint','trace','wheel'])kill(who)
  play('well','Wet');play('tap','drop','public tap','Find where')
  play('split','Count')
  assert.equal(play('priority'),'free')
  play('public','Chalk','aloud')
  assert.equal(v.journal.taste.ending,'board')
  assert.equal(state.xp,115)
  pass('Six principal contacts dead, low skills, investigation only via physical clues')
}
{
  const {play,claim,state,visit:v}=game({speech:22,repair:23})
  play('socket','keeps paying','trace it')
  claim('yard','cage-keybox')
  play('split','Count');play('well','Wet');play('tap','drop')
  assert.equal(play('controls','Fit the graphite','Pay $16'),'stuck')
  assert.equal(state.caps,42);assert.equal(v.tokens.seal,1)
  assert.equal(play('trace','measured','every other'),'refuse')
  assert(!v.flags.ceiling)
  play('trace','measured','buy the first');assert.equal(state.caps,30)
  assert.equal(play('glass','alternate','Put the saving'),'poor')
  assert.equal(play('outfall','spindle'),'no')
  claim('under','service');play('outfall','wrench');play('priority','Town first')
  assert.equal(v.journal.taste.ending,'wheel')
  pass('Failed skills, no lost seal, purchased terms, physical bypass')
}
for(const [ending,path] of Object.entries({refund:'license',hire:'offers',gift:'Keep it',dead:null})){
  const {play,kill,visit:v,state}=game()
  play('tithe','Pay the four')
  if(!path)kill('tithe')
  else {play('brass','receipt');play('tithe',path)}
  assert.equal(v.journal.toll.ending,ending)
  assert.equal(v.journal.toll.state,path?'done':'failed')
  assert.equal(state.caps,ending==='refund'?41:38)
  assert.equal(state.xp,path?28:0)
  assert(!v.journal.taste)
  pass('A Man of Principle · '+ending)
}
for(const [ending,phrase] of Object.entries({truth:'buses are gone',promise:'old departure',rest:'Disconnect'})){
  const {play,visit:v,state}=game()
  if(ending==='truth')play('wash-ear','waiting for')
  else {play('counter-screen','other end');play('wash-ear','clerk can')}
  play('counter-screen',phrase)
  assert.equal(v.journal.counter.ending,ending)
  assert.equal(play('counter-screen'),ending)
  assert.equal(state.xp,34)
  assert(!v.journal.taste)
  pass('The Last Customer · '+ending)
}
assert.deepEqual(r,JSON.parse(source))
